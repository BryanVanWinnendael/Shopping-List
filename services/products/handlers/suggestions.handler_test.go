package handlers

import (
	"errors"
	"net/http"
	"shopping-list/products/services"
	"shopping-list/shared/contracts"
	"shopping-list/shared/tests"
	"testing"
)

type MockSuggestionsService struct {
	err error
}

func (m *MockSuggestionsService) RecordProduct(*contracts.RecordAddedProductRequest) (*contracts.RecordAddedProductResponse, error) {
	return &contracts.RecordAddedProductResponse{}, m.err
}

func (m *MockSuggestionsService) GetSuggestions(string, string) (*contracts.GetSuggestionsResponse, error) {
	return &contracts.GetSuggestionsResponse{}, m.err
}

func TestSuggestionsHandler(t *testing.T) {
	cases := []struct {
		name         string
		body         string
		err          error
		record, list int
	}{
		{"Given a working service, Then return 200", `{}`, nil, http.StatusOK, http.StatusOK},
		{"Given an invalid date, Then return 400", `{}`, services.ErrInvalidDate, http.StatusBadRequest, http.StatusBadRequest},
		{"Given a failing service, Then return 500", `{}`, errors.New("db"), http.StatusInternalServerError, http.StatusInternalServerError},
		{"Given an invalid body, Then return 400", `invalid`, nil, http.StatusBadRequest, http.StatusOK},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			handler := NewSuggestionsHandler(&MockSuggestionsService{err: tc.err})

			c, rec := tests.SetupEcho(http.MethodPost, "/suggestions", []byte(tc.body))
			if err := handler.RecordProduct(c); err != nil || rec.Code != tc.record {
				t.Fatalf("record: expected %d, got %d (%v)", tc.record, rec.Code, err)
			}

			c, rec = tests.SetupEcho(http.MethodGet, "/suggestions/users/user1", nil)
			if err := handler.GetSuggestions(c); err != nil || rec.Code != tc.list {
				t.Fatalf("get: expected %d, got %d (%v)", tc.list, rec.Code, err)
			}
		})
	}
}
