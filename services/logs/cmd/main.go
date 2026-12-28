package main

import (
	"log"
	"os"
	"path/filepath"
	"shopping-list/logs/internal/logs"
	"shopping-list/shared/backup"
	"shopping-list/shared/env"
	"shopping-list/shared/server"
)

func main() {
	env.Load()
	dataDir := env.Get("DATA_DIR", "./data")
	if err := os.MkdirAll(dataDir, os.ModePerm); err != nil {
		log.Fatalf("Failed to create data directory: %v", err)
	}

	store, err := logs.OpenStore(filepath.Join(dataDir, env.Get("LOGS_FILE", "logs.txt")))
	if err != nil {
		log.Fatalf("Failed to read the logs: %v", err)
	}

	// This service doesn't log its own requests: every log would lead to another one.
	e := server.New()
	routes := e.Group("/api/logs")
	routes.GET("/backup", backup.Handler(dataDir, "logs"))
	logs.Register(routes, store)

	server.Run(e)
}
