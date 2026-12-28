package assistant_test

import (
	"io"
	"net/http"
	"net/http/httptest"
	"shopping-list/api-gateway/internal/assistant"
	"shopping-list/shared/server"
	"strings"
	"testing"

	"github.com/stretchr/testify/assert"
)

const question = `{"messages":[{"role":"user","content":"hello"}],"tools":[{"type":"function"}]}`

// provider answers each model in its own way, and remembers which ones were asked.
type provider struct {
	answers map[string]func(http.ResponseWriter)
	asked   []string
}

func (p *provider) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	body, _ := io.ReadAll(r.Body)
	for name, answer := range p.answers {
		if strings.Contains(string(body), `"model":"`+name+`"`) {
			p.asked = append(p.asked, name+" "+r.Header.Get("Authorization"))
			answer(w)
		}
	}
}

func text(content string) func(http.ResponseWriter) {
	return func(w http.ResponseWriter) {
		w.Header().Set("X-Ratelimit-Limit-Requests", "1000")
		w.Header().Set("X-Ratelimit-Remaining-Requests", "900")
		w.Header().Set("X-Ratelimit-Reset-Requests", "1h2m3.5s")
		_, _ = io.WriteString(w, `{"choices":[{"message":{"role":"assistant","content":"`+content+`"}}]}`)
	}
}

func busy(w http.ResponseWriter) {
	w.Header().Set("Retry-After", "30")
	w.WriteHeader(http.StatusTooManyRequests)
}

func broken(w http.ResponseWriter) { w.WriteHeader(http.StatusInternalServerError) }

func start(t *testing.T, main, backup func(http.ResponseWriter)) (*provider, func(method, path, body string) (int, string)) {
	fake := &provider{answers: map[string]func(http.ResponseWriter){"main": main, "backup": backup}}
	api := httptest.NewServer(fake)
	t.Cleanup(api.Close)

	e := server.New()
	assistant.New([]assistant.Provider{
		{Name: "Main", URL: api.URL, Key: "main-key", Models: []string{"main"}},
		{Name: "None", URL: api.URL, Models: []string{"never"}},
		{Name: "Backup", URL: api.URL, Key: "backup-key", Models: []string{"backup"}},
	}).Register(e.Group(""))

	return fake, func(method, path, body string) (int, string) {
		request := httptest.NewRequest(method, path, strings.NewReader(body))
		request.Header.Set("Content-Type", "application/json")
		recorder := httptest.NewRecorder()
		e.ServeHTTP(recorder, request)
		return recorder.Code, recorder.Body.String()
	}
}

func TestChat(t *testing.T) {
	for name, tc := range map[string]struct {
		main, backup func(http.ResponseWriter)
		status       int
		answer       string
		asked        []string
	}{
		"Given an answer":       {text("Hi!"), text("no"), 200, `"content":"Hi!"`, []string{"main Bearer main-key"}},
		"Given a broken model":  {broken, text("Hi!"), 200, `"content":"Hi!"`, []string{"main Bearer main-key", "backup Bearer backup-key"}},
		"Given an empty answer": {text(" "), text("Hi!"), 200, `"content":"Hi!"`, []string{"main Bearer main-key", "backup Bearer backup-key"}},
		"Given only failures":   {broken, busy, 503, `"code":"unavailable"`, []string{"main Bearer main-key", "backup Bearer backup-key"}},
		"Given only limits":     {busy, busy, 429, `"code":"rate_limited"`, []string{"main Bearer main-key", "backup Bearer backup-key"}},
	} {
		t.Run(name, func(t *testing.T) {
			fake, send := start(t, tc.main, tc.backup)
			status, body := send(http.MethodPost, "/api/assistant/chat", question)
			assert.Equal(t, tc.status, status)
			assert.Contains(t, body, tc.answer)
			assert.Equal(t, tc.asked, fake.asked)
		})
	}
}

func TestChatSkipsBusyModels(t *testing.T) {
	fake, send := start(t, busy, text("Hi!"))
	send(http.MethodPost, "/api/assistant/chat", question)
	fake.asked = nil

	status, _ := send(http.MethodPost, "/api/assistant/chat", question)
	assert.Equal(t, 200, status)
	assert.Equal(t, []string{"backup Bearer backup-key"}, fake.asked)
}

func TestChatNeedsMessages(t *testing.T) {
	_, send := start(t, text("Hi!"), text("Hi!"))
	status, _ := send(http.MethodPost, "/api/assistant/chat", `{}`)
	assert.Equal(t, 400, status)
}

func TestUsage(t *testing.T) {
	fake, send := start(t, text("Hi!"), text("Hi!"))
	status, body := send(http.MethodGet, "/api/assistant/usage", "")
	assert.Equal(t, 200, status)
	assert.JSONEq(t, `{"data":{"hasKey":true,"left":900,"limit":1000,"mainBusyMs":0,"busyMs":0}}`, body)

	// Asking again costs nothing.
	send(http.MethodGet, "/api/assistant/usage", "")
	assert.Len(t, fake.asked, 1)
}

func TestUsageWhenBusy(t *testing.T) {
	_, send := start(t, busy, text("Hi!"))
	_, body := send(http.MethodGet, "/api/assistant/usage", "")
	assert.Contains(t, body, `"busyMs":0`)
	assert.NotContains(t, body, `"mainBusyMs":0`)
	assert.NotContains(t, body, `"left"`)
}
