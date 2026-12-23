package handlers

import (
	"context"
	"net/http"
	"shopping-list/api-gateway/response"
	"shopping-list/shared/contracts"

	"github.com/labstack/echo/v4"
)

type SuggestionsService interface {
	RecordProduct(ctx context.Context, request *contracts.RecordAddedProductRequest) (*contracts.RecordAddedProductResponse, error)
	GetSuggestions(ctx context.Context, user string, date string) (*contracts.GetSuggestionsResponse, error)
}

type SuggestionsHandler struct {
	SuggestionsService SuggestionsService
}

func NewSuggestionsHandler(ss SuggestionsService) *SuggestionsHandler {
	return &SuggestionsHandler{SuggestionsService: ss}
}

func (sh *SuggestionsHandler) RecordProduct(c echo.Context) error {
	var request contracts.RecordAddedProductRequest
	if err := c.Bind(&request); err != nil {
		return response.Error(c, http.StatusBadRequest, response.InvalidBodyResponse)
	}

	missingFields := response.GetMissingRequestFields(request)
	if len(missingFields) > 0 {
		return response.Missing(c, response.SourceBody, missingFields...)
	}

	result, err := sh.SuggestionsService.RecordProduct(c.Request().Context(), &request)
	if err != nil {
		return response.Error(c, http.StatusInternalServerError, err.Error())
	}

	return response.Success(c, http.StatusOK, result)
}

func (sh *SuggestionsHandler) GetSuggestions(c echo.Context) error {
	missingPathParams := response.GetMissingPathParams(c, "user")
	if len(missingPathParams) > 0 {
		return response.Missing(c, response.SourceParam, missingPathParams...)
	}

	missingQueryParams := response.GetMissingQueryParams(c, "date")
	if len(missingQueryParams) > 0 {
		return response.Missing(c, response.SourceQuery, missingQueryParams...)
	}

	result, err := sh.SuggestionsService.GetSuggestions(c.Request().Context(), c.Param("user"), c.QueryParam("date"))
	if err != nil {
		return response.Error(c, http.StatusInternalServerError, err.Error())
	}

	return response.Success(c, http.StatusOK, result)
}
