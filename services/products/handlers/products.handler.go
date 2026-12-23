package handlers

import (
	"net/http"
	"shopping-list/shared/contracts"
	"shopping-list/shared/models"
	"strconv"
	"strings"

	"github.com/labstack/echo/v4"
)

type ProductsService interface {
	SearchProducts(query string, categories []models.Category, page int) (*contracts.ProductsSearchResponse, error)
	FuzzySearchProducts(query string, category models.Category, page int) (*contracts.ProductsSearchResponse, error)
}

type ProductsHandler struct {
	ProductsService ProductsService
}

func NewProductsHandler(ps ProductsService) *ProductsHandler {
	return &ProductsHandler{ProductsService: ps}
}

func (ph *ProductsHandler) SearchProducts(c echo.Context) error {
	query := strings.TrimSpace(c.QueryParam("query"))

	page, err := strconv.Atoi(c.QueryParam("page"))
	if err != nil || page < 1 {
		page = 1
	}

	categoryParams := c.QueryParams()["category"]
	categories := make([]models.Category, 0, len(categoryParams))
	for _, category := range categoryParams {
		category = strings.ToLower(strings.TrimSpace(category))
		if category == "fish" {
			category = "meat"
		}
		categories = append(categories, models.Category(category))
	}

	results, err := ph.ProductsService.SearchProducts(query, categories, page)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{
			"error": err.Error(),
		})
	}

	return c.JSON(http.StatusOK, results)
}

func (ph *ProductsHandler) FuzzySearchProducts(c echo.Context) error {
	query := strings.TrimSpace(c.QueryParam("query"))
	if query == "" {
		return c.JSON(http.StatusBadRequest, map[string]string{
			"error": "missing query parameter ?query=",
		})
	}

	page, err := strconv.Atoi(c.QueryParam("page"))
	if err != nil || page < 1 {
		page = 1
	}

	category := strings.ToLower(strings.TrimSpace(c.QueryParam("category")))
	if category == "fish" {
		category = "meat"
	}
	categoryType := models.Category(category)

	results, err := ph.ProductsService.FuzzySearchProducts(query, categoryType, page)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{
			"error": err.Error(),
		})
	}

	return c.JSON(http.StatusOK, results)
}
