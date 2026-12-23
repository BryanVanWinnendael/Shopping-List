package handlers

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"testing"

	"shopping-list/shared/contracts"
	"shopping-list/shared/tests"
)

type MockWeeklyProductsService struct {
	CreateWeeklyProductFunc         func(ctx context.Context, request *contracts.CreateWeeklyProductRequest) (*contracts.CreateWeeklyProductResponse, error)
	GetAllWeeklyProductsFunc        func(ctx context.Context) (*contracts.GetAllWeeklyProductsResponse, error)
	DeleteWeeklyProductFunc         func(ctx context.Context, id string) (*contracts.DeleteWeeklyProductResponse, error)
	GetWeeklyProductsByUserFunc     func(ctx context.Context, user string) (*contracts.GetWeeklyProductsByUserResponse, error)
	UpdateWeeklyProductCategoryFunc func(ctx context.Context, id string, request *contracts.UpdateWeeklyProductCategoryRequest) (*contracts.UpdateWeeklyProductCategoryResponse, error)
}

func TestCreateWeeklyProduct(t *testing.T) {
	t.Run("Given invalid body, When CreateWeeklyProduct, Then returns 400", func(t *testing.T) {
		// given
		c, rec := tests.SetupEcho(http.MethodPost, "/weekly", []byte("invalid-json"))

		handler := NewWeeklyProductsHandler(&MockWeeklyProductsService{})

		// when
		err := handler.CreateWeeklyProduct(c)

		// then
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}

		if rec.Code != http.StatusBadRequest {
			t.Fatalf("expected 400, got %d", rec.Code)
		}
	})

	t.Run("Given missing fields, When CreateWeeklyProduct, Then returns 400", func(t *testing.T) {
		// given
		body, _ := json.Marshal(contracts.CreateWeeklyProductRequest{})

		c, rec := tests.SetupEcho(http.MethodPost, "/weekly", body)

		handler := NewWeeklyProductsHandler(&MockWeeklyProductsService{})

		// when
		err := handler.CreateWeeklyProduct(c)

		// then
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}

		if rec.Code != http.StatusBadRequest {
			t.Fatalf("expected 400, got %d", rec.Code)
		}
	})

	t.Run("Given valid request, When CreateWeeklyProduct, Then returns 200", func(t *testing.T) {
		// given
		body, _ := json.Marshal(contracts.CreateWeeklyProductRequest{
			Product:  "test",
			Category: "work",
			User:     "user1",
		})

		c, rec := tests.SetupEcho(http.MethodPost, "/weekly", body)

		handler := NewWeeklyProductsHandler(&MockWeeklyProductsService{})

		// when
		err := handler.CreateWeeklyProduct(c)

		// then
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}

		if rec.Code != http.StatusOK {
			t.Fatalf("expected 200, got %d", rec.Code)
		}
	})

	t.Run("Given service error, When CreateWeeklyProduct, Then returns 500", func(t *testing.T) {
		// given
		body, _ := json.Marshal(contracts.CreateWeeklyProductRequest{
			Product:  "test",
			Category: "work",
			User:     "user1",
		})

		c, rec := tests.SetupEcho(http.MethodPost, "/weekly", body)

		handler := NewWeeklyProductsHandler(&MockWeeklyProductsService{
			CreateWeeklyProductFunc: func(
				context.Context,
				*contracts.CreateWeeklyProductRequest,
			) (*contracts.CreateWeeklyProductResponse, error) {
				return nil, errors.New("db error")
			},
		})

		// when
		err := handler.CreateWeeklyProduct(c)

		// then
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}

		if rec.Code != http.StatusInternalServerError {
			t.Fatalf("expected 500, got %d", rec.Code)
		}
	})
}

func TestGetAllWeeklyProducts(t *testing.T) {
	t.Run("Given success, When GetAllWeeklyProducts, Then returns 200", func(t *testing.T) {
		// given
		c, rec := tests.SetupEcho(http.MethodGet, "/weekly", nil)

		handler := NewWeeklyProductsHandler(&MockWeeklyProductsService{})

		// when
		err := handler.GetAllWeeklyProducts(c)

		// then
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}

		if rec.Code != http.StatusOK {
			t.Fatalf("expected 200, got %d", rec.Code)
		}
	})

	t.Run("Given service error, When GetAllWeeklyProducts, Then returns 500", func(t *testing.T) {
		// given
		c, rec := tests.SetupEcho(http.MethodGet, "/weekly", nil)

		handler := NewWeeklyProductsHandler(&MockWeeklyProductsService{
			GetAllWeeklyProductsFunc: func(
				context.Context,
			) (*contracts.GetAllWeeklyProductsResponse, error) {
				return nil, errors.New("error")
			},
		})

		// when
		err := handler.GetAllWeeklyProducts(c)

		// then
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}

		if rec.Code != http.StatusInternalServerError {
			t.Fatalf("expected 500, got %d", rec.Code)
		}
	})
}

