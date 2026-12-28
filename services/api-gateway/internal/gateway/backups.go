package gateway

import (
	"archive/zip"
	"context"
	"fmt"
	"io"
	"log"
	"os"
	"path/filepath"
	"shopping-list/shared/backup"
	"shopping-list/shared/httpclient"
	"time"

	"github.com/labstack/echo/v4"
)

const backupPrefix = "shopping-list-backup-"

// Backups makes one zip that holds the backup of each service.
type Backups struct {
	client  *httpclient.Client
	sources []source
}

type source struct{ name, url string }

func NewBackups(client *httpclient.Client, services Services) *Backups {
	return &Backups{client, []source{
		{"logs.zip", services.Logs + "/backup"},
		{"notifications.zip", services.Notifications + "/backup"},
		{"products.zip", services.Products + "/backup"},
		{"recipes.zip", services.Recipes + "/recipes/backup"},
		{"storage.zip", services.Storage + "/recipes/backup"},
	}}
}

// Download answers with a new backup.
func (b *Backups) Download(c echo.Context) error {
	return backup.Send(c, backupName(), func(archive *zip.Writer) error {
		return b.fill(c.Request().Context(), archive)
	})
}

// fill asks for all of them first, so an error of a service can still be the answer.
func (b *Backups) fill(ctx context.Context, archive *zip.Writer) error {
	downloads := make([]io.Reader, len(b.sources))
	for i, source := range b.sources {
		download, err := b.client.Download(ctx, source.url)
		if err != nil {
			return err
		}
		defer download.Close()
		downloads[i] = download
	}

	for i, source := range b.sources {
		// They are zips already.
		file, err := archive.CreateHeader(&zip.FileHeader{Name: source.name, Method: zip.Store, Modified: time.Now()})
		if err != nil {
			return err
		}
		if _, err := io.Copy(file, downloads[i]); err != nil {
			return err
		}
	}
	return nil
}

// Save puts a new backup in the folder. The old one only goes when the new one is complete.
func (b *Backups) Save(ctx context.Context, folder string) error {
	if err := os.MkdirAll(folder, 0700); err != nil {
		return err
	}

	// It only gets its name when it is complete.
	file, err := os.CreateTemp(folder, "unfinished-*")
	if err != nil {
		return err
	}
	defer os.Remove(file.Name())
	defer file.Close()

	archive := zip.NewWriter(file)
	if err := b.fill(ctx, archive); err != nil {
		return err
	}
	if err := archive.Close(); err != nil {
		return err
	}
	if err := file.Close(); err != nil {
		return err
	}
	newest := filepath.Join(folder, backupName())
	if err := os.Rename(file.Name(), newest); err != nil {
		return err
	}

	saved, err := filepath.Glob(filepath.Join(folder, backupPrefix+"*.zip"))
	if err != nil {
		return err
	}
	for _, path := range saved {
		if path == newest {
			continue
		}
		if err := os.Remove(path); err != nil {
			return err
		}
	}
	return nil
}

// SaveEveryWeek saves a backup in the night to Monday, for as long as the service runs. When that fails, it tries again
// the next day.
func (b *Backups) SaveEveryWeek(folder string) {
	for {
		time.Sleep(time.Until(nextMonday(time.Now())))
		for {
			err := b.Save(context.Background(), folder)
			if err == nil {
				break
			}
			log.Printf("Failed to save the backup: %v", err)
			time.Sleep(24 * time.Hour)
		}
		log.Println("Saved the backup")
	}
}

// nextMonday is the first Monday at 3 o'clock after now.
func nextMonday(now time.Time) time.Time {
	days := (int(time.Monday-now.Weekday()) + 7) % 7
	monday := time.Date(now.Year(), now.Month(), now.Day()+days, 3, 0, 0, 0, now.Location())
	if !monday.After(now) {
		monday = monday.AddDate(0, 0, 7)
	}
	return monday
}

func backupName() string {
	return fmt.Sprintf("%s%s.zip", backupPrefix, time.Now().Format(time.DateOnly))
}
