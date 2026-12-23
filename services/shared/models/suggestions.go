package models

// SuggestionReason tells why a product is suggested today.
type SuggestionReason string

const (
	// SuggestionWeekday: the user usually adds it on this day of the week.
	SuggestionWeekday SuggestionReason = "weekday"
	// SuggestionDue: the user adds it at a steady pace, and it is about time again.
	SuggestionDue SuggestionReason = "due"
	// SuggestionOften: the user adds it a lot.
	SuggestionOften SuggestionReason = "often"
)

type Suggestion struct {
	Product string           `json:"product"`
	Reason  SuggestionReason `json:"reason"`
}
