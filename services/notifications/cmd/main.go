package main

import (
	"shopping-list/notifications/internal/notifications"
	"shopping-list/shared/backup"
	"shopping-list/shared/database"
	"shopping-list/shared/env"
	"shopping-list/shared/httpclient"
	"shopping-list/shared/logger"
	"shopping-list/shared/server"
	"time"
)

func main() {
	env.Load()
	dataDir := env.Get("DATA_DIR", "./data")
	db := database.MustOpen(dataDir, env.Get("DB", "notifications.db"))
	client := httpclient.New(60*time.Second, "")
	log := logger.New(client, env.Get("LOGS_API_URL", env.LogsAPIURL), "Notifications µS")

	e := server.New()
	e.Use(server.Trace, server.Logging(log))

	routes := e.Group("/api/notifications")
	routes.GET("/backup", backup.Handler(dataDir, "notifications", db))
	notifications.Register(routes, db, env.Get("BUCKET", "notifications"), notifications.NewExpo(client))

	server.Run(e)
}
