// Package backup lets the API gateway download the data of a service.
package backup

import (
	"archive/zip"
	"fmt"
	"os"

	"github.com/labstack/echo/v4"
)

// Handler answers with a zip of everything in the folder.
func Handler(folder, name string) echo.HandlerFunc {
	return func(c echo.Context) error {
		header := c.Response().Header()
		header.Set(echo.HeaderContentType, "application/zip")
		header.Set(echo.HeaderContentDisposition, fmt.Sprintf(`attachment; filename="%s.zip"`, name))

		archive := zip.NewWriter(c.Response())
		if err := archive.AddFS(os.DirFS(folder)); err != nil {
			return err
		}
		return archive.Close()
	}
}
