package categories

import (
	"encoding/csv"
	"errors"
	"os"
	"shopping-list/shared/models"
	"strings"
	"sync"
)

// knownWeight is how much more a product of the users counts than one of the shop.
const knownWeight = 10

// Model knows the category of the products that the users taught it, and guesses that of others.
type Model struct {
	// knownPath holds what the users taught, catalogPath all products of the shop.
	knownPath   string
	catalogPath string

	mu    sync.RWMutex
	known map[string]models.CategoryProduct
	bayes *bayes
}

// LoadModel learns everything in both files. That takes less than a second, so the model isn't saved.
func LoadModel(knownPath, catalogPath string) (*Model, error) {
	m := &Model{knownPath: knownPath, catalogPath: catalogPath}
	return m, m.load()
}

func (m *Model) Predict(product string) models.Category {
	m.mu.RLock()
	defer m.mu.RUnlock()

	if known, ok := m.known[clean(product)]; ok {
		return known.Category
	}
	return m.bayes.predict(product)
}

// Add teaches the model a product, and remembers it.
func (m *Model) Add(product models.CategoryProduct) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	file, err := os.OpenFile(m.knownPath, os.O_APPEND|os.O_WRONLY|os.O_CREATE, 0644)
	if err != nil {
		return err
	}
	defer file.Close()

	if err := csv.NewWriter(file).WriteAll([][]string{{product.Product, string(product.Category)}}); err != nil {
		return err
	}
	m.learn(product)
	return nil
}

// Train learns the files again, and returns which part of the known products the model guesses right when it doesn't
// know that product itself.
func (m *Model) Train() (float64, error) {
	if err := m.load(); err != nil {
		return 0, err
	}
	m.mu.Lock()
	defer m.mu.Unlock()

	correct := 0
	for _, product := range m.known {
		m.bayes.learn(product, -knownWeight)
		if m.bayes.predict(product.Product) == product.Category {
			correct++
		}
		m.bayes.learn(product, knownWeight)
	}
	return float64(correct) / float64(len(m.known)), nil
}

func (m *Model) load() error {
	known, err := readProducts(m.knownPath, 0, 1)
	if err != nil {
		return err
	}
	if len(known) == 0 {
		return errors.New("csv must have header + data")
	}
	// The model also works without the products of the shop, only worse.
	catalog, err := readProducts(m.catalogPath, 1, 3)
	if err != nil && !errors.Is(err, os.ErrNotExist) {
		return err
	}

	m.mu.Lock()
	defer m.mu.Unlock()
	m.known, m.bayes = map[string]models.CategoryProduct{}, newBayes()
	for _, product := range known {
		m.learn(product)
	}
	for _, product := range catalog {
		// Some rows of the shop have something else in that column.
		if m.bayes.products[product.Category] > 0 {
			m.bayes.learn(product, 1)
		}
	}
	return nil
}

// learn replaces what it knew about the product.
func (m *Model) learn(product models.CategoryProduct) {
	name := clean(product.Product)
	if old, ok := m.known[name]; ok {
		m.bayes.learn(old, -knownWeight)
	}
	m.known[name] = product
	m.bayes.learn(product, knownWeight)
}

// readProducts reads the name and category from these columns of a CSV file.
func readProducts(path string, name, category int) ([]models.CategoryProduct, error) {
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
		if i == 0 || len(row) <= max(name, category) {
			continue
		}
		if value := strings.TrimSpace(row[category]); value != "" {
			products = append(products, models.CategoryProduct{Product: row[name], Category: models.Category(value)})
		}
	}
	return products, nil
}
