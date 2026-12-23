package handlers

import (
	"context"
	"net/http"
	"shopping-list/api-gateway/response"
	"shopping-list/shared/contracts"
	"strings"

	"github.com/labstack/echo/v4"
)

type ProductsService interface {
	SearchProducts(ctx context.Context, query string, categories []string, page string) (*contracts.ProductsSearchResponse, error)
	FuzzySearchProducts(ctx context.Context, query string, category string, page string) (*contracts.ProductsSearchResponse, error)
	GetBackup(ctx context.Context) (*http.Response, error)
}

func NewProductsHandler(ls ProductsService) *ProductsHandler {
	return &ProductsHandler{ProductsService: ls}
}

type ProductsHandler struct {
	ProductsService ProductsService
}

func (ph *ProductsHandler) SearchProducts(c echo.Context) error {
	query := strings.TrimSpace(c.QueryParam("query"))
	categories := c.QueryParams()["category"]
	page := strings.TrimSpace(c.QueryParam("page"))

	result, err := ph.ProductsService.SearchProducts(c.Request().Context(), query, categories, page)
	if err != nil {
		return response.Error(c, http.StatusInternalServerError, err.Error())
	}

	return response.Success(c, http.StatusOK, result)
}

func (ph *ProductsHandler) FuzzySearchProducts(c echo.Context) error {
	query := strings.TrimSpace(c.QueryParam("query"))
	category := strings.TrimSpace(c.QueryParam("category"))
	page := strings.TrimSpace(c.QueryParam("page"))

	missingQueryParams := response.GetMissingQueryParams(c, "query")
	if len(missingQueryParams) > 0 {
		return response.Missing(c, response.SourceQuery, missingQueryParams...)
	}

	result, err := ph.ProductsService.FuzzySearchProducts(c.Request().Context(), query, category, page)
	if err != nil {
		return response.Error(c, http.StatusInternalServerError, err.Error())
	}

	return response.Success(c, http.StatusOK, result)
}
