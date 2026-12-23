package contracts

import "shopping-list/shared/models"

type RecordAddedProductRequest struct {
	User    string `json:"user" validate:"required"`
	Product string `json:"product" validate:"required"`
	// The day on the user's phone, as YYYY-MM-DD.
	Date string `json:"date" validate:"required"`
}

type RecordAddedProductResponse struct {
	Message string `json:"message"`
}

type GetSuggestionsResponse []models.Suggestion
