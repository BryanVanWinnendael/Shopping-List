// Package apierror holds the errors that the services answer with.
//
// Return one of these to answer with its status and code. Any other error is a failure of the service: 500, internal.
package apierror

import (
	"errors"
	"net"
	"net/http"
	"shopping-list/shared/contracts"
	"shopping-list/shared/models"

	"github.com/labstack/echo/v4"
)

type Error struct {
	Status int
	Answer contracts.ErrorResponse
}

func (e *Error) Error() string {
	return e.Answer.Error
}

func newError(status int, code models.ErrorCode, message string, fields ...string) *Error {
	return &Error{Status: status, Answer: contracts.ErrorResponse{Error: message, Code: code, Fields: fields}}
}

// BadRequest is for a request that can't be handled. The fields are what is missing or wrong.
func BadRequest(message string, fields ...string) error {
	return newError(http.StatusBadRequest, models.ErrorInvalidRequest, message, fields...)
}

func InvalidImage(message string) error {
	return newError(http.StatusUnsupportedMediaType, models.ErrorInvalidImage, message)
}

func Unauthorized(message string) error {
	return newError(http.StatusUnauthorized, models.ErrorUnauthorized, message)
}

func NotFound(message string) error {
	return newError(http.StatusNotFound, models.ErrorNotFound, message)
}

func Unavailable(message string) error {
	return newError(http.StatusServiceUnavailable, models.ErrorUnavailable, message)
}

func RateLimited(message string) error {
	return newError(http.StatusTooManyRequests, models.ErrorRateLimited, message)
}

func WebsiteUnavailable(message string) error {
	return newError(http.StatusServiceUnavailable, models.ErrorWebsiteUnavailable, message)
}

// NoAnswer is for another service that didn't answer: it is down, or takes too long.
func NoAnswer(err error) error {
	message := "request failed: " + err.Error()

	var connection net.Error
	if errors.As(err, &connection) && connection.Timeout() {
		return newError(http.StatusGatewayTimeout, models.ErrorTimeout, message)
	}
	return Unavailable(message)
}

// From returns what to answer for any error.
func From(err error) *Error {
	var known *Error
	if errors.As(err, &known) {
		return known
	}

	// Echo has its own errors, like for a path that doesn't exist.
	var fromEcho *echo.HTTPError
	if errors.As(err, &fromEcho) {
		message, ok := fromEcho.Message.(string)
		if !ok {
			message = http.StatusText(fromEcho.Code)
		}
		return newError(fromEcho.Code, codeOf(fromEcho.Code), message)
	}

	return newError(http.StatusInternalServerError, models.ErrorInternal, err.Error())
}

func codeOf(status int) models.ErrorCode {
	switch {
	case status == http.StatusUnauthorized:
		return models.ErrorUnauthorized
	case status == http.StatusNotFound:
		return models.ErrorNotFound
	case status == http.StatusRequestEntityTooLarge:
		return models.ErrorTooLarge
	case status >= http.StatusInternalServerError:
		return models.ErrorInternal
	default:
		return models.ErrorInvalidRequest
	}
}
