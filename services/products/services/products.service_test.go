package services

import (
	"bytes"
	"encoding/csv"
	"shopping-list/products/internal/config"
	"shopping-list/shared/models"
	"shopping-list/shared/tests"
	"testing"
)

func TestSearchProducts(t *testing.T) {
	t.Run("Given matching query, When SearchProducts, Then return results", func(t *testing.T) {
		// given
		setupProducts(t, [][]string{
			{"pid", "name", "brand", "category", "image"},
			{"1", "Milk", "BrandA", "dairy", "img"},
			{"2", "Bread", "BrandB", "bakery", "img"},
		})

		service := NewProductsService()

		// when
		res, err := service.SearchProducts("milk", nil, 1)

		// then
		if err != nil {
			t.Fatalf("expected no error, got %v", err)
		}
		if len(res.Products) != 1 {
			t.Fatalf("expected 1 product, got %d", len(res.Products))
		}
	})

	t.Run("Given category filter, When SearchProducts, Then filter results", func(t *testing.T) {
		// given
		setupProducts(t, [][]string{
			{"pid", "name", "brand", "category", "image"},
			{"1", "Milk", "BrandA", "dairy", "img"},
			{"2", "Bread", "BrandB", "bread", "img"},
		})

		service := NewProductsService()

		// when
		res, err := service.SearchProducts("a", []models.Category{"bread"}, 1)

		// then
		if err != nil {
			t.Fatalf("expected no error, got %v", err)
		}
		if len(res.Products) != 1 {
			t.Fatalf("expected 1 product, got %d", len(res.Products))
		}
		if res.Products[0].Category != "bread" {
			t.Fatalf("expected bread category")
		}
	})

	t.Run("Given no matches, When SearchProducts, Then return empty", func(t *testing.T) {
		// given
		setupProducts(t, [][]string{
			{"pid", "name", "brand", "category", "image"},
		})

		service := NewProductsService()

		// when
		res, err := service.SearchProducts("milk", nil, 1)

		// then
		if err != nil {
			t.Fatalf("expected no error, got %v", err)
		}
		if len(res.Products) != 0 {
			t.Fatalf("expected 0 results, got %d", len(res.Products))
		}
	})
}

func TestFuzzySearchProducts(t *testing.T) {
	t.Run("Given fuzzy match, When FuzzySearchProducts, Then return ranked results", func(t *testing.T) {
		// given
		setupProducts(t, [][]string{
			{"pid", "name", "brand", "category", "image"},
			{"1", "Milk", "BrandA", "dairy", "img"},
			{"2", "Milky Bar", "BrandB", "snack", "img"},
		})

		service := NewProductsService()

		// when
		res, err := service.FuzzySearchProducts("milk", "", 1)

		// then
		if err != nil {
			t.Fatalf("expected no error, got %v", err)
		}
		if len(res.Products) == 0 {
			t.Fatalf("expected results")
		}
	})

	t.Run("Given category filter, When FuzzySearchProducts, Then filter results", func(t *testing.T) {
		// given
		setupProducts(t, [][]string{
			{"pid", "name", "brand", "category", "image"},
			{"1", "Milk", "BrandA", "dairy", "img"},
			{"2", "Milk", "BrandB", "bakery", "img"},
		})

		service := NewProductsService()

		// when
		res, err := service.FuzzySearchProducts("milk", "dairy", 1)

		// then
		if err != nil {
			t.Fatalf("expected no error, got %v", err)
		}
		if len(res.Products) != 1 {
			t.Fatalf("expected 1 result, got %d", len(res.Products))
		}
	})

	t.Run("Given no matches, When FuzzySearchProducts, Then return empty", func(t *testing.T) {
		// given
		setupProducts(t, [][]string{
			{"pid", "name", "brand", "category", "image"},
		})

		service := NewProductsService()

		// when
		res, err := service.FuzzySearchProducts("milk", "", 1)

		// then
		if err != nil {
			t.Fatalf("expected no error, got %v", err)
		}
		if len(res.Products) != 0 {
			t.Fatalf("expected 0 results")
		}
	})
}

func TestPagination(t *testing.T) {
	t.Run("Given many items, When SearchProducts, Then paginate correctly", func(t *testing.T) {
		// given
		setupProducts(t, [][]string{
			{"pid", "name", "brand", "category", "image"},
			{"1", "A", "B", "c", "img"},
			{"2", "B", "B", "c", "img"},
			{"3", "C", "B", "c", "img"},
		})

		service := NewProductsService()

		// when
		res, err := service.SearchProducts("", nil, 0)

		// then
		if err != nil {
			t.Fatalf("expected no error, got %v", err)
		}
		if res.Page != 0 {
			t.Fatalf("expected 0 results, got %d", res.Page)
		}
		if len(res.Products) != 3 {
			t.Fatalf("expected 3 item on page 1, got %d", len(res.Products))
		}
	})
}

func setupProducts(t *testing.T, data [][]string) {
	config.Vars.ProductsFile = "tests.csv"

	var buf bytes.Buffer
	writer := csv.NewWriter(&buf)

	err := writer.WriteAll(data)
	if err != nil {
		t.Fatal(err)
	}

	tests.SetupFile(t, "tests.csv", buf.Bytes())
}
