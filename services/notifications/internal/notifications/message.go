package notifications

import (
	"shopping-list/shared/contracts"
	"shopping-list/shared/models"
)

// everyone is the user to push to when all users should get the same text.
const everyone = "All"

type message struct {
	title string
	body  string
	// isFor tells whether the user gets the message.
	isFor func(user string) bool
	// answer is what the caller gets back.
	answer contracts.PushUserNotificationByTypeResponse
}

// newMessage returns what to send when the user did something, or when it is time for their weekly products.
func newMessage(kind models.NotificationType, user string, request contracts.PushUserNotificationByTypeRequest) message {
	isUser := func(other string) bool { return other == user }
	message := message{
		title: "Shopping List",
		body:  describe(kind, user),
		isFor: isUser,
		answer: contracts.PushUserNotificationByTypeResponse{
			User:    user,
			Type:    kind,
			Message: "notification pushed to user",
		},
	}

	switch {
	case request.Env == "dev":
		// Only to the user, so nobody else is bothered during development.
		message.title = "[DEV] " + message.title
		message.answer.Message = "[DEV] " + message.answer.Message
	case user == everyone && request.Text != "":
		message.body = request.Text
		message.isFor = func(string) bool { return true }
		message.answer.User = ""
		message.answer.Message = "notification pushed to all users"
	case kind != models.NotificationTimed:
		// Users know what they did themselves.
		message.isFor = func(other string) bool { return !isUser(other) }
	}
	return message
}

func describe(kind models.NotificationType, user string) string {
	switch kind {
	case models.NotificationAdded:
		return user + " added something to the list"
	case models.NotificationRemoved:
		return user + " removed something from the list"
	case models.NotificationTimed:
		return "Your weekly items have been added to the shopping list"
	default:
		return user + " has a notification"
	}
}
