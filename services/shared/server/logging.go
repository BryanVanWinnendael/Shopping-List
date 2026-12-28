package server

import (
	"bytes"
	"io"
	"net/http"
	"shopping-list/shared/logger"
	"shopping-list/shared/trace"
	"strings"
	"time"

	"github.com/labstack/echo/v4"
)

// maxSavedBody is how much of a body is saved. That is plenty to see what went wrong.
const maxSavedBody = 256 << 10

// Trace gives every request a span, which the logs and the calls to other services carry along.
func Trace(next echo.HandlerFunc) echo.HandlerFunc {
	return func(c echo.Context) error {
		request := c.Request()
		span := trace.Start(request.Header)
		span.SetHeaders(c.Response().Header())
		c.SetRequest(request.WithContext(trace.NewContext(request.Context(), span)))
		return next(c)
	}
}

// Logging logs every request with its answer.
func Logging(log *logger.Logger) echo.MiddlewareFunc {
	return func(next echo.HandlerFunc) echo.HandlerFunc {
		return func(c echo.Context) error {
			start := time.Now()
			request, response := c.Request(), c.Response()
			path := request.URL.Path

			sent, received := &recorder{}, &recorder{}
			if logger.SavesBodies(path) {
				response.Writer = recordingWriter{response.Writer, received}
				// Files are too large to save.
				if !strings.HasPrefix(request.Header.Get(echo.HeaderContentType), echo.MIMEMultipartForm) {
					// Only what is read ends up in the logs. Without a valid token that is nothing.
					request.Body = recordingReader{io.TeeReader(request.Body, sent), request.Body}
				}
			}

			// Answer with the error now, so that is logged too.
			if err := recoverPanic(next)(c); err != nil {
				c.Error(err)
			}

			failed := response.Status >= http.StatusBadRequest
			text := "request completed"
			if failed {
				text = "request completed with error"
			}
			log.Log(request.Context(), logger.Entry{
				Text:         text,
				Method:       request.Method,
				Path:         withQuery(request),
				Status:       response.Status,
				Duration:     time.Since(start),
				RequestBody:  sent.String(),
				RequestSize:  max(request.ContentLength, 0),
				ResponseBody: received.String(),
				ResponseSize: response.Size,
				IsError:      failed,
			})
			return nil
		}
	}
}

func withQuery(request *http.Request) string {
	if request.URL.RawQuery == "" {
		return request.URL.Path
	}
	return request.URL.Path + "?" + request.URL.RawQuery
}

// recorder remembers the start of what is written to it.
type recorder struct {
	bytes.Buffer
}

func (r *recorder) Write(data []byte) (int, error) {
	r.Buffer.Write(data[:min(len(data), maxSavedBody-r.Len())])
	return len(data), nil
}

type recordingReader struct {
	io.Reader
	io.Closer
}

type recordingWriter struct {
	http.ResponseWriter
	recorder *recorder
}

func (w recordingWriter) Write(data []byte) (int, error) {
	w.recorder.Write(data)
	return w.ResponseWriter.Write(data)
}

func (w recordingWriter) Unwrap() http.ResponseWriter {
	return w.ResponseWriter
}
