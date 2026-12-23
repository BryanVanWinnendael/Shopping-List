package config

import (
	"log"
	"os"

	"github.com/joho/godotenv"
)

type Env struct {
	DataDir               string
	ProductsFile          string
	CategoriesFile        string
	ModelFile             string
	Bucket                string
	DB                    string
	CronTime              string
	CronTimeReminder      string
	FireBaseUrl           string
	GoogleApplicationCred string
	NotificationsAPIUrl   string
	Port                  string
	LogsAPIURL            string
}

var Vars Env

func LoadEnv() {
	if os.Getenv("ENV") != "production" {
		if err := godotenv.Load(); err != nil {
			log.Println("No .env file found, continuing with environment variables")
		}
	}

	Vars = Env{
		DataDir:               getEnv("DATA_DIR", "./data"),
		ProductsFile:          getEnv("PRODUCTS_FILE", "products.csv"),
		CategoriesFile:        getEnv("CATEGORIES_FILE", "categories.csv"),
		ModelFile:             getEnv("MODEL_FILE", "model.pkl"),
		Bucket:                getEnv("BUCKET", "cron"),
		DB:                    getEnv("DB", "products.db"),
		CronTime:              getEnv("CRON_TIME", ""),
		CronTimeReminder:      getEnv("CRON_TIME_REMINDER", ""),
		FireBaseUrl:           getEnv("FIREBASE_URL", ""),
		GoogleApplicationCred: getEnv("GOOGLE_APPLICATION_CREDENTIALS", ""),
		NotificationsAPIUrl:   getEnv("NOTIFICATIONS_API_URL", "http://shopping-list-notifications:3000/api/notifications"),
		Port:                  getEnv("PORT", "3000"),
		LogsAPIURL:            getEnv("LOGS_API_URL", "http://shopping-list-logs:3000/api/logs"),
	}
}

func getEnv(key, fallback string) string {
	if val := os.Getenv(key); val != "" {
		return val
	}
	return fallback
}
