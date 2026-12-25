// Package trace links the logs of one request across the services.
package trace

import (
	"context"
	"net/http"

	"github.com/google/uuid"
)

const (
	TraceIDHeader = "X-Trace-ID"
	SpanIDHeader  = "X-Span-ID"
)

// Span is the part of a trace that one service handles.
type Span struct {
	TraceID  string
	ID       string
	ParentID string
}

type contextKey struct{}

// Start opens a span. It belongs to the trace in the headers of the caller, or to a new one.
func Start(caller http.Header) Span {
	traceID := caller.Get(TraceIDHeader)
	if traceID == "" {
		traceID = uuid.NewString()
	}
	return Span{TraceID: traceID, ID: uuid.NewString(), ParentID: caller.Get(SpanIDHeader)}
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
