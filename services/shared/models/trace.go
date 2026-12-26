package models

type Trace struct {
	TraceID string      `json:"traceId"`
	Roots   []*SpanNode `json:"roots"`
	// Who did it, and in which session of the app. Older versions of the app don't tell.
	User      string `json:"user,omitempty"`
	SessionID string `json:"sessionId,omitempty"`
}

type SpanNode struct {
	SpanID       string      `json:"spanId"`
	ParentSpanID string      `json:"parentSpanId,omitempty"`
	Service      string      `json:"service"`
	Request      *Log        `json:"request,omitempty"`
	Response     *Log        `json:"response,omitempty"`
	Children     []*SpanNode `json:"children"`
}
