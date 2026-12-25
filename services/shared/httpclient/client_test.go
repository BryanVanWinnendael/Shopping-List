package httpclient_test

import (
	"io"
	"net/http"
	"net/http/httptest"
	"shopping-list/shared/httpclient"
	"shopping-list/shared/testkit"
	"shopping-list/shared/trace"
	"testing"
	"time"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

type message struct {
	Text string `json:"text"`
}

func TestJSON(t *testing.T) {
	t.Run("Given a body, Then it is sent with the token and the trace", func(t *testing.T) {
		service := testkit.NewFake(t, http.StatusOK, `{"text":"hello"}`)
		ctx := trace.NewContext(t.Context(), trace.Span{TraceID: "trace", ID: "span"})

		var answer message
		err := httpclient.New(time.Second, "secret").JSON(ctx, http.MethodPut, service.URL+"/a?b=c", message{"hi"}, &answer)

		require.NoError(t, err)
		assert.Equal(t, message{"hello"}, answer)
		require.Len(t, service.Requests, 1)
		request := service.Requests[0]
		assert.Equal(t, "PUT /a?b=c", request.Method+" "+request.RequestURI)
		assert.JSONEq(t, `{"text":"hi"}`, request.Text)
		assert.Equal(t, "Bearer secret", request.Header.Get("Authorization"))
		assert.Equal(t, "trace", request.Header.Get(trace.TraceIDHeader))
		assert.Equal(t, "span", request.Header.Get(trace.SpanIDHeader))
	})

	t.Run("Given no token or trace, Then they are not sent", func(t *testing.T) {
		service := testkit.NewFake(t, http.StatusOK, `ignored`)
		require.NoError(t, httpclient.New(time.Second, "").JSON(t.Context(), http.MethodGet, service.URL, nil, nil))
		assert.NotContains(t, service.Requests[0].Header, "Authorization")
		assert.NotContains(t, service.Requests[0].Header, trace.TraceIDHeader)
	})

	t.Run("Given something goes wrong, Then return an error", func(t *testing.T) {
		client := httpclient.New(time.Second, "")
		failing, invalid := testkit.NewFake(t, http.StatusBadRequest, "oops"), testkit.NewFake(t, http.StatusOK, "{")

		assert.EqualError(t, client.JSON(t.Context(), http.MethodGet, failing.URL, nil, nil), "error response: oops")
		assert.ErrorContains(t, client.JSON(t.Context(), http.MethodGet, invalid.URL, nil, &message{}), "failed to read response")
		assert.ErrorContains(t, client.JSON(t.Context(), http.MethodGet, invalid.URL, make(chan int), nil), "failed to marshal")
		assert.ErrorContains(t, client.JSON(t.Context(), http.MethodGet, ":", nil, nil), "failed to create request")
		assert.ErrorContains(t, client.JSON(t.Context(), http.MethodGet, "http://127.0.0.1:0", nil, nil), "request failed")
	})
}

func TestUpload(t *testing.T) {
	service := testkit.NewFake(t, http.StatusOK, `{"text":"saved"}`)
	form := testkit.UploadRequest(t, "/", "image", "a.jpg", []byte("content"))
	_, header, err := form.FormFile("image")
	require.NoError(t, err)

	var answer message
	require.NoError(t, httpclient.New(time.Second, "").Upload(t.Context(), service.URL, "photo", header, &answer))

	assert.Equal(t, message{"saved"}, answer)
	assert.Contains(t, service.Requests[0].Text, `name="photo"; filename="a.jpg"`)
	assert.Contains(t, service.Requests[0].Text, "content")
}

func TestDownload(t *testing.T) {
	service := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) { io.WriteString(w, "file") }))
	defer service.Close()

	download, err := httpclient.New(time.Second, "").Download(t.Context(), service.URL)
	require.NoError(t, err)
	defer download.Close()

	content, err := io.ReadAll(download)
	require.NoError(t, err)
	assert.Equal(t, "file", string(content))
}
