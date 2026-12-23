package handlers

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/labstack/echo/v4"
)

func TestDeprecatedRoutes(t *testing.T) {
	e := echo.New()
	api := e.Group("")
	ch := NewCategoriesHandler(&MockCategoriesService{})
	ph := NewProductsHandler(&MockProductsService{})
	wh := NewWeeklyProductsHandler(&MockWeeklyProductsService{})
	SetupRoutes(api, ch, &LogsHandler{}, &NotificationsHandler{}, ph, &StorageHandler{}, &RecipesHandler{}, wh, &SuggestionsHandler{})
	SetupDeprecatedRoutes(api, ch, ph, wh)

	call := func(method, path, body string) *httptest.ResponseRecorder {
		req := httptest.NewRequest(method, path, strings.NewReader(body))
		req.Header.Set(echo.HeaderContentType, echo.MIMEApplicationJSON)
		rec := httptest.NewRecorder()
		e.ServeHTTP(rec, req)
		return rec
	}

	weeklyProduct := `{"product":"melk","user":"user1","category":"dairy"}`
	category := `{"product":"melk","category":"dairy"}`

	for _, route := range []struct{ method, old, new, body string }{
		{http.MethodGet, "/api/products-search/search?query=melk", "/api/products/search?query=melk", ""},
		{http.MethodGet, "/api/products-search/search/fuzzy?query=melk", "/api/products/search/fuzzy?query=melk", ""},
		{http.MethodGet, "/api/cron", "/api/products/weekly", ""},
		{http.MethodPost, "/api/cron", "/api/products/weekly", weeklyProduct},
		{http.MethodGet, "/api/cron/users/user1", "/api/products/weekly/users/user1", ""},
		{http.MethodPut, "/api/cron/1", "/api/products/weekly/1/category", category},
		{http.MethodDelete, "/api/cron/1", "/api/products/weekly/1", ""},
		{http.MethodGet, "/api/category-model/category?product=melk", "/api/products/categories/predict?product=melk", ""},
		{http.MethodPost, "/api/category-model/category", "/api/products/categories", category},
		{http.MethodPost, "/api/category-model/train", "/api/products/categories/train", ""},
	} {
		t.Run("Given deprecated route, When "+route.method+" "+route.old+", Then same as the new route", func(t *testing.T) {
			// when
			oldRec := call(route.method, route.old, route.body)
			newRec := call(route.method, route.new, route.body)

			// then
			if oldRec.Code != http.StatusOK || newRec.Code != http.StatusOK {
				t.Fatalf("expected 200 for both, got %d and %d", oldRec.Code, newRec.Code)
			}
			if oldRec.Body.String() != newRec.Body.String() {
				t.Fatalf("expected the same answer, got %s and %s", oldRec.Body, newRec.Body)
			}
			if oldRec.Header().Get("Deprecation") == "" || !strings.Contains(oldRec.Header().Get("Link"), "/api/products/") {
				t.Fatalf("expected the old route to be marked as deprecated, got %v", oldRec.Header())
			}
			if newRec.Header().Get("Deprecation") != "" {
				t.Fatalf("expected the new route not to be deprecated")
			}
		})
	}
}
