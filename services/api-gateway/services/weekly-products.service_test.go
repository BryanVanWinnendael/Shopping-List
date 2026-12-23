package services

import (
	"context"
	"encoding/json"
	"errors"
	"testing"

	"shopping-list/shared/contracts"
	"shopping-list/shared/tests"
)

func TestCreateWeeklyProduct(t *testing.T) {
	t.Run("Given valid request, When CreateWeeklyProduct, Then success", func(t *testing.T) {
		// given
		body, _ := json.Marshal(contracts.CreateWeeklyProductResponse{})

		client := tests.MockJSONResponse(200, body)

		service := NewWeeklyProductsService(client, "http://test")

		req := &contracts.CreateWeeklyProductRequest{}

		// when
		res, err := service.CreateWeeklyProduct(context.Background(), req)

		// then
		if err != nil {
			t.Fatalf("expected no error, got %v", err)
		}

		if res == nil {
			t.Fatalf("expected response, got nil")
		}
	})

	t.Run("Given http client fails, When CreateWeeklyProduct, Then return error", func(t *testing.T) {
		// given
		client := tests.MockError(errors.New("network error"))

		service := NewWeeklyProductsService(client, "http://test")

		req := &contracts.CreateWeeklyProductRequest{}

		// when
		res, err := service.CreateWeeklyProduct(context.Background(), req)

		// then
		if err == nil {
			t.Fatalf("expected error, got nil")
		}

		if res != nil {
			t.Fatalf("expected nil response on error")
		}
	})

	t.Run("Given API returns error status, When CreateWeeklyProduct, Then return error", func(t *testing.T) {
		// given
		body, _ := json.Marshal(contracts.CreateWeeklyProductResponse{})

		client := tests.MockJSONResponse(500, body)

		service := NewWeeklyProductsService(client, "http://test")

		req := &contracts.CreateWeeklyProductRequest{}

		// when
		res, err := service.CreateWeeklyProduct(context.Background(), req)

		// then
		if err == nil {
			t.Fatalf("expected error, got nil")
		}

		if res != nil {
			t.Fatalf("expected nil response on error")
		}
	})
}

func TestGetAllWeeklyProducts(t *testing.T) {
	t.Run("Given valid request, When GetAllWeeklyProducts, Then success", func(t *testing.T) {
		// given
		body, _ := json.Marshal(contracts.GetAllWeeklyProductsResponse{})

		client := tests.MockJSONResponse(200, body)

		service := NewWeeklyProductsService(client, "http://test")

		// when
		res, err := service.GetAllWeeklyProducts(context.Background())

		// then
		if err != nil {
			t.Fatalf("expected no error, got %v", err)
		}

		if res == nil {
			t.Fatalf("expected response, got nil")
		}
	})

	t.Run("Given http client fails, When GetAllWeeklyProducts, Then return error", func(t *testing.T) {
		// given
		client := tests.MockError(errors.New("network error"))

		service := NewWeeklyProductsService(client, "http://test")

		// when
		res, err := service.GetAllWeeklyProducts(context.Background())

		// then
		if err == nil {
			t.Fatalf("expected error, got nil")
		}

		if res != nil {
			t.Fatalf("expected nil response on error")
		}
	})

	t.Run("Given API returns error status, When GetAllWeeklyProducts, Then return error", func(t *testing.T) {
		// given
		body, _ := json.Marshal(contracts.GetAllWeeklyProductsResponse{})

		client := tests.MockJSONResponse(500, body)

		service := NewWeeklyProductsService(client, "http://test")

		// when
		res, err := service.GetAllWeeklyProducts(context.Background())

		// then
		if err == nil {
			t.Fatalf("expected error, got nil")
		}

		if res != nil {
			t.Fatalf("expected nil response on error")
		}
	})
}

