package search

import (
	"strings"

	"github.com/bbalet/stopwords"
	"github.com/jinzhu/inflection"
)

// irregulars are Dutch plurals that don't follow the rules.
var irregulars = map[string]string{
	"eieren":  "ei",
	"tomaten": "tomaat",
	"kippen":  "kip",
	"vissen":  "vis",
	"broden":  "brood",
	"noten":   "noot",
	"sappen":  "sap",
	"bonen":   "boon",
}

// cleanQuery leaves out words that say nothing about the product, like "de" and "van".
func cleanQuery(query string) string {
	return stopwords.CleanString(strings.ToLower(strings.TrimSpace(query)), "nl", true)
}

// singulars remembers the singular of each word, since most words are in many products.
type singulars map[string]string

// of returns the words of the text, each in its singular.
func (s singulars) of(text string) []string {
	words := strings.Fields(strings.ToLower(text))
	for i, word := range words {
		if _, ok := s[word]; !ok {
			s[word] = singular(word)
		}
		words[i] = s[word]
	}
	return words
}

// singular returns the singular of a Dutch word in lowercase, or of an English one when no Dutch rule fits.
func singular(word string) string {
	if irregular, ok := irregulars[word]; ok {
		return irregular
	}
	if stem, ok := strings.CutSuffix(word, "iën"); ok {
		return stem + "ie"
	}
	if stem, ok := strings.CutSuffix(word, "eren"); ok {
		return stem
	}
	if stem, ok := strings.CutSuffix(word, "en"); ok {
		// Like "koppen" and "kop".
		if last := len(stem) - 1; last > 0 && stem[last] == stem[last-1] {
			return stem[:last]
		}
		return stem
	}
	if stem, ok := strings.CutSuffix(word, "'s"); ok {
		return stem
	}
	if stem, ok := strings.CutSuffix(word, "s"); ok {
		return stem
	}
	return inflection.Singular(word)
}
