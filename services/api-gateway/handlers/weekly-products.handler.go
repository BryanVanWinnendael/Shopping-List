package handlers

import (
	"context"
	"net/http"
	"shopping-list/api-gateway/response"
	"shopping-list/shared/contracts"

	"github.com/labstack/echo/v4"
)

type WeeklyProductsService interface {
	CreateWeeklyProduct(ctx context.Context, request *contracts.CreateWeeklyProductRequest) (*contracts.CreateWeeklyProductResponse, error)
	GetAllWeeklyProducts(ctx context.Context) (*contracts.GetAllWeeklyProductsResponse, error)
	DeleteWeeklyProduct(ctx context.Context, id string) (*contracts.DeleteWeeklyProductResponse, error)
	GetWeeklyProductsByUser(ctx context.Context, user string) (*contracts.GetWeeklyProductsByUserResponse, error)
	UpdateWeeklyProductCategory(ctx context.Context, id string, request *contracts.UpdateWeeklyProductCategoryRequest) (*contracts.UpdateWeeklyProductCategoryResponse, error)
}

type WeeklyProductsHandler struct {
	WeeklyProductsService WeeklyProductsService
}

func NewWeeklyProductsHandler(ws WeeklyProductsService) *WeeklyProductsHandler {
	return &WeeklyProductsHandler{WeeklyProductsService: ws}
}

func (wh *WeeklyProductsHandler) CreateWeeklyProduct(c echo.Context) error {
	var request contracts.CreateWeeklyProductRequest
	if err := c.Bind(&request); err != nil {
		return response.Error(c, http.StatusBadRequest, response.InvalidBodyResponse)
	}

	missingFields := response.GetMissingRequestFields(request)
	if len(missingFields) > 0 {
		return response.Missing(c, response.SourceBody, missingFields...)
	}

	result, err := wh.WeeklyProductsService.CreateWeeklyProduct(c.Request().Context(), &request)
	if err != nil {
		return response.Error(c, http.StatusInternalServerError, err.Error())
	}

	return response.Success(c, http.StatusOK, result)
}

func (wh *WeeklyProductsHandler) GetAllWeeklyProducts(c echo.Context) error {
	result, err := wh.WeeklyProductsService.GetAllWeeklyProducts(c.Request().Context())
	if err != nil {
		return response.Error(c, http.StatusInternalServerError, err.Error())
	}

	return response.Success(c, http.StatusOK, result)
}

func (wh *WeeklyProductsHandler) DeleteWeeklyProduct(c echo.Context) error {
	id := c.Param("id")

	missingPathParams := response.GetMissingPathParams(c, "id")
	if len(missingPathParams) > 0 {
		return response.Missing(c, response.SourceParam, missingPathParams...)
	}

	result, err := wh.WeeklyProductsService.DeleteWeeklyProduct(c.Request().Context(), id)
	if err != nil {
		return response.Error(c, http.StatusInternalServerError, err.Error())
	}

	return response.Success(c, http.StatusOK, result)
}

func (wh *WeeklyProductsHandler) GetWeeklyProductsByUser(c echo.Context) error {
	user := c.Param("user")

	missingPathParams := response.GetMissingPathParams(c, "user")
	if len(missingPathParams) > 0 {
		return response.Missing(c, response.SourceParam, missingPathParams...)
	}

	result, err := wh.WeeklyProductsService.GetWeeklyProductsByUser(c.Request().Context(), user)
	if err != nil {
		return response.Error(c, http.StatusInternalServerError, err.Error())
	}

	return response.Success(c, http.StatusOK, result)
}

func (wh *WeeklyProductsHandler) UpdateWeeklyProductCategory(c echo.Context) error {
	id := c.Param("id")

	missingPathParams := response.GetMissingPathParams(c, "id")
	if len(missingPathParams) > 0 {
		return response.Missing(c, response.SourceParam, missingPathParams...)
	}

	var request contracts.UpdateWeeklyProductCategoryRequest
	if err := c.Bind(&request); err != nil {
		return response.Error(c, http.StatusBadRequest, response.InvalidBodyResponse)
	}

	missingRequestFields := response.GetMissingRequestFields(request)
	if len(missingRequestFields) > 0 {
		return response.Missing(c, response.SourceBody, missingRequestFields...)
	}

	result, err := wh.WeeklyProductsService.UpdateWeeklyProductCategory(c.Request().Context(), id, &request)
	if err != nil {
		return response.Error(c, http.StatusInternalServerError, err.Error())
	}

	return response.Success(c, http.StatusOK, result)
}
