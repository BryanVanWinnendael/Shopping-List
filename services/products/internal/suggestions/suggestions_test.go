package suggestions

import (
	"encoding/json"
	"fmt"
	"net/http"
	"net/url"
	"shopping-list/shared/contracts"
	"shopping-list/shared/models"
	"shopping-list/shared/testkit"
	"testing"
	"time"

	"github.com/labstack/echo/v4"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"go.etcd.io/bbolt"
)

// 2026-12-21 is a Monday.
const monday = "2026-12-21"

func setup(t *testing.T) (testkit.API, *bbolt.DB) {
	db := testkit.DB(t)
	return testkit.NewAPI(func(routes *echo.Group) { Register(routes, NewHistory(db)) }), db
}

// record adds the product the given numbers of days before the date.
func record(t *testing.T, api testkit.API, user, product, date string, daysBefore ...int) {
	t.Helper()
	base, err := time.Parse(time.DateOnly, date)
	require.NoError(t, err)
	for _, days := range daysBefore {
		body, err := json.Marshal(contracts.RecordAddedProductRequest{
			User:    user,
			Product: product,
			Date:    base.AddDate(0, 0, -days).Format(time.DateOnly),
		})
		require.NoError(t, err)
		testkit.OK[contracts.RecordAddedProductResponse](t, api, http.MethodPost, "/", string(body))
	}
}

func suggest(t *testing.T, api testkit.API, user, date string) []models.Suggestion {
	t.Helper()
	return testkit.OK[[]models.Suggestion](t, api, http.MethodGet, "/users/"+url.PathEscape(user)+"?date="+date, "")
}

func TestSuggest(t *testing.T) {
	cases := []struct {
		name string
		// Product with the days before the date on which it was added
		added    map[string][]int
		date     string
		expected []models.Suggestion
	}{
		{"Given milk every Monday, When it is Monday, Then milk is first",
			map[string][]int{"milk": {28, 21, 14, 7}, "bread": {30, 26, 22, 17, 12, 8, 3}}, monday,
			[]models.Suggestion{{Product: "milk", Reason: "weekday"}, {Product: "bread", Reason: "often"}}},
		{"Given bread that is due and added far more often, When it is Monday, Then milk is still first",
			map[string][]int{"milk": {21, 14, 7}, "bread": {40, 37, 34, 31, 28, 25, 22, 19, 16, 13, 10, 4}}, monday,
			[]models.Suggestion{{Product: "milk", Reason: "weekday"}, {Product: "bread", Reason: "due"}}},
		{"Given milk every Monday, When it is Wednesday, Then milk is hidden",
			map[string][]int{"milk": {30, 23, 16, 9, 2}}, "2026-12-23", []models.Suggestion{}},
		{"Given products for Monday and Thursday, When it is Monday, Then it is suggested",
			map[string][]int{"yogurt": {28, 25, 21, 18, 14, 11, 7, 4}}, monday,
			[]models.Suggestion{{Product: "yogurt", Reason: "weekday"}}},
		{"Given a missed Monday, When it is Monday, Then it is still suggested",
			map[string][]int{"milk": {35, 28, 21}}, monday,
			[]models.Suggestion{{Product: "milk", Reason: "weekday"}}},
		{"Given detergent every month, When it is time again, Then it is due",
			map[string][]int{"detergent": {121, 91, 60, 30}}, monday,
			[]models.Suggestion{{Product: "detergent", Reason: "due"}}},
		{"Given detergent every month, When it was just bought, Then it is hidden",
			map[string][]int{"detergent": {95, 65, 35, 5}}, monday, []models.Suggestion{}},
		{"Given a product added almost every day, Then it is not tied to a weekday",
			map[string][]int{"bread": {14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1}}, monday,
			[]models.Suggestion{{Product: "bread", Reason: "often"}}},
		{"Given a product added more often, Then it comes first",
			map[string][]int{"eggs": {40, 25, 21, 10}, "apples": {41, 36, 30, 24, 20, 13, 9, 4}}, monday,
			[]models.Suggestion{{Product: "apples", Reason: "often"}, {Product: "eggs", Reason: "often"}}},
		{"Given a product added once, Then it is hidden",
			map[string][]int{"saffron": {10}}, monday, []models.Suggestion{}},
		{"Given a product added today, Then it is hidden",
			map[string][]int{"milk": {21, 14, 7, 0}}, monday, []models.Suggestion{}},
		{"Given a habit that stopped, Then it is hidden",
			map[string][]int{"diapers": {130, 123, 116, 109}}, monday, []models.Suggestion{}},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			api, _ := setup(t)
			for product, days := range tc.added {
				record(t, api, "Ann", product, tc.date, days...)
			}
			assert.Equal(t, tc.expected, suggest(t, api, "Ann", tc.date))
		})
	}

	t.Run("Given products of another user, Then they are not suggested", func(t *testing.T) {
		api, _ := setup(t)
		assert.Empty(t, suggest(t, api, "Ann", monday))
		record(t, api, "Jan & Piet", "milk", monday, 14, 7)
		assert.Empty(t, suggest(t, api, "Ann", monday))
		assert.Len(t, suggest(t, api, "Jan & Piet", monday), 1)
	})

	t.Run("Given many products, Then the number of suggestions is limited", func(t *testing.T) {
		api, _ := setup(t)
		for i := range maxSuggestions + 5 {
			record(t, api, "Ann", fmt.Sprintf("product %c", 'a'+i), monday, 14, 7)
		}
		assert.Len(t, suggest(t, api, "Ann", monday), maxSuggestions)
	})
}

