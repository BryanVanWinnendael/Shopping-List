package handlers

import (
	"errors"
	"net/http"
	"shopping-list/products/services"
	"shopping-list/shared/contracts"

	"github.com/labstack/echo/v4"
)

type SuggestionsService interface {
	RecordProduct(request *contracts.RecordAddedProductRequest) (*contracts.RecordAddedProductResponse, error)
	GetSuggestions(user string, date string) (*contracts.GetSuggestionsResponse, error)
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
		return c.JSON(http.StatusBadRequest, map[string]string{
			"error": err.Error(),
		})
	}

	result, err := sh.SuggestionsService.RecordProduct(&request)
	if err != nil {
		return suggestionsError(c, err)
	}

	return c.JSON(http.StatusOK, result)
}

func (sh *SuggestionsHandler) GetSuggestions(c echo.Context) error {
	result, err := sh.SuggestionsService.GetSuggestions(c.Param("user"), c.QueryParam("date"))
	if err != nil {
		return suggestionsError(c, err)
	}

	return c.JSON(http.StatusOK, result)
}

func suggestionsError(c echo.Context, err error) error {
	status := http.StatusInternalServerError
	if errors.Is(err, services.ErrInvalidDate) || errors.Is(err, services.ErrInvalidProduct) {
		status = http.StatusBadRequest
	}

	return c.JSON(status, map[string]string{
		"error": err.Error(),
	})
}
