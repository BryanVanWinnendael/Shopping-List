package apierror_test

import (
	"errors"
	"fmt"
	"shopping-list/shared/apierror"
	"shopping-list/shared/models"
	"testing"

	"github.com/labstack/echo/v4"
	"github.com/stretchr/testify/assert"
)

func TestFrom(t *testing.T) {
	for name, tc := range map[string]struct {
		err    error
		status int
		code   models.ErrorCode
		text   string
	}{
		"Given one of ours":            {apierror.Unauthorized("no"), 401, models.ErrorUnauthorized, "no"},
		"Given one of ours, wrapped":   {fmt.Errorf("saving: %w", apierror.NotFound("gone")), 404, models.ErrorNotFound, "gone"},
		"Given any other error":        {errors.New("oops"), 500, models.ErrorInternal, "oops"},
		"Given one of Echo":            {echo.ErrNotFound, 404, models.ErrorNotFound, "Not Found"},
		"Given one of Echo, too large": {echo.ErrStatusRequestEntityTooLarge, 413, models.ErrorTooLarge, "Request Entity Too Large"},
		"Given one of Echo, no login":  {echo.ErrUnauthorized, 401, models.ErrorUnauthorized, "Unauthorized"},
		"Given one of Echo, it failed": {echo.ErrBadGateway, 502, models.ErrorInternal, "Bad Gateway"},
		"Given one of Echo, no text":   {echo.NewHTTPError(400, 1), 400, models.ErrorInvalidRequest, "Bad Request"},
	} {
		t.Run(name, func(t *testing.T) {
			err := apierror.From(tc.err)
			assert.Equal(t, tc.status, err.Status)
			assert.Equal(t, tc.code, err.Answer.Code)
			assert.EqualError(t, err, tc.text)
		})
	}
}
