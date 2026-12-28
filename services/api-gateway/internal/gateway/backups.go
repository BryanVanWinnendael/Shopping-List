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
	"slices"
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

// Save puts a new backup in the folder, and only keeps the newest ones.
func (b *Backups) Save(ctx context.Context, folder string, keep int) error {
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
	if err := os.Rename(file.Name(), filepath.Join(folder, backupName())); err != nil {
		return err
	}

	// The names hold the date, so they are in order.
	saved, err := filepath.Glob(filepath.Join(folder, backupPrefix+"*.zip"))
	if err != nil {
		return err
	}
	slices.Sort(saved)
	for _, old := range saved[:max(0, len(saved)-keep)] {
		if err := os.Remove(old); err != nil {
			return err
		}
	}
	return nil
}

// SaveEveryNight saves a backup at 3 o'clock, for as long as the service runs.
func (b *Backups) SaveEveryNight(folder string, keep int) {
	for {
		time.Sleep(time.Until(nextNight(time.Now())))
		if err := b.Save(context.Background(), folder, keep); err != nil {
			log.Printf("Failed to save the backup: %v", err)
			continue
		}
		log.Println("Saved the backup")
	}
}

func nextNight(now time.Time) time.Time {
	night := time.Date(now.Year(), now.Month(), now.Day(), 3, 0, 0, 0, now.Location())
	if !night.After(now) {
		night = night.AddDate(0, 0, 1)
	}
	return night
}

func backupName() string {
	return fmt.Sprintf("%s%s.zip", backupPrefix, time.Now().Format(time.DateOnly))
}
