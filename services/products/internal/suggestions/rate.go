package suggestions

import (
	"math"
	"shopping-list/shared/models"
	"slices"
)

const (
	// After this many days, having added a product counts for half.
	halfLife = 45.0
	// A habit takes this many days on which it was added.
	minHabitDays = 3
	weekdayWeeks = 8
	// More than any other score, so the products of this weekday always come first.
	weekdayBonus = 100.0
)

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
