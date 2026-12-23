package services

import (
	"context"
	"errors"
	"io"
	"net/http"
	"net/http/httptest"
	"shopping-list/shared/contracts"
	httphelper "shopping-list/shared/http"
	"shopping-list/shared/models"
	"shopping-list/shared/tests"
	"testing"
	"time"
)

func TestSuggestionsService(t *testing.T) {
	t.Run("Given a user with a space, When GetSuggestions, Then the products service gets the user and date", func(t *testing.T) {
		// given
		var got string
		server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			got = r.URL.Path + "?" + r.URL.RawQuery
			_, _ = io.WriteString(w, `[{"product":"milk","reason":"weekday"}]`)
		}))
		defer server.Close()
		service := NewSuggestionsService(httphelper.NewClient(time.Second, ""), server.URL)

		// when
		result, err := service.GetSuggestions(context.Background(), "user 1", "2026-12-21")

		// then
		if err != nil {
			t.Fatalf("expected no error, got %v", err)
		}
		if got != "/users/user 1?date=2026-12-21" {
			t.Fatalf("unexpected request %q", got)
		}
		if len(*result) != 1 || (*result)[0] != (models.Suggestion{Product: "milk", Reason: "weekday"}) {
			t.Fatalf("unexpected result %v", *result)
		}
	})

	t.Run("Given a working service, When RecordProduct, Then success", func(t *testing.T) {
		service := NewSuggestionsService(tests.MockJSONResponse(200, []byte(`{"message":"ok"}`)), "http://test")

		if _, err := service.RecordProduct(context.Background(), &contracts.RecordAddedProductRequest{}); err != nil {
			t.Fatalf("expected no error, got %v", err)
		}
	})

	t.Run("Given the service is down, Then return error", func(t *testing.T) {
		service := NewSuggestionsService(tests.MockError(errors.New("network error")), "http://test")

		if _, err := service.RecordProduct(context.Background(), &contracts.RecordAddedProductRequest{}); err == nil {
			t.Fatal("expected an error")
		}
		if _, err := service.GetSuggestions(context.Background(), "user1", "2026-12-21"); err == nil {
			t.Fatal("expected an error")
		}
	})
}
