package services

import (
	"errors"
	"shopping-list/products/internal/config"
	firebaseModel "shopping-list/products/models"
	"shopping-list/shared/contracts"
	"shopping-list/shared/models"
	"shopping-list/shared/tests"
	"testing"
	"time"

	"go.etcd.io/bbolt"
)

type MockNotificationService struct {
	SendNotificationFunc func(user string, t string, text *string) error
}

type MockFirebase struct {
	SetFunc func(path string, data interface{}) error
	GetFunc func(path string, data interface{}) error
}

func TestCreateWeeklyProduct(t *testing.T) {
	t.Run("Given valid weekly product, When CreateWeeklyProduct, Then return id", func(t *testing.T) {
		// given
		db := setupWeeklyProducts(t)

		service := &WeeklyProductsService{db: db}

		product := contracts.CreateWeeklyProductRequest{
			Product:  "test",
			Category: "work",
			User:     "user1",
		}

		// when
		weeklyProduct, err := service.CreateWeeklyProduct(&product)

		// then
		if err != nil {
			t.Fatalf("expected no error, got %v", err)
		}

		if weeklyProduct.Id == "" {
			t.Fatalf("expected id to be generated")
		}
	})
}

func TestGetAllWeeklyProducts(t *testing.T) {
	t.Run("Given products in db, When GetAllWeeklyProducts, Then return products", func(t *testing.T) {
		// given
		db := setupWeeklyProducts(t)

		service := &WeeklyProductsService{db: db}

		product := models.WeeklyProduct{Id: "1", Product: "a"}
		tests.Put(t, db, config.Vars.Bucket, []byte("1"), product)

		// when
		weeklyProducts, err := service.GetAllWeeklyProducts()

		// then
		if err != nil {
			t.Fatalf("expected no error, got %v", err)
		}

		if len(*weeklyProducts) != 1 {
			t.Fatalf("expected 1 product, got %d", len(*weeklyProducts))
		}
	})

	t.Run("Given invalid JSON in DB, When GetAllWeeklyProducts, Then return error", func(t *testing.T) {
		// given
		db := setupWeeklyProducts(t)

		service := &WeeklyProductsService{db: db}

		invalidJSON := []byte("not-json")

		tests.Put(t, db, config.Vars.Bucket, []byte("1"), invalidJSON)

		// when
		_, err := service.GetAllWeeklyProducts()

		// then
		if err == nil {
			t.Fatalf("expected error, got nil")
		}
	})
}

func TestUpdateWeeklyProductCategory(t *testing.T) {
	t.Run("Given existing product, When UpdateWeeklyProductCategory, Then update success", func(t *testing.T) {
		// given
		db := setupWeeklyProducts(t)

		service := &WeeklyProductsService{db: db}

		product := models.WeeklyProduct{Id: "1", Category: "old"}
		tests.Put(t, db, config.Vars.Bucket, []byte("1"), product)

		request := &contracts.UpdateWeeklyProductCategoryRequest{
			Category: "mock-category",
		}

		// when
		res, err := service.UpdateWeeklyProductCategory("1", request)

		// then
		if err != nil {
			t.Fatalf("expected no error, got %v", err)
		}

		if res.Category != "mock-category" {
			t.Fatalf("expected category to be mock-category, got %s", res.Category)
		}
	})

	t.Run("Given missing product, When UpdateWeeklyProductCategory, Then return error", func(t *testing.T) {
		// given
		db := setupWeeklyProducts(t)

		service := &WeeklyProductsService{db: db}

		request := &contracts.UpdateWeeklyProductCategoryRequest{
			Category: "mock-category",
		}

		// when
		_, err := service.UpdateWeeklyProductCategory("missing", request)

		// then
		if err == nil {
			t.Fatalf("expected error, got nil")
		}
	})
}

func TestDeleteWeeklyProduct(t *testing.T) {
	t.Run("Given existing product, When DeleteWeeklyProduct, Then success", func(t *testing.T) {
		// given
		db := setupWeeklyProducts(t)

		service := &WeeklyProductsService{db: db}

		product := models.WeeklyProduct{Id: "1"}
		tests.Put(t, db, config.Vars.Bucket, []byte("1"), product)

		// when
		res, err := service.DeleteWeeklyProduct("1")

		// then
		if err != nil {
			t.Fatalf("expected no error, got %v", err)
		}

		if res.Id != "1" {
			t.Fatalf("expected id to be 1, got %s", res.Id)
		}

		if res.Message != "weekly product deleted" {
			t.Fatalf("expected message to be \"weekly product deleted\", got %s", res.Message)
		}
	})

	t.Run("Given missing product, When DeleteWeeklyProduct, Then return error", func(t *testing.T) {
		// given
		db := setupWeeklyProducts(t)

		service := &WeeklyProductsService{db: db}

		// when
		_, err := service.DeleteWeeklyProduct("missing")

		// then
		if err == nil {
			t.Fatalf("expected error, got nil")
		}
	})
}

