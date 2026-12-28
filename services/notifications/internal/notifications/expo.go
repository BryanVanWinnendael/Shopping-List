package notifications

import (
	"context"
	"log"
	"net/http"
	"shopping-list/shared/httpclient"
	"shopping-list/shared/models"
	"slices"
	"time"
)

// Expo sends notifications to phones.
type Expo struct {
	client *httpclient.Client
	url    string
}

func NewExpo(client *httpclient.Client) *Expo {
	return &Expo{client: client, url: "https://exp.host/--/api/v2/push/send"}
}

type expoMessage struct {
	To    string `json:"to"`
	Title string `json:"title"`
	Body  string `json:"body"`
}

// expoAnswer has a ticket for each message, in the same order.
type expoAnswer struct {
	Data []struct {
		Status  string `json:"status"`
		Message string `json:"message"`
		Details struct {
			Error string `json:"error"`
		} `json:"details"`
	} `json:"data"`
}

// maxMessages is how many messages Expo takes at once.
const maxMessages = 100

// retryAfter is how long to wait before trying again when Expo can't be reached.
var retryAfter = []time.Duration{time.Second, 3 * time.Second}

// push sends the message to all receivers, once to each phone. It returns the tokens of the phones that don't have the
// app anymore.
func (e *Expo) push(ctx context.Context, receivers []models.Notification, message message) (gone []string) {
	var messages []expoMessage
	known := map[string]bool{}
	for _, receiver := range receivers {
		if !known[receiver.Token] {
			known[receiver.Token] = true
			messages = append(messages, expoMessage{To: receiver.Token, Title: message.title, Body: message.body})
		}
	}

	for batch := range slices.Chunk(messages, maxMessages) {
		gone = append(gone, e.send(ctx, batch)...)
	}
	return gone
}

func (e *Expo) send(ctx context.Context, messages []expoMessage) (gone []string) {
	var answer expoAnswer
	err := e.client.JSON(ctx, http.MethodPost, e.url, messages, &answer)

	// Expo refuses all of them when one is wrong, like a phone with another app. Then the others still get theirs.
	if err != nil && len(messages) > 1 {
		for _, message := range messages {
			gone = append(gone, e.send(ctx, []expoMessage{message})...)
		}
		return gone
	}
	for _, wait := range retryAfter {
		if err == nil {
			break
		}
		time.Sleep(wait)
		err = e.client.JSON(ctx, http.MethodPost, e.url, messages, &answer)
	}
	if err != nil {
		log.Printf("Failed to push: %v", err)
		return nil
	}

	for i, ticket := range answer.Data {
		if ticket.Status != "error" || i >= len(messages) {
			continue
		}
		log.Printf("Expo refused a notification: %s", ticket.Message)
		if ticket.Details.Error == "DeviceNotRegistered" {
			gone = append(gone, messages[i].To)
		}
	}
	return gone
}
