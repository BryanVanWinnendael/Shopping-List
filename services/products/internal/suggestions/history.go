package suggestions

import (
	"cmp"
	"encoding/json"
	"regexp"
	"shopping-list/shared/apierror"
	"shopping-list/shared/contracts"
	"shopping-list/shared/models"
	"slices"
	"strings"
	"time"

	"go.etcd.io/bbolt"
)

const (
	maxSuggestions = 20
	// How much is remembered of each product.
	maxDays     = 100
	historyDays = 400
)

var (
	bucketName = []byte("suggestions")

	errInvalidDate    = apierror.BadRequest("date must be YYYY-MM-DD")
	errInvalidProduct = apierror.BadRequest("product and user cannot be empty")

	// "2 kg apples" and "apples" are the same habit. The app does the same in features/suggestions/productKey.ts.
	amountPattern = regexp.MustCompile(`(?i)^\d+(?:[.,/]\d+)?(?:\s*(?:x|kg|g|gr|l|dl|cl|ml|st|stuks?|pcs)\s+|\s+)(\p{L}.*)$`)
)

// addedProduct is what is remembered of one product of one user.
type addedProduct struct {
	// As the user last typed it, without the amount.
	Name string `json:"name"`
	// The days it was added, oldest first, as days since 1970.
	Days []int `json:"days"`
}

// History remembers on which days each user added which product. Every user has a bucket of their own.
type History struct {
	db *bbolt.DB
}

func NewHistory(db *bbolt.DB) *History {
	return &History{db: db}
}

// Record remembers that the user added the product on that day.
func (h *History) Record(request *contracts.RecordAddedProductRequest) error {
	day, err := parseDay(request.Date)
	if err != nil {
		return err
	}
	name := withoutAmount(request.Product)
	if name == "" || request.User == "" {
		return errInvalidProduct
	}

	return h.db.Update(func(tx *bbolt.Tx) error {
		all, err := tx.CreateBucketIfNotExists(bucketName)
		if err != nil {
			return err
		}
		products, err := all.CreateBucketIfNotExists([]byte(request.User))
		if err != nil {
			return err
		}
		if err := forgetOldProducts(products, day); err != nil {
			return err
		}

		key := []byte(strings.ToLower(name))
		var product addedProduct
		if data := products.Get(key); data != nil {
			if err := json.Unmarshal(data, &product); err != nil {
				return err
			}
		}

		product.Name = name
		// Adding it twice on one day says nothing more about the habit.
		if index, found := slices.BinarySearch(product.Days, day); !found {
			product.Days = slices.Insert(product.Days, index, day)
		}
		product.Days = product.Days[max(0, len(product.Days)-maxDays):]

		data, err := json.Marshal(product)
		if err != nil {
			return err
		}
		return products.Put(key, data)
	})
}

// Suggest returns what the user probably wants to add on that day, best first.
func (h *History) Suggest(user, date string) ([]models.Suggestion, error) {
	today, err := parseDay(date)
	if err != nil {
		return nil, err
	}

	type candidate struct {
		models.Suggestion
		score float64
	}
	var candidates []candidate

	err = h.db.View(func(tx *bbolt.Tx) error {
		all := tx.Bucket(bucketName)
		if all == nil {
			return nil
		}
		products := all.Bucket([]byte(user))
		if products == nil {
			return nil
		}
		return products.ForEach(func(_, data []byte) error {
			var product addedProduct
			if err := json.Unmarshal(data, &product); err != nil {
				return err
			}
			if score, reason := rate(product.Days, today); score > 0 {
				candidates = append(candidates, candidate{models.Suggestion{Product: product.Name, Reason: reason}, score})
			}
			return nil
		})
	})
	if err != nil {
		return nil, err
	}

	slices.SortStableFunc(candidates, func(a, b candidate) int { return cmp.Compare(b.score, a.score) })
	suggestions := []models.Suggestion{}
	for _, candidate := range candidates[:min(len(candidates), maxSuggestions)] {
		suggestions = append(suggestions, candidate.Suggestion)
	}
	return suggestions, nil
}

// forgetOldProducts deletes the products that were not added for a long time.
func forgetOldProducts(b *bbolt.Bucket, today int) error {
	var old [][]byte
	err := b.ForEach(func(k, v []byte) error {
		var product addedProduct
		if err := json.Unmarshal(v, &product); err != nil {
			return err
		}
		if len(product.Days) == 0 || today-product.Days[len(product.Days)-1] > historyDays {
			old = append(old, slices.Clone(k))
		}
		return nil
	})
	if err != nil {
		return err
	}

	for _, key := range old {
		if err := b.Delete(key); err != nil {
			return err
		}
	}
	return nil
}

func withoutAmount(product string) string {
	name := strings.TrimSpace(strings.TrimSuffix(strings.TrimSpace(product), "."))
	if match := amountPattern.FindStringSubmatch(name); match != nil {
		return match[1]
	}
	return name
}

// parseDay turns a date into days since 1970, so time zones and daylight saving don't matter.
func parseDay(date string) (int, error) {
	parsed, err := time.Parse(time.DateOnly, date)
	if err != nil {
		return 0, errInvalidDate
	}
	return int(parsed.Unix() / 86400), nil
}
