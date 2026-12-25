package server

import (
	"fmt"
	"net/http"
	"runtime/debug"
	"shopping-list/shared/apierror"

	"github.com/labstack/echo/v4"
)

// answerError answers every error of every service, always in the same form.
func answerError(err error, c echo.Context) {
	if c.Response().Committed {
		return
	}

	failure := apierror.From(err)
	if c.Request().Method == http.MethodHead {
		err = c.NoContent(failure.Status)
	} else {
		err = c.JSON(failure.Status, failure.Answer)
	}
	if err != nil {
		c.Logger().Error(err)
	}
}

// recoverPanic turns a panic into an error, so the caller still gets an answer.
func recoverPanic(next echo.HandlerFunc) echo.HandlerFunc {
	return func(c echo.Context) (err error) {
		defer func() {
			reason := recover()
			if reason == nil {
				return
			}
			// Used on purpose, to break off the connection.
			if reason == http.ErrAbortHandler {
				panic(reason)
			}
			fmt.Printf("panic: %v\n%s\n", reason, debug.Stack())
			err = fmt.Errorf("panic: %v", reason)
		}()
		return next(c)
	}
}
