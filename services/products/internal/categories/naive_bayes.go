package categories

import (
	"maps"
	"math"
	"shopping-list/shared/models"
	"slices"
	"strings"
)

// smoothing is how much a word counts in a category that doesn't have it. With 1 the unknown words drown out the known
// ones, since there are few products for each category. 0.1 scored best on the real list.
const smoothing = 0.1

// naiveBayes counts how often each word is used in each category. The category in which the words of a product are used
// most is the likely one. The fields are saved in the model file, so their names can't change.
type naiveBayes struct {
	WordCounts  map[models.Category]map[string]int
	ClassCounts map[models.Category]int
	Vocabulary  map[string]bool
	TotalDocs   int
}

func newNaiveBayes() *naiveBayes {
	return &naiveBayes{
		WordCounts:  map[models.Category]map[string]int{},
		ClassCounts: map[models.Category]int{},
		Vocabulary:  map[string]bool{},
	}
}

func (nb *naiveBayes) learn(product models.CategoryProduct) {
	nb.TotalDocs++
	nb.ClassCounts[product.Category]++
	if nb.WordCounts[product.Category] == nil {
		nb.WordCounts[product.Category] = map[string]int{}
	}
	for _, token := range tokenize(product.Product) {
		nb.WordCounts[product.Category][token]++
		nb.Vocabulary[token] = true
	}
}

func (nb *naiveBayes) predict(product string) models.Category {
	tokens := tokenize(product)
	best, bestScore := models.Category(""), math.Inf(-1)

	// Sorted, so the same product always gets the same category.
	for _, category := range slices.Sorted(maps.Keys(nb.ClassCounts)) {
		products := float64(nb.ClassCounts[category])
		score := math.Log(products / float64(nb.TotalDocs))

		for _, token := range tokens {
			count := float64(nb.WordCounts[category][token])
			chance := math.Log((count + smoothing) / (products + smoothing*float64(len(nb.Vocabulary))))
			// Two words together say more than one.
			if strings.Contains(token, " ") {
				chance *= 2
			}
			score += chance
		}

		if score > bestScore {
			best, bestScore = category, score
		}
	}
	return best
}

// tokenize returns the words of the text, and every two words that follow each other.
func tokenize(text string) []string {
	words := strings.Fields(strings.NewReplacer(",", "", ".", "").Replace(strings.ToLower(text)))
	tokens := slices.Clone(words)
	for i := 1; i < len(words); i++ {
		tokens = append(tokens, words[i-1]+" "+words[i])
	}
	return tokens
}
