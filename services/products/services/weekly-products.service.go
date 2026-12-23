package services

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"shopping-list/products/internal/config"
	firebaseModel "shopping-list/products/models"
	"shopping-list/shared/contracts"
	"shopping-list/shared/models"
	"time"

	"firebase.google.com/go/v4/db"
	"github.com/google/uuid"
	"go.etcd.io/bbolt"
)

type NotificationService interface {
	SendNotification(user string, notificationType string, text *string) error
}

type FirebaseClient interface {
	Set(path string, data interface{}) error
	Get(path string, dest interface{}) error
}

type FirebaseClientImpl struct {
	client *db.Client
}

func NewFirebaseClient(client *db.Client) *FirebaseClientImpl {
	return &FirebaseClientImpl{client: client}
}

type WeeklyProductsService struct {
	firebase FirebaseClient
	db       *bbolt.DB
	ns       NotificationService
}

func NewWeeklyProductsService(firebaseDBClient FirebaseClient, bboltDB *bbolt.DB, notificationService NotificationService) *WeeklyProductsService {
	err := bboltDB.Update(func(tx *bbolt.Tx) error {
		_, err := tx.CreateBucketIfNotExists([]byte(config.Vars.Bucket))
		return err
	})
	if err != nil {
		log.Fatalf("failed to create bucket: %v", err)
	}

	return &WeeklyProductsService{
		firebase: firebaseDBClient,
		db:       bboltDB,
		ns:       notificationService,
	}
}

func (f *FirebaseClientImpl) Set(path string, data interface{}) error {
	ctx := context.Background()
	ref := f.client.NewRef(path)
	return ref.Set(ctx, data)
}

func (f *FirebaseClientImpl) Get(path string, dest interface{}) error {
	ctx := context.Background()
	ref := f.client.NewRef(path)
	return ref.Get(ctx, dest)
}

func (ws *WeeklyProductsService) CreateWeeklyProduct(weeklyProductRequest *contracts.CreateWeeklyProductRequest) (*contracts.CreateWeeklyProductResponse, error) {
	weeklyProduct := models.WeeklyProduct{
		Id:       uuid.New().String(),
		Category: weeklyProductRequest.Category,
		Product:  weeklyProductRequest.Product,
		User:     weeklyProductRequest.User,
	}

	data, err := json.Marshal(weeklyProduct)
	if err != nil {
		return nil, err
	}

	err = ws.db.Update(func(tx *bbolt.Tx) error {
		b := tx.Bucket([]byte(config.Vars.Bucket))
		return b.Put([]byte(weeklyProduct.Id), data)
	})
	if err != nil {
		return nil, err
	}

	return &contracts.CreateWeeklyProductResponse{
		Id:       weeklyProduct.Id,
		Product:  weeklyProduct.Product,
		User:     weeklyProduct.User,
		Category: weeklyProduct.Category,
	}, nil
}

func (ws *WeeklyProductsService) GetAllWeeklyProducts() (*contracts.GetAllWeeklyProductsResponse, error) {
	var weeklyProducts []models.WeeklyProduct

	err := ws.db.View(func(tx *bbolt.Tx) error {
		b := tx.Bucket([]byte(config.Vars.Bucket))
		return b.ForEach(func(k, v []byte) error {
			var product models.WeeklyProduct
			if err := json.Unmarshal(v, &product); err != nil {
				return err
			}
			weeklyProducts = append(weeklyProducts, product)
			return nil
		})
	})
	if err != nil {
		return nil, err
	}

	result := contracts.GetAllWeeklyProductsResponse(weeklyProducts)
	return &result, nil
}

func (ws *WeeklyProductsService) UpdateWeeklyProductCategory(id string, request *contracts.UpdateWeeklyProductCategoryRequest) (*contracts.UpdateWeeklyProductCategoryResponse, error) {
	var weeklyProduct models.WeeklyProduct

	err := ws.db.Update(func(tx *bbolt.Tx) error {
		b := tx.Bucket([]byte(config.Vars.Bucket))
		v := b.Get([]byte(id))
		if v == nil {
			return errors.New("weekly product not found")
		}

		if err := json.Unmarshal(v, &weeklyProduct); err != nil {
			return err
		}

		weeklyProduct.Category = request.Category
		data, err := json.Marshal(weeklyProduct)
		if err != nil {
			return err
		}

		return b.Put([]byte(id), data)
	})
	if err != nil {
		return nil, err
	}

	return &contracts.UpdateWeeklyProductCategoryResponse{
		Category: request.Category,
		Id:       id,
		Product:  weeklyProduct.Product,
		User:     weeklyProduct.User,
	}, nil
}

