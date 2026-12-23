package handlers

import (
	"context"
	"net/http"
	"shopping-list/api-gateway/response"
	"shopping-list/shared/contracts"
	"strings"

	"github.com/labstack/echo/v4"
)

type CategoriesService interface {
	TrainModel(ctx context.Context) (*contracts.TrainModelResponse, error)
	GetCategory(ctx context.Context, product string) (*contracts.GetCategoryResponse, error)
	CreateCategory(ctx context.Context, request *contracts.CreateCategoryRequest) (*contracts.CreateCategoryResponse, error)
}

func NewCategoriesHandler(cs CategoriesService) *CategoriesHandler {
	return &CategoriesHandler{CategoriesService: cs}
}

type CategoriesHandler struct {
	CategoriesService CategoriesService
}

func (ch *CategoriesHandler) TrainModel(c echo.Context) error {
	result, err := ch.CategoriesService.TrainModel(c.Request().Context())
	if err != nil {
		return response.Error(c, http.StatusInternalServerError, err.Error())
	}

	return response.Success(c, http.StatusOK, result)
}

func (ch *CategoriesHandler) GetCategory(c echo.Context) error {
	product := strings.TrimSpace(c.QueryParam("product"))

	missingQueryParams := response.GetMissingQueryParams(c, "product")
	if len(missingQueryParams) > 0 {
		return response.Missing(c, response.SourceQuery, missingQueryParams...)
	}

	result, err := ch.CategoriesService.GetCategory(
		c.Request().Context(),
		product,
	)
	if err != nil {
		return response.Error(c, http.StatusInternalServerError, err.Error())
	}

	return response.Success(c, http.StatusOK, result)
}

func (ch *CategoriesHandler) CreateCategory(c echo.Context) error {
	var request contracts.CreateCategoryRequest
	if err := c.Bind(&request); err != nil {
		return response.Error(c, http.StatusBadRequest, response.InvalidBodyResponse)
	}

	missingRequestFields := response.GetMissingRequestFields(request)
	if len(missingRequestFields) > 0 {
		return response.Missing(c, response.SourceBody, missingRequestFields...)
	}

	result, err := ch.CategoriesService.CreateCategory(
		c.Request().Context(),
		&request,
	)
	if err != nil {
		return response.Error(c, http.StatusInternalServerError, err.Error())
	}

	return response.Success(c, http.StatusOK, result)
}
