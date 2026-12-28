package search

import (
	"cmp"
	"encoding/csv"
	"log"
	"os"
	"shopping-list/shared/models"
	"slices"
	"strings"
	"sync"
	"time"
)

// categoryOrder is the order in which the products are shown.
var categoryOrder = []string{
	"bread", "drinks", "housekeeping", "meat", "fish", "fruit/vegetables", "fridge", "dairy", "world", "breakfast",
	"snacks", "carbs", "sugar/desserts", "sauce/spices", "preserved", "hygiene", "freezer", "remaining",
}

// product is a product with what is needed to search it, in lowercase.
type product struct {
	models.Product
	name       string
	brand      string
	category   string
	nameWords  []string
	brandWords []string
	// order is the place of its category, score how well it matches a fuzzy search.
	order int
	score int
}

// Catalog holds the products of a CSV file. It reads the file again when that has changed.
type Catalog struct {
	path string

	mu       sync.Mutex
	products []product
	modified time.Time
}

// NewCatalog reads the file right away, so the first search isn't slower.
func NewCatalog(path string) *Catalog {
	c := &Catalog{path: path}
	if _, err := c.load(); err != nil {
		log.Printf("Failed to read the products: %v", err)
	}
	return c
}

// Search returns the products with the text in their name, brand or category.
func (c *Catalog) Search(query string, categories []string) ([]models.Product, error) {
	products, err := c.load()
	if err != nil {
		return nil, err
	}

	var found []product
	for _, p := range products {
		hasText := strings.Contains(p.name, query) || strings.Contains(p.brand, query) || strings.Contains(p.category, query)
		if hasText && (len(categories) == 0 || slices.Contains(categories, p.category)) {
			found = append(found, p)
		}
	}
	slices.SortStableFunc(found, compare)
	return strip(found), nil
}

// FuzzySearch returns the products that match at least one word of the query, best first.
func (c *Catalog) FuzzySearch(query, category string) ([]models.Product, error) {
	products, err := c.load()
	if err != nil {
		return nil, err
	}

	words := singulars{}.of(query)
	var found []product
	for _, p := range products {
		if category != "" && category != p.category {
			continue
		}
		if p.score = p.rate(words); p.score > 0 {
			found = append(found, p)
		}
	}
	slices.SortStableFunc(found, func(a, b product) int {
		return cmp.Or(cmp.Compare(b.score, a.score), compare(a, b))
	})
	return strip(found), nil
}

// rate tells how well the product matches. A whole word counts for more than a part of one.
func (p product) rate(words []string) int {
	score := 0
	for _, word := range words {
		score += scoreWord(p.nameWords, word, 10) + scoreWord(p.brandWords, word, 5)
		if word == p.category {
			score += 3
		}
	}
	return score
}

func scoreWord(words []string, word string, whole int) int {
	score := 0
	for _, other := range words {
		if other == word {
			score += whole
		} else if strings.Contains(other, word) {
			score++
		}
	}
	return score
}

func compare(a, b product) int {
	return cmp.Or(cmp.Compare(a.order, b.order), cmp.Compare(a.Name, b.Name))
}

func strip(products []product) []models.Product {
	stripped := make([]models.Product, len(products))
	for i, p := range products {
		stripped[i] = p.Product
	}
	return stripped
}

func (c *Catalog) load() ([]product, error) {
	c.mu.Lock()
	defer c.mu.Unlock()

	info, err := os.Stat(c.path)
	if err != nil {
		return nil, err
	}
	if info.ModTime().Equal(c.modified) {
		return c.products, nil
	}

	products, err := readProducts(c.path)
	if err != nil {
		return nil, err
	}
	c.products, c.modified = products, info.ModTime()
	return products, nil
}

func readProducts(path string) ([]product, error) {
	file, err := os.Open(path)
	if err != nil {
		return nil, err
	}
	defer file.Close()

	rows, err := csv.NewReader(file).ReadAll()
	if err != nil {
		return nil, err
	}

	words := singulars{}
	var products []product
	for i, row := range rows {
		// The first row holds the names of the columns.
		if i == 0 || len(row) < 5 {
			continue
		}
		p := product{
			Product: models.Product{
				PID:      row[0],
				Name:     row[1],
				Brand:    row[2],
				Category: models.Category(row[3]),
				Image:    row[4],
			},
			name:       strings.ToLower(row[1]),
			brand:      strings.ToLower(row[2]),
			category:   strings.ToLower(row[3]),
			nameWords:  words.of(row[1]),
			brandWords: words.of(row[2]),
		}
		if p.order = slices.Index(categoryOrder, p.category); p.order < 0 {
			p.order = len(categoryOrder)
		}
		products = append(products, p)
	}
	return products, nil
}