func TestDeleteWeeklyProduct(t *testing.T) {
	t.Run("Given valid request, When DeleteWeeklyProduct, Then success", func(t *testing.T) {
		// given
		body, _ := json.Marshal(contracts.DeleteWeeklyProductResponse{})

		client := tests.MockJSONResponse(200, body)

		service := NewWeeklyProductsService(client, "http://test")

		// when
		res, err := service.DeleteWeeklyProduct(context.Background(), "1")

		// then
		if err != nil {
			t.Fatalf("expected no error, got %v", err)
		}

		if res == nil {
			t.Fatalf("expected response, got nil")
		}
	})

	t.Run("Given http client fails, When DeleteWeeklyProduct, Then return error", func(t *testing.T) {
		// given
		client := tests.MockError(errors.New("network error"))

		service := NewWeeklyProductsService(client, "http://test")

		// when
		res, err := service.DeleteWeeklyProduct(context.Background(), "1")

		// then
		if err == nil {
			t.Fatalf("expected error, got nil")
		}

		if res != nil {
			t.Fatalf("expected nil response on error")
		}
	})

	t.Run("Given API returns error status, When DeleteWeeklyProduct, Then return error", func(t *testing.T) {
		// given
		body, _ := json.Marshal(contracts.DeleteWeeklyProductResponse{})

		client := tests.MockJSONResponse(500, body)

		service := NewWeeklyProductsService(client, "http://test")

		// when
		res, err := service.DeleteWeeklyProduct(context.Background(), "1")

		// then
		if err == nil {
			t.Fatalf("expected error, got nil")
		}

		if res != nil {
			t.Fatalf("expected nil response on error")
		}
	})
}

func TestGetWeeklyProductsByUser(t *testing.T) {
	t.Run("Given valid request, When GetWeeklyProductsByUser, Then success", func(t *testing.T) {
		// given
		body, _ := json.Marshal(contracts.GetWeeklyProductsByUserResponse{})

		client := tests.MockJSONResponse(200, body)

		service := NewWeeklyProductsService(client, "http://test")

		// when
		res, err := service.GetWeeklyProductsByUser(context.Background(), "user1")

		// then
		if err != nil {
			t.Fatalf("expected no error, got %v", err)
		}

		if res == nil {
			t.Fatalf("expected response, got nil")
		}
	})

	t.Run("Given http client fails, When GetWeeklyProductsByUser, Then return error", func(t *testing.T) {
		// given
		client := tests.MockError(errors.New("network error"))

		service := NewWeeklyProductsService(client, "http://test")

		// when
		res, err := service.GetWeeklyProductsByUser(context.Background(), "user1")

		// then
		if err == nil {
			t.Fatalf("expected error, got nil")
		}

		if res != nil {
			t.Fatalf("expected nil response on error")
		}
	})

	t.Run("Given API returns error status, When GetWeeklyProductsByUser, Then return error", func(t *testing.T) {
		// given
		body, _ := json.Marshal(contracts.GetWeeklyProductsByUserResponse{})

		client := tests.MockJSONResponse(500, body)

		service := NewWeeklyProductsService(client, "http://test")

		// when
		res, err := service.GetWeeklyProductsByUser(context.Background(), "user1")

		// then
		if err == nil {
			t.Fatalf("expected error, got nil")
		}

		if res != nil {
			t.Fatalf("expected nil response on error")
		}
	})
}

func TestUpdateWeeklyProductCategory(t *testing.T) {
	t.Run("Given valid request, When UpdateWeeklyProductCategory, Then success", func(t *testing.T) {
		// given
		body, _ := json.Marshal(contracts.UpdateWeeklyProductCategoryResponse{})

		client := tests.MockJSONResponse(200, body)

		service := NewWeeklyProductsService(client, "http://test")

		req := &contracts.UpdateWeeklyProductCategoryRequest{}

		// when
		res, err := service.UpdateWeeklyProductCategory(context.Background(), "1", req)

		// then
		if err != nil {
			t.Fatalf("expected no error, got %v", err)
		}

		if res == nil {
			t.Fatalf("expected response, got nil")
		}
	})

	t.Run("Given http client fails, When UpdateWeeklyProductCategory, Then return error", func(t *testing.T) {
		// given
		client := tests.MockError(errors.New("network error"))

		service := NewWeeklyProductsService(client, "http://test")

		req := &contracts.UpdateWeeklyProductCategoryRequest{}

		// when
		res, err := service.UpdateWeeklyProductCategory(context.Background(), "1", req)

		// then
		if err == nil {
			t.Fatalf("expected error, got nil")
		}

		if res != nil {
			t.Fatalf("expected nil response on error")
		}
	})

	t.Run("Given API returns error status, When UpdateWeeklyProductCategory, Then return error", func(t *testing.T) {
		// given
		body, _ := json.Marshal(contracts.UpdateWeeklyProductCategoryResponse{})

		client := tests.MockJSONResponse(500, body)

		service := NewWeeklyProductsService(client, "http://test")

		req := &contracts.UpdateWeeklyProductCategoryRequest{}

		// when
		res, err := service.UpdateWeeklyProductCategory(context.Background(), "1", req)

		// then
		if err == nil {
			t.Fatalf("expected error, got nil")
		}

		if res != nil {
			t.Fatalf("expected nil response on error")
		}
	})
}
