package gateway

import (
	"archive/zip"
	"bytes"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"shopping-list/shared/httpclient"
	"shopping-list/shared/testkit"
	"testing"
	"time"

	"github.com/labstack/echo/v4"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

// setup returns the gateway with a fake server, which is all services at once: /logs, /products and so on.
func setup(t *testing.T, status int, answer string) (testkit.API, *testkit.Fake) {
	fake := testkit.NewFake(t, status, answer)
	services := Services{
		Logs:          fake.URL + "/logs",
		Notifications: fake.URL + "/notifications",
		Products:      fake.URL + "/products",
		Recipes:       fake.URL,
		Storage:       fake.URL + "/storage",
	}
	client := httpclient.New(time.Second, "token")
	return testkit.NewAPI(func(routes *echo.Group) {
		Register(routes, client, services)
		RegisterDeprecated(routes, client, services)
		routes.GET("/admin/backups", NewBackups(client, services).Download)
	}), fake
}

const (
	newLog       = `{"dateTime":"2026-12-21","text":"a","service":"b","traceId":"c"}`
	notification = `{"user":"Ann","type":"added","token":"t"}`
	weekly       = `{"category":"dairy","user":"Ann","product":"milk"}`
	category     = `{"category":"dairy"}`
	known        = `{"product":"milk","category":"dairy"}`
	added        = `{"user":"Ann","product":"milk","date":"2026-12-21"}`
	recipe       = `{"user":"Ann","title":"Soup","ingredients":[{"product":"onion","type":"text"}]}`
	deletedImage = `{"url":"https://example.com/a.jpg"}`
)

// Every endpoint, with where it goes.
var routes = []struct{ method, path, body, target string }{
	{"GET", "/api/logs?page=2", "", "/logs?page=2"},
	{"GET", "/api/logs/search?query=a%20b", "", "/logs/search?query=a%20b"},
	{"POST", "/api/logs", newLog, "/logs"},
	{"DELETE", "/api/logs", "", "/logs"},

	{"GET", "/api/notifications", "", "/notifications"},
	{"GET", "/api/notifications/users/Jan%20%26%20Piet", "", "/notifications/users/Jan%20&%20Piet"},
	{"POST", "/api/notifications", notification, "/notifications"},
	{"DELETE", "/api/notifications/Ann/added", "", "/notifications/Ann/added"},
	{"POST", "/api/notifications/push/added/Ann", `{"env":"dev"}`, "/notifications/push/added/Ann"},

	{"GET", "/api/products/search?query=milk&category=dairy&category=fridge", "", "/products/search?query=milk&category=dairy&category=fridge"},
	{"GET", "/api/products/search/fuzzy?query=milk", "", "/products/search/fuzzy?query=milk"},
	{"GET", "/api/products/weekly", "", "/products/weekly"},
	{"GET", "/api/products/weekly/users/Ann", "", "/products/weekly/users/Ann"},
	{"POST", "/api/products/weekly", weekly, "/products/weekly"},
	{"PUT", "/api/products/weekly/1/category", category, "/products/weekly/1/category"},
	{"DELETE", "/api/products/weekly/1", "", "/products/weekly/1"},
	{"POST", "/api/products/categories", known, "/products/categories"},
	{"GET", "/api/products/categories/predict?product=milk", "", "/products/categories/predict?product=milk"},
	{"POST", "/api/products/categories/train", "", "/products/categories/train"},
	{"POST", "/api/products/suggestions", added, "/products/suggestions"},
	{"GET", "/api/products/suggestions/users/Ann?date=2026-12-21", "", "/products/suggestions/users/Ann?date=2026-12-21"},

	{"GET", "/api/recipes?user=Ann&public=true&time=20", "", "/recipes?user=Ann&public=true&time=20"},
	{"GET", "/api/recipes/search?query=soup", "", "/recipes/search?query=soup"},
	{"GET", "/api/recipes/countries", "", "/recipes/countries"},
	{"GET", "/api/recipes/users/Ann", "", "/recipes/users/Ann"},
	{"POST", "/api/recipes", recipe, "/recipes"},
	{"GET", "/api/recipes/1", "", "/recipes/1"},
	{"PUT", "/api/recipes/1", recipe, "/recipes/1"},
	{"DELETE", "/api/recipes/1", "", "/recipes/1"},
	{"GET", "/api/recipes/online?page=1", "", "/online-recipes?page=1"},
	{"GET", "/api/recipes/online/search?query=soup", "", "/online-recipes/search?query=soup"},
	{"GET", "/api/recipes/online/search?kitchen[]=frans", "", "/online-recipes/search?kitchen[]=frans"},
	{"GET", "/api/recipes/online/details?url=x", "", "/online-recipes/details?url=x"},

	{"DELETE", "/api/storage/recipes/images/1", deletedImage, "/storage/recipes/images/1"},
	{"DELETE", "/api/storage/recipes/1", "", "/storage/recipes/1"},
	{"DELETE", "/api/storage/list/images/1", "", "/storage/list/images/1"},
}

func TestRoutes(t *testing.T) {
	for _, route := range routes {
		t.Run(route.method+" "+route.path, func(t *testing.T) {
			api, fake := setup(t, http.StatusOK, `{"a":1}`)

			response := api.Call(route.method, route.path, route.body)

			require.Equal(t, http.StatusOK, response.Code, response.Body.String())
			assert.JSONEq(t, `{"data":{"a":1}}`, response.Body.String())
			require.Len(t, fake.Requests, 1)
			sent := fake.Requests[0]
			assert.Equal(t, route.method+" "+route.target, sent.Method+" "+sent.RequestURI)
			assert.Equal(t, "Bearer token", sent.Header.Get("Authorization"))
			if route.body != "" {
				assert.JSONEq(t, route.body, sent.Text)
			}
		})
	}
}

func TestImages(t *testing.T) {
	for _, path := range []string{"/recipes/images/1", "/list/images/1"} {
		t.Run("Given an image for "+path+", Then it is uploaded", func(t *testing.T) {
			api, fake := setup(t, http.StatusOK, `{"small":"s"}`)

			response := api.Do(testkit.UploadRequest(t, "/api/storage"+path, "image", "a.jpg", []byte("content")))

			assert.JSONEq(t, `{"data":{"small":"s"}}`, response.Body.String())
			require.Len(t, fake.Requests, 1)
			assert.Equal(t, "/storage"+path, fake.Requests[0].URL.Path)
			assert.Contains(t, fake.Requests[0].Text, `name="image"; filename="a.jpg"`)
			assert.Contains(t, fake.Requests[0].Text, "content")
		})
	}
}

func TestInvalidRequests(t *testing.T) {
	missing := func(kind, field string) string {
		return `{"error":"Missing required ` + kind + `(s)","code":"invalid_request","fields":["` + field + `"]}`
	}

	api, fake := setup(t, http.StatusOK, `{}`)
	api.Check(t, "Given no ID", "GET", "/api/recipes/", "", 404, `{"error":"Not Found","code":"not_found"}`)
	api.Check(t, "Given no query", "GET", "/api/logs/search?query=%20", "", 400, missing("query parameter", "query"))
	api.Check(t, "Given no query or filter", "GET", "/api/recipes/online/search", "", 400, missing("query parameter", "query"))
	api.Check(t, "Given no date", "GET", "/api/products/suggestions/users/Ann", "", 400, missing("query parameter", "date"))
	api.Check(t, "Given an empty field", "PUT", "/api/products/weekly/1/category", `{"category":" "}`, 400, missing("body field", "category"))
	api.Check(t, "Given an empty field in a list", "POST", "/api/recipes", `{"user":"a","title":"b","ingredients":[{"type":"x"},{}]}`, 400, missing("body field", "ingredients[1].type"))
	api.Check(t, "Given several empty fields", "POST", "/api/notifications", `{"type":"added"}`, 400, `{"error":"Missing required body field(s)","code":"invalid_request","fields":["user","token"]}`)
	api.Check(t, "Given an invalid body", "POST", "/api/recipes", `{`, 400, `{"error":"Invalid body","code":"invalid_request"}`)
	api.Check(t, "Given an invalid filter", "GET", "/api/recipes?public=maybe", "", 400, `{"error":"invalid public query parameter","code":"invalid_request"}`)
	api.Check(t, "Given an invalid time", "GET", "/api/recipes/search?query=x&time=soon", "", 400, `{"error":"invalid time query parameter","code":"invalid_request"}`)
	api.Check(t, "Given an invalid page", "GET", "/api/recipes/online?page=first", "", 400, `{"error":"invalid page query parameter","code":"invalid_request"}`)
	api.Check(t, "Given no image", "POST", "/api/storage/recipes/images/1", "", 400, `{"error":"Missing or invalid image file","code":"invalid_request","fields":["image"]}`)
	assert.Empty(t, fake.Requests, "nothing should reach the services")
}

func TestAnswers(t *testing.T) {
	t.Run("Given a service that answers with an error, Then the app gets the same one", func(t *testing.T) {
		invalid := `{"error":"date must be YYYY-MM-DD","code":"invalid_request","fields":["date"]}`
		api, _ := setup(t, http.StatusBadRequest, invalid)
		api.Check(t, "request", "GET", "/api/recipes/1", "", 400, invalid)

		upload := api.Do(testkit.UploadRequest(t, "/api/storage/list/images/1", "image", "a.jpg", nil))
		assert.Equal(t, http.StatusBadRequest, upload.Code)
		assert.JSONEq(t, invalid, upload.Body.String())
	})

	t.Run("Given a service that is down, Then 503", func(t *testing.T) {
		api, _ := setup(t, http.StatusBadGateway, "<html>")
		api.Check(t, "request", "GET", "/api/recipes/1", "", 503, `{"error":"error response: 502 <html>","code":"unavailable"}`)
	})

	t.Run("Given an empty list, Then the data is null", func(t *testing.T) {
		api, _ := setup(t, http.StatusOK, `null`)
		api.Check(t, "request", "GET", "/api/notifications", "", 200, `{"data":null}`)
	})
}

func TestBackups(t *testing.T) {
	t.Run("Given all services answer, Then their backups are in one zip", func(t *testing.T) {
		api, fake := setup(t, http.StatusOK, "backup")

		response := api.Call(http.MethodGet, "/admin/backups", "")

		require.Equal(t, http.StatusOK, response.Code)
		assert.Contains(t, response.Header().Get("Content-Disposition"), "shopping-list-backup-"+time.Now().Format(time.DateOnly))
		archive, err := zip.NewReader(bytes.NewReader(response.Body.Bytes()), int64(response.Body.Len()))
		require.NoError(t, err)

		var names, asked []string
		for _, file := range archive.File {
			names = append(names, file.Name)
			reader, err := file.Open()
			require.NoError(t, err)
			content, _ := io.ReadAll(reader)
			assert.Equal(t, "backup", string(content))
		}
		for _, request := range fake.Requests {
			asked = append(asked, request.URL.Path)
		}
		assert.Equal(t, []string{"logs.zip", "notifications.zip", "products.zip", "recipes.zip", "storage.zip"}, names)
		assert.Equal(t, []string{"/logs/backup", "/notifications/backup", "/products/backup", "/recipes/backup", "/storage/recipes/backup"}, asked)
	})

	t.Run("Given saved backups, Then the new one replaces them", func(t *testing.T) {
		fake := testkit.NewFake(t, http.StatusOK, "backup")
		backups, folder := NewBackups(httpclient.New(time.Second, ""), Services{Logs: fake.URL, Notifications: fake.URL, Products: fake.URL, Recipes: fake.URL, Storage: fake.URL}), t.TempDir()
		for _, name := range []string{backupPrefix + "2020-01-01.zip", backupPrefix + "2020-01-02.zip", "other.zip"} {
			require.NoError(t, os.WriteFile(filepath.Join(folder, name), nil, 0600))
		}

		require.NoError(t, backups.Save(t.Context(), folder))

		var names []string
		files, _ := os.ReadDir(folder)
		for _, file := range files {
			names = append(names, file.Name())
		}
		assert.Equal(t, []string{"other.zip", backupName()}, names)
		archive, err := zip.OpenReader(filepath.Join(folder, backupName()))
		require.NoError(t, err)
		defer archive.Close()
		assert.Len(t, archive.File, 5)
	})

	t.Run("Given a service that fails, Then the old backup stays", func(t *testing.T) {
		fake, folder := testkit.NewFake(t, http.StatusInternalServerError, "oops"), t.TempDir()
		old := backupPrefix + "2020-01-01.zip"
		require.NoError(t, os.WriteFile(filepath.Join(folder, old), nil, 0600))

		assert.Error(t, NewBackups(httpclient.New(time.Second, ""), Services{Logs: fake.URL}).Save(t.Context(), folder))
		files, _ := os.ReadDir(folder)
		require.Len(t, files, 1)
		assert.Equal(t, old, files[0].Name())
	})

	t.Run("Given any time, Then the next backup is on Monday at 3 o'clock", func(t *testing.T) {
		at := func(day, hour int) time.Time { return time.Date(2026, 1, day, hour, 0, 0, 0, time.UTC) }
		// 5 January 2026 is a Monday.
		assert.Equal(t, at(5, 3), nextMonday(at(4, 23)))
		assert.Equal(t, at(5, 3), nextMonday(at(5, 2)))
		assert.Equal(t, at(12, 3), nextMonday(at(5, 3)))
		assert.Equal(t, at(12, 3), nextMonday(at(10, 12)))
	})

	t.Run("Given a service that fails, Then 503", func(t *testing.T) {
		api, _ := setup(t, http.StatusInternalServerError, "oops")
		api.Check(t, "request", "GET", "/admin/backups", "", 503, `{"error":"error response: 500 oops","code":"unavailable"}`)
	})
}
