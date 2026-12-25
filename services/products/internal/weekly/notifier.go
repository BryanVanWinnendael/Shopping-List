package weekly

import (
	"context"
	"fmt"
	"net/http"
	"net/url"
	"shopping-list/shared/contracts"
	"shopping-list/shared/httpclient"
	"shopping-list/shared/models"
)

// Notifier sends notifications with the notifications service.
type Notifier struct {
	client *httpclient.Client
	url    string
}

func NewNotifier(client *httpclient.Client, url string) *Notifier {
	return &Notifier{client: client, url: url}
}

// Push notifies the user. Without a text, the notifications service writes one.
func (n *Notifier) Push(ctx context.Context, kind models.NotificationType, user, text string) error {
	target := fmt.Sprintf("%s/push/%s/%s", n.url, kind, url.PathEscape(user))
	return n.client.JSON(ctx, http.MethodPost, target, contracts.PushUserNotificationByTypeRequest{Text: text}, nil)
}
