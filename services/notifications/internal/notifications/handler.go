// Package notifications remembers who wants which notifications, and sends them.
package notifications

import (
	"context"
	"log"
	"shopping-list/shared/contracts"
	"shopping-list/shared/database"
	"shopping-list/shared/models"
	"shopping-list/shared/server"
	"slices"

	"github.com/google/uuid"
	"github.com/labstack/echo/v4"
	"go.etcd.io/bbolt"
)

type handler struct {
	subscriptions *database.Bucket[models.Notification]
	expo          *Expo
}

// Register adds the endpoints for the notifications.
func Register(routes *echo.Group, db *bbolt.DB, bucket string, expo *Expo) {
	h := handler{database.NewBucket[models.Notification](db, bucket, "record"), expo}
	routes.GET("", h.list)
	routes.GET("/users/:user", h.listOfUser)
	routes.POST("", h.subscribe)
	routes.DELETE("/:user/:type", h.unsubscribe)
	routes.POST("/push/:type/:user", h.push)
}

func (h handler) list(c echo.Context) error {
	subscriptions, err := h.subscriptions.All()
	return server.Reply(c, subscriptions, err)
}

func (h handler) listOfUser(c echo.Context) error {
	user := server.Param(c, "user")
	subscriptions, err := h.subscriptions.Filter(func(n models.Notification) bool { return n.User == user })
	return server.Reply(c, subscriptions, err)
}

func (h handler) subscribe(c echo.Context) error {
	request, err := server.Body[contracts.CreateNotificationRequest](c)
	if err != nil {
		return err
	}

	// Asked twice, or on again after it was only turned off on the phone.
	same, err := h.subscriptions.Filter(func(n models.Notification) bool {
		return n.User == request.User && n.Type == request.Type && n.Token == request.Token
	})
	if err != nil {
		return err
	}
	if len(same) > 0 {
		return server.Reply(c, same[0], nil)
	}

	subscription := models.Notification{
		Id:    uuid.NewString(),
		User:  request.User,
		Type:  request.Type,
		Token: request.Token,
	}
	return server.Reply(c, subscription, h.subscriptions.Put(subscription.Id, subscription))
}

// unsubscribe only stops the phone with the token. Older apps don't send one, and stop every phone of the user.
func (h handler) unsubscribe(c echo.Context) error {
	request, err := server.Body[contracts.DeleteUserNotificationRequest](c)
	if err != nil {
		return err
	}

	user, kind := server.Param(c, "user"), models.NotificationType(server.Param(c, "type"))
	err = h.subscriptions.DeleteWhere(func(n models.Notification) bool {
		return n.User == user && n.Type == kind && (request.Token == "" || n.Token == request.Token)
	})
	return server.Reply(c, contracts.DeleteUserNotificationResponse{
		User:    user,
		Type:    kind,
		Message: "notification unsubscribed",
	}, err)
}

func (h handler) push(c echo.Context) error {
	request, err := server.Body[contracts.PushUserNotificationByTypeRequest](c)
	if err != nil {
		return err
	}

	user, kind := server.Param(c, "user"), models.NotificationType(server.Param(c, "type"))
	message := newMessage(kind, user, *request)
	receivers, err := h.subscriptions.Filter(func(n models.Notification) bool {
		return n.Type == kind && message.isFor(n.User)
	})
	if err != nil {
		return err
	}

	// Without the context of the caller, who may not wait until all are sent.
	gone := h.expo.push(context.Background(), receivers, message)
	if len(gone) > 0 {
		err = h.subscriptions.DeleteWhere(func(n models.Notification) bool { return slices.Contains(gone, n.Token) })
		if err != nil {
			log.Printf("Failed to forget phones: %v", err)
		}
	}
	return server.Reply(c, message.answer, nil)
}
