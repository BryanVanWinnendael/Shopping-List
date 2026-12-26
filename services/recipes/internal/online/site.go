package online

import (
	"context"
	"fmt"
	"net/http"
	"net/url"
	"shopping-list/shared/apierror"
	"shopping-list/shared/contracts"
	"shopping-list/shared/models"
	"strconv"
	"strings"
	"time"

	"github.com/PuerkitoBio/goquery"
)

// recipesPerPage is how many recipes the website shows on a page.
const recipesPerPage = 24

// Site is the website with the recipes.
type Site struct {
	url    string
	client *http.Client
}

func NewSite(url string) *Site {
	return &Site{url: url, client: &http.Client{Timeout: 30 * time.Second}}
}

// Browse returns a page of all recipes. The first page is 0.
func (s *Site) Browse(ctx context.Context, filter models.OnlineRecipeFilter, page int) (*contracts.GetOnlineRecipesResponse, error) {
	params := url.Values{"page": {strconv.Itoa(page + 1)}}
	if !filter.Active() {
		return s.list(ctx, s.url+"?"+params.Encode(), page, page <= 0)
	}

	// The website only filters when searching, so search for nothing.
	params.Set("q", "")
	addFilter(params, filter)
	return s.list(ctx, s.url+"/search?"+params.Encode(), page, page <= 0)
}

// Search returns a page of the recipes that match. The first page is 1.
func (s *Site) Search(ctx context.Context, query string, filter models.OnlineRecipeFilter, page int) (*contracts.GetOnlineRecipesResponse, error) {
	params := url.Values{"q": {query}, "page": {strconv.Itoa(page)}}
	addFilter(params, filter)
	return s.list(ctx, s.url+"/search?"+params.Encode(), page, page <= 1)
}

func addFilter(params url.Values, filter models.OnlineRecipeFilter) {
	for name, values := range map[string][]string{
		"kitchen[]": filter.Kitchens,
		"course[]":  filter.Courses,
		"dish[]":    filter.Dishes,
		"special[]": filter.Specials,
	} {
		for _, value := range values {
			if value = strings.TrimSpace(value); value != "" {
				params.Add(name, value)
			}
		}
	}
}

func (s *Site) list(ctx context.Context, url string, page int, isFirst bool) (*contracts.GetOnlineRecipesResponse, error) {
	document, status, err := s.load(ctx, url)
	if err != nil {
		return nil, err
	}
	if isFirst && status >= http.StatusBadRequest && status != http.StatusNotFound {
		return nil, unavailable(status)
	}
	// The website also answers with an error for a page after the last one. That is just a page without recipes.
	if document.Find("div.noresult").Length() > 0 {
		return &contracts.GetOnlineRecipesResponse{Page: page, Recipes: []models.OnlineRecipe{}}, nil
	}

	recipes := []models.OnlineRecipe{}
	document.Find("div.info.clearfix").Each(func(_ int, info *goquery.Selection) {
		link := info.Find("h2 a")
		if href, ok := link.Attr("href"); ok {
			recipes = append(recipes, models.OnlineRecipe{
				Title: text(link),
				URL:   href,
				Image: info.Parent().Find("div.image img").AttrOr("src", ""),
			})
		}
	})

	// Looks like "1234 recepten gevonden".
	total, ok := firstNumber(text(document.Find("p.search-total").First()))
	if !ok {
		total = len(recipes)
	}
	return &contracts.GetOnlineRecipesResponse{
		Page:         page,
		MaxPages:     (total + recipesPerPage - 1) / recipesPerPage,
		TotalRecipes: total,
		Recipes:      recipes,
	}, nil
}

// Details reads the page of one recipe.
func (s *Site) Details(ctx context.Context, url string) (*contracts.GetOnlineRecipeDetailsResponse, error) {
	document, status, err := s.load(ctx, url)
	if err != nil {
		return nil, err
	}
	if status == http.StatusNotFound || status == http.StatusGone {
		return nil, apierror.NotFound("online recipe not found")
	}
	if status != http.StatusOK {
		return nil, unavailable(status)
	}

	property := func(name string) string {
		return strings.TrimSpace(document.Find(`[itemprop="` + name + `"]`).First().Text())
	}
	items := func(name string) []string {
		items := []string{}
		document.Find(`li[itemprop="` + name + `"]`).Each(func(_ int, item *goquery.Selection) {
			if item := text(item); item != "" {
				items = append(items, item)
			}
		})
		return items
	}

	// Look like "45 min" and "4 personen".
	var minutes int
	if duration, ok := strings.CutSuffix(strings.ToUpper(text(document.Find(".duration-container .duration"))), "MIN"); ok {
		minutes, _ = strconv.Atoi(strings.TrimSpace(duration))
	}
	persons, _ := firstNumber(text(document.Find(".yield-container .yield")))

	return &contracts.GetOnlineRecipeDetailsResponse{
		Title:        text(document.Find(`h1[itemprop="name"]`).First()),
		Image:        document.Find("img.recipe-image").AttrOr("src", ""),
		Ingredients:  items("recipeIngredient"),
		Instructions: items("recipeInstructions"),
		Nutrition: models.Nutrition{
			Calories:      property("calories"),
			Carbohydrates: property("carbohydrateContent"),
			Sugars:        property("sugarContent"),
			Fat:           property("fatContent"),
			SaturatedFat:  property("saturatedFatContent"),
			Protein:       property("proteinContent"),
			Fiber:         property("fiberContent"),
		},
		Source:  url,
		Time:    minutes,
		Persons: persons,
	}, nil
}

func (s *Site) load(ctx context.Context, url string) (*goquery.Document, int, error) {
	request, err := http.NewRequestWithContext(ctx, http.MethodGet, url, nil)
	if err != nil {
		return nil, 0, apierror.BadRequest(err.Error(), "url")
	}
	response, err := s.client.Do(request)
	if err != nil {
		return nil, 0, apierror.WebsiteUnavailable(err.Error())
	}
	defer response.Body.Close()

	document, err := goquery.NewDocumentFromReader(response.Body)
	return document, response.StatusCode, err
}

func unavailable(status int) error {
	return apierror.WebsiteUnavailable(fmt.Sprintf("the website answered with status %d", status))
}

// text returns the text on the page without the extra spaces and line breaks.
func text(selection *goquery.Selection) string {
	return strings.Join(strings.Fields(selection.Text()), " ")
}

func firstNumber(text string) (int, bool) {
	first, _, _ := strings.Cut(text, " ")
	number, err := strconv.Atoi(first)
	return number, err == nil
}
