package online

import (
	"net/http"
	"net/http/httptest"
	"net/url"
	"shopping-list/shared/contracts"
	"shopping-list/shared/models"
	"shopping-list/shared/testkit"
	"strconv"
	"testing"
	"time"

	"github.com/labstack/echo/v4"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

const (
	listPage = `<p class="search-total">50 recepten gevonden</p>
		<div>
			<div class="image"><img src="soup.jpg"></div>
			<div class="info clearfix"><h2><a href="/recipe/1"> Tomato
				soup </a></h2></div>
		</div>
		<div><div class="info clearfix"><h2><a>No link</a></h2></div></div>`

	recipePage = `<h1 itemprop="name"> Tomato  soup </h1>
		<img class="recipe-image" src="soup.jpg">
		<li itemprop="recipeIngredient">2 tomatoes</li><li itemprop="recipeIngredient"> </li>
		<li itemprop="recipeInstructions">Cook</li>
		<span itemprop="calories">100 kcal</span><span itemprop="fiberContent"> 2 g </span>
		<div class="duration-container"><span class="duration">45 min</span></div>
		<div class="yield-container"><span class="yield">4 personen</span></div>`
)

func setup(t *testing.T, status int, page string) (testkit.API, *testkit.Fake) {
	website := testkit.NewFake(t, status, page)
	return testkit.NewAPI(func(routes *echo.Group) { Register(routes, NewSite(website.URL+"/recepten")) }), website
}

func TestRequests(t *testing.T) {
	for path, expected := range map[string]string{
		"/":                                       "/recepten?page=1",
		"/?page=2":                                "/recepten?page=3",
		"/?page=2&kitchen=frans":                  "/recepten/search?kitchen[]=frans&page=3&q=",
		"/?dish[]=soep&special[]=snel":            "/recepten/search?dish[]=soep&page=1&q=&special[]=snel",
		"/search?query=kip+%26+rijst":             "/recepten/search?page=1&q=kip+%26+rijst",
		"/search?course=a&course=%20&page=2":      "/recepten/search?course[]=a&page=2&q=",
		"/search?query=x&kitchen[]=a&kitchen[]=b": "/recepten/search?kitchen[]=a&kitchen[]=b&page=1&q=x",
	} {
		t.Run(path, func(t *testing.T) {
			api, website := setup(t, http.StatusOK, listPage)
			testkit.OK[contracts.GetOnlineRecipesResponse](t, api, http.MethodGet, path, "")

			require.Len(t, website.Requests, 1)
			want, err := url.Parse(expected)
			require.NoError(t, err)
			assert.Equal(t, want.Path, website.Requests[0].URL.Path)
			assert.Equal(t, want.Query(), website.Requests[0].URL.Query())
		})
	}
}

func TestList(t *testing.T) {
	soup := models.OnlineRecipe{Title: "Tomato soup", URL: "/recipe/1", Image: "soup.jpg"}
	withoutTotal := listPage[len(`<p class="search-total">50 recepten gevonden</p>`):]

	for name, tc := range map[string]struct {
		path     string
		status   int
		page     string
		expected contracts.GetOnlineRecipesResponse
	}{
		"Given recipes, Then they are read": {"/search?query=x", http.StatusOK, listPage,
			contracts.GetOnlineRecipesResponse{Page: 1, MaxPages: 3, TotalRecipes: 50, Recipes: []models.OnlineRecipe{soup}}},
		"Given no total, Then the recipes are counted": {"/search?query=x", http.StatusOK, withoutTotal,
			contracts.GetOnlineRecipesResponse{Page: 1, MaxPages: 1, TotalRecipes: 1, Recipes: []models.OnlineRecipe{soup}}},
		"Given no results, Then the list is empty": {"/search?query=x", http.StatusOK, `<div class="noresult"></div>`,
			contracts.GetOnlineRecipesResponse{Page: 1, Recipes: []models.OnlineRecipe{}}},
		"Given an error page after the last one, Then there are no recipes": {"/search?query=x&page=9", http.StatusInternalServerError, `Oops`,
			contracts.GetOnlineRecipesResponse{Page: 9, Recipes: []models.OnlineRecipe{}}},
	} {
		t.Run(name, func(t *testing.T) {
			api, _ := setup(t, tc.status, tc.page)
			assert.Equal(t, tc.expected, testkit.OK[contracts.GetOnlineRecipesResponse](t, api, http.MethodGet, tc.path, ""))
		})
	}
}

func TestDetails(t *testing.T) {
	t.Run("Given a recipe, Then all of it is read", func(t *testing.T) {
		api, website := setup(t, http.StatusOK, recipePage)
		assert.Equal(t, models.OnlineRecipeDetails{
			Title:        "Tomato soup",
			Image:        "soup.jpg",
			Ingredients:  []string{"2 tomatoes"},
			Instructions: []string{"Cook"},
			Nutrition:    models.Nutrition{Calories: "100 kcal", Fiber: "2 g"},
			Source:       website.URL,
			Time:         45,
			Persons:      4,
		}, testkit.OK[models.OnlineRecipeDetails](t, api, http.MethodGet, "/details?url="+website.URL, ""))
	})

	t.Run("Given a time and persons without a number, Then they are 0", func(t *testing.T) {
		api, website := setup(t, http.StatusOK, `<div class="duration-container"><i class="duration">lang min</i></div><div class="yield-container"><i class="yield">veel</i></div>`)
		recipe := testkit.OK[models.OnlineRecipeDetails](t, api, http.MethodGet, "/details?url="+website.URL, "")
		assert.Zero(t, recipe.Time)
		assert.Zero(t, recipe.Persons)
	})

	t.Run("Given a page without ingredients and steps, Then both lists are empty", func(t *testing.T) {
		api, website := setup(t, http.StatusOK, `<h1 itemprop="name">Tips</h1>`)
		recipe := testkit.OK[models.OnlineRecipeDetails](t, api, http.MethodGet, "/details?url="+website.URL, "")
		assert.Equal(t, []string{}, recipe.Ingredients)
		assert.Equal(t, []string{}, recipe.Instructions)
	})
}

func TestOtherWebsite(t *testing.T) {
	inside := testkit.NewFake(t, http.StatusOK, recipePage)
	website := httptest.NewServer(http.RedirectHandler(inside.URL, http.StatusFound))
	defer website.Close()
	api := testkit.NewAPI(func(routes *echo.Group) { Register(routes, NewSite(website.URL)) })

	assert.Equal(t, http.StatusServiceUnavailable, api.Call(http.MethodGet, "/details?url="+website.URL, "").Code)
	assert.Empty(t, inside.Requests)
}

func TestSavedPages(t *testing.T) {
	api, website := setup(t, http.StatusOK, listPage)
	for range 2 {
		testkit.OK[contracts.GetOnlineRecipesResponse](t, api, http.MethodGet, "/", "")
	}
	assert.Len(t, website.Requests, 1, "the second time it is remembered")

	saved := pages{saved: map[string]page{}}
	for i := range maxPages + 1 {
		saved.add(strconv.Itoa(i), nil)
	}
	assert.Len(t, saved.saved, maxPages)
	saved.saved["old"] = page{until: time.Now()}
	_, ok := saved.get("old")
	assert.False(t, ok)
}

func TestErrors(t *testing.T) {
	api, website := setup(t, http.StatusNotFound, "")
	api.Check(t, "Given no query or filter, Then 400", http.MethodGet, "/search", "", 400, `{"error":"query query parameter is required","code":"invalid_request"}`)
	api.Check(t, "Given no url, Then 400", http.MethodGet, "/details", "", 400, `{"error":"url query parameter is required","code":"invalid_request"}`)
	api.Check(t, "Given a page that doesn't exist, Then 404", http.MethodGet, "/details?url="+website.URL, "", 404, `{"error":"online recipe not found","code":"not_found"}`)
	for _, other := range []string{"nothing", ":", "http://169.254.169.254/", "file:///etc/passwd", website.URL + "0", website.URL + "@evil.com"} {
		assert.Equal(t, http.StatusBadRequest, api.Call(http.MethodGet, "/details?url="+url.QueryEscape(other), "").Code, other)
	}

	failing, website := setup(t, http.StatusInternalServerError, "Oops")
	down := `{"error":"the website answered with status 500","code":"website_unavailable"}`
	for _, path := range []string{"/", "/?kitchen=frans", "/search?query=x", "/details?url=" + website.URL} {
		failing.Check(t, "Given the website fails, Then 503 for "+path, http.MethodGet, path, "", 503, down)
	}

	offline := testkit.NewAPI(func(routes *echo.Group) { Register(routes, NewSite("")) })
	assert.Equal(t, http.StatusServiceUnavailable, offline.Call(http.MethodGet, "/", "").Code)
}
