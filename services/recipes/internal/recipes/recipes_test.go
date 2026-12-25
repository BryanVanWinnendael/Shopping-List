package recipes

import (
	"fmt"
	"net/http"
	"shopping-list/shared/contracts"
	"shopping-list/shared/models"
	"shopping-list/shared/testkit"
	"testing"

	"github.com/labstack/echo/v4"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"go.etcd.io/bbolt"
)

const bucket = "recipes"

func setup(t *testing.T, recipes ...string) (testkit.API, *bbolt.DB) {
	db := testkit.DB(t)
	api := testkit.NewAPI(func(routes *echo.Group) { Register(routes, NewStore(db, bucket)) })
	for _, recipe := range recipes {
		testkit.OK[models.Recipe](t, api, http.MethodPost, "/", recipe)
	}
	return api, db
}

func list(t *testing.T, api testkit.API, path string) contracts.RecipesResponse {
	return testkit.OK[contracts.RecipesResponse](t, api, http.MethodGet, path, "")
}

func titles(recipes []models.RecipeSummary) []string {
	titles := []string{}
	for _, recipe := range recipes {
		titles = append(titles, recipe.Title)
	}
	return titles
}

func TestCreate(t *testing.T) {
	api, _ := setup(t)
	saved := `{"id":"1","user":"Ann","title":"Soup","country":"Belgium","ingredients":[{"type":"text","product":"onion"}],"instructions":["Cut"]}`

	api.Check(t, "Given empty parts, Then they are left out", http.MethodPost, "/", `{"id":"1","user":"Ann","title":"Soup","country":" Belgium ","source":" ",
			"ingredients":[{"type":"text","product":" onion "},{"type":"text","product":" "}],"instructions":[" Cut ",""]}`, 200, saved)
	api.Check(t, "When it is opened, Then it is the same", http.MethodGet, "/1", "", 200, saved)
	api.Check(t, "Given an invalid body, Then 400", http.MethodPost, "/", `{`, 400, `{"error":"Invalid body","code":"invalid_request"}`)
	api.Check(t, "Given an unknown recipe, Then 404", http.MethodGet, "/2", "", 404, `{"error":"recipe not found","code":"not_found"}`)

	t.Run("Given no ID, Then it gets one", func(t *testing.T) {
		recipe := testkit.OK[models.Recipe](t, api, http.MethodPost, "/", `{"id":"","title":"Soup"}`)
		assert.NotEmpty(t, recipe.Id)
	})
}

func TestUpdate(t *testing.T) {
	recipe := `{"id":"1","user":"Ann","title":"Soup","public":true,"banner":"a.jpg","country":"Belgium","mealType":"Lunch","time":10,"persons":2,"isSaved":true,
		"source":"grandma","ingredients":[{"type":"text","product":"onion"}],"instructions":["Cut"]}`

	for _, tc := range []struct {
		name, method, path, body string
		status                   int
		answer                   string
	}{
		{"Given nothing new, Then nothing changes", http.MethodPut, "/1", `{"title":" "}`, 200, recipe},
		{"Given new values, Then they replace the old ones", http.MethodPut, "/1", `{"title":"Stew","public":false,"banner":"b.jpg","country":"France",
			"mealType":"Dinner","time":0,"persons":4,"source":"book","ingredients":[{"type":"text","product":"leek"}],"instructions":["Cook"]}`, 200,
			`{"id":"1","user":"Ann","title":"Stew","public":false,"banner":"b.jpg","country":"France","mealType":"Dinner","time":0,"persons":4,
			"isSaved":true,"source":"book","ingredients":[{"type":"text","product":"leek"}],"instructions":["Cook"]}`},
		{"Given empty values, Then the old ones are cleared", http.MethodPut, "/1",
			`{"banner":"","country":" ","mealType":"","source":"","ingredients":[],"instructions":[]}`, 200,
			`{"id":"1","user":"Ann","title":"Soup","public":true,"time":10,"persons":2,"isSaved":true}`},
		{"Given an unknown recipe, Then 404", http.MethodPut, "/2", `{}`, 404, `{"error":"recipe not found","code":"not_found"}`},
		{"Given an invalid body, Then 400", http.MethodPut, "/1", `{`, 400, `{"error":"Invalid body","code":"invalid_request"}`},
	} {
		api, _ := setup(t, recipe)
		api.Check(t, tc.name, tc.method, tc.path, tc.body, tc.status, tc.answer)
	}
}

