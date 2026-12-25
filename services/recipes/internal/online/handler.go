// Package online reads recipes from the website of 15gram.
package online

import (
	"shopping-list/shared/apierror"
	"shopping-list/shared/models"
	"shopping-list/shared/server"
	"strconv"

	"github.com/labstack/echo/v4"
)

type handler struct {
	site *Site
}

// Register adds the endpoints for the online recipes.
func Register(routes *echo.Group, site *Site) {
	h := handler{site}
	routes.GET("", h.browse)
	routes.GET("/search", h.search)
	routes.GET("/details", h.details)
}

// browse counts its pages from 0, search from 1.
func (h handler) browse(c echo.Context) error {
	recipes, err := h.site.Browse(c.Request().Context(), readFilter(c), readPage(c, 0))
	return server.Reply(c, recipes, err)
}

func (h handler) search(c echo.Context) error {
	query, filter := c.QueryParam("query"), readFilter(c)
	if query == "" && !filter.Active() {
		return apierror.BadRequest("query query parameter is required")
	}
	recipes, err := h.site.Search(c.Request().Context(), query, filter, readPage(c, 1))
	return server.Reply(c, recipes, err)
}

func (h handler) details(c echo.Context) error {
	url := c.QueryParam("url")
	if url == "" {
		return apierror.BadRequest("url query parameter is required")
	}
	recipe, err := h.site.Details(c.Request().Context(), url)
	return server.Reply(c, recipe, err)
}

func readPage(c echo.Context, first int) int {
	page, err := strconv.Atoi(c.QueryParam("page"))
	if err != nil {
		return first
	}
	return page
}

// readFilter accepts both kitchen=x and kitchen[]=x, since clients differ in how they send a list.
func readFilter(c echo.Context) models.OnlineRecipeFilter {
	params := c.QueryParams()
	read := func(name string) []string { return append(params[name+"[]"], params[name]...) }
	return models.OnlineRecipeFilter{
		Kitchens: read("kitchen"),
		Courses:  read("course"),
		Dishes:   read("dish"),
		Specials: read("special"),
	}
}
