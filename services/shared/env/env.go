// Package env reads the settings of a service from the environment.
package env

import (
	"log"
	"os"

	"github.com/joho/godotenv"
)

// LogsAPIURL is where the logs service runs in the Docker network.
const LogsAPIURL = "http://shopping-list-logs:3000/api/logs"

// Load adds the values of the .env file, except in production, where Docker sets them.
func Load() {
	if os.Getenv("ENV") == "production" {
		return
	}
	if err := godotenv.Load(); err != nil {
		log.Println("No .env file found, continuing with environment variables")
	}
}

// Get returns the value, or the fallback when it is missing or empty.
func Get(key, fallback string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return fallback
}
