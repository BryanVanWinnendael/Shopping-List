package notifications

import (
	"net/http"
	"shopping-list/shared/httpclient"
	"shopping-list/shared/models"
	"shopping-list/shared/testkit"
	"testing"
	"time"

	"github.com/labstack/echo/v4"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"go.etcd.io/bbolt"
)

const bucket = "notifications"

// setup returns the service with these subscriptions, and a fake Expo.
func setup(t *testing.T, subscriptions ...string) (testkit.API, *testkit.Fake, *bbolt.DB) {
	db := testkit.DB(t)
	fake := testkit.NewFake(t, http.StatusOK, `{}`)
	expo := NewExpo(httpclient.New(time.Second, ""))
	expo.url = fake.URL

	api := testkit.NewAPI(func(routes *echo.Group) { Register(routes, db, bucket, expo) })
	for _, subscription := range subscriptions {
		testkit.OK[models.Notification](t, api, http.MethodPost, "/", subscription)
	}
	return api, fake, db
}

func getAll(t *testing.T, api testkit.API, path string) []models.Notification {
	return testkit.OK[[]models.Notification](t, api, http.MethodGet, path, "")
}

func TestSubscriptions(t *testing.T) {
	api, _, _ := setup(t,
		`{"user":"Ann","type":"added","token":"1"}`,
		`{"user":"Ann","type":"timed","token":"1"}`,
		`{"user":"Jan & Piet","type":"added","token":"2"}`)

	assert.Len(t, getAll(t, api, "/"), 3)
	assert.Len(t, getAll(t, api, "/users/Ann"), 2)
	assert.Len(t, getAll(t, api, "/users/Jan%20%26%20Piet"), 1)
	assert.Empty(t, getAll(t, api, "/users/Bob"))

	api.Check(t, "Given an invalid body, When subscribing, Then 400", http.MethodPost, "/", `{`, 400, `{"error":"Invalid body","code":"invalid_request"}`)
	api.Check(t, "Given a subscription, When unsubscribing, Then 200", http.MethodDelete, "/Ann/added", "", 200,
		`{"message":"notification unsubscribed","type":"added","user":"Ann"}`)
	api.Check(t, "Given no subscription, When unsubscribing, Then 404", http.MethodDelete, "/Ann/added", "", 404,
		`{"error":"record not found","code":"not_found"}`)
	assert.Len(t, getAll(t, api, "/"), 2)
}

func TestPush(t *testing.T) {
	subscriptions := []string{
		`{"user":"Ann","type":"added","token":"ann"}`,
		`{"user":"Ann","type":"timed","token":"ann"}`,
		`{"user":"Bob","type":"added","token":"bob"}`,
		`{"user":"Bob","type":"removed","token":"bob"}`,
		`{"user":"Bob","type":"timed","token":"bob"}`,
	}

	cases := []struct {
		name, path, body string
		answer           string
		sent             []string
	}{
		{"Given Ann added a product, Then the others are told", "/push/added/Ann", `{}`,
			`{"message":"notification pushed to user","type":"added","user":"Ann"}`,
			[]string{`{"to":"bob","title":"Shopping List","body":"Ann added something to the list"}`}},
		{"Given Ann removed a product, Then the others are told", "/push/removed/Ann", ``,
			`{"message":"notification pushed to user","type":"removed","user":"Ann"}`,
			[]string{`{"to":"bob","title":"Shopping List","body":"Ann removed something from the list"}`}},
		{"Given weekly products of Ann, Then only Ann is told", "/push/timed/Ann", `{}`,
			`{"message":"notification pushed to user","type":"timed","user":"Ann"}`,
			[]string{`{"to":"ann","title":"Shopping List","body":"Your weekly items have been added to the shopping list"}`}},
		{"Given development, Then only the user is told", "/push/added/Ann", `{"env":"dev"}`,
			`{"message":"[DEV] notification pushed to user","type":"added","user":"Ann"}`,
			[]string{`{"to":"ann","title":"[DEV] Shopping List","body":"Ann added something to the list"}`}},
		{"Given a text for all, Then everyone gets it", "/push/timed/All", `{"text":"Hello"}`,
			`{"message":"notification pushed to all users","type":"timed"}`,
			[]string{`{"to":"ann","title":"Shopping List","body":"Hello"}`, `{"to":"bob","title":"Shopping List","body":"Hello"}`}},
		{"Given an unknown type, Then nobody is told", "/push/other/Ann", `{}`,
			`{"message":"notification pushed to user","type":"other","user":"Ann"}`, nil},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			api, fake, _ := setup(t, subscriptions...)

			api.Check(t, "answer", http.MethodPost, tc.path, tc.body, 200, tc.answer)

			var sent []string
			for _, request := range fake.Requests {
				sent = append(sent, request.Text)
			}
			assert.ElementsMatch(t, tc.sent, sent)
		})
	}

	t.Run("Given Expo fails, Then it still answers", func(t *testing.T) {
		api, _, _ := setup(t, subscriptions...)
		failing := testkit.NewFake(t, http.StatusInternalServerError, "")
		expo := &Expo{client: httpclient.New(time.Second, ""), url: failing.URL}
		expo.push([]models.Notification{{User: "Ann"}, {User: "Bob"}}, message{})

		require.Len(t, failing.Requests, 2)
		assert.Equal(t, http.StatusBadRequest, api.Call(http.MethodPost, "/push/added/Ann", `{`).Code)
	})
}

func TestDatabaseErrors(t *testing.T) {
	api, _, db := setup(t)
	testkit.Break(t, db, bucket)

	for path, method := range map[string]string{
		"/": http.MethodGet, "/users/Ann": http.MethodGet, "/Ann/added": http.MethodDelete, "/push/added/Ann": http.MethodPost,
	} {
		assert.Equal(t, http.StatusInternalServerError, api.Call(method, path, "").Code, path)
	}
}
