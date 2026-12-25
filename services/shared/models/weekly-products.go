package models

type WeeklyProduct struct {
	Id       string   `json:"id"`
	Category Category `json:"category"`
	User     string   `json:"user"`
	Product  string   `json:"product"`
}