func TestDelete(t *testing.T) {
	api, _ := setup(t, `{"id":"1","title":"Soup"}`)
	api.Check(t, "Given a recipe, Then it is deleted", http.MethodDelete, "/1", "", 200, `{"id":"1","message":"recipe deleted"}`)
	api.Check(t, "Given it is already deleted, Then 404", http.MethodDelete, "/1", "", 404, `{"error":"recipe not found","code":"not_found"}`)
}

func TestList(t *testing.T) {
	api, _ := setup(t,
		`{"user":"Ann","title":"Waffles","public":true,"country":"Belgium","mealType":"Dessert","time":30}`,
		`{"user":"Ann","title":"Secret soup","country":"France","mealType":"Lunch","time":10,"isSaved":true}`,
		`{"user":"Bob","title":"Apple pie","public":true,"country":"belgium "}`,
		`{"user":"Bob","title":"Bob's soup","public":false}`)

	for query, expected := range map[string][]string{
		"":                            {"Apple pie", "Waffles"},
		"?user=Ann":                   {"Secret soup", "Waffles", "Apple pie"},
		"?user=Ann&query=%20SOUP":     {"Secret soup"},
		"?country=%20BELGIUM":         {"Apple pie", "Waffles"},
		"?mealType=Dessert":           {"Waffles"},
		"?user=Ann&time=20":           {"Secret soup"},
		"?user=Ann&public=false":      {"Secret soup"},
		"?user=Ann&public=true":       {"Secret soup", "Waffles", "Apple pie"},
		"?user=Ann&isSaved=true":      {"Secret soup"},
		"?user=Ann&isSaved=false":     {"Secret soup", "Waffles", "Apple pie"},
		"?time=soon&public=x&page=no": {"Apple pie", "Waffles"},
		"?page=2":                     {},
	} {
		for _, path := range []string{"/", "/search"} {
			t.Run(path+query, func(t *testing.T) {
				assert.Equal(t, expected, titles(list(t, api, path+query).Recipes))
			})
		}
	}

	t.Run("Given a user, Then all their recipes are returned", func(t *testing.T) {
		recipes := testkit.OK[[]models.RecipeSummary](t, api, http.MethodGet, "/users/Bob", "")
		assert.Equal(t, []string{"Apple pie", "Bob's soup"}, titles(recipes))
	})
}

func TestPages(t *testing.T) {
	var recipes []string
	for i := range 60 {
		recipes = append(recipes, fmt.Sprintf(`{"title":"%02d","public":true}`, i))
	}
	api, _ := setup(t, recipes...)

	first, second := list(t, api, "/"), list(t, api, "/?page=2")

	assert.Len(t, first.Recipes, 50)
	assert.True(t, first.HasNext)
	require.Len(t, second.Recipes, 10)
	assert.Equal(t, "50", second.Recipes[0].Title)
	assert.Equal(t, contracts.RecipesResponse{Total: 60, Page: 2, PageSize: 50, TotalPages: 2, Recipes: second.Recipes}, second)
}

func TestCountries(t *testing.T) {
	api, _ := setup(t, `{"title":"a","country":"Italy"}`, `{"title":"b","country":"Belgium"}`, `{"title":"c","country":"Italy"}`, `{"title":"d"}`)
	assert.Equal(t, []string{"Belgium", "Italy"}, testkit.OK[[]string](t, api, http.MethodGet, "/countries", ""))
}

func TestDatabaseErrors(t *testing.T) {
	api, db := setup(t)
	testkit.Break(t, db, bucket)
	for _, path := range []string{"/", "/search", "/countries", "/users/Ann", "/broken"} {
		assert.Equal(t, http.StatusInternalServerError, api.Call(http.MethodGet, path, "").Code, path)
	}
}
