package assistant

import (
	"context"
	"encoding/json"
	"net/http"
	"shopping-list/shared/contracts"
	"strconv"
	"sync"
	"time"

	"github.com/labstack/echo/v4"
)

// The limits are the same for everyone, since all phones share the keys. Groq sends them with every answer.

// limit is how many requests are left today.
type limit struct {
	total, left int
	resetAt     time.Time
}

func (a *Assistant) usage(c echo.Context) error {
	a.probe.Do(a.askLimits)
	return c.JSON(http.StatusOK, map[string]contracts.AssistantUsageResponse{"data": a.summary(time.Now())})
}

// askLimits sends a tiny question to each main model, which only tells its limits when it answers.
func (a *Assistant) askLimits() {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	var group sync.WaitGroup
	for _, model := range a.models {
		if !model.isMain || model.today(time.Now()) != nil {
			continue
		}
		group.Add(1)
		go func() {
			defer group.Done()
			hello := chatRequest{Messages: json.RawMessage(`[{"role":"user","content":"hi"}]`)}
			// The answer itself doesn't matter.
			_, _ = a.ask(ctx, model, hello, 8)
		}()
	}
	group.Wait()
}

func (a *Assistant) summary(now time.Time) contracts.AssistantUsageResponse {
	var main []*model
	var left, total int
	known := false
	for _, model := range a.models {
		if !model.isMain {
			continue
		}
		main = append(main, model)
		if today := model.today(now); today != nil {
			left, total, known = left+today.left, total+today.total, true
		}
	}

	summary := contracts.AssistantUsageResponse{
		HasKey:     len(a.models) > 0,
		MainBusyMs: busyFor(main, now).Milliseconds(),
		BusyMs:     busyFor(a.models, now).Milliseconds(),
	}
	if known {
		summary.Left, summary.Limit = &left, &total
	}
	return summary
}

// busyFor returns how long it takes until one of the models can be used. 0 when one can be used now.
func busyFor(models []*model, now time.Time) time.Duration {
	var shortest time.Duration
	for i, model := range models {
		busy := model.busyFor(now)
		if busy == 0 {
			return 0
		}
		if i == 0 || busy < shortest {
			shortest = busy
		}
	}
	return shortest
}

func (m *model) busyFor(now time.Time) time.Duration {
	m.mu.Lock()
	defer m.mu.Unlock()
	return max(m.busyUntil.Sub(now), 0)
}

// today returns the limit of today, or nil when it isn't known.
func (m *model) today(now time.Time) *limit {
	m.mu.Lock()
	defer m.mu.Unlock()
	if m.requests == nil {
		return nil
	}
	today := *m.requests
	// A new period started since the last answer.
	if !today.resetAt.IsZero() && !today.resetAt.After(now) {
		today.left = today.total
	}
	return &today
}

// readLimits remembers what the headers of an answer tell.
func (m *model) readLimits(response *http.Response, now time.Time) {
	m.mu.Lock()
	defer m.mu.Unlock()

	header := response.Header
	total, errTotal := strconv.Atoi(header.Get("X-Ratelimit-Limit-Requests"))
	left, errLeft := strconv.Atoi(header.Get("X-Ratelimit-Remaining-Requests"))
	if errTotal == nil && errLeft == nil {
		m.requests = &limit{total: total, left: left}
		if reset, err := time.ParseDuration(header.Get("X-Ratelimit-Reset-Requests")); err == nil {
			m.requests.resetAt = now.Add(reset)
		}
	}

	m.busyUntil = time.Time{}
	if response.StatusCode == http.StatusTooManyRequests {
		m.busyUntil = freeAt(header, now)
	}
}

// freeAt returns when a model that is at its limit can be used again.
func freeAt(header http.Header, now time.Time) time.Time {
	if seconds, err := strconv.ParseFloat(header.Get("Retry-After"), 64); err == nil && seconds > 0 {
		return now.Add(time.Duration(seconds * float64(time.Second)))
	}
	// OpenRouter sends the moment itself, in milliseconds.
	if moment, err := strconv.ParseInt(header.Get("X-Ratelimit-Reset"), 10, 64); err == nil && moment > now.UnixMilli() {
		return time.UnixMilli(moment)
	}
	return now.Add(time.Minute)
}