func TestGetWeeklyProductsByUser(t *testing.T) {
	t.Run("Given multiple products, When GetWeeklyProductsByUser, Then return only user products", func(t *testing.T) {
		// given
		db := setupWeeklyProducts(t)

		service := &WeeklyProductsService{db: db}

		product1 := models.WeeklyProduct{Id: "1", User: "user1"}
		product2 := models.WeeklyProduct{Id: "2", User: "user2"}
		tests.Put(t, db, config.Vars.Bucket, []byte("1"), product1)
		tests.Put(t, db, config.Vars.Bucket, []byte("2"), product2)

		// when
		products, err := service.GetWeeklyProductsByUser("user1")

		// then
		if err != nil {
			t.Fatalf("expected no error, got %v", err)
		}

		if len(*products) != 1 {
			t.Fatalf("expected 1 product, got %d", len(*products))
		}
	})
}

func TestAddWeeklyProductsToList(t *testing.T) {
	t.Run("Given weekly product, When AddWeeklyProductsToList, Then process and notify users", func(t *testing.T) {
		// given
		db := setupWeeklyProducts(t)

		mockNotif := &MockNotificationService{
			SendNotificationFunc: func(string, string, *string) error {
				return nil
			},
		}

		service := &WeeklyProductsService{
			db:       db,
			ns:       mockNotif,
			firebase: &MockFirebase{},
		}

		product := models.WeeklyProduct{
			Id:       "1",
			Product:  "test",
			Category: "work",
			User:     "user1",
		}
		tests.Put(t, db, config.Vars.Bucket, []byte("1"), product)

		// when
		err := service.AddWeeklyProductsToList()

		// then
		if err != nil {
			t.Fatalf("expected no error, got %v", err)
		}
	})

	t.Run("Given notification fails, When AddWeeklyProductsToList, Then still completes", func(t *testing.T) {
		// given
		db := setupWeeklyProducts(t)

		mockNotif := &MockNotificationService{
			SendNotificationFunc: func(string, string, *string) error {
				return errors.New("fail")
			},
		}

		service := &WeeklyProductsService{
			db:       db,
			ns:       mockNotif,
			firebase: &MockFirebase{},
		}

		product := models.WeeklyProduct{
			Id:       "1",
			Product:  "test",
			Category: "work",
			User:     "user1",
		}
		tests.Put(t, db, config.Vars.Bucket, []byte("1"), product)

		// when
		err := service.AddWeeklyProductsToList()

		// then
		if err != nil {
			t.Fatalf("expected no error, got %v", err)
		}
	})
}

