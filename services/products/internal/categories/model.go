package categories

import (
	"encoding/csv"
	"encoding/gob"
	"errors"
	"io/fs"
	"os"
	"shopping-list/shared/models"
	"strings"
	"sync"
)

// Model learns from a CSV file with known products and is saved in a file of its own.
type Model struct {
	productsPath string
	path         string

	// Guards the files and bayes, which training replaces while others predict with it.
	mu    sync.RWMutex
	bayes *naiveBayes
}

// LoadModel reads the saved model, or trains a new one when there is none.
func LoadModel(productsPath, path string) (*Model, error) {
	m := &Model{productsPath: productsPath, path: path}

	file, err := os.Open(path)
	if errors.Is(err, fs.ErrNotExist) {
		_, err := m.Train()
		return m, err
	}
	if err != nil {
		return nil, err
	}
	defer file.Close()

	m.bayes = newNaiveBayes()
	return m, gob.NewDecoder(file).Decode(m.bayes)
}

func (m *Model) Predict(product string) models.Category {
	m.mu.RLock()
	defer m.mu.RUnlock()
	return m.bayes.predict(product)
}

// Train learns all known products again, and returns the part of them that is predicted right.
func (m *Model) Train() (float64, error) {
	m.mu.Lock()
	defer m.mu.Unlock()

	products, err := readProducts(m.productsPath)
	if err != nil {
		return 0, err
	}

	bayes := newNaiveBayes()
	for _, product := range products {
		bayes.learn(product)
	}
	if err := save(m.path, bayes); err != nil {
		return 0, err
	}
	m.bayes = bayes

	correct := 0
	for _, product := range products {
		if bayes.predict(product.Product) == product.Category {
			correct++
		}
	}
	return float64(correct) / float64(len(products)), nil
}

// Add adds a product to the known ones.
func (m *Model) Add(product models.CategoryProduct) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	file, err := os.OpenFile(m.productsPath, os.O_APPEND|os.O_WRONLY|os.O_CREATE, 0644)
	if err != nil {
		return err
	}
	defer file.Close()

	writer := csv.NewWriter(file)
	return writer.WriteAll([][]string{{product.Product, string(product.Category)}})
}

func save(path string, bayes *naiveBayes) error {
	file, err := os.Create(path)
	if err != nil {
		return err
	}
	defer file.Close()
	return gob.NewEncoder(file).Encode(bayes)
}

func readProducts(path string) ([]models.CategoryProduct, error) {
	file, err := os.Open(path)
	if err != nil {
		return nil, err
	}
	defer file.Close()

	rows, err := csv.NewReader(file).ReadAll()
	if err != nil {
		return nil, err
	}

	var products []models.CategoryProduct
	for i, row := range rows {
		// The first row holds the names of the columns.
		if i == 0 || len(row) < 2 {
			continue
		}
		if category := strings.TrimSpace(row[1]); category != "" {
			products = append(products, models.CategoryProduct{Product: row[0], Category: models.Category(category)})
		}
	}
	if len(products) == 0 {
		return nil, errors.New("csv must have header + data")
	}
	return products, nil
}
