package logs

import (
	"bytes"
	"compress/gzip"
	"encoding/base64"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"shopping-list/shared/contracts"
	"shopping-list/shared/models"
	"shopping-list/shared/testkit"
	"strings"
	"testing"

	"github.com/labstack/echo/v4"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

const (
	gatewayRequest  = `{"text":"in","service":"Gateway","traceId":"t1","spanId":"a","phase":"REQUEST","path":"/api/x","dateTime":"2026-12-21T10:00:00Z"}`
	gatewayResponse = `{"text":"out","service":"Gateway","traceId":"t1","spanId":"a","phase":"RESPONSE","statusCode":500,"error":true}`
	recipesRequest  = `{"text":"in","service":"Recipes","traceId":"t1","spanId":"b","parentSpanId":"a","phase":"REQUEST"}`
	userRequest     = `{"text":"in","service":"Gateway","traceId":"t3","spanId":"d","phase":"REQUEST","user":"Zoë","sessionId":"s1"}`
	laterRequest    = `{"text":"in","service":"Gateway","traceId":"t2","spanId":"c","phase":"REQUEST","dateTime":"2026-12-21T11:00:00Z"}`
)

func setup(t *testing.T, logs ...string) (testkit.API, *Store) {
	return setupFile(t, filepath.Join(t.TempDir(), "logs.txt"), logs...)
}

func setupFile(t *testing.T, path string, logs ...string) (testkit.API, *Store) {
	store, err := OpenStore(path)
	require.NoError(t, err)
	api := testkit.NewAPI(func(routes *echo.Group) { Register(routes, store) })
	for _, log := range logs {
		testkit.OK[contracts.CreateLogResponse](t, api, http.MethodPost, "/", log)
	}
	return api, store
}

func getLogs(t *testing.T, api testkit.API, path string) contracts.LogsResponse {
	return testkit.OK[contracts.LogsResponse](t, api, http.MethodGet, path, "")
}

func TestTraces(t *testing.T) {
	t.Run("Given logs of several services, Then they are shown as a tree with the newest request first", func(t *testing.T) {
		api, _ := setup(t, recipesRequest, gatewayRequest, gatewayResponse, laterRequest)

		result := getLogs(t, api, "/")

		require.Len(t, result.Traces, 2)
		assert.Equal(t, "t2", result.Traces[0].TraceID)

		require.Len(t, result.Traces[1].Roots, 1)
		root := result.Traces[1].Roots[0]
		assert.Equal(t, "Gateway", root.Service)
		assert.Equal(t, "/api/x", *root.Request.Path)
		assert.Equal(t, 500, *root.Response.StatusCode)
		require.Len(t, root.Children, 1)
		assert.Equal(t, "Recipes", root.Children[0].Service)
	})

	t.Run("Given a user and session in one log, Then the whole request has them", func(t *testing.T) {
		api, _ := setup(t, userRequest, `{"text":"in","service":"Recipes","traceId":"t3","spanId":"e","parentSpanId":"d","phase":"REQUEST"}`)
		trace := getLogs(t, api, "/").Traces[0]
		assert.Equal(t, "Zoë", trace.User)
		assert.Equal(t, "s1", trace.SessionID)
	})

	t.Run("Given a request of an older app, Then the answer looks like before", func(t *testing.T) {
		api, _ := setup(t, gatewayRequest)
		answer := api.Call(http.MethodGet, "/", "").Body.String()
		assert.NotContains(t, answer, "user")
		assert.NotContains(t, answer, "sessionId")
	})

	t.Run("Given one log with the request and its answer, Then both are shown", func(t *testing.T) {
		api, _ := setup(t, `{"text":"done","traceId":"t1","spanId":"a","phase":"RESPONSE","path":"/api/x?a=b","statusCode":200,"requestBody":"in","responseBody":"out","dateTime":"2026-12-21T10:00:00Z"}`)

		root := getLogs(t, api, "/").Traces[0].Roots[0]

		assert.Equal(t, "/api/x?a=b", *root.Request.Path)
		assert.Equal(t, "in", unpack(t, *root.Request.RequestBodyCompressed))
		assert.Nil(t, root.Request.StatusCode)
		assert.Nil(t, root.Request.ResponseBodyCompressed)
		assert.Equal(t, 200, *root.Response.StatusCode)
		assert.Equal(t, "out", unpack(t, *root.Response.ResponseBodyCompressed))
	})

	t.Run("Given a log without a span, Then it gets a span of its own", func(t *testing.T) {
		api, _ := setup(t, `{"text":"x","traceId":"t1"}`)
		assert.Equal(t, "root-t1", getLogs(t, api, "/").Traces[0].Roots[0].SpanID)
	})

	t.Run("Given lines that can't be read, Then they are skipped", func(t *testing.T) {
		path := filepath.Join(t.TempDir(), "logs.txt")
		require.NoError(t, os.WriteFile(path, []byte("{broken\n{\"text\":\"no trace\"}\n"+gatewayRequest+"\n"), 0600))
		api, _ := setupFile(t, path)
		assert.Equal(t, 1, getLogs(t, api, "/").TotalTraces)
	})

	t.Run("Given no logs, Then the list is empty", func(t *testing.T) {
		api, _ := setup(t)
		assert.Equal(t, contracts.LogsResponse{Page: 1, PageSize: 50, Traces: []*models.Trace{}}, getLogs(t, api, "/"))
	})
}

func TestPages(t *testing.T) {
	api, _ := setup(t)
	for i := range 60 {
		api.Call(http.MethodPost, "/", fmt.Sprintf(`{"text":"x","traceId":"t%d"}`, i))
	}

	first, second := getLogs(t, api, "/"), getLogs(t, api, "/?page=2")

	assert.Len(t, first.Traces, 50)
	assert.True(t, first.HasNext)
	assert.Len(t, second.Traces, 10)
	assert.Equal(t, 10, second.PageSize)
	assert.False(t, second.HasNext)
}

func TestSearch(t *testing.T) {
	api, _ := setup(t, gatewayRequest, gatewayResponse, recipesRequest, laterRequest)

	for query, traces := range map[string][]string{
		"RECIPES": {"t1"},
		"/api/x":  {"t1"},
		"true":    {"t1"},
		"gateway": {"t2", "t1"},
		"":        {"t2", "t1"},
		"nothing": nil,
	} {
		t.Run("Given query "+query, func(t *testing.T) {
			var found []string
			for _, trace := range getLogs(t, api, "/search?query="+query).Traces {
				found = append(found, trace.TraceID)
			}
			assert.Equal(t, traces, found)
		})
	}

	t.Run("Given the name of a user, Then only the requests of that user are shown", func(t *testing.T) {
		api, _ := setup(t, gatewayRequest, userRequest)
		assert.Equal(t, 1, getLogs(t, api, "/search?query=zo%C3%AB").TotalTraces)
	})

	t.Run("Given a match in one log, Then the whole request is shown", func(t *testing.T) {
		root := getLogs(t, api, "/search?query=recipes").Traces[0].Roots[0]
		assert.NotNil(t, root.Response)
		assert.Len(t, root.Children, 1)
	})
}

func TestCreate(t *testing.T) {
	t.Run("Given a body, Then it is saved compressed", func(t *testing.T) {
		_, store := setup(t, `{"text":"x","traceId":"t1","requestBody":"hello","responseBody":"","statusCode":0,"path":" "}`)

		logs := store.All()
		require.Len(t, logs, 1)
		assert.Equal(t, "hello", unpack(t, *logs[0].RequestBodyCompressed))
		assert.Nil(t, logs[0].ResponseBodyCompressed)
		assert.Nil(t, logs[0].StatusCode)
		assert.Nil(t, logs[0].Path)
	})

	t.Run("Given more logs than are kept, Then the oldest are forgotten", func(t *testing.T) {
		path := filepath.Join(t.TempDir(), "logs.txt")
		require.NoError(t, os.WriteFile(path, []byte(strings.Repeat(gatewayRequest+"\n", maxLogs+spareLogs)), 0600))
		_, store := setupFile(t, path)
		require.NoError(t, store.Add(models.Log{TraceId: "newest"}))

		logs := store.All()
		_, reopened := setupFile(t, path)

		assert.Len(t, logs, maxLogs)
		assert.Equal(t, logs, reopened.All())
		assert.Equal(t, maxLogs, reopened.lines)
		assert.Equal(t, "newest", logs[maxLogs-1].TraceId)
	})

	api, _ := setup(t)
	api.Check(t, "Given an invalid body, Then 400", http.MethodPost, "/", `{`, 400, `{"error":"Invalid body","code":"invalid_request"}`)
	api.Check(t, "Given no text, Then 400", http.MethodPost, "/", `{"text":" "}`, 400, `{"error":"text is required","code":"invalid_request"}`)
}

func TestClear(t *testing.T) {
	api, _ := setup(t, gatewayRequest)
	api.Check(t, "When the logs are deleted, Then 200", http.MethodDelete, "/", "", 200, `{"message":"logs deleted successfully"}`)
	assert.Empty(t, getLogs(t, api, "/").Traces)
}

func TestFileErrors(t *testing.T) {
	// A folder can't be read as a file.
	_, err := OpenStore(t.TempDir())
	require.Error(t, err)

	api, store := setup(t)
	store.path = filepath.Join(t.TempDir(), "missing", "logs.txt")
	for _, method := range []string{http.MethodPost, http.MethodDelete} {
		assert.Equal(t, http.StatusInternalServerError, api.Call(method, "/", gatewayRequest).Code, method)
	}
}

func unpack(t *testing.T, text string) string {
	data, err := base64.StdEncoding.DecodeString(text)
	require.NoError(t, err)
	reader, err := gzip.NewReader(bytes.NewReader(data))
	require.NoError(t, err)
	unpacked, err := io.ReadAll(reader)
	require.NoError(t, err)
	return string(unpacked)
}
