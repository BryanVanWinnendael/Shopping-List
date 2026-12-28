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

const maxFormMemory = 32 << 20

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

// Logging logs every request and its answer.
func Logging(log *logger.Logger) echo.MiddlewareFunc {
	return func(next echo.HandlerFunc) echo.HandlerFunc {
		return func(c echo.Context) error {
			start := time.Now()
			request, response := c.Request(), c.Response()
			path := request.URL.Path

			var requestBody string
			var requestSize int64
			answer := &recorder{ResponseWriter: response.Writer}
			if logger.SavesBodies(path) {
				requestBody, requestSize = readRequest(request)
				response.Writer = answer
			}

			// Answer with the error now, so that is logged too.
			if err := recoverPanic(next)(c); err != nil {
				c.Error(err)
			}

			duration := time.Since(start)
			failed := response.Status >= http.StatusBadRequest
			text := "request completed"
			if failed {
				text = "request completed with error"
			}

			log.Log(request.Context(), logger.Entry{
				Text:         text,
				Phase:        logger.Response,
				Method:       request.Method,
				Path:         path,
				Status:       response.Status,
				Duration:     duration,
				ResponseBody: answer.body.String(),
				ResponseSize: int64(answer.body.Len()),
				IsError:      failed,
			})
			log.Log(request.Context(), logger.Entry{
				Text:        "incoming request",
				Phase:       logger.Request,
				Method:      request.Method,
				Path:        withQuery(request),
				Duration:    duration,
				RequestBody: requestBody,
				RequestSize: requestSize,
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

// readRequest returns the body and its size, and leaves the body to be read again. Files are too large to log, so of
// those only the size is returned.
func readRequest(request *http.Request) (string, int64) {
	if strings.HasPrefix(request.Header.Get(echo.HeaderContentType), echo.MIMEMultipartForm) {
		if err := request.ParseMultipartForm(maxFormMemory); err != nil {
			return "", 0
		}
		var size int64
		for _, files := range request.MultipartForm.File {
			for _, file := range files {
				size += file.Size
			}
		}
		return "", size
	}

	body, err := io.ReadAll(request.Body)
	if err != nil {
		return "", 0
	}
	request.Body = io.NopCloser(bytes.NewReader(body))
	return string(body), int64(len(body))
}

// recorder remembers what is written to the caller.
type recorder struct {
	http.ResponseWriter
	body bytes.Buffer
}

func (r *recorder) Write(data []byte) (int, error) {
	r.body.Write(data)
	return r.ResponseWriter.Write(data)
}

func (r *recorder) Unwrap() http.ResponseWriter {
	return r.ResponseWriter
}
