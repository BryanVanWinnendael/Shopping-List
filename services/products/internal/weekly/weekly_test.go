package weekly

import (
	"context"
	"errors"
	"net/http"
	"shopping-list/shared/httpclient"
	"shopping-list/shared/models"
	"shopping-list/shared/testkit"
	"strings"
	"testing"
	"time"

	"github.com/labstack/echo/v4"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"go.etcd.io/bbolt"
)

const bucket = "cron"

func setup(t *testing.T) (testkit.API, *Products, *bbolt.DB) {
	db := testkit.DB(t)
	products := NewProducts(db, bucket)
	return testkit.NewAPI(func(routes *echo.Group) { Register(routes, products) }), products, db
}

func TestProducts(t *testing.T) {
	api, products, _ := setup(t)
	require.NoError(t, products.Put("1", models.WeeklyProduct{Id: "1", User: "Bob", Product: "bread", Category: "bread"}))

	created := testkit.OK[models.WeeklyProduct](t, api, http.MethodPost, "/", `{"user":"Ann","product":"milk","category":"dairy"}`)

	assert.NotEmpty(t, created.Id)
	assert.Equal(t, models.WeeklyProduct{Id: created.Id, User: "Ann", Product: "milk", Category: "dairy"}, created)
	assert.Len(t, testkit.OK[[]models.WeeklyProduct](t, api, http.MethodGet, "/", ""), 2)
	assert.Equal(t, []models.WeeklyProduct{created}, testkit.OK[[]models.WeeklyProduct](t, api, http.MethodGet, "/users/Ann", ""))

	api.Check(t, "Given a new category, Then it is saved", http.MethodPut, "/1/category", `{"category":"snacks"}`, 200, `{"id":"1","user":"Bob","product":"bread","category":"snacks"}`)
	api.Check(t, "When opened again, Then it is still there", http.MethodGet, "/users/Bob", "", 200, `[{"id":"1","user":"Bob","product":"bread","category":"snacks"}]`)
	api.Check(t, "Given no category, Then 400", http.MethodPut, "/1/category", `{}`, 400, `{"error":"category cannot be empty","code":"invalid_request"}`)
	api.Check(t, "Given an invalid category, Then 400", http.MethodPut, "/1/category", `{`, 400, `{"error":"Invalid body","code":"invalid_request"}`)
	api.Check(t, "Given an unknown product, When updating, Then 404", http.MethodPut, "/2/category", `{"category":"x"}`, 404, `{"error":"weekly product not found","code":"not_found"}`)
	api.Check(t, "Given a product, Then it is deleted", http.MethodDelete, "/1", "", 200, `{"id":"1","message":"weekly product deleted"}`)
	api.Check(t, "Given it is already deleted, Then 404", http.MethodDelete, "/1", "", 404, `{"error":"weekly product not found","code":"not_found"}`)
	api.Check(t, "Given an invalid body, When creating, Then 400", http.MethodPost, "/", `{`, 400, `{"error":"Invalid body","code":"invalid_request"}`)
}

// fakeList is a shopping list that isn't in Firebase.
type fakeList struct {
	products map[string]ListProduct
	err      error
}

func (l *fakeList) Add(_ context.Context, product ListProduct) error {
	l.products[product.Id] = product
	return l.err
}

func (l *fakeList) All(context.Context) (map[string]ListProduct, error) {
	return l.products, l.err
}

func setupJobs(t *testing.T, status int, list *fakeList) (Jobs, *testkit.Fake, *bbolt.DB) {
	_, products, db := setup(t)
	notifications := testkit.NewFake(t, status, "{}")
	return Jobs{products, list, NewNotifier(httpclient.New(time.Second, ""), notifications.URL)}, notifications, db
}

