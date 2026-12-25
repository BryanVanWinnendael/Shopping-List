package server

import (
	"errors"
	"net/http"
	"shopping-list/shared/database"

	"github.com/labstack/echo/v4"
)

// Error is what the caller did wrong. It is answered as JSON.
type Error struct {
	Status  int      `json:"-"`
	Message string   `json:"error"`
	Fields  []string `json:"fields,omitempty"`
}

func (e *Error) Error() string {
	return e.Message
}

// BadRequest is the error for a request that can't be handled. The fields are what is missing.
func BadRequest(message string, fields ...string) error {
	return &Error{Status: http.StatusBadRequest, Message: message, Fields: fields}
}

// answerError answers with the status of the error. Any other error is a failure of the service itself.
func answerError(err error, c echo.Context) {
	// Echo has its own errors, like for a path that doesn't exist.
	var echoError *echo.HTTPError
	if errors.As(err, &echoError) || c.Response().Committed {
		c.Echo().DefaultHTTPErrorHandler(err, c)
		return
	}

	answer := &Error{Status: http.StatusInternalServerError, Message: err.Error()}
	if errors.Is(err, database.ErrNotFound) {
		answer.Status = http.StatusNotFound
	}
	errors.As(err, &answer)

	if err := c.JSON(answer.Status, answer); err != nil {
		c.Logger().Error(err)
	}
}
