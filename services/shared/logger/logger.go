// Package logger prints what a service does and sends it to the logs service.
package logger

import (
	"context"
	"fmt"
	"net/http"
	"shopping-list/shared/contracts"
	"shopping-list/shared/httpclient"
	"shopping-list/shared/trace"
	"strings"
	"time"
)

type Phase string

const (
	Request  Phase = "REQUEST"
	Response Phase = "RESPONSE"
)

// Entry is one log. What is left out is not saved.
type Entry struct {
	Text         string
	Phase        Phase
	Method       string
	Path         string
	Status       int
	Duration     time.Duration
	RequestBody  string
	RequestSize  int64
	ResponseBody string
	ResponseSize int64
	IsError      bool
}

type Logger struct {
	client  *httpclient.Client
	url     string
	service string
}

func New(client *httpclient.Client, url, service string) *Logger {
	return &Logger{client: client, url: url, service: service}
}

// Saves tells whether requests to this path are saved. Logs about logs would never end, and backups are too large.
func Saves(path string) bool {
	return !strings.Contains(path, "/api/logs") && !strings.Contains(path, "backup")
}

// SavesBodies tells whether what is sent and answered is saved too. What someone tells the assistant is private.
func SavesBodies(path string) bool {
	return Saves(path) && !strings.Contains(path, "/api/assistant")
}

// Log prints the entry and sends it in the background, so the request doesn't wait for it.
func (l *Logger) Log(ctx context.Context, entry Entry) {
	now := time.Now().UTC().Format(time.RFC3339Nano)
	span := trace.FromContext(ctx)
	l.print(entry, now, span)

	if !Saves(entry.Path) {
		return
	}

	phase := string(entry.Phase)
	duration := int(entry.Duration.Milliseconds())
	requestSize, responseSize := megabytes(entry.RequestSize), megabytes(entry.ResponseSize)
	request := contracts.CreateLogRequest{
		DateTime:         now,
		Text:             entry.Text,
		Service:          l.service,
		TraceId:          span.TraceID,
		SpanId:           &span.ID,
		ParentSpanId:     &span.ParentID,
		Phase:            &phase,
		HttpMethod:       &entry.Method,
		Path:             &entry.Path,
		StatusCode:       &entry.Status,
		DurationMs:       &duration,
		RequestBody:      &entry.RequestBody,
		RequestBodySize:  &requestSize,
		ResponseBody:     &entry.ResponseBody,
		ResponseBodySize: &responseSize,
		Error:            &entry.IsError,
		User:             &span.User,
		SessionId:        &span.SessionID,
	}

	go func() {
		ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
		defer cancel()

		if err := l.client.JSON(ctx, http.MethodPost, l.url, request, nil); err != nil {
			fmt.Println(red("[LOGGER ERROR]"), "failed to send log:", err)
		}
	}()
}

func (l *Logger) print(entry Entry, now string, span trace.Span) {
	level := blue("[INFO " + l.service + "]")
	if entry.IsError {
		level = red("[ERROR " + l.service + "]")
	}

	status := "-"
	if entry.Status > 0 {
		status = grade(entry.Status, 400, 500)(fmt.Sprint(entry.Status))
	}
	milliseconds := int(entry.Duration.Milliseconds())
	duration := grade(milliseconds, 501, 1001)(fmt.Sprintf("%dms", milliseconds))

	user := span.User
	if user == "" {
		user = "-"
	}

	fmt.Printf("%s %s | %s %s | %s | %s | %s | %s\n",
		level, now, cyan(entry.Method), entry.Path, status, duration, user, span.TraceID)
}

func megabytes(bytes int64) float64 {
	return float64(bytes) / 1024 / 1024
}
