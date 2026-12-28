// Package server holds what every service needs to answer requests.
package server

import (
	"net/http"
	"net/url"
	"shopping-list/shared/apierror"
	"shopping-list/shared/env"
	"strconv"

	"github.com/labstack/echo/v4"
	"github.com/labstack/echo/v4/middleware"
)

// maxBody is enough for a photo from an older app, which didn't make them smaller.
const maxBody = "20M"

// New returns a server that turns the errors of its handlers into answers.
func New() *echo.Echo {
	e := echo.New()
	e.HTTPErrorHandler = answerError
	e.Pre(health)
	e.Use(recoverPanic, middleware.BodyLimit(maxBody))
	return e
}

// health tells Docker that the service runs. It comes before everything else, so it isn't logged.
func health(next echo.HandlerFunc) echo.HandlerFunc {
	return func(c echo.Context) error {
		if c.Request().URL.Path == "/health" {
			return c.String(http.StatusOK, "ok")
		}
		return next(c)
	}
}

// Run answers requests on PORT until the service stops.
func Run(e *echo.Echo) {
	e.Logger.Fatal(e.Start(":" + env.Get("PORT", "3000")))
}

// Reply answers with the result, unless there is an error.
func Reply(c echo.Context, result any, err error) error {
	if err != nil {
		return err
	}
	return c.JSON(http.StatusOK, result)
}

// Body reads the JSON body of the request.
func Body[T any](c echo.Context) (*T, error) {
	var body T
	if err := c.Bind(&body); err != nil {
		return nil, apierror.BadRequest("Invalid body")
	}
	return &body, nil
}

// Page reads the page from the query. It starts at 1.
func Page(c echo.Context) int {
	page, _ := strconv.Atoi(c.QueryParam("page"))
	return max(page, 1)
}

// Param returns a part of the path. Echo leaves special characters, like the & in a name, escaped.
func Param(c echo.Context, name string) string {
	value := c.Param(name)
	if c.Request().URL.RawPath == "" {
		return value
	}
	if unescaped, err := url.PathUnescape(value); err == nil {
		return unescaped
	}
	return value
}