func TestAddToList(t *testing.T) {
	for name, tc := range map[string]struct {
		status int
		err    error
	}{
		"Given weekly products, Then they are added and their users are told": {http.StatusOK, nil},
		"Given notifications fail, Then the products are still added":         {http.StatusInternalServerError, nil},
		"Given Firebase fails for one product, Then the others are tried":     {http.StatusOK, errors.New("offline")},
	} {
		t.Run(name, func(t *testing.T) {
			list := &fakeList{products: map[string]ListProduct{}, err: tc.err}
			jobs, notifications, _ := setupJobs(t, tc.status, list)
			require.NoError(t, jobs.Products.Put("1", models.WeeklyProduct{User: "Ann", Product: "milk", Category: "dairy"}))
			require.NoError(t, jobs.Products.Put("2", models.WeeklyProduct{User: "Ann", Product: "bread"}))
			require.NoError(t, jobs.Products.Put("3", models.WeeklyProduct{User: "Jan & Piet", Product: "eggs"}))

			require.NoError(t, jobs.addToList(t.Context()))

			var names, paths []string
			for id, product := range list.products {
				names = append(names, product.Name)
				if product.Name == "milk" {
					assert.InDelta(t, time.Now().UnixMilli(), product.Date, 5000, "the app uses milliseconds")
					assert.Equal(t, ListProduct{Name: "milk", Type: "text", User: "Ann", Date: product.Date, Id: id, Category: "dairy"}, product)
				}
			}
			for _, request := range notifications.Requests {
				paths = append(paths, request.URL.Path)
				assert.JSONEq(t, `{}`, request.Text)
			}
			assert.ElementsMatch(t, []string{"milk", "bread", "eggs"}, names)
			assert.ElementsMatch(t, []string{"/push/timed/Ann", "/push/timed/Jan & Piet"}, paths)
		})
	}
}

func TestRemind(t *testing.T) {
	old, recent := ListProduct{Date: time.Now().AddDate(0, 0, -3).UnixMilli()}, ListProduct{Date: time.Now().UnixMilli()}

	for name, tc := range map[string]struct {
		products map[string]ListProduct
		sent     string
	}{
		"Given one product, Then the text is about one product": {map[string]ListProduct{"1": old, "2": recent},
			`{"text":"You have 1 product in your shopping list. Don't forget to check it out!"}`},
		"Given more products, Then the text has the number": {map[string]ListProduct{"1": old, "2": old, "3": recent},
			`{"text":"You have 2 products in your shopping list. Don't forget to check them out!"}`},
		"Given only recent products, Then nothing is sent": {map[string]ListProduct{"1": recent}, ""},
	} {
		t.Run(name, func(t *testing.T) {
			jobs, notifications, _ := setupJobs(t, http.StatusOK, &fakeList{products: tc.products})

			require.NoError(t, jobs.remind(t.Context()))

			if tc.sent == "" {
				assert.Empty(t, notifications.Requests)
				return
			}
			require.Len(t, notifications.Requests, 1)
			assert.Equal(t, "/push/timed/All", notifications.Requests[0].URL.Path)
			assert.JSONEq(t, tc.sent, notifications.Requests[0].Text)
		})
	}

	t.Run("Given Firebase fails, Then return an error", func(t *testing.T) {
		jobs, _, _ := setupJobs(t, http.StatusOK, &fakeList{err: errors.New("offline")})
		assert.EqualError(t, jobs.remind(t.Context()), "offline")
	})
}

func TestFirebase(t *testing.T) {
	firebase := testkit.NewFake(t, http.StatusOK, `{"1":{"id":"1","name":"milk","date":5}}`)
	t.Setenv("FIREBASE_DATABASE_EMULATOR_HOST", strings.Replace(firebase.URL, "http://127.0.0.1", "localhost", 1)+"?ns=test")
	list := MustConnect("", "")

	require.NoError(t, list.Add(t.Context(), ListProduct{Id: "2", Name: "bread"}))
	products, err := list.All(t.Context())

	require.NoError(t, err)
	assert.Equal(t, map[string]ListProduct{"1": {Id: "1", Name: "milk", Date: 5}}, products)
	require.Len(t, firebase.Requests, 2)
	assert.Equal(t, "/products/2.json", firebase.Requests[0].URL.Path)
	assert.JSONEq(t, `{"id":"2","name":"bread","type":"","user":"","date":0,"category":""}`, firebase.Requests[0].Text)
}

func TestSchedule(t *testing.T) {
	list := &fakeList{products: map[string]ListProduct{"1": {}}}
	jobs, _, _ := setupJobs(t, http.StatusOK, list)
	assert.NotPanics(t, func() { jobs.MustSchedule("0 0 1 1 *", "0 0 1 1 *") })
}

func TestDatabaseErrors(t *testing.T) {
	api, products, db := setup(t)
	testkit.Break(t, db, bucket)
	assert.Equal(t, http.StatusInternalServerError, api.Call(http.MethodGet, "/", "").Code)
	assert.Equal(t, http.StatusInternalServerError, api.Call(http.MethodGet, "/users/Ann", "").Code)
	assert.Error(t, Jobs{Products: products}.addToList(t.Context()))
}
