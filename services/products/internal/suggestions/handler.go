// Package suggestions learns what each user usually adds, and suggests it at the right time.
package suggestions

import (
	"shopping-list/shared/contracts"
	"shopping-list/shared/server"

	"github.com/labstack/echo/v4"
)

type handler struct {
	history *History
}

// Register adds the endpoints for the suggestions.
func Register(routes *echo.Group, history *History) {
	h := handler{history}
	routes.POST("", h.record)
	routes.GET("/users/:user", h.suggest)
}

func (h handler) record(c echo.Context) error {
	request, err := server.Body[contracts.RecordAddedProductRequest](c)
	if err != nil {
		return err
	}
	return server.Reply(c, contracts.RecordAddedProductResponse{Message: "product recorded"}, h.history.Record(request))
}

func (h handler) suggest(c echo.Context) error {
	suggestions, err := h.history.Suggest(server.Param(c, "user"), c.QueryParam("date"))
	return server.Reply(c, suggestions, err)
}
