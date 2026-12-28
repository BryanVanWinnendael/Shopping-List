package main

import (
	"log"
	"path/filepath"
	"shopping-list/products/internal/categories"
	"shopping-list/products/internal/search"
	"shopping-list/products/internal/suggestions"
	"shopping-list/products/internal/weekly"
	"shopping-list/shared/backup"
	"shopping-list/shared/database"
	"shopping-list/shared/env"
	"shopping-list/shared/httpclient"
	"shopping-list/shared/logger"
	"shopping-list/shared/server"
	"time"
	// The image of the service doesn't have the time zones.
	_ "time/tzdata"
)

func main() {
	env.Load()
	dataDir := env.Get("DATA_DIR", "./data")
	db := database.MustOpen(dataDir, env.Get("DB", "products.db"))
	client := httpclient.New(60*time.Second, "")

	e := server.New()
	e.Use(server.Trace, server.Logging(logger.New(client, env.Get("LOGS_API_URL", env.LogsAPIURL), "Products µS")))

	routes := e.Group("/api/products")
	routes.GET("/backup", backup.Handler(dataDir, "products", db))
	catalogPath := filepath.Join(dataDir, env.Get("PRODUCTS_FILE", "products.csv"))
	search.Register(routes.Group("/search"), search.NewCatalog(catalogPath))
	suggestions.Register(routes.Group("/suggestions"), suggestions.NewHistory(db))

	model, err := categories.LoadModel(filepath.Join(dataDir, env.Get("CATEGORIES_FILE", "categories.csv")), catalogPath)
	if err != nil {
		log.Fatalf("Failed to load the model: %v", err)
	}
	categories.Register(routes.Group("/categories"), model)

	products := weekly.NewProducts(db, env.Get("BUCKET", "cron"))
	weekly.Register(routes.Group("/weekly"), products)

	jobs := weekly.Jobs{
		Products: products,
		List:     weekly.MustConnect(env.Get("GOOGLE_APPLICATION_CREDENTIALS", ""), env.Get("FIREBASE_URL", "")),
		Notifier: weekly.NewNotifier(client, env.Get("NOTIFICATIONS_API_URL", "http://shopping-list-notifications:3000/api/notifications")),
	}
	jobs.MustSchedule(env.Get("TIME_ZONE", "Europe/Brussels"), env.Get("CRON_TIME", ""), env.Get("CRON_TIME_REMINDER", ""))

	server.Run(e)
}
