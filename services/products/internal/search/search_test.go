package search

import (
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"shopping-list/shared/contracts"
	"shopping-list/shared/models"
	"shopping-list/shared/testkit"
	"strings"
	"testing"
	"time"

	"github.com/labstack/echo/v4"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

const products = `pid,name,brand,category,image
1,Halfvolle Melk,Campina,dairy,1.jpg
2,Chocolademelk,Cecemel,drinks,2.jpg
3,Appel,Jonagold,fruit/vegetables,3.jpg
4,Appels in stukjes,Melk & Co,preserved,4.jpg
5,Zalmfilet,Carrefour,meat,5.jpg
6,Bruin brood,Carrefour,bread,6.jpg
7,Kaars,Bolsius,other,7.jpg
`

func setup(t *testing.T, csv string) (testkit.API, string) {
	path := filepath.Join(t.TempDir(), "products.csv")
	require.NoError(t, os.WriteFile(path, []byte(csv), 0600))
	return testkit.NewAPI(func(routes *echo.Group) { Register(routes, NewCatalog(path)) }), path
}

func search(t *testing.T, api testkit.API, path string) contracts.ProductsSearchResponse {
	return testkit.OK[contracts.ProductsSearchResponse](t, api, http.MethodGet, path, "")
}

func ids(products []models.Product) string {
	var ids []string
	for _, product := range products {
		ids = append(ids, product.PID)
	}
	return strings.Join(ids, " ")
}

func TestSearch(t *testing.T) {
	api, _ := setup(t, products)

	for query, expected := range map[string]string{
		// In the order of the categories
		"/":                                "6 2 5 3 1 4 7",
		"/?query=%20MELK":                  "2 1 4",
		"/?query=carrefour":                "6 5",
		"/?query=dairy":                    "1",
		"/?category=Drinks&category=dairy": "2 1",
		"/?category=fish":                  "5",
		"/?query=melk&category=bread":      "",
		"/?page=2":                         "",
		// Whole words before parts of words, and plural is the same as singular
		"/fuzzy?query=melk":                "1 4 2",
		"/fuzzy?query=appels":              "3 4",
		"/fuzzy?query=de%20appel":          "3 4",
		"/fuzzy?query=appel%20stukjes":     "4 3",
		"/fuzzy?query=dairy":               "1",
		"/fuzzy?query=zalm&category=fish":  "5",
		"/fuzzy?query=zalm&category=dairy": "",
	} {
		t.Run(query, func(t *testing.T) {
			assert.Equal(t, expected, ids(search(t, api, query).Products))
		})
	}

	t.Run("Given a query, Then the answer tells what was searched", func(t *testing.T) {
		assert.Equal(t, contracts.ProductsSearchResponse{
			Products:    []models.Product{{PID: "1", Name: "Halfvolle Melk", Brand: "Campina", Category: "dairy", Image: "1.jpg"}},
			DateUpdated: dateUpdated,
			Total:       1,
			Page:        1,
			PageSize:    50,
			TotalPages:  1,
			Product:     "melk",
			Category:    "dairy,meat",
		}, search(t, api, "/?query=Melk&category=dairy&category=fish"))
	})

	api.Check(t, "Given no query, When searching fuzzy, Then 400", http.MethodGet, "/fuzzy?query=%20", "", 400, `{"error":"missing query parameter ?query=","code":"invalid_request"}`)
}

func TestPages(t *testing.T) {
	api, _ := setup(t, "pid,name,brand,category,image\n"+strings.Repeat("1,Melk,x,dairy,x\n", 60))
	result := search(t, api, "/?page=2")
	assert.Len(t, result.Products, 10)
	assert.Equal(t, 2, result.TotalPages)
}

func TestCatalogFile(t *testing.T) {
	t.Run("Given a new file, Then it is read again", func(t *testing.T) {
		api, path := setup(t, products)
		require.Equal(t, 7, search(t, api, "/").Total)

		require.NoError(t, os.WriteFile(path, []byte("pid,name,brand,category,image\n1,Kaas,x,dairy,x\n"), 0600))
		require.NoError(t, os.Chtimes(path, time.Time{}, time.Now().Add(time.Minute)))

		assert.Equal(t, 1, search(t, api, "/").Total)
	})

	t.Run("Given a file that can't be read, Then return an error", func(t *testing.T) {
		broken, _ := setup(t, "a,b\nc\n")
		missing, path := setup(t, products)
		require.NoError(t, os.Remove(path))
		for _, api := range []testkit.API{broken, missing} {
			assert.Equal(t, http.StatusInternalServerError, api.Call(http.MethodGet, "/", "").Code)
			assert.Equal(t, http.StatusInternalServerError, api.Call(http.MethodGet, "/fuzzy?query=x", "").Code)
		}
	})
}

func TestSingular(t *testing.T) {
	for word, expected := range map[string]string{
		"eieren": "ei", "tomaten": "tomaat", "koloniën": "kolonie", "kinderen": "kind", "koppen": "kop",
		"wortelen": "wortel", "avocado's": "avocado", "appels": "appel", "melk": "melk", "en": "",
	} {
		assert.Equal(t, expected, singular(word), url.PathEscape(word))
	}
}
