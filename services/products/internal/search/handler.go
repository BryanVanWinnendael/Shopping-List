// Package search finds products of the store.
package search

import (
	"shopping-list/shared/apierror"
	"shopping-list/shared/contracts"
	"shopping-list/shared/models"
	"shopping-list/shared/paging"
	"shopping-list/shared/server"
	"strings"

	"github.com/labstack/echo/v4"
)

const (
	pageSize = 50
	// dateUpdated is when products.csv was made.
	dateUpdated = "05/04/2026"
)

type handler struct {
	catalog *Catalog
}

// Register adds the endpoints to search the products.
func Register(routes *echo.Group, catalog *Catalog) {
	h := handler{catalog}
	routes.GET("", h.search)
	routes.GET("/fuzzy", h.fuzzySearch)
}

// search finds products that contain the exact text.
func (h handler) search(c echo.Context) error {
	query := strings.ToLower(strings.TrimSpace(c.QueryParam("query")))
	var categories []string
	for _, category := range c.QueryParams()["category"] {
		categories = append(categories, cleanCategory(category))
	}

	products, err := h.catalog.Search(query, categories)
	return server.Reply(c, answer(c, products, query, strings.Join(categories, ",")), err)
}

// fuzzySearch finds products with some of the words, also when one is plural and the other is not.
func (h handler) fuzzySearch(c echo.Context) error {
	query := strings.TrimSpace(c.QueryParam("query"))
	if query == "" {
		return apierror.BadRequest("missing query parameter ?query=")
	}
	query = cleanQuery(query)
	category := cleanCategory(c.QueryParam("category"))

	products, err := h.catalog.FuzzySearch(query, category)
	return server.Reply(c, answer(c, products, query, category), err)
}

// cleanCategory returns the category as the store names it. The store has its fish with the meat.
func cleanCategory(category string) string {
	category = strings.ToLower(strings.TrimSpace(category))
	if category == string(models.CategoryFish) {
		return string(models.CategoryMeat)
	}
	return category
}

func answer(c echo.Context, products []models.Product, query, category string) contracts.ProductsSearchResponse {
	page := server.Page(c)
	shown, pages := paging.Page(products, page, pageSize)
	return contracts.ProductsSearchResponse{
		Products:    shown,
		DateUpdated: dateUpdated,
		Total:       len(products),
		Page:        page,
		PageSize:    pageSize,
		TotalPages:  pages,
		Product:     query,
		Category:    models.Category(category),
	}
}
