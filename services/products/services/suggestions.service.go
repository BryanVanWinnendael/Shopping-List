package services

import (
	"encoding/json"
	"errors"
	"log"
	"math"
	"regexp"
	"shopping-list/shared/contracts"
	"shopping-list/shared/models"
	"slices"
	"strings"
	"time"

	"go.etcd.io/bbolt"
)

const (
	suggestionsBucket = "suggestions"
	dateLayout        = "2006-01-02"

	maxSuggestions = 20
	// How much is remembered of each product.
	maxDays     = 100
	historyDays = 400
	// After this many days, having added a product counts for half.
	halfLife = 45.0
	// A habit takes this many days on which it was added.
	minHabitDays = 3
	weekdayWeeks = 8
	// More than any other score, so the products of this weekday always come first.
	weekdayBonus = 100.0
)

var (
	ErrInvalidDate    = errors.New("date must be YYYY-MM-DD")
	ErrInvalidProduct = errors.New("product and user cannot be empty")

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

type SuggestionsService struct {
	db *bbolt.DB
}

func NewSuggestionsService(db *bbolt.DB) *SuggestionsService {
	err := db.Update(func(tx *bbolt.Tx) error {
		_, err := tx.CreateBucketIfNotExists([]byte(suggestionsBucket))
		return err
	})
	if err != nil {
		log.Fatalf("failed to create bucket: %v", err)
	}

	return &SuggestionsService{db: db}
}

// RecordProduct remembers that the user added the product on that day.
func (ss *SuggestionsService) RecordProduct(request *contracts.RecordAddedProductRequest) (*contracts.RecordAddedProductResponse, error) {
	day, err := parseDay(request.Date)
	if err != nil {
		return nil, err
	}

	name := withoutAmount(request.Product)
	if name == "" || request.User == "" {
		return nil, ErrInvalidProduct
	}

	err = ss.db.Update(func(tx *bbolt.Tx) error {
		// One bucket per user.
		b, err := tx.Bucket([]byte(suggestionsBucket)).CreateBucketIfNotExists([]byte(request.User))
		if err != nil {
			return err
		}

		if err := forgetOldProducts(b, day); err != nil {
			return err
		}

		key := []byte(strings.ToLower(name))
		var product addedProduct
		if v := b.Get(key); v != nil {
			if err := json.Unmarshal(v, &product); err != nil {
				return err
			}
		}

		product.Name = name
		// Adding it twice on one day says nothing more about the habit.
		if index, found := slices.BinarySearch(product.Days, day); !found {
			product.Days = slices.Insert(product.Days, index, day)
		}
		if len(product.Days) > maxDays {
			product.Days = product.Days[len(product.Days)-maxDays:]
		}

		data, err := json.Marshal(product)
		if err != nil {
			return err
		}
		return b.Put(key, data)
	})
	if err != nil {
		return nil, err
	}

	return &contracts.RecordAddedProductResponse{Message: "product recorded"}, nil
}

// GetSuggestions returns what the user probably wants to add on that day, best first.
func (ss *SuggestionsService) GetSuggestions(user string, date string) (*contracts.GetSuggestionsResponse, error) {
	today, err := parseDay(date)
	if err != nil {
		return nil, err
	}

	type scored struct {
		models.Suggestion
		score float64
	}
	var candidates []scored

	err = ss.db.View(func(tx *bbolt.Tx) error {
		if user == "" {
			return nil
		}
		b := tx.Bucket([]byte(suggestionsBucket)).Bucket([]byte(user))
		if b == nil {
			return nil
		}

		return b.ForEach(func(_, v []byte) error {
			var product addedProduct
			if err := json.Unmarshal(v, &product); err != nil {
				return err
			}
			if score, reason := rate(product.Days, today); score > 0 {
				candidates = append(candidates, scored{models.Suggestion{Product: product.Name, Reason: reason}, score})
			}
			return nil
		})
	})
	if err != nil {
		return nil, err
	}

	slices.SortStableFunc(candidates, func(a, b scored) int {
		switch {
		case a.score > b.score:
			return -1
		case a.score < b.score:
			return 1
		}
		return 0
	})

	result := make(contracts.GetSuggestionsResponse, 0, maxSuggestions)
	for _, candidate := range candidates[:min(len(candidates), maxSuggestions)] {
		result = append(result, candidate.Suggestion)
	}
	return &result, nil
}

// rate scores how likely it is that a product added on those days is wanted
// today: how often it was added, times how well today fits. 0 is not at all.
func rate(days []int, today int) (float64, models.SuggestionReason) {
	// A phone can be a day ahead of another one.
	for len(days) > 0 && days[len(days)-1] > today {
		days = days[:len(days)-1]
	}
	// Added only once: no habit yet.
	if len(days) < 2 {
		return 0, ""
	}

	sinceLast := today - days[len(days)-1]
	// Already added today, so it is on the list or just bought.
	if sinceLast == 0 {
		return 0, ""
	}

	gap, steady := rhythm(days)
	onWeekday := isUsualWeekday(days, today)

	// Bought not long ago, or a habit that has stopped.
	turn := float64(sinceLast) / gap
	if !onWeekday && turn < 0.5 || sinceLast > 60 && turn > 3 {
		return 0, ""
	}

	often := 0.0
	for _, day := range days {
		often += math.Pow(0.5, float64(today-day)/halfLife)
	}
	// Flattened, so what is due can pass what is added all the time.
	score := math.Log1p(often)

	switch {
	case onWeekday:
		return weekdayBonus + score, models.SuggestionWeekday
	case steady && turn >= 0.85 && turn <= 2:
		return score * 2, models.SuggestionDue
	default:
		return score * min(turn, 1), models.SuggestionOften
	}
}

// rhythm returns the usual number of days between two adds, and whether it is steady.
func rhythm(days []int) (float64, bool) {
	recent := days[max(0, len(days)-9):]
	gaps := make([]float64, 0, len(recent)-1)
	for i := 1; i < len(recent); i++ {
		gaps = append(gaps, float64(recent[i]-recent[i-1]))
	}

	gap := median(gaps)
	offsets := make([]float64, len(gaps))
	for i, g := range gaps {
		offsets[i] = math.Abs(g - gap)
	}

	// Every day or two is often, not a rhythm to wait for.
	return gap, len(days) >= minHabitDays && gap >= 3 && median(offsets) <= gap*0.3
}

// isUsualWeekday tells whether the user usually adds it on the weekday of today.
func isUsualWeekday(days []int, today int) bool {
	total, same, last := 0, 0, 0
	for _, day := range days {
		if today-day > weekdayWeeks*7 {
			continue
		}
		total++
		if (today-day)%7 == 0 {
			same++
			last = day
		}
	}
	// Two fixed days a week still count, every day does not.
	return same >= minHabitDays && float64(same) >= float64(total)*0.4 && today-last <= 21
}

func median(values []float64) float64 {
	sorted := slices.Sorted(slices.Values(values))
	middle := len(sorted) / 2
	if len(sorted)%2 == 1 {
		return sorted[middle]
	}
	return (sorted[middle-1] + sorted[middle]) / 2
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
	parsed, err := time.Parse(dateLayout, date)
	if err != nil {
		return 0, ErrInvalidDate
	}
	return int(parsed.Unix() / 86400), nil
}
