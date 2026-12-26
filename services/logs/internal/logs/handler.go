// Package logs keeps the logs of all services and shows them per request.
package logs

import (
	"shopping-list/shared/apierror"
	"shopping-list/shared/contracts"
	"shopping-list/shared/models"
	"shopping-list/shared/optional"
	"shopping-list/shared/paging"
	"shopping-list/shared/server"
	"strings"

	"github.com/labstack/echo/v4"
)

const pageSize = 50

type handler struct {
	store *Store
}

// Register adds the endpoints for the logs.
func Register(routes *echo.Group, store *Store) {
	h := handler{store}
	routes.GET("", h.list)
	routes.GET("/search", h.search)
	routes.POST("", h.create)
	routes.DELETE("", h.clear)
}

func (h handler) list(c echo.Context) error {
	logs, err := h.store.All()
	return server.Reply(c, answer(buildTraces(logs), server.Page(c)), err)
}

func (h handler) search(c echo.Context) error {
	logs, err := h.store.All()
	found := searchTraces(logs, c.QueryParam("query"))
	return server.Reply(c, answer(buildTraces(found), server.Page(c)), err)
}

func (h handler) create(c echo.Context) error {
	request, err := server.Body[contracts.CreateLogRequest](c)
	if err != nil {
		return err
	}
	if strings.TrimSpace(request.Text) == "" {
		return apierror.BadRequest("text is required")
	}

	log := models.Log{
		Text:                   request.Text,
		Service:                request.Service,
		TraceId:                request.TraceId,
		DateTime:               request.DateTime,
		Phase:                  optional.Text(request.Phase),
		DurationMs:             optional.NonZero(request.DurationMs),
		StatusCode:             optional.NonZero(request.StatusCode),
		SpanId:                 optional.Text(request.SpanId),
		ParentSpanId:           optional.Text(request.ParentSpanId),
		RequestBodyCompressed:  compress(request.RequestBody),
		RequestBodySize:        optional.NonZero(request.RequestBodySize),
		ResponseBodyCompressed: compress(request.ResponseBody),
		ResponseBodySize:       optional.NonZero(request.ResponseBodySize),
		Path:                   optional.Text(request.Path),
		HttpMethod:             optional.Text((*models.Action)(request.HttpMethod)),
		Error:                  request.Error,
		User:                   optional.Text(request.User),
		SessionId:              optional.Text(request.SessionId),
	}

	return server.Reply(c, contracts.CreateLogResponse{
		DateTime:   log.DateTime,
		Text:       log.Text,
		Service:    log.Service,
		TraceId:    log.TraceId,
		HttpMethod: log.HttpMethod,
		Error:      log.Error,
	}, h.store.Add(log))
}

func (h handler) clear(c echo.Context) error {
	return server.Reply(c, contracts.DeleteLogResponse{Message: "logs deleted successfully"}, h.store.Clear())
}

func answer(traces []*models.Trace, page int) contracts.LogsResponse {
	shown, pages := paging.Page(traces, page, pageSize)
	response := contracts.LogsResponse{
		Page:        page,
		PageSize:    pageSize,
		TotalTraces: len(traces),
		HasNext:     page < pages,
		Traces:      shown,
	}
	if len(shown) > 0 {
		response.PageSize = len(shown)
	}
	return response
}
