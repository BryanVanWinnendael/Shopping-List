package categories

import (
	"maps"
	"math"
	"shopping-list/shared/models"
	"slices"
	"strings"
)

const (
	// smoothing is how much a piece counts in a category that doesn't have it. 0.1 scored best on the real list.
	smoothing = 0.1

	// Pieces of 3 to 5 letters also recognize words that look like a known one, like "tomatensoep" and "tomaten".
	minPiece = 3
	maxPiece = 5
)

// bayes counts how often each piece of a word is used in each category (naive Bayes). The category in which the pieces
// of a product are used most is the likely one.
type bayes struct {
	counts   map[models.Category]map[string]int
	pieces   map[models.Category]int
	products map[models.Category]int
	known    map[string]bool
	total    int
}

func newBayes() *bayes {
	return &bayes{
		counts:   map[models.Category]map[string]int{},
		pieces:   map[models.Category]int{},
		products: map[models.Category]int{},
		known:    map[string]bool{},
	}
}

// learn counts the product as often as the weight. A negative weight forgets it again.
func (b *bayes) learn(product models.CategoryProduct, weight int) {
	counts := b.counts[product.Category]
	if counts == nil {
		counts = map[string]int{}
		b.counts[product.Category] = counts
	}

	b.total += weight
	b.products[product.Category] += weight
	for _, piece := range split(product.Product) {
		counts[piece] += weight
		b.pieces[product.Category] += weight
		b.known[piece] = true
	}
}

func (b *bayes) predict(product string) models.Category {
	pieces := split(product)
	best, bestScore := models.Category(""), math.Inf(-1)

	// Sorted, so the same product always gets the same category.
	for _, category := range slices.Sorted(maps.Keys(b.products)) {
		if b.products[category] <= 0 {
			continue
		}
		counts := b.counts[category]
		all := math.Log(float64(b.pieces[category]) + smoothing*float64(len(b.known)))
		score := math.Log(float64(b.products[category]) / float64(b.total))
		for _, piece := range pieces {
			score += math.Log(float64(counts[piece])+smoothing) - all
		}
		if score > bestScore {
			best, bestScore = category, score
		}
	}
	return best
}

// split returns the whole words of the text and all their pieces. The start and end of a word count as a letter.
func split(text string) []string {
	var pieces []string
	for word := range strings.FieldsSeq(clean(text)) {
		letters := []rune("<" + word + ">")
		for size := minPiece; size <= maxPiece; size++ {
			for start := 0; start+size <= len(letters); start++ {
				pieces = append(pieces, string(letters[start:start+size]))
			}
		}
		pieces = append(pieces, string(letters))
	}
	return pieces
}

// clean makes the same product look the same, however it is written.
func clean(text string) string {
	text = strings.NewReplacer(",", "", ".", "").Replace(strings.ToLower(text))
	return strings.Join(strings.Fields(text), " ")
}
