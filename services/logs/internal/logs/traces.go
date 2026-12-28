package logs

import (
	"shopping-list/shared/models"
	"slices"
	"strconv"
	"strings"
	"time"
)

// trace is one request, with the spans of all services that worked on it.
type trace struct {
	id      string
	spans   []*models.SpanNode
	user    string
	session string
}

// span returns the span with that ID, and adds it when it is new.
func (t *trace) span(id string) *models.SpanNode {
	for _, span := range t.spans {
		if span.SpanID == id {
			return span
		}
	}
	span := &models.SpanNode{SpanID: id}
	t.spans = append(t.spans, span)
	return span
}

func (t *trace) add(log models.Log) {
	id := "root-" + t.id
	if log.SpanId != nil {
		id = *log.SpanId
	}

	span := t.span(id)
	if span.Service == "" {
		span.Service = log.Service
	}
	if span.ParentSpanID == "" && log.ParentSpanId != nil {
		span.ParentSpanID = *log.ParentSpanId
		parent := t.span(span.ParentSpanID)
		parent.Children = append(parent.Children, span)
	}

	// Only the service that the app called knows them.
	if log.User != nil {
		t.user = *log.User
	}
	if log.SessionId != nil {
		t.session = *log.SessionId
	}

	if log.Phase != nil {
		switch *log.Phase {
		case "REQUEST":
			span.Request = &log
		case "RESPONSE":
			span.Response = &log
			// The older services log the request on its own. That one stays.
			if span.Request == nil && log.Path != nil {
				span.Request = requestOf(log)
			}
		}
	}
}

// requestOf takes the part about the request out of the log that also has the answer.
func requestOf(log models.Log) *models.Log {
	phase := "REQUEST"
	log.Phase = &phase
	log.StatusCode, log.ResponseBodyCompressed, log.ResponseBodySize = nil, nil, nil
	return &log
}

// buildTraces puts the logs of one request together, as a tree of the services that called each other. Newest first.
func buildTraces(logs []models.Log) []*models.Trace {
	var traces []*trace
	byID := map[string]*trace{}
	for _, log := range logs {
		if byID[log.TraceId] == nil {
			byID[log.TraceId] = &trace{id: log.TraceId}
			traces = append(traces, byID[log.TraceId])
		}
		byID[log.TraceId].add(log)
	}

	result := make([]*models.Trace, 0, len(traces))
	for _, trace := range traces {
		var roots []*models.SpanNode
		for _, span := range trace.spans {
			if span.ParentSpanID == "" {
				roots = append(roots, span)
			}
		}
		result = append(result, &models.Trace{TraceID: trace.id, Roots: roots, User: trace.user, SessionID: trace.session})
	}

	slices.SortStableFunc(result, func(a, b *models.Trace) int {
		return startTime(b).Compare(startTime(a))
	})
	return result
}

func startTime(trace *models.Trace) time.Time {
	if len(trace.Roots) == 0 || trace.Roots[0].Request == nil {
		return time.Time{}
	}
	start, _ := time.Parse(time.RFC3339, trace.Roots[0].Request.DateTime)
	return start
}

// searchTraces returns all logs of the requests of which at least one log matches.
func searchTraces(logs []models.Log, query string) []models.Log {
	query = strings.ToLower(strings.TrimSpace(query))

	found := map[string]bool{}
	for _, log := range logs {
		if matches(log, query) {
			found[log.TraceId] = true
		}
	}
	return slices.DeleteFunc(logs, func(log models.Log) bool { return !found[log.TraceId] })
}

func matches(log models.Log, query string) bool {
	values := []string{log.Text, log.Service, log.TraceId, log.DateTime}
	for _, value := range []*string{log.Path, log.SpanId, log.ParentSpanId, (*string)(log.HttpMethod), log.Phase, log.User, log.SessionId} {
		if value != nil {
			values = append(values, *value)
		}
	}
	if log.Error != nil {
		values = append(values, strconv.FormatBool(*log.Error))
	}

	return slices.ContainsFunc(values, func(value string) bool {
		return strings.Contains(strings.ToLower(value), query)
	})
}