func TestDeleteWeeklyProduct(t *testing.T) {
	t.Run("Given missing id, When DeleteWeeklyProduct, Then returns 400", func(t *testing.T) {
		// given
		c, rec := tests.SetupEcho(http.MethodDelete, "/weekly", nil)

		handler := NewWeeklyProductsHandler(&MockWeeklyProductsService{})

		// when
		err := handler.DeleteWeeklyProduct(c)

		// then
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}

		if rec.Code != http.StatusBadRequest {
			t.Fatalf("expected 400, got %d", rec.Code)
		}
	})

	t.Run("Given valid id, When DeleteWeeklyProduct, Then returns 200", func(t *testing.T) {
		// given
		c, rec := tests.SetupEcho(http.MethodDelete, "/weekly/1", nil)
		c.SetParamNames("id")
		c.SetParamValues("1")

		handler := NewWeeklyProductsHandler(&MockWeeklyProductsService{})

		// when
		err := handler.DeleteWeeklyProduct(c)

		// then
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}

		if rec.Code != http.StatusOK {
			t.Fatalf("expected 200, got %d", rec.Code)
		}
	})

	t.Run("Given service error, When DeleteWeeklyProduct, Then returns 500", func(t *testing.T) {
		// given
		c, rec := tests.SetupEcho(http.MethodDelete, "/weekly/1", nil)
		c.SetParamNames("id")
		c.SetParamValues("1")

		handler := NewWeeklyProductsHandler(&MockWeeklyProductsService{
			DeleteWeeklyProductFunc: func(
				context.Context,
				string,
			) (*contracts.DeleteWeeklyProductResponse, error) {
				return nil, errors.New("fail")
			},
		})

		// when
		err := handler.DeleteWeeklyProduct(c)

		// then
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}

		if rec.Code != http.StatusInternalServerError {
			t.Fatalf("expected 500, got %d", rec.Code)
		}
	})
}

func TestGetWeeklyProductsByUser(t *testing.T) {
	t.Run("Given missing user, When GetWeeklyProductsByUser, Then returns 400", func(t *testing.T) {
		// given
		c, rec := tests.SetupEcho(http.MethodGet, "/weekly", nil)

		handler := NewWeeklyProductsHandler(&MockWeeklyProductsService{})

		// when
		err := handler.GetWeeklyProductsByUser(c)

		// then
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}

		if rec.Code != http.StatusBadRequest {
			t.Fatalf("expected 400, got %d", rec.Code)
		}
	})

	t.Run("Given valid user, When GetWeeklyProductsByUser, Then returns 200", func(t *testing.T) {
		// given
		c, rec := tests.SetupEcho(http.MethodGet, "/weekly/user1", nil)
		c.SetParamNames("user")
		c.SetParamValues("user1")

		handler := NewWeeklyProductsHandler(&MockWeeklyProductsService{})

		// when
		err := handler.GetWeeklyProductsByUser(c)

		// then
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}

		if rec.Code != http.StatusOK {
			t.Fatalf("expected 200, got %d", rec.Code)
		}
	})

	t.Run("Given service error, When GetWeeklyProductsByUser, Then returns 500", func(t *testing.T) {
		// given
		c, rec := tests.SetupEcho(http.MethodGet, "/weekly/user1", nil)
		c.SetParamNames("user")
		c.SetParamValues("user1")

		handler := NewWeeklyProductsHandler(&MockWeeklyProductsService{
			GetWeeklyProductsByUserFunc: func(
				context.Context,
				string,
			) (*contracts.GetWeeklyProductsByUserResponse, error) {
				return nil, errors.New("fail")
			},
		})

		// when
		err := handler.GetWeeklyProductsByUser(c)

		// then
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}

		if rec.Code != http.StatusInternalServerError {
			t.Fatalf("expected 500, got %d", rec.Code)
		}
	})
}

