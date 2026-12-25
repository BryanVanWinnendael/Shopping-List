// Package recipes keeps the recipes of the users.
package recipes

import (
	"shopping-list/shared/contracts"
	"shopping-list/shared/models"
	"shopping-list/shared/optional"
	"shopping-list/shared/paging"
	"shopping-list/shared/server"
	"strconv"
	"strings"

	"github.com/labstack/echo/v4"
)

const pageSize = 50

type handler struct {
	store *Store
}

// Register adds the endpoints for the recipes.
func Register(routes *echo.Group, store *Store) {
	h := handler{store}
	routes.POST("", h.create)
	routes.GET("", h.list)
	routes.GET("/search", h.list)
	routes.GET("/countries", h.countries)
	routes.GET("/users/:user", h.listOfUser)
	routes.GET("/:id", h.get)
	routes.PUT("/:id", h.update)
	routes.DELETE("/:id", h.delete)
}

func (h handler) create(c echo.Context) error {
	request, err := server.Body[contracts.CreateRecipeRequest](c)
	if err != nil {
		return err
	}
	recipe, err := h.store.Create(request)
	return server.Reply(c, recipe, err)
}

func (h handler) list(c echo.Context) error {
	recipes, err := h.store.Visible(strings.TrimSpace(c.QueryParam("user")), readFilter(c))
	page := server.Page(c)
	shown, pages := paging.Page(recipes, page, pageSize)
	return server.Reply(c, contracts.RecipesResponse{
		Total:      len(recipes),
		Page:       page,
		PageSize:   pageSize,
		TotalPages: pages,
		HasNext:    page < pages,
		Recipes:    shown,
	}, err)
}

func (h handler) listOfUser(c echo.Context) error {
	recipes, err := h.store.OfUser(server.Param(c, "user"))
	return server.Reply(c, recipes, err)
}

func (h handler) countries(c echo.Context) error {
	countries, err := h.store.Countries()
	return server.Reply(c, countries, err)
}

func (h handler) get(c echo.Context) error {
	recipe, err := h.store.Get(server.Param(c, "id"))
	return server.Reply(c, recipe, err)
}

func (h handler) update(c echo.Context) error {
	request, err := server.Body[contracts.UpdateRecipeRequest](c)
	if err != nil {
		return err
	}
	recipe, err := h.store.Update(server.Param(c, "id"), request)
	return server.Reply(c, recipe, err)
}

func (h handler) delete(c echo.Context) error {
	id := server.Param(c, "id")
	return server.Reply(c, contracts.DeleteRecipeResponse{Id: id, Message: "recipe deleted"}, h.store.Delete(id))
}

func readFilter(c echo.Context) models.RecipeFilter {
	country, mealType := c.QueryParam("country"), models.MealType(c.QueryParam("mealType"))
	return models.RecipeFilter{
		Query:    strings.TrimSpace(c.QueryParam("query")),
		Country:  optional.Text(&country),
		MealType: optional.Text(&mealType),
		Public:   readParam(c, "public", strconv.ParseBool),
		Time:     readParam(c, "time", strconv.Atoi),
		IsSaved:  readParam(c, "isSaved", strconv.ParseBool),
	}
}

// readParam returns nil when the value is missing or not valid, so it is not filtered on.
func readParam[T any](c echo.Context, name string, parse func(string) (T, error)) *T {
	value, err := parse(strings.TrimSpace(c.QueryParam(name)))
	if err != nil {
		return nil
	}
	return &value
}
