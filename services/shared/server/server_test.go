package server_test

import (
	"errors"
	"net/http"
	"net/http/httptest"
	"shopping-list/shared/apierror"
	"shopping-list/shared/contracts"
	"shopping-list/shared/httpclient"
	"shopping-list/shared/logger"
	"shopping-list/shared/server"
	"shopping-list/shared/testkit"
	"shopping-list/shared/trace"
	"testing"
	"time"

	"github.com/labstack/echo/v4"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestAnswers(t *testing.T) {
	api := testkit.NewAPI(func(routes *echo.Group) {
		routes.GET("/ok", func(c echo.Context) error { return server.Reply(c, []int{1}, nil) })
		routes.GET("/broken", func(c echo.Context) error { return server.Reply(c, []int{1}, errors.New("oops")) })
		routes.GET("/missing", func(c echo.Context) error { return apierror.NotFound("recipe not found") })
		routes.GET("/panic", func(c echo.Context) error { panic("oops") })
		routes.GET("/fields", func(c echo.Context) error { return apierror.BadRequest("Missing", "a", "b") })
		routes.GET("/page", func(c echo.Context) error { return server.Reply(c, server.Page(c), nil) })
		routes.GET("/users/:user", func(c echo.Context) error { return server.Reply(c, server.Param(c, "user"), nil) })
		routes.POST("/body", func(c echo.Context) error {
			body, err := server.Body[struct{ Name string }](c)
			return server.Reply(c, body, err)
		})
	})

	api.Check(t, "Given a result, Then 200", http.MethodGet, "/ok", "", 200, `[1]`)
	api.Check(t, "Given an error, Then 500", http.MethodGet, "/broken", "", 500, `{"error":"oops","code":"internal"}`)
	api.Check(t, "Given something that is not found, Then 404", http.MethodGet, "/missing", "", 404, `{"error":"recipe not found","code":"not_found"}`)
	api.Check(t, "Given missing fields, Then 400", http.MethodGet, "/fields", "", 400, `{"error":"Missing","code":"invalid_request","fields":["a","b"]}`)
	api.Check(t, "Given an unknown path, Then 404", http.MethodGet, "/nothing", "", 404, `{"error":"Not Found","code":"not_found"}`)
	api.Check(t, "Given a method that is not allowed, Then 405", http.MethodPost, "/ok", "", 405, `{"error":"Method Not Allowed","code":"invalid_request"}`)
	api.Check(t, "Given a panic, Then 500", http.MethodGet, "/panic", "", 500, `{"error":"panic: oops","code":"internal"}`)
	api.Check(t, "Given a body, Then it is read", http.MethodPost, "/body", `{"name":"a"}`, 200, `{"Name":"a"}`)
	api.Check(t, "Given an invalid body, Then 400", http.MethodPost, "/body", `{`, 400, `{"error":"Invalid body","code":"invalid_request"}`)
	api.Check(t, "Given a page, Then it is used", http.MethodGet, "/page?page=3", "", 200, `3`)
	api.Check(t, "Given an invalid page, Then it is the first", http.MethodGet, "/page?page=x", "", 200, `1`)
	api.Check(t, "Given a page before the first, Then it is the first", http.MethodGet, "/page?page=-1", "", 200, `1`)
	api.Check(t, "Given a name with a space", http.MethodGet, "/users/Jan%20Piet", "", 200, `"Jan Piet"`)
	api.Check(t, "Given a name with special characters", http.MethodGet, "/users/Jan%26Piet%2F100%25", "", 200, `"Jan&Piet/100%"`)
}

func TestToken(t *testing.T) {
	for _, tc := range []struct {
		name, token, header string
		status              int
	}{
		{"Given the right token, Then 200", "secret", "Bearer secret", 200},
		{"Given a wrong token, Then 401", "secret", "Bearer other", 401},
		{"Given no token, Then 401", "secret", "", 401},
		{"Given no token is configured, Then 500", "", "Bearer ", 500},
	} {
		t.Run(tc.name, func(t *testing.T) {
			assert.Equal(t, tc.status, callProtected(server.Token(tc.token), "Authorization", tc.header).Code)
		})
	}
}

func TestLogin(t *testing.T) {
	login := func(user, password string) *httptest.ResponseRecorder {
		request := httptest.NewRequest(http.MethodGet, "/", nil)
		request.SetBasicAuth(user, password)
		return callProtected(server.Login("admin", "secret"), "Authorization", request.Header.Get("Authorization"))
	}

	assert.Equal(t, http.StatusOK, login("admin", "secret").Code)
	assert.Equal(t, http.StatusUnauthorized, login("admin", "").Code)
	assert.Equal(t, http.StatusUnauthorized, login("other", "secret").Code)
	assert.Equal(t, `Basic realm="admin"`, login("other", "secret").Header().Get("WWW-Authenticate"))
}

func callProtected(middleware echo.MiddlewareFunc, header, value string) *httptest.ResponseRecorder {
	api := testkit.NewAPI(func(routes *echo.Group) {
		routes.GET("/", func(c echo.Context) error { return c.NoContent(http.StatusOK) }, middleware)
	})
	request := httptest.NewRequest(http.MethodGet, "/", nil)
	request.Header.Set(header, value)
	return api.Do(request)
}

func TestLogging(t *testing.T) {
	// The logs are sent in the background, so wait for them.
	sent := make(chan contracts.CreateLogRequest, 10)
	logs := testkit.NewAPI(func(routes *echo.Group) {
		routes.POST("/", func(c echo.Context) error {
			log, err := server.Body[contracts.CreateLogRequest](c)
			sent <- *log
			return err
		})
	})
	logServer := httptest.NewServer(logs)
	defer logServer.Close()

	api := testkit.NewAPI(func(routes *echo.Group) {
		routes.Use(server.Trace, server.Logging(logger.New(httpclient.New(time.Second, ""), logServer.URL, "Test")))
		echoBody := func(c echo.Context) error {
			body, err := server.Body[map[string]any](c)
			return server.Reply(c, body, err)
		}
		routes.POST("/recipes", echoBody)
		routes.POST("/backup", echoBody)
		routes.POST("/upload", func(c echo.Context) error { return errors.New("oops") })
		routes.POST("/panic", func(c echo.Context) error { panic("oops") })
	})
	receive := func(t *testing.T) map[string]contracts.CreateLogRequest {
		received := map[string]contracts.CreateLogRequest{}
		for range 2 {
			select {
			case log := <-sent:
				received[*log.Phase] = log
			case <-time.After(2 * time.Second):
				require.Fail(t, "no log was sent")
			}
		}
		return received
	}

	t.Run("Given a request, Then it and its answer are logged in one trace", func(t *testing.T) {
		request := httptest.NewRequest(http.MethodPost, "/recipes?a=b", http.NoBody)
		request.Header.Set(trace.TraceIDHeader, "trace")
		request.Header.Set(trace.SpanIDHeader, "caller")
		response := api.Do(request)

		received := receive(t)
		in, out := received["REQUEST"], received["RESPONSE"]
		assert.Equal(t, "/recipes?a=b", *in.Path)
		assert.Equal(t, "/recipes", *out.Path)
		assert.Equal(t, http.StatusOK, *out.StatusCode)
		assert.Equal(t, "null\n", *out.ResponseBody)
		assert.Equal(t, "trace", in.TraceId)
		assert.Equal(t, "caller", *in.ParentSpanId)
		assert.Equal(t, response.Header().Get(trace.SpanIDHeader), *in.SpanId)
		assert.Equal(t, "Test", in.Service)
	})

	t.Run("Given a user and session, Then they are logged", func(t *testing.T) {
		request := httptest.NewRequest(http.MethodPost, "/recipes", http.NoBody)
		request.Header.Set(trace.UserHeader, "Zo%C3%AB%20B")
		request.Header.Set(trace.SessionIDHeader, "session")
		api.Do(request)

		for _, log := range receive(t) {
			assert.Equal(t, "Zoë B", *log.User)
			assert.Equal(t, "session", *log.SessionId)
		}
	})

	t.Run("Given an older app or a broken name, Then no user is logged", func(t *testing.T) {
		for _, user := range []string{"", "%"} {
			request := httptest.NewRequest(http.MethodPost, "/recipes", http.NoBody)
			request.Header.Set(trace.UserHeader, user)
			assert.Equal(t, http.StatusOK, api.Do(request).Code)
			assert.Empty(t, *receive(t)["REQUEST"].User)
		}
	})

	t.Run("Given a body, Then it is logged and can still be read", func(t *testing.T) {
		assert.JSONEq(t, `{"a":1}`, api.Call(http.MethodPost, "/recipes", `{"a":1}`).Body.String())
		assert.Equal(t, `{"a":1}`, *receive(t)["REQUEST"].RequestBody)
	})

	t.Run("Given a file and an error, Then only the size and the error are logged", func(t *testing.T) {
		response := api.Do(testkit.UploadRequest(t, "/upload", "image", "a.jpg", make([]byte, 1<<20)))
		assert.Equal(t, http.StatusInternalServerError, response.Code)

		received := receive(t)
		assert.Empty(t, *received["REQUEST"].RequestBody)
		assert.Equal(t, 1.0, *received["REQUEST"].RequestBodySize)
		assert.Equal(t, http.StatusInternalServerError, *received["RESPONSE"].StatusCode)
		assert.True(t, *received["RESPONSE"].Error)
	})

	t.Run("Given a panic, Then it is logged as an error", func(t *testing.T) {
		assert.Equal(t, http.StatusInternalServerError, api.Call(http.MethodPost, "/panic", "").Code)
		assert.True(t, *receive(t)["RESPONSE"].Error)
	})

	t.Run("Given a backup, Then it is not logged", func(t *testing.T) {
		assert.Equal(t, http.StatusOK, api.Call(http.MethodPost, "/backup", `{}`).Code)
		time.Sleep(50 * time.Millisecond)
		assert.Empty(t, sent)
	})
}
