package gateway

import (
	"archive/zip"
	"fmt"
	"io"
	"shopping-list/shared/httpclient"
	"shopping-list/shared/server"
	"time"

	"github.com/labstack/echo/v4"
)

// Backups answers with one zip that holds the backup of each service.
func Backups(client *httpclient.Client, services Services) echo.HandlerFunc {
	backups := []struct{ name, url string }{
		{"logs.zip", services.Logs + "/backup"},
		{"notifications.zip", services.Notifications + "/backup"},
		{"products.zip", services.Products + "/backup"},
		{"recipes.zip", services.Recipes + "/recipes/backup"},
		{"storage.zip", services.Storage + "/recipes/backup"},
	}

	return func(c echo.Context) error {
		// Ask for all of them first. Once the zip has started, an error can't be shown anymore.
		downloads := make([]io.Reader, len(backups))
		for i, backup := range backups {
			download, err := client.Download(c.Request().Context(), backup.url)
			if err != nil {
				return server.BadRequest(err.Error())
			}
			defer download.Close()
			downloads[i] = download
		}

		header := c.Response().Header()
		header.Set(echo.HeaderContentType, "application/zip")
		header.Set(echo.HeaderContentDisposition,
			fmt.Sprintf(`attachment; filename="shopping-list-backup-%s.zip"`, time.Now().Format(time.DateOnly)))

		archive := zip.NewWriter(c.Response())
		for i, backup := range backups {
			file, err := archive.Create(backup.name)
			if err != nil {
				return err
			}
			if _, err := io.Copy(file, downloads[i]); err != nil {
				return err
			}
		}
		return archive.Close()
	}
}
