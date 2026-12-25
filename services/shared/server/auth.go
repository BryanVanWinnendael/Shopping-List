package server

import (
	"crypto/subtle"
	"net/http"
	"strings"

	"github.com/labstack/echo/v4"
)

// Token only lets requests through that carry the token.
func Token(token string) echo.MiddlewareFunc {
	return func(next echo.HandlerFunc) echo.HandlerFunc {
		return func(c echo.Context) error {
			header := c.Request().Header.Get(echo.HeaderAuthorization)
			if header == "" {
				return &Error{Status: http.StatusUnauthorized, Message: "Missing Authorization header"}
			}
			if token == "" {
				return &Error{Status: http.StatusInternalServerError, Message: "Server misconfiguration: API_TOKEN missing"}
			}
			if !same(strings.TrimSpace(strings.TrimPrefix(header, "Bearer ")), token) {
				return &Error{Status: http.StatusUnauthorized, Message: "Invalid token"}
			}
			return next(c)
		}
	}
}

// Login makes the browser ask for a name and a password.
func Login(user, password string) echo.MiddlewareFunc {
	return func(next echo.HandlerFunc) echo.HandlerFunc {
		return func(c echo.Context) error {
			givenUser, givenPassword, _ := c.Request().BasicAuth()
			if !same(givenUser, user) || !same(givenPassword, password) {
				c.Response().Header().Set(echo.HeaderWWWAuthenticate, `Basic realm="admin"`)
				return echo.ErrUnauthorized
			}
			return next(c)
		}
	}
}

// same always takes as long, so the time doesn't give away how much was right.
func same(given, expected string) bool {
	return subtle.ConstantTimeCompare([]byte(given), []byte(expected)) == 1
}
