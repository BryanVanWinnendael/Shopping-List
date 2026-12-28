// Package backup lets the API gateway download the data of a service.
package backup

import (
	"archive/zip"
	"fmt"
	"io"
	"io/fs"
	"net/http"
	"os"
	"path/filepath"

	"github.com/labstack/echo/v4"
	"go.etcd.io/bbolt"
)

// Handler answers with a zip of everything in the folder. A database in it has to be given too: it changes while it is
// copied, so it needs a copy of its own.
func Handler(folder, name string, databases ...*bbolt.DB) echo.HandlerFunc {
	return func(c echo.Context) error {
		return Send(c, name+".zip", func(archive *zip.Writer) error {
			return add(archive, folder, databases)
		})
	}
}

// Send answers with a zip. When something goes wrong halfway it breaks off the connection, so nobody takes a part of
// the backup for all of it.
func Send(c echo.Context, name string, fill func(archive *zip.Writer) error) error {
	header := c.Response().Header()
	header.Set(echo.HeaderContentType, "application/zip")
	header.Set(echo.HeaderContentDisposition, fmt.Sprintf(`attachment; filename="%s"`, name))

	archive := zip.NewWriter(c.Response())
	err := fill(archive)
	if err == nil {
		err = archive.Close()
	}
	if err != nil && c.Response().Committed {
		fmt.Printf("backup failed: %v\n", err)
		panic(http.ErrAbortHandler)
	}
	return err
}

func add(archive *zip.Writer, folder string, databases []*bbolt.DB) error {
	open := map[string]*bbolt.DB{}
	for _, db := range databases {
		path, err := filepath.Abs(db.Path())
		if err != nil {
			return err
		}
		open[path] = db
	}

	return filepath.WalkDir(folder, func(path string, entry fs.DirEntry, err error) error {
		if err != nil || entry.IsDir() {
			return err
		}
		name, err := filepath.Rel(folder, path)
		if err != nil {
			return err
		}
		info, err := entry.Info()
		if err != nil {
			return err
		}
		header, err := zip.FileInfoHeader(info)
		if err != nil {
			return err
		}
		header.Name, header.Method = filepath.ToSlash(name), zip.Deflate
		file, err := archive.CreateHeader(header)
		if err != nil {
			return err
		}

		full, err := filepath.Abs(path)
		if err != nil {
			return err
		}
		if db := open[full]; db != nil {
			return db.View(func(tx *bbolt.Tx) error {
				_, err := tx.WriteTo(file)
				return err
			})
		}
		return copyFile(file, path)
	})
}

func copyFile(target io.Writer, path string) error {
	source, err := os.Open(path)
	if err != nil {
		return err
	}
	defer source.Close()
	_, err = io.Copy(target, source)
	return err
}
