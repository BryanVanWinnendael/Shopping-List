package main

import (
	"shopping-list/shared/backup"
	"shopping-list/shared/env"
	"shopping-list/shared/httpclient"
	"shopping-list/shared/logger"
	"shopping-list/shared/server"
	"shopping-list/storage/internal/images"
	"time"
)

func main() {
	env.Load()
	storageDir := env.Get("STORAGE_DIR", "./storage")
	log := logger.New(httpclient.New(60*time.Second, ""), env.Get("LOGS_API_URL", env.LogsAPIURL), "Storage µS")

	e := server.New()
	// Anyone can see the images, so the app can show them.
	e.Group("/storage", images.Cache).Static("/", storageDir)

	routes := e.Group("/api/storage", server.Trace, server.Logging(log), server.Token(env.Get("API_TOKEN", "")))
	routes.GET("/recipes/backup", backup.Handler(storageDir, "storage"))
	images.Register(routes, images.NewStore(storageDir, env.Get("HOST", "")))

	server.Run(e)
}
