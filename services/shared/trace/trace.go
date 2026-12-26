// Package trace links the logs of one request across the services.
package trace

import (
	"context"
	"net/http"
	"net/url"

	"github.com/google/uuid"
)

const (
	TraceIDHeader = "X-Trace-ID"
	SpanIDHeader  = "X-Span-ID"
	// The app says who uses it, and since when. Versions before 3.1.0 don't.
	UserHeader      = "X-User"
	SessionIDHeader = "X-Session-ID"
)

// Span is the part of a trace that one service handles.
type Span struct {
	TraceID  string
	ID       string
	ParentID string
	// User and SessionID are empty when the caller didn't tell. They aren't passed on: that would also give the names to
	// other websites, and the logs of one trace belong together anyway.
	User      string
	SessionID string
}

type contextKey struct{}

// Start opens a span. It belongs to the trace in the headers of the caller, or to a new one.
func Start(caller http.Header) Span {
	traceID := caller.Get(TraceIDHeader)
	if traceID == "" {
		traceID = uuid.NewString()
	}
	return Span{
		TraceID:   traceID,
		ID:        uuid.NewString(),
		ParentID:  caller.Get(SpanIDHeader),
		User:      readUser(caller),
		SessionID: caller.Get(SessionIDHeader),
	}
}

// readUser returns the name of the user. It is escaped, since a header can't have every character.
func readUser(caller http.Header) string {
	user, err := url.PathUnescape(caller.Get(UserHeader))
	if err != nil {
		return ""
	}
	return user
}

func NewContext(ctx context.Context, span Span) context.Context {
	return context.WithValue(ctx, contextKey{}, span)
}

// FromContext returns an empty span when nothing is traced, like in a scheduled job.
func FromContext(ctx context.Context) Span {
	span, _ := ctx.Value(contextKey{}).(Span)
	return span
}

// SetHeaders tells the other side which span this is.
func (s Span) SetHeaders(header http.Header) {
	if s.TraceID == "" {
		return
	}
	header.Set(TraceIDHeader, s.TraceID)
	header.Set(SpanIDHeader, s.ID)
}
