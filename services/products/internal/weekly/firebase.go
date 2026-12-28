package weekly

import (
	"context"
	"log"
	"net/http"
	"os"
	"shopping-list/shared/httpclient"
	"shopping-list/shared/models"
	"strings"
	"time"

	"golang.org/x/oauth2/google"
)

// ListProduct is a product on the shopping list, as the app saves it in Firebase.
type ListProduct struct {
	Name     string          `json:"name"`
	Type     string          `json:"type"`
	User     string          `json:"user"`
	Date     int64           `json:"date"`
	Id       string          `json:"id"`
	Category models.Category `json:"category"`
}

type firebaseList struct {
	client *httpclient.Client
	url    string
}

// MustConnect returns the shopping list in Firebase. The file holds the key of a service account.
func MustConnect(credentialsFile, url string) List {
	key, err := os.ReadFile(credentialsFile)
	if err != nil {
		log.Fatalf("Failed to read the key for Firebase: %v", err)
	}
	config, err := google.JWTConfigFromJSON(key,
		"https://www.googleapis.com/auth/firebase.database", "https://www.googleapis.com/auth/userinfo.email")
	if err != nil {
		log.Fatalf("Failed to read the key for Firebase: %v", err)
	}
	return newFirebaseList(httpclient.NewWith(config.Client(context.Background()), 30*time.Second), url)
}

func newFirebaseList(client *httpclient.Client, url string) firebaseList {
	return firebaseList{client, strings.TrimRight(url, "/") + "/products"}
}

func (l firebaseList) Add(ctx context.Context, product ListProduct) error {
	return l.client.JSON(ctx, http.MethodPut, l.url+"/"+product.Id+".json", product, nil)
}

func (l firebaseList) All(ctx context.Context) (map[string]ListProduct, error) {
	var products map[string]ListProduct
	err := l.client.JSON(ctx, http.MethodGet, l.url+".json", nil, &products)
	return products, err
}
