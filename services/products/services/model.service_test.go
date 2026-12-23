package services

import (
	"fmt"
	"os"
	"shopping-list/products/internal/config"
	"shopping-list/products/models"
	sharedModels "shopping-list/shared/models"
	"shopping-list/shared/tests"
	"testing"
)

func TestTrainModel(t *testing.T) {
	t.Run("Given valid CSV, When TrainModel, Then returns accuracy and creates model file", func(t *testing.T) {
		// given
		data := "item,category\napple,fruit\nbanana,fruit\ncarrot,vegetable"
		setupCategories(t, []byte(data))
		setupModel(t)

		nb := createTestNaiveBayes()
		ms := NewModelService(nb)

		// when
		result, err := ms.TrainModel()

		// then
		if err != nil {
			t.Fatalf("expected no error, got %v", err)
		}

		if result.Model != "NaiveBayes" {
			t.Fatalf("expected model 'NaiveBayes', got %v", result.Model)
		}

		if result.Accuracy != 1 {
			t.Fatalf("expected accuracy in result")
		}

		if _, err := os.Stat(config.Vars.ModelFile); err != nil {
			t.Fatalf("expected model file to be created")
		}
	})

	t.Run("Given existing model file, When TrainModel, Then it decodes successfully", func(t *testing.T) {
		// given
		data := "item,category\napple,fruit\nbanana,fruit\ncarrot,vegetable"
		setupCategories(t, []byte(data))

		nb := createTestNaiveBayes()
		ms := NewModelService(nb)

		// when
		_, _ = ms.TrainModel()

		// then
		err := ms.LoadModel()
		if err != nil {
			t.Fatalf("expected no error, got %v", err)
		}
	})
}

func TestTrainModelAgain(t *testing.T) {
	t.Run("Given trained model, When TrainModel again, Then products are counted once", func(t *testing.T) {
		// given
		setupCategories(t, []byte("item,category\napple,fruit\nbanana,fruit\ncarrot,vegetable"))
		setupModel(t)
		ms := NewModelService(NewNaiveBayes())

		// when
		for range 3 {
			if _, err := ms.TrainModel(); err != nil {
				t.Fatalf("expected no error, got %v", err)
			}
		}

		// then
		if ms.naiveBayes.TotalDocs != 3 || ms.naiveBayes.WordCounts["fruit"]["apple"] != 1 {
			t.Fatalf("expected every product to be counted once, got %+v", ms.naiveBayes)
		}

		// and the same after a restart
		loaded := NewModelService(NewNaiveBayes())
		if err := loaded.LoadModel(); err != nil {
			t.Fatalf("expected no error, got %v", err)
		}
		if loaded.naiveBayes.TotalDocs != 3 {
			t.Fatalf("expected 3 products in the saved model, got %d", loaded.naiveBayes.TotalDocs)
		}
	})

	t.Run("Given corrected category, When TrainModel again, Then old category is forgotten", func(t *testing.T) {
		// given
		setupCategories(t, []byte("item,category\napple,vegetable\ncarrot,vegetable"))
		setupModel(t)
		ms := NewModelService(NewNaiveBayes())
		_, _ = ms.TrainModel()

		// when
		if err := os.WriteFile(config.Vars.CategoriesFile, []byte("item,category\napple,fruit\ncarrot,vegetable"), 0644); err != nil {
			t.Fatal(err)
		}
		_, _ = ms.TrainModel()

		// then
		if category, _ := ms.Predict("apple"); category != "fruit" {
			t.Fatalf("expected fruit, got %s", category)
		}
	})

	t.Run("Given category with spaces or none, When TrainModel, Then it is cleaned up", func(t *testing.T) {
		// given
		setupCategories(t, []byte("item,category\napple, fruit\nbanana,fruit\ncarrot,"))
		setupModel(t)
		ms := NewModelService(NewNaiveBayes())

		// when
		_, _ = ms.TrainModel()

		// then
		if len(ms.naiveBayes.ClassCounts) != 1 || ms.naiveBayes.ClassCounts["fruit"] != 2 {
			t.Fatalf("expected only fruit, got %v", ms.naiveBayes.ClassCounts)
		}
	})
}

func TestLoadModel(t *testing.T) {
	t.Run("Given no model file, When LoadModel, Then it trains and saves model", func(t *testing.T) {
		// given
		data := "item,category\napple,fruit\nbanana,fruit\ncarrot,vegetable"
		setupCategories(t, []byte(data))

		nb := createTestNaiveBayes()
		ms := NewModelService(nb)

		// when
		err := ms.LoadModel()

		// then
		if err != nil {
			t.Fatalf("expected no error, got %v", err)
		}

		if _, err := os.Stat(config.Vars.ModelFile); err != nil {
			t.Fatalf("expected model file to be created")
		}
	})
}

func TestPredict(t *testing.T) {
	t.Run("Given trained model, When Predict, Then it returns category", func(t *testing.T) {
		// given
		nb := createTestNaiveBayes()

		data := []models.TrainingData{
			{Item: "apple", Category: "fruit"},
			{Item: "banana", Category: "fruit"},
			{Item: "carrot", Category: "vegetable"},
		}
		train(data, nb)

		ms := NewModelService(nb)

		// when
		category, err := ms.Predict("apple")

		// then
		if err != nil {
			t.Fatalf("expected no error, got %v", err)
		}

		if category == "" {
			t.Fatalf("expected category, got empty string")
		}
	})

	t.Run("Given large category without the word, When Predict, Then the known word decides", func(t *testing.T) {
		// given
		data := []models.TrainingData{{Item: "kaas", Category: "dairy"}}
		for i := range 40 {
			data = append(data, models.TrainingData{Item: fmt.Sprintf("groente%d", i), Category: "fruit/vegetables"})
		}
		nb := createTestNaiveBayes()
		train(data, nb)

		// when
		category, _ := NewModelService(nb).Predict("kaas")

		// then
		if category != "dairy" {
			t.Fatalf("expected dairy, got %s", category)
		}
	})

	t.Run("Given nil model, When Predict, Then it returns error", func(t *testing.T) {
		// given
		ms := &ModelService{}

		// when
		_, err := ms.Predict("apple")

		// then
		if err == nil {
			t.Fatalf("expected error, got nil")
		}
	})
}

func TestTokenize(t *testing.T) {
	t.Run("Given text with punctuation, When tokenize, Then it splits correctly", func(t *testing.T) {
		// given/when
		result := tokenize("Apple, banana. carrot")

		// then
		expected := []string{"apple", "banana", "carrot", "apple banana", "banana carrot"}

		if len(result) != len(expected) {
			t.Fatalf("expected %d tokens, got %d", len(expected), len(result))
		}

		for i := range result {
			if result[i] != expected[i] {
				t.Fatalf("expected %s, got %s", expected[i], result[i])
			}
		}
	})
}

func createTestNaiveBayes() *models.NaiveBayes {
	return &models.NaiveBayes{
		ClassCounts: make(map[sharedModels.Category]int),
		WordCounts:  make(map[sharedModels.Category]map[string]int),
		Vocabulary:  make(map[string]bool),
		TotalDocs:   0,
	}
}

func setupModel(t *testing.T) {
	config.Vars.ModelFile = "test.pkl"
	config.Vars.CategoriesFile = "test.csv"
	tests.SetupFile(t, "test.pkl", nil)

	t.Cleanup(func() { tests.RemoveFile(t, "test.csv") })
}