func TestUpdateWeeklyProductCategory(t *testing.T) {
	t.Run("Given missing id, When UpdateWeeklyProductCategory, Then returns 400", func(t *testing.T) {
		// given
		body, _ := json.Marshal(contracts.UpdateWeeklyProductCategoryRequest{
			Category: "new",
		})

		c, rec := tests.SetupEcho(http.MethodPut, "/weekly", body)

		handler := NewWeeklyProductsHandler(&MockWeeklyProductsService{})

		// when
		err := handler.UpdateWeeklyProductCategory(c)

		// then
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}

		if rec.Code != http.StatusBadRequest {
			t.Fatalf("expected 400, got %d", rec.Code)
		}
	})

	t.Run("Given invalid body, When UpdateWeeklyProductCategory, Then returns 400", func(t *testing.T) {
		// given
		c, rec := tests.SetupEcho(http.MethodPut, "/weekly/1", []byte("invalid-json"))
		c.SetParamNames("id")
		c.SetParamValues("1")

		handler := NewWeeklyProductsHandler(&MockWeeklyProductsService{})

		// when
		err := handler.UpdateWeeklyProductCategory(c)

		// then
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}

		if rec.Code != http.StatusBadRequest {
			t.Fatalf("expected 400, got %d", rec.Code)
		}
	})

	t.Run("Given missing category, When UpdateWeeklyProductCategory, Then returns 400", func(t *testing.T) {
		// given
		body, _ := json.Marshal(contracts.UpdateWeeklyProductCategoryRequest{})

		c, rec := tests.SetupEcho(http.MethodPut, "/weekly/1", body)
		c.SetParamNames("id")
		c.SetParamValues("1")

		handler := NewWeeklyProductsHandler(&MockWeeklyProductsService{})

		// when
		err := handler.UpdateWeeklyProductCategory(c)

		// then
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}

		if rec.Code != http.StatusBadRequest {
			t.Fatalf("expected 400, got %d", rec.Code)
		}
	})

	t.Run("Given valid request, When UpdateWeeklyProductCategory, Then returns 200", func(t *testing.T) {
		// given
		body, _ := json.Marshal(contracts.UpdateWeeklyProductCategoryRequest{
			Category: "new",
		})

		c, rec := tests.SetupEcho(http.MethodPut, "/weekly/1", body)
		c.SetParamNames("id")
		c.SetParamValues("1")

		handler := NewWeeklyProductsHandler(&MockWeeklyProductsService{})

		// when
		err := handler.UpdateWeeklyProductCategory(c)

		// then
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}

		if rec.Code != http.StatusOK {
			t.Fatalf("expected 200, got %d", rec.Code)
		}
	})

	t.Run("Given service error, When UpdateWeeklyProductCategory, Then returns 500", func(t *testing.T) {
		// given
		body, _ := json.Marshal(contracts.UpdateWeeklyProductCategoryRequest{
			Category: "new",
		})

		c, rec := tests.SetupEcho(http.MethodPut, "/weekly/1", body)
		c.SetParamNames("id")
		c.SetParamValues("1")

		handler := NewWeeklyProductsHandler(&MockWeeklyProductsService{
			UpdateWeeklyProductCategoryFunc: func(
				context.Context,
				string,
				*contracts.UpdateWeeklyProductCategoryRequest,
			) (*contracts.UpdateWeeklyProductCategoryResponse, error) {
				return nil, errors.New("fail")
			},
		})

		// when
		err := handler.UpdateWeeklyProductCategory(c)

		// then
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}

		if rec.Code != http.StatusInternalServerError {
			t.Fatalf("expected 500, got %d", rec.Code)
		}
	})
}

func (m *MockWeeklyProductsService) CreateWeeklyProduct(ctx context.Context, request *contracts.CreateWeeklyProductRequest) (*contracts.CreateWeeklyProductResponse, error) {
	if m.CreateWeeklyProductFunc != nil {
		return m.CreateWeeklyProductFunc(ctx, request)
	}
	return &contracts.CreateWeeklyProductResponse{}, nil
}

func (m *MockWeeklyProductsService) GetAllWeeklyProducts(ctx context.Context) (*contracts.GetAllWeeklyProductsResponse, error) {
	if m.GetAllWeeklyProductsFunc != nil {
		return m.GetAllWeeklyProductsFunc(ctx)
	}
	return &contracts.GetAllWeeklyProductsResponse{}, nil
}

func (m *MockWeeklyProductsService) DeleteWeeklyProduct(ctx context.Context, id string) (*contracts.DeleteWeeklyProductResponse, error) {
	if m.DeleteWeeklyProductFunc != nil {
		return m.DeleteWeeklyProductFunc(ctx, id)
	}
	return &contracts.DeleteWeeklyProductResponse{}, nil
}

func (m *MockWeeklyProductsService) GetWeeklyProductsByUser(ctx context.Context, user string) (*contracts.GetWeeklyProductsByUserResponse, error) {
	if m.GetWeeklyProductsByUserFunc != nil {
		return m.GetWeeklyProductsByUserFunc(ctx, user)
	}
	return &contracts.GetWeeklyProductsByUserResponse{}, nil
}

func (m *MockWeeklyProductsService) UpdateWeeklyProductCategory(ctx context.Context, id string, request *contracts.UpdateWeeklyProductCategoryRequest) (*contracts.UpdateWeeklyProductCategoryResponse, error) {
	if m.UpdateWeeklyProductCategoryFunc != nil {
		return m.UpdateWeeklyProductCategoryFunc(ctx, id, request)
	}
	return &contracts.UpdateWeeklyProductCategoryResponse{}, nil
}
