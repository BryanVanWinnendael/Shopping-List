package weekly

import (
	"context"
	"log"
	"shopping-list/shared/models"

	firebase "firebase.google.com/go/v4"
	"firebase.google.com/go/v4/db"
	"google.golang.org/api/option"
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
	client *db.Client
}

// MustConnect returns the shopping list in Firebase.
func MustConnect(credentialsFile, url string) List {
	ctx := context.Background()
	app, err := firebase.NewApp(ctx, &firebase.Config{DatabaseURL: url}, option.WithCredentialsFile(credentialsFile))
	if err != nil {
		log.Fatalf("Failed to start Firebase: %v", err)
	}
	client, err := app.Database(ctx)
	if err != nil {
		log.Fatalf("Failed to connect to Firebase: %v", err)
	}
	return firebaseList{client}
}

func (l firebaseList) Add(ctx context.Context, product ListProduct) error {
	return l.client.NewRef("products/"+product.Id).Set(ctx, product)
}

func (l firebaseList) All(ctx context.Context) (map[string]ListProduct, error) {
	var products map[string]ListProduct
	err := l.client.NewRef("products").Get(ctx, &products)
	return products, err
}
