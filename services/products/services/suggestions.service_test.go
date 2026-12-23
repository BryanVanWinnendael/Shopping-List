package services

import (
	"errors"
	"shopping-list/shared/contracts"
	"shopping-list/shared/models"
	"shopping-list/shared/tests"
	"slices"
	"testing"
	"time"
)

// 2026-12-21 is a Monday.
const monday = "2026-12-21"

func setupSuggestions(t *testing.T) *SuggestionsService {
	return NewSuggestionsService(tests.SetupDB(t, "suggestions-test.db", "test-bucket"))
}

// record adds the product the given numbers of days before the date.
func record(t *testing.T, service *SuggestionsService, user string, product string, date string, daysBefore ...int) {
	t.Helper()
	base, _ := time.Parse(dateLayout, date)
	for _, days := range daysBefore {
		_, err := service.RecordProduct(&contracts.RecordAddedProductRequest{
			User:    user,
			Product: product,
			Date:    base.AddDate(0, 0, -days).Format(dateLayout),
		})
		if err != nil {
			t.Fatalf("expected no error, got %v", err)
		}
	}
}

func suggest(t *testing.T, service *SuggestionsService, user string, date string) []models.Suggestion {
	t.Helper()
	result, err := service.GetSuggestions(user, date)
	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}
	return *result
}

func TestGetSuggestions(t *testing.T) {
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
			map[string][]int{"milk": {30, 23, 16, 9, 2}}, "2026-12-23", nil},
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
			map[string][]int{"detergent": {95, 65, 35, 5}}, monday, nil},
		{"Given a product added almost every day, Then it is not tied to a weekday",
			map[string][]int{"bread": {14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1}}, monday,
			[]models.Suggestion{{Product: "bread", Reason: "often"}}},
		{"Given a product added more often, Then it comes first",
			map[string][]int{"eggs": {40, 25, 21, 10}, "apples": {41, 36, 30, 24, 20, 13, 9, 4}}, monday,
			[]models.Suggestion{{Product: "apples", Reason: "often"}, {Product: "eggs", Reason: "often"}}},
		{"Given a product added once, Then it is hidden",
			map[string][]int{"saffron": {10}}, monday, nil},
		{"Given a product added today, Then it is hidden",
			map[string][]int{"milk": {21, 14, 7, 0}}, monday, nil},
		{"Given a habit that stopped, Then it is hidden",
			map[string][]int{"diapers": {130, 123, 116, 109}}, monday, nil},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			// given
			service := setupSuggestions(t)
			for product, days := range tc.added {
				record(t, service, "user1", product, tc.date, days...)
			}

			// when
			result := suggest(t, service, "user1", tc.date)

			// then
			if !slices.Equal(result, tc.expected) {
				t.Fatalf("expected %v, got %v", tc.expected, result)
			}
		})
	}

	t.Run("Given products of another user, Then they are not suggested", func(t *testing.T) {
		service := setupSuggestions(t)
		record(t, service, "user1", "milk", monday, 14, 7)

		if result := suggest(t, service, "user2", monday); result == nil || len(result) != 0 {
			t.Fatalf("expected an empty list, got %v", result)
		}
	})

	t.Run("Given many products, Then the number of suggestions is limited", func(t *testing.T) {
		service := setupSuggestions(t)
		for i := range maxSuggestions + 5 {
			record(t, service, "user1", "product "+string(rune('a'+i)), monday, 14, 7)
		}

		if result := suggest(t, service, "user1", monday); len(result) != maxSuggestions {
			t.Fatalf("expected %d, got %d", maxSuggestions, len(result))
		}
	})

	t.Run("Given an invalid date, Then return error", func(t *testing.T) {
		if _, err := setupSuggestions(t).GetSuggestions("user1", "today"); !errors.Is(err, ErrInvalidDate) {
			t.Fatalf("expected ErrInvalidDate, got %v", err)
		}
	})
}

func TestRecordProduct(t *testing.T) {
	t.Run("Given other amounts and capitals, Then they count as one product", func(t *testing.T) {
		service := setupSuggestions(t)
		record(t, service, "user1", "2 kg Apples", monday, 14)
		record(t, service, "user1", "apples.", monday, 7)

		result := suggest(t, service, "user1", monday)
		if !slices.Equal(result, []models.Suggestion{{Product: "apples", Reason: "often"}}) {
			t.Fatalf("expected apples once, got %v", result)
		}
	})

	t.Run("Given the same product twice on one day, Then it counts once", func(t *testing.T) {
		service := setupSuggestions(t)
		record(t, service, "user1", "milk", monday, 7, 7)

		if result := suggest(t, service, "user1", monday); len(result) != 0 {
			t.Fatalf("expected no suggestions, got %v", result)
		}
	})

	t.Run("Given a product from long ago, When another one is added, Then it is forgotten", func(t *testing.T) {
		service := setupSuggestions(t)
		record(t, service, "user1", "milk", monday, 500, 450)
		record(t, service, "user1", "bread", monday, 0)

		if result := suggest(t, service, "user1", "2025-10-05"); len(result) != 0 {
			t.Fatalf("expected milk to be forgotten, got %v", result)
		}
	})

	t.Run("Given invalid requests, Then return error", func(t *testing.T) {
		service := setupSuggestions(t)
		for _, request := range []contracts.RecordAddedProductRequest{
			{User: "user1", Product: "milk", Date: "21/12/2026"},
			{User: "user1", Product: " ", Date: monday},
			{User: "", Product: "milk", Date: monday},
		} {
			if _, err := service.RecordProduct(&request); err == nil {
				t.Fatalf("expected an error for %v", request)
			}
		}
	})
}

func TestWithoutAmount(t *testing.T) {
	for product, expected := range map[string]string{
		"5 apples": "apples", "2x melk": "melk", "1,5l melk": "melk", "3 x melk": "melk", "500 g gehakt": "gehakt",
		"7up": "7up", "2 limes": "limes", "0% yoghurt": "0% yoghurt", " Milk. ": "Milk", "12": "12", "1/2 brood": "brood",
	} {
		if result := withoutAmount(product); result != expected {
			t.Errorf("%q: expected %q, got %q", product, expected, result)
		}
	}
}