func TestRecord(t *testing.T) {
	t.Run("Given other amounts and capitals, Then they count as one product", func(t *testing.T) {
		api, _ := setup(t)
		record(t, api, "Ann", "2 kg Apples", monday, 14)
		record(t, api, "Ann", "apples.", monday, 7)
		assert.Equal(t, []models.Suggestion{{Product: "apples", Reason: "often"}}, suggest(t, api, "Ann", monday))
	})

	t.Run("Given the same product twice on one day, Then it counts once", func(t *testing.T) {
		api, _ := setup(t)
		record(t, api, "Ann", "milk", monday, 7, 7)
		assert.Empty(t, suggest(t, api, "Ann", monday))
	})

	t.Run("Given a product from long ago, When another one is added, Then it is forgotten", func(t *testing.T) {
		api, _ := setup(t)
		record(t, api, "Ann", "milk", monday, 500, 450)
		require.Len(t, suggest(t, api, "Ann", "2025-11-20"), 1)
		record(t, api, "Ann", "bread", monday, 0)
		assert.Empty(t, suggest(t, api, "Ann", "2025-11-20"))
	})
}

func TestErrors(t *testing.T) {
	api, db := setup(t)
	invalidDate, invalidProduct := `{"error":"date must be YYYY-MM-DD","code":"invalid_request"}`, `{"error":"product and user cannot be empty","code":"invalid_request"}`
	api.Check(t, "Given an invalid body, Then 400", http.MethodPost, "/", `{`, 400, `{"error":"Invalid body","code":"invalid_request"}`)
	api.Check(t, "Given an invalid date, When recording, Then 400", http.MethodPost, "/", `{"user":"Ann","product":"milk","date":"21/12/2026"}`, 400, invalidDate)
	api.Check(t, "Given an invalid date, When suggesting, Then 400", http.MethodGet, "/users/Ann?date=today", "", 400, invalidDate)
	api.Check(t, "Given no product, Then 400", http.MethodPost, "/", `{"user":"Ann","product":" ","date":"2026-12-21"}`, 400, invalidProduct)
	api.Check(t, "Given no user, Then 400", http.MethodPost, "/", `{"product":"milk","date":"2026-12-21"}`, 400, invalidProduct)

	record(t, api, "Ann", "milk", monday, 7)
	require.NoError(t, db.Update(func(tx *bbolt.Tx) error {
		return tx.Bucket(bucketName).Bucket([]byte("Ann")).Put([]byte("milk"), []byte("{"))
	}))
	assert.Equal(t, http.StatusInternalServerError, api.Call(http.MethodGet, "/users/Ann?date="+monday, "").Code)
	assert.Equal(t, http.StatusInternalServerError, api.Call(http.MethodPost, "/", `{"user":"Ann","product":"milk","date":"2026-12-21"}`).Code)
}

func TestWithoutAmount(t *testing.T) {
	for product, expected := range map[string]string{
		"5 apples": "apples", "2x melk": "melk", "1,5l melk": "melk", "3 x melk": "melk", "500 g gehakt": "gehakt",
		"7up": "7up", "2 limes": "limes", "0% yoghurt": "0% yoghurt", " Milk. ": "Milk", "12": "12", "1/2 brood": "brood",
	} {
		assert.Equal(t, expected, withoutAmount(product), product)
	}
}
