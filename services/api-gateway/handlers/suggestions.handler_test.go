package handlers

import (
	"context"
	"errors"
	"net/http"
	"shopping-list/shared/contracts"
	"shopping-list/shared/tests"
	"testing"
)

type MockSuggestionsService struct {
	err error
}

func (m *MockSuggestionsService) RecordProduct(context.Context, *contracts.RecordAddedProductRequest) (*contracts.RecordAddedProductResponse, error) {
	return &contracts.RecordAddedProductResponse{}, m.err
}

func (m *MockSuggestionsService) GetSuggestions(context.Context, string, string) (*contracts.GetSuggestionsResponse, error) {
	return &contracts.GetSuggestionsResponse{}, m.err
}

func TestRecordProduct(t *testing.T) {
	valid := `{"user":"user1","product":"milk","date":"2026-12-21"}`

	for name, tc := range map[string]struct {
		body   string
		err    error
		status int
	}{
		"Given a valid request, Then return 200":   {valid, nil, http.StatusOK},
		"Given an invalid body, Then return 400":   {`invalid`, nil, http.StatusBadRequest},
		"Given missing fields, Then return 400":    {`{"user":"user1"}`, nil, http.StatusBadRequest},
		"Given a failing service, Then return 500": {valid, errors.New("down"), http.StatusInternalServerError},
	} {
		t.Run(name, func(t *testing.T) {
			c, rec := tests.SetupEcho(http.MethodPost, "/suggestions", []byte(tc.body))
			handler := NewSuggestionsHandler(&MockSuggestionsService{err: tc.err})

			if err := handler.RecordProduct(c); err != nil || rec.Code != tc.status {
				t.Fatalf("expected %d, got %d (%v)", tc.status, rec.Code, err)
			}
		})
	}
}

func TestGetSuggestions(t *testing.T) {
	for name, tc := range map[string]struct {
		user, query string
		err         error
		status      int
	}{
		"Given a user and date, Then return 200":   {"user1", "?date=2026-12-21", nil, http.StatusOK},
		"Given no user, Then return 400":           {"", "?date=2026-12-21", nil, http.StatusBadRequest},
		"Given no date, Then return 400":           {"user1", "", nil, http.StatusBadRequest},
		"Given a failing service, Then return 500": {"user1", "?date=2026-12-21", errors.New("down"), http.StatusInternalServerError},
	} {
		t.Run(name, func(t *testing.T) {
			c, rec := tests.SetupEcho(http.MethodGet, "/suggestions/users"+tc.query, nil)
			c.SetParamNames("user")
			c.SetParamValues(tc.user)
			handler := NewSuggestionsHandler(&MockSuggestionsService{err: tc.err})

			if err := handler.GetSuggestions(c); err != nil || rec.Code != tc.status {
				t.Fatalf("expected %d, got %d (%v)", tc.status, rec.Code, err)
			}
		})
	}
}
