package handlers

import (
	"net/http"
	"shopping-list/shared/contracts"

	"github.com/labstack/echo/v4"
)

type WeeklyProductsService interface {
	CreateWeeklyProduct(request *contracts.CreateWeeklyProductRequest) (*contracts.CreateWeeklyProductResponse, error)
	GetAllWeeklyProducts() (*contracts.GetAllWeeklyProductsResponse, error)
	UpdateWeeklyProductCategory(id string, request *contracts.UpdateWeeklyProductCategoryRequest) (*contracts.UpdateWeeklyProductCategoryResponse, error)
	DeleteWeeklyProduct(id string) (*contracts.DeleteWeeklyProductResponse, error)
	GetWeeklyProductsByUser(user string) (*contracts.GetWeeklyProductsByUserResponse, error)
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
		return c.JSON(http.StatusBadRequest, map[string]string{
			"error": err.Error(),
		})
	}

	result, err := wh.WeeklyProductsService.CreateWeeklyProduct(&request)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{
			"error": err.Error(),
		})
	}

	return c.JSON(http.StatusOK, result)
}

func (wh *WeeklyProductsHandler) GetAllWeeklyProducts(c echo.Context) error {
	Products, err := wh.WeeklyProductsService.GetAllWeeklyProducts()
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{
			"error": err.Error(),
		})
	}

	return c.JSON(http.StatusOK, Products)
}

func (wh *WeeklyProductsHandler) UpdateWeeklyProductCategory(c echo.Context) error {
	idParam := c.Param("id")

	var request contracts.UpdateWeeklyProductCategoryRequest
	if err := c.Bind(&request); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{
			"error": err.Error(),
		})
	}

	if request.Category == "" {
		return c.JSON(http.StatusBadRequest, map[string]string{
			"error": "category cannot be empty",
		})
	}

	result, err := wh.WeeklyProductsService.UpdateWeeklyProductCategory(idParam, &request)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{
			"error": err.Error(),
		})
	}
	return c.JSON(http.StatusOK, result)
}

func (wh *WeeklyProductsHandler) DeleteWeeklyProduct(c echo.Context) error {
	idParam := c.Param("id")

	result, err := wh.WeeklyProductsService.DeleteWeeklyProduct(idParam)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{
			"error": err.Error(),
		})
	}

	return c.JSON(http.StatusOK, result)
}

func (wh *WeeklyProductsHandler) GetWeeklyProductsByUser(c echo.Context) error {
	user := c.Param("user")

	result, err := wh.WeeklyProductsService.GetWeeklyProductsByUser(user)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{
			"error": err.Error(),
		})
	}

	return c.JSON(http.StatusOK, result)
}
