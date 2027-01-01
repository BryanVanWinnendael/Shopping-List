package images

import (
	"bytes"
	"encoding/binary"
	"hash/crc32"
	"image"
	"image/color"
	"image/gif"
	"image/png"
	"math/rand/v2"
	"net/http"
	"net/http/httptest"
	"net/url"
	"os"
	"path/filepath"
	"shopping-list/shared/models"
	"shopping-list/shared/testkit"
	"strings"
	"testing"

	"github.com/labstack/echo/v4"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

const host = "https://example.com/storage"

func setup(t *testing.T) (testkit.API, string) {
	dir := t.TempDir()
	return testkit.NewAPI(func(routes *echo.Group) { Register(routes, NewStore(dir, host)) }), dir
}

func newPNG(t *testing.T, size int) []byte {
	picture := image.NewRGBA(image.Rect(0, 0, size, size))
	random := rand.New(rand.NewPCG(1, 1))
	for i := range picture.Pix {
		picture.Pix[i] = byte(random.Uint32())
	}
	var file bytes.Buffer
	require.NoError(t, png.Encode(&file, picture))
	return file.Bytes()
}

func upload(t *testing.T, api testkit.API, path string) models.Image {
	response := api.Do(testkit.UploadRequest(t, path, "image", "my photo.jpg", newPNG(t, 300)))
	require.Equal(t, http.StatusOK, response.Code, response.Body.String())
	return testkit.Parse[models.Image](t, response.Body.String())
}

// fileOf returns the file that is behind the URL.
func fileOf(dir, url string) string {
	return filepath.Join(dir, strings.TrimPrefix(url, host))
}

func TestUpload(t *testing.T) {
	for _, category := range []string{"recipes", "list"} {
		t.Run("Given an image for "+category+", Then it is saved small and large", func(t *testing.T) {
			api, dir := setup(t)

			result := upload(t, api, "/"+category+"/images/1")

			assert.Regexp(t, "^"+host+"/"+category+`/images/1/large-\d+-[0-9a-f-]+-my_photo.jpg$`, result.Large)
			assert.Equal(t, 300, widthOf(t, fileOf(dir, result.Large)))
			assert.Equal(t, smallWidth, widthOf(t, fileOf(dir, result.Small)))
		})
	}

	t.Run("Given a large image, Then it is made smaller", func(t *testing.T) {
		original, _, err := image.Decode(bytes.NewReader(newPNG(t, maxLargeSide+100)))
		require.NoError(t, err)
		path := filepath.Join(t.TempDir(), "large.jpg")

		require.NoError(t, saveLarge(original, path))

		assert.Equal(t, maxLargeSide, widthOf(t, path))
	})

	t.Run("Given requests that are wrong, Then return an error", func(t *testing.T) {
		api, _ := setup(t)
		send := func(path, field, name string, content []byte) int {
			return api.Do(testkit.UploadRequest(t, path, field, name, content)).Code
		}
		assert.Equal(t, http.StatusBadRequest, send("/list/images/1", "other", "a.jpg", nil))
		assert.Equal(t, http.StatusBadRequest, send("/list/images/..", "image", "a.jpg", newPNG(t, 1)))
		assert.Equal(t, http.StatusUnsupportedMediaType, send("/list/images/1", "image", "a.jpg", []byte("text")))
		assert.Equal(t, http.StatusUnsupportedMediaType, send("/list/images/1", "image", "a.unknown", newPNG(t, 1)))

		var animation bytes.Buffer
		require.NoError(t, gif.Encode(&animation, image.NewPaletted(image.Rect(0, 0, 1, 1), color.Palette{color.Black}), nil))
		assert.Equal(t, http.StatusUnsupportedMediaType, send("/list/images/1", "image", "a.gif", animation.Bytes()))

		// The size is in the header, which is all that is read of a picture this large.
		huge := newPNG(t, 1)
		binary.BigEndian.PutUint32(huge[16:], 50_000)
		binary.BigEndian.PutUint32(huge[20:], 50_000)
		binary.BigEndian.PutUint32(huge[29:], crc32.ChecksumIEEE(huge[12:29]))
		assert.Equal(t, http.StatusUnsupportedMediaType, send("/list/images/1", "image", "a.png", huge))
	})
}

func TestDeleteRecipeImage(t *testing.T) {
	remove := func(api testkit.API, id, url string) (int, string) {
		response := api.Call(http.MethodDelete, "/recipes/images/"+id, `{"url":"`+url+`"}`)
		return response.Code, response.Body.String()
	}

	for _, size := range []string{"small", "large"} {
		t.Run("Given the "+size+" image, Then both are deleted", func(t *testing.T) {
			api, dir := setup(t)
			image := upload(t, api, "/recipes/images/1")

			status, answer := remove(api, "1", map[string]string{"small": image.Small, "large": image.Large}[size])

			assert.Equal(t, http.StatusOK, status)
			assert.JSONEq(t, `{"message":"recipe image deleted successfully"}`, answer)
			assert.NoFileExists(t, fileOf(dir, image.Small))
			assert.NoFileExists(t, fileOf(dir, image.Large))
		})
	}

	t.Run("Given the image of another recipe, Then it is not deleted", func(t *testing.T) {
		api, dir := setup(t)
		image := upload(t, api, "/recipes/images/12")

		for _, id := range []string{"1", ".."} {
			status, _ := remove(api, id, image.Large)
			assert.GreaterOrEqual(t, status, http.StatusBadRequest)
		}
		assert.FileExists(t, fileOf(dir, image.Large))
	})

	api, _ := setup(t)
	api.Check(t, "Given an image of a website, Then nothing is deleted", http.MethodDelete, "/recipes/images/1", `{"url":"https://other.com/a.jpg"}`, 200,
		`{"message":"image is not stored in the configured storage"}`)
	api.Check(t, "Given an image that is gone, Then 404", http.MethodDelete, "/recipes/images/1", `{"url":"`+host+`/recipes/images/1/a.jpg"}`, 404,
		`{"error":"image not found","code":"not_found"}`)
	api.Check(t, "Given no url, Then 400", http.MethodDelete, "/recipes/images/1", `{}`, 400, `{"error":"missing Url","code":"invalid_request"}`)
	api.Check(t, "Given an invalid body, Then 400", http.MethodDelete, "/recipes/images/1", `{`, 400, `{"error":"Invalid body","code":"invalid_request"}`)
}

func TestDeleteAll(t *testing.T) {
	api, dir := setup(t)
	recipe, product := upload(t, api, "/recipes/images/1"), upload(t, api, "/list/images/1")

	api.Check(t, "Given a recipe with images, Then they are deleted", http.MethodDelete, "/recipes/1", "", 200, `{"id":"1","message":"storage deleted successfully"}`)
	api.Check(t, "Given a recipe without images, Then that is fine", http.MethodDelete, "/recipes/1", "", 200, `{"id":"1","message":"storage not found"}`)
	assert.NoFileExists(t, fileOf(dir, recipe.Large))
	assert.FileExists(t, fileOf(dir, product.Large))

	api.Check(t, "Given a product with an image, Then it is deleted", http.MethodDelete, "/list/images/1", "", 200, `{"message":"storage deleted successfully"}`)
	assert.NoFileExists(t, fileOf(dir, product.Large))

	t.Run("Given an ID that leads to another folder, Then nothing is deleted", func(t *testing.T) {
		upload(t, api, "/recipes/images/2")
		for _, id := range []string{"..", ".", url.PathEscape("../../recipes"), url.PathEscape("../images")} {
			assert.Equal(t, http.StatusBadRequest, api.Call(http.MethodDelete, "/recipes/"+id, "").Code, id)
		}
		assert.DirExists(t, filepath.Join(dir, "recipes", "images", "2"))
	})
}

func TestCache(t *testing.T) {
	dir := t.TempDir()
	require.NoError(t, os.WriteFile(filepath.Join(dir, "1.jpg"), []byte("image"), 0o600))
	e := echo.New()
	e.Group("/storage", Cache).Static("/", dir)
	get := func(path string) *httptest.ResponseRecorder {
		response := httptest.NewRecorder()
		e.ServeHTTP(response, httptest.NewRequest(http.MethodGet, path, nil))
		return response
	}

	t.Run("Given an image, Then it can be kept", func(t *testing.T) {
		response := get("/storage/1.jpg")

		assert.Equal(t, "image", response.Body.String())
		assert.Contains(t, response.Header().Get("Cache-Control"), "immutable")
	})

	t.Run("Given an image that doesn't exist, Then the answer isn't kept", func(t *testing.T) {
		response := get("/storage/2.jpg")

		assert.Equal(t, http.StatusNotFound, response.Code)
		assert.Empty(t, response.Header().Get("Cache-Control"))
	})
}

func widthOf(t *testing.T, path string) int {
	file, err := os.Open(path)
	require.NoError(t, err)
	defer file.Close()
	config, _, err := image.DecodeConfig(file)
	require.NoError(t, err)
	return config.Width
}
