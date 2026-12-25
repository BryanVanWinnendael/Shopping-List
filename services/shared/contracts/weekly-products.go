package contracts

import "shopping-list/shared/models"

type CreateWeeklyProductRequest struct {
	Category models.Category `json:"category" validate:"required"`
	User     string          `json:"user" validate:"required"`
	Product  string          `json:"product" validate:"required"`
}
type CreateWeeklyProductResponse models.WeeklyProduct

type UpdateWeeklyProductCategoryRequest struct {
	Category models.Category `json:"category" validate:"required"`
}

type UpdateWeeklyProductCategoryResponse models.WeeklyProduct

type GetAllWeeklyProductsResponse []models.WeeklyProduct

type GetWeeklyProductsByUserResponse []models.WeeklyProduct

type DeleteWeeklyProductResponse struct {
	Id      string `json:"id"`
	Message string `json:"message,omitempty"`
}