func TestSendReminder(t *testing.T) {
	t.Run("Given one expired product, When SendReminder, Then sends singular notification", func(t *testing.T) {
		// given
		called := false

		service := &WeeklyProductsService{
			firebase: &MockFirebase{
				GetFunc: func(path string, data interface{}) error {
					products := data.(*map[string]firebaseModel.ListProduct)
					*products = map[string]firebaseModel.ListProduct{
						"1": {
							Id:   "1",
							Date: time.Now().Add(-48 * time.Hour).UnixMilli(),
						},
					}
					return nil
				},
			},
			ns: &MockNotificationService{
				SendNotificationFunc: func(topic, kind string, text *string) error {
					called = true

					if topic != "All" {
						t.Fatalf("unexpected topic %s", topic)
					}

					expected := "You have 1 product in your shopping list. Don't forget to check it out!"
					if *text != expected {
						t.Fatalf("expected %q got %q", expected, *text)
					}

					return nil
				},
			},
		}

		// when
		if err := service.SendReminder(); err != nil {
			t.Fatal(err)
		}

		// then
		if !called {
			t.Fatal("notification not sent")
		}
	})

	t.Run("Given multiple expired products, Then sends plural notification", func(t *testing.T) {
		// given

		called := false

		service := &WeeklyProductsService{
			firebase: &MockFirebase{
				GetFunc: func(path string, data interface{}) error {
					products := data.(*map[string]firebaseModel.ListProduct)
					*products = map[string]firebaseModel.ListProduct{
						"1": {Date: time.Now().Add(-48 * time.Hour).UnixMilli()},
						"2": {Date: time.Now().Add(-72 * time.Hour).UnixMilli()},
					}
					return nil
				},
			},
			ns: &MockNotificationService{
				SendNotificationFunc: func(_, _ string, text *string) error {
					called = true

					expected := "You have 2 products in your shopping list. Don't forget to check them out!"
					if *text != expected {
						t.Fatalf("expected %q got %q", expected, *text)
					}

					return nil
				},
			},
		}

		// when
		_ = service.SendReminder()

		// then
		if !called {
			t.Fatal("notification not sent")
		}
	})

	t.Run("Given notification fails, When SendReminder, Then still completes", func(t *testing.T) {
		// given
		db := setupWeeklyProducts(t)

		mockNotif := &MockNotificationService{
			SendNotificationFunc: func(string, string, *string) error {
				return errors.New("fail")
			},
		}

		service := &WeeklyProductsService{
			db:       db,
			ns:       mockNotif,
			firebase: &MockFirebase{},
		}

		product := models.WeeklyProduct{
			Id:       "1",
			Product:  "test",
			Category: "work",
			User:     "user1",
		}
		tests.Put(t, db, config.Vars.Bucket, []byte("1"), product)

		// when
		err := service.SendReminder()

		// then
		if err != nil {
			t.Fatalf("expected no error, got %v", err)
		}
	})

	t.Run("Given firebase get fails, When SendReminder, Then return error", func(t *testing.T) {
		db := setupWeeklyProducts(t)

		mockNotif := &MockNotificationService{}

		service := &WeeklyProductsService{
			db: db,
			ns: mockNotif,
			firebase: &MockFirebase{
				GetFunc: func(path string, data interface{}) error {
					return errors.New("firebase down")
				},
			},
		}

		err := service.SendReminder()

		if err == nil {
			t.Fatalf("expected error, got nil")
		}
	})
}

func TestNewWeeklyProductsService(t *testing.T) {
	t.Run("Given empty DB, When NewWeeklyProductsService, Then bucket is created", func(t *testing.T) {
		// given
		db := setupWeeklyProducts(t)

		mockNotif := &MockNotificationService{}
		mockFirebase := &MockFirebase{}

		// when
		service := NewWeeklyProductsService(mockFirebase, db, mockNotif)

		// then
		if service == nil {
			t.Fatalf("expected service to be created")
		}

		err := db.View(func(tx *bbolt.Tx) error {
			b := tx.Bucket([]byte(config.Vars.Bucket))
			if b == nil {
				t.Fatalf("expected bucket to be created")
			}
			return nil
		})

		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
	})

	t.Run("Given existing bucket, When NewWeeklyProductsService, Then no error and service created", func(t *testing.T) {
		// given
		db := setupWeeklyProducts(t)

		err := db.Update(func(tx *bbolt.Tx) error {
			_, err := tx.CreateBucketIfNotExists([]byte(config.Vars.Bucket))
			return err
		})
		if err != nil {
			t.Fatalf("failed to setup bucket: %v", err)
		}

		mockNotif := &MockNotificationService{}
		mockFirebase := &MockFirebase{}

		// when
		service := NewWeeklyProductsService(mockFirebase, db, mockNotif)

		// then
		if service == nil {
			t.Fatalf("expected service to be created")
		}
	})
}

func (m *MockNotificationService) SendNotification(user string, notificationType string, text *string) error {
	if m.SendNotificationFunc != nil {
		return m.SendNotificationFunc(user, notificationType, text)
	}
	return nil
}

func setupWeeklyProducts(t *testing.T) *bbolt.DB {
	bucket := "test-bucket"
	tmpDB := "test.db"

	db := tests.SetupDB(t, tmpDB, bucket)
	config.Vars.Bucket = bucket

	return db
}

func (m *MockFirebase) Set(path string, data interface{}) error {
	if m.SetFunc != nil {
		return m.SetFunc(path, data)
	}
	return nil
}

func (m *MockFirebase) Get(path string, data interface{}) error {
	if m.GetFunc != nil {
		return m.GetFunc(path, data)
	}
	return nil
}
