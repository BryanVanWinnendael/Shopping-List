package handlers

import (
	"encoding/json"
	"errors"
	"net/http"
	"shopping-list/shared/contracts"
	"shopping-list/shared/tests"
	"testing"
)

type MockWeeklyProductsService struct {
	CreateWeeklyProductFunc         func(request *contracts.CreateWeeklyProductRequest) (*contracts.CreateWeeklyProductResponse, error)
	GetAllWeeklyProductsFunc        func() (*contracts.GetAllWeeklyProductsResponse, error)
	UpdateWeeklyProductCategoryFunc func(id string, request *contracts.UpdateWeeklyProductCategoryRequest) (*contracts.UpdateWeeklyProductCategoryResponse, error)
	DeleteWeeklyProductFunc         func(id string) (*contracts.DeleteWeeklyProductResponse, error)
	GetWeeklyProductsByUserFunc     func(user string) (*contracts.GetWeeklyProductsByUserResponse, error)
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
			Category: "test",
			User:     "test",
		})

		c, rec := tests.SetupEcho(http.MethodPost, "/weekly", body)

		handler := NewWeeklyProductsHandler(&MockWeeklyProductsService{
			CreateWeeklyProductFunc: func(*contracts.CreateWeeklyProductRequest) (*contracts.CreateWeeklyProductResponse, error) {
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
	t.Run("Given service success, When GetAllWeeklyProducts, Then returns 200", func(t *testing.T) {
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
			GetAllWeeklyProductsFunc: func() (*contracts.GetAllWeeklyProductsResponse, error) {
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

func TestUpdateWeeklyProductCategory(t *testing.T) {
	t.Run("Given empty category, When UpdateWeeklyProductCategory, Then returns 400", func(t *testing.T) {
		// given
		body, _ := json.Marshal(contracts.UpdateWeeklyProductCategoryRequest{
			Category: "",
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

	t.Run("Given service error, When UpdateWeeklyProductCategory, Then returns 500", func(t *testing.T) {
		// given
		body, _ := json.Marshal(contracts.UpdateWeeklyProductCategoryRequest{
			Category: "new",
		})

		c, rec := tests.SetupEcho(http.MethodPut, "/weekly/1", body)
		c.SetParamNames("id")
		c.SetParamValues("1")

		handler := NewWeeklyProductsHandler(&MockWeeklyProductsService{
			UpdateWeeklyProductCategoryFunc: func(string, *contracts.UpdateWeeklyProductCategoryRequest) (*contracts.UpdateWeeklyProductCategoryResponse, error) {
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

func TestDeleteWeeklyProduct(t *testing.T) {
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
			DeleteWeeklyProductFunc: func(string) (*contracts.DeleteWeeklyProductResponse, error) {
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
	t.Run("Given valid name, When GetWeeklyProductsByUser, Then returns 200", func(t *testing.T) {
		// given
		c, rec := tests.SetupEcho(http.MethodGet, "/weekly/user1", nil)
		c.SetParamNames("name")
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
		c.SetParamNames("name")
		c.SetParamValues("user1")

		handler := NewWeeklyProductsHandler(&MockWeeklyProductsService{
			GetWeeklyProductsByUserFunc: func(string) (*contracts.GetWeeklyProductsByUserResponse, error) {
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

func (m *MockWeeklyProductsService) CreateWeeklyProduct(Product *contracts.CreateWeeklyProductRequest) (*contracts.CreateWeeklyProductResponse, error) {
	if m.CreateWeeklyProductFunc != nil {
		return m.CreateWeeklyProductFunc(Product)
	}
	return &contracts.CreateWeeklyProductResponse{}, nil
}

func (m *MockWeeklyProductsService) GetAllWeeklyProducts() (*contracts.GetAllWeeklyProductsResponse, error) {
	if m.GetAllWeeklyProductsFunc != nil {
		return m.GetAllWeeklyProductsFunc()
	}
	return &contracts.GetAllWeeklyProductsResponse{}, nil
}

func (m *MockWeeklyProductsService) UpdateWeeklyProductCategory(id string, request *contracts.UpdateWeeklyProductCategoryRequest) (*contracts.UpdateWeeklyProductCategoryResponse, error) {
	if m.UpdateWeeklyProductCategoryFunc != nil {
		return m.UpdateWeeklyProductCategoryFunc(id, request)
	}
	return &contracts.UpdateWeeklyProductCategoryResponse{}, nil
}

func (m *MockWeeklyProductsService) DeleteWeeklyProduct(id string) (*contracts.DeleteWeeklyProductResponse, error) {
	if m.DeleteWeeklyProductFunc != nil {
		return m.DeleteWeeklyProductFunc(id)
	}
	return &contracts.DeleteWeeklyProductResponse{}, nil
}

func (m *MockWeeklyProductsService) GetWeeklyProductsByUser(user string) (*contracts.GetWeeklyProductsByUserResponse, error) {
	if m.GetWeeklyProductsByUserFunc != nil {
		return m.GetWeeklyProductsByUserFunc(user)
	}
	return &contracts.GetWeeklyProductsByUserResponse{}, nil
}
