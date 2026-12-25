package gateway

import (
	"net/http"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestDeprecatedRoutes(t *testing.T) {
	for _, route := range []struct{ method, path, body, target, successor string }{
		{"GET", "/api/products-search/search?query=milk", "", "/products/search?query=milk", "/api/products/search"},
		{"GET", "/api/products-search/search/fuzzy?query=milk", "", "/products/search/fuzzy?query=milk", "/api/products/search"},
		{"GET", "/api/cron", "", "/products/weekly", "/api/products/weekly"},
		{"GET", "/api/cron/users/Ann", "", "/products/weekly/users/Ann", "/api/products/weekly"},
		{"POST", "/api/cron", weekly, "/products/weekly", "/api/products/weekly"},
		{"PUT", "/api/cron/1", category, "/products/weekly/1/category", "/api/products/weekly"},
		{"DELETE", "/api/cron/1", "", "/products/weekly/1", "/api/products/weekly"},
		{"GET", "/api/category-model/category?product=milk", "", "/products/categories/predict?product=milk", "/api/products/categories"},
		{"POST", "/api/category-model/category", known, "/products/categories", "/api/products/categories"},
		{"POST", "/api/category-model/train", "", "/products/categories/train", "/api/products/categories"},
	} {
		t.Run(route.method+" "+route.path, func(t *testing.T) {
			api, fake := setup(t, http.StatusOK, `{}`)

			response := api.Call(route.method, route.path, route.body)

			require.Equal(t, http.StatusOK, response.Code, response.Body.String())
			assert.Equal(t, "true", response.Header().Get("Deprecation"))
			assert.Equal(t, "<"+route.successor+`>; rel="successor-version"`, response.Header().Get("Link"))
			require.Len(t, fake.Requests, 1)
			assert.Equal(t, route.method+" "+route.target, fake.Requests[0].Method+" "+fake.Requests[0].RequestURI)
		})
	}
}
