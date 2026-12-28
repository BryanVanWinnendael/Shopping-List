package server

import (
	"crypto/subtle"
	"errors"
	"shopping-list/shared/apierror"
	"strings"

	"github.com/labstack/echo/v4"
)

// Token only lets requests through that carry the token.
func Token(token string) echo.MiddlewareFunc {
	return func(next echo.HandlerFunc) echo.HandlerFunc {
		return func(c echo.Context) error {
			header := c.Request().Header.Get(echo.HeaderAuthorization)
			if header == "" {
				return apierror.Unauthorized("Missing Authorization header")
			}
			if token == "" {
				return errors.New("Server misconfiguration: API_TOKEN missing")
			}
			if !same(strings.TrimSpace(strings.TrimPrefix(header, "Bearer ")), token) {
				return apierror.Unauthorized("Invalid token")
			}
			return next(c)
		}
	}
}

// Login makes the browser ask for a name and a password. Without a password nobody gets in.
func Login(user, password string) echo.MiddlewareFunc {
	return func(next echo.HandlerFunc) echo.HandlerFunc {
		return func(c echo.Context) error {
			if password == "" {
				return errors.New("Server misconfiguration: the password is missing")
			}
			givenUser, givenPassword, _ := c.Request().BasicAuth()
			if !same(givenUser, user) || !same(givenPassword, password) {
				c.Response().Header().Set(echo.HeaderWWWAuthenticate, `Basic realm="admin"`)
				return apierror.Unauthorized("Wrong name or password")
			}
			return next(c)
		}
	}
}

// same always takes as long, so the time doesn't give away how much was right.
func same(given, expected string) bool {
	return subtle.ConstantTimeCompare([]byte(given), []byte(expected)) == 1
}
