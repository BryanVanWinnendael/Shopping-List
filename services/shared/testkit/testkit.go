// Package testkit holds what the tests of the services share.
package testkit

import (
	"bytes"
	"encoding/json"
	"io"
	"mime/multipart"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"shopping-list/shared/server"
	"strings"
	"testing"

	"github.com/labstack/echo/v4"
	"github.com/stretchr/testify/require"
	"go.etcd.io/bbolt"
)

// API is a service to send requests to.
type API struct {
	http.Handler
}

// NewAPI returns the service with the endpoints that register adds.
func NewAPI(register func(routes *echo.Group)) API {
	e := server.New()
	register(e.Group(""))
	return API{e}
}

// Call sends a request with a JSON body, if there is one, and returns the answer.
func (a API) Call(method, path, body string) *httptest.ResponseRecorder {
	request := httptest.NewRequest(method, path, strings.NewReader(body))
	request.Header.Set(echo.HeaderContentType, echo.MIMEApplicationJSON)
	return a.Do(request)
}

func (a API) Do(request *http.Request) *httptest.ResponseRecorder {
	recorder := httptest.NewRecorder()
	a.ServeHTTP(recorder, request)
	return recorder
}

// OK sends a request that has to succeed, and returns the answer as T.
func OK[T any](t *testing.T, api API, method, path, body string) T {
	t.Helper()
	response := api.Call(method, path, body)
	require.Equal(t, http.StatusOK, response.Code, response.Body.String())
	return Parse[T](t, response.Body.String())
}

func Parse[T any](t *testing.T, text string) T {
	t.Helper()
	var value T
	require.NoError(t, json.Unmarshal([]byte(text), &value), text)
	return value
}

// Check sends a request and compares the answer.
func (a API) Check(t *testing.T, name, method, path, body string, status int, answer string) {
	t.Helper()
	t.Run(name, func(t *testing.T) {
		t.Helper()
		response := a.Call(method, path, body)
		require.Equal(t, status, response.Code, response.Body.String())
		require.JSONEq(t, answer, response.Body.String())
	})
}

// DB returns an empty database that is deleted after the test.
func DB(t *testing.T) *bbolt.DB {
	t.Helper()
	db, err := bbolt.Open(filepath.Join(t.TempDir(), "test.db"), 0600, nil)
	require.NoError(t, err)
	t.Cleanup(func() { db.Close() })
	return db
}

// Break puts a value in the bucket that can't be read.
func Break(t *testing.T, db *bbolt.DB, bucket string) {
	t.Helper()
	require.NoError(t, db.Update(func(tx *bbolt.Tx) error {
		b, err := tx.CreateBucketIfNotExists([]byte(bucket))
		if err != nil {
			return err
		}
		return b.Put([]byte("broken"), []byte("{"))
	}))
}

// Received is a request that a fake server got.
type Received struct {
	*http.Request
	Text string
}

// Fake is a server that always gives the same answer and remembers what it was asked.
type Fake struct {
	URL      string
	Requests []Received
}

func NewFake(t *testing.T, status int, answer string) *Fake {
	t.Helper()
	fake := &Fake{}
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		body, _ := io.ReadAll(r.Body)
		fake.Requests = append(fake.Requests, Received{r, string(body)})
		w.WriteHeader(status)
		io.WriteString(w, answer)
	}))
	t.Cleanup(server.Close)
	fake.URL = server.URL
	return fake
}

// UploadRequest is a request with a file in a form.
func UploadRequest(t *testing.T, path, field, name string, content []byte) *http.Request {
	t.Helper()
	var form bytes.Buffer
	writer := multipart.NewWriter(&form)
	part, err := writer.CreateFormFile(field, name)
	require.NoError(t, err)
	part.Write(content)
	require.NoError(t, writer.Close())

	request := httptest.NewRequest(http.MethodPost, path, &form)
	request.Header.Set(echo.HeaderContentType, writer.FormDataContentType())
	return request
}
