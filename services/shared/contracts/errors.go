package contracts

import "shopping-list/shared/models"

// ErrorResponse is the answer to every request that fails.
type ErrorResponse struct {
	Error string           `json:"error"`
	Code  models.ErrorCode `json:"code"`
	// The fields that are missing or wrong.
	Fields []string `json:"fields,omitempty"`
}
