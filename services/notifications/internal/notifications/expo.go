package notifications

import (
	"context"
	"log"
	"net/http"
	"shopping-list/shared/httpclient"
	"shopping-list/shared/models"
)

// Expo sends notifications to phones.
type Expo struct {
	client *httpclient.Client
	url    string
}

func NewExpo(client *httpclient.Client) *Expo {
	return &Expo{client: client, url: "https://exp.host/--/api/v2/push/send"}
}

type expoRequest struct {
	To    string `json:"to"`
	Title string `json:"title"`
	Body  string `json:"body"`
}

// push sends the message to all receivers. When it fails for one of them, the others still get it.
func (e *Expo) push(receivers []models.Notification, message message) {
	for _, receiver := range receivers {
		request := expoRequest{To: receiver.Token, Title: message.title, Body: message.body}
		// Without the context of the caller, who may not wait until all are sent.
		if err := e.client.JSON(context.Background(), http.MethodPost, e.url, request, nil); err != nil {
			log.Printf("Failed to push to %s: %v", receiver.User, err)
		}
	}
}