func (ws *WeeklyProductsService) DeleteWeeklyProduct(id string) (*contracts.DeleteWeeklyProductResponse, error) {
	err := ws.db.Update(func(tx *bbolt.Tx) error {
		b := tx.Bucket([]byte(config.Vars.Bucket))
		v := b.Get([]byte(id))
		if v == nil {
			return errors.New("weekly product not found")
		}
		return b.Delete([]byte(id))
	})
	if err != nil {
		return nil, err
	}

	return &contracts.DeleteWeeklyProductResponse{
		Id:      id,
		Message: "weekly product deleted",
	}, nil
}

func (ws *WeeklyProductsService) GetWeeklyProductsByUser(user string) (*contracts.GetWeeklyProductsByUserResponse, error) {
	weeklyProducts, err := ws.GetAllWeeklyProducts()
	if err != nil {
		return nil, err
	}

	var userProducts []models.WeeklyProduct
	for _, weeklyProduct := range *weeklyProducts {
		if weeklyProduct.User == user {
			userProducts = append(userProducts, weeklyProduct)
		}
	}

	res := contracts.GetWeeklyProductsByUserResponse(userProducts)
	return &res, nil
}

func (ws *WeeklyProductsService) AddWeeklyProductsToList() error {
	weeklyProducts, err := ws.GetAllWeeklyProducts()
	if err != nil {
		return fmt.Errorf("failed to get weekly product: %w", err)
	}

	userSet := make(map[string]struct{})

	for _, weeklyProduct := range *weeklyProducts {
		id := uuid.New().String()
		now := time.Now().Unix()

		product := firebaseModel.ListProduct{
			Name:     weeklyProduct.Product,
			Type:     "text",
			User:     weeklyProduct.User,
			Date:     now,
			Id:       id,
			Category: weeklyProduct.Category,
		}

		err := ws.addProductToList(product)
		if err != nil {
			fmt.Printf("failed to add product '%s' to Firebase: %v\n", product.Name, err)
		}

		userSet[weeklyProduct.User] = struct{}{}
	}

	for user := range userSet {
		err := ws.ns.SendNotification(user, "timed", nil)
		if err != nil {
			fmt.Printf("failed to send notification to user '%s': %v\n", user, err)
		}
	}

	return nil
}

func (ws *WeeklyProductsService) SendReminder() error {
	count, err := ws.getCountProductsInFirebase()
	fmt.Printf("count of products in Firebase: %d\n", count)
	if err != nil {
		return fmt.Errorf("failed to get weekly product: %w", err)
	}

	if count > 0 {
		var text string
		if count == 1 {
			text = fmt.Sprintf("You have 1 product in your shopping list. Don't forget to check it out!")
		} else {
			text = fmt.Sprintf("You have %d products in your shopping list. Don't forget to check them out!", count)
		}

		err := ws.ns.SendNotification("All", "timed", &text)
		if err != nil {
			fmt.Printf("failed to send reminder notification: %v\n", err)
		}
	}

	return nil
}

func (ws *WeeklyProductsService) addProductToList(weeklyProduct firebaseModel.ListProduct) error {
	path := fmt.Sprintf("products/%s", weeklyProduct.Id)
	if err := ws.firebase.Set(path, weeklyProduct); err != nil {
		return err
	}

	return nil
}

func (ws *WeeklyProductsService) getCountProductsInFirebase() (int, error) {
	var products map[string]firebaseModel.ListProduct
	if err := ws.firebase.Get("products", &products); err != nil {
		return 0, err
	}

	now := time.Now()
	// Saturday at 14:00
	cutoff := time.Date(
		now.Year(),
		now.Month(),
		now.Day()-1,
		14, 0, 0, 0,
		now.Location(),
	).UnixMilli()

	count := 0
	for _, product := range products {
		fmt.Printf("product: %+v\n", product.Date)
		fmt.Println("date: ", cutoff)
		if product.Date <= cutoff {
			count++
		}
	}

	return count, nil
}
