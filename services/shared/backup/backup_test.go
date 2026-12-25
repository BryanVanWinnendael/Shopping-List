package backup_test

import (
	"archive/zip"
	"bytes"
	"net/http"
	"os"
	"path/filepath"
	"shopping-list/shared/backup"
	"shopping-list/shared/testkit"
	"testing"

	"github.com/labstack/echo/v4"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestHandler(t *testing.T) {
	dir := t.TempDir()
	require.NoError(t, os.Mkdir(filepath.Join(dir, "images"), 0700))
	require.NoError(t, os.WriteFile(filepath.Join(dir, "images", "a.txt"), []byte("hello"), 0600))
	api := testkit.NewAPI(func(routes *echo.Group) {
		routes.GET("/backup", backup.Handler(dir, "test"))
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

	assert.Equal(t, http.StatusInternalServerError, api.Call(http.MethodGet, "/missing", "").Code)
}
