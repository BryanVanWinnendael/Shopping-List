package backup_test

import (
	"archive/zip"
	"bytes"
	"errors"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"shopping-list/shared/backup"
	"shopping-list/shared/testkit"
	"testing"

	"github.com/labstack/echo/v4"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"go.etcd.io/bbolt"
)

func TestHandler(t *testing.T) {
	dir := t.TempDir()
	require.NoError(t, os.Mkdir(filepath.Join(dir, "images"), 0700))
	require.NoError(t, os.WriteFile(filepath.Join(dir, "images", "a.txt"), []byte("hello"), 0600))
	db, err := bbolt.Open(filepath.Join(dir, "test.db"), 0600, nil)
	require.NoError(t, err)
	defer db.Close()
	require.NoError(t, db.Update(func(tx *bbolt.Tx) error {
		bucket, err := tx.CreateBucket([]byte("a"))
		require.NoError(t, err)
		return bucket.Put([]byte("key"), []byte("value"))
	}))

	api := testkit.NewAPI(func(routes *echo.Group) {
		routes.GET("/backup", backup.Handler(dir, "test", db))
		routes.GET("/broken", func(c echo.Context) error {
			return backup.Send(c, "a.zip", func(archive *zip.Writer) error {
				file, _ := archive.CreateHeader(&zip.FileHeader{Name: "a", Method: zip.Store})
				file.Write(make([]byte, 1<<20))
				return errors.New("disk is gone")
			})
		})
		routes.GET("/missing", backup.Handler(filepath.Join(dir, "missing"), "test"))
	})

	response := api.Call(http.MethodGet, "/backup", "")

	assert.Equal(t, `attachment; filename="test.zip"`, response.Header().Get("Content-Disposition"))
	archive, err := zip.NewReader(bytes.NewReader(response.Body.Bytes()), int64(response.Body.Len()))
	require.NoError(t, err)
	content, err := archive.Open("images/a.txt")
	require.NoError(t, err)
	defer content.Close()
	info, _ := content.Stat()
	assert.EqualValues(t, 5, info.Size())

	restored := filepath.Join(t.TempDir(), "restored.db")
	saved, err := archive.Open("test.db")
	require.NoError(t, err)
	data, err := io.ReadAll(saved)
	require.NoError(t, err)
	require.NoError(t, os.WriteFile(restored, data, 0600))
	copied, err := bbolt.Open(restored, 0600, nil)
	require.NoError(t, err)
	defer copied.Close()
	require.NoError(t, copied.View(func(tx *bbolt.Tx) error {
		assert.Equal(t, "value", string(tx.Bucket([]byte("a")).Get([]byte("key"))))
		return nil
	}))

	assert.PanicsWithValue(t, http.ErrAbortHandler, func() { api.Call(http.MethodGet, "/broken", "") },
		"an incomplete backup should break off the connection")
	assert.Equal(t, http.StatusInternalServerError, api.Call(http.MethodGet, "/missing", "").Code)
}
