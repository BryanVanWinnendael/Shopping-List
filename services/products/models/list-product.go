package models

import "shopping-list/shared/models"

// ListProduct is a product on the shopping list, as saved in Firebase
type ListProduct struct {
	Name     string          `json:"name"`
	Type     string          `json:"type"`
	User     string          `json:"user"`
	Date     int64           `json:"date"`
	Id       string          `json:"id"`
	Category models.Category `json:"category"`
}
