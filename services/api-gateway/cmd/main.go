package main

import (
	"log"
	"shopping-list/api-gateway/internal/assistant"
	"shopping-list/api-gateway/internal/gateway"
	"shopping-list/shared/env"
	"shopping-list/shared/httpclient"
	"shopping-list/shared/logger"
	"shopping-list/shared/server"
	"strconv"
	"time"
	// The image of the service doesn't have the time zones.
	_ "time/tzdata"
)

func main() {
	env.Load()
	token := env.Get("API_TOKEN", "")
	client := httpclient.New(60*time.Second, token)
	services := gateway.Services{
		Logs:          env.Get("LOGS_API_URL", env.LogsAPIURL),
		Notifications: env.Get("NOTIFICATIONS_API_URL", "http://shopping-list-notifications:3000/api/notifications"),
		Products:      env.Get("PRODUCTS_API_URL", "http://shopping-list-products:3000/api/products"),
		Recipes:       env.Get("RECIPES_API_URL", "http://shopping-list-recipes:3000/api"),
		Storage:       env.Get("STORAGE_API_URL", "http://shopping-list-storage:3000/api/storage"),
	}

	e := server.New()
	e.Use(server.Trace, server.Logging(logger.New(client, services.Logs, "API Gateway")))

	api := e.Group("", server.Token(token))
	gateway.Register(api, client, services)
	gateway.RegisterDeprecated(api, client, services)
	assistant.New(assistant.Providers(env.Get("GROQ_API_KEY", ""), env.Get("OPENROUTER_API_KEY", ""))).Register(api)

	admin := e.Group("/admin", server.Login(env.Get("ADMIN_USER", "admin"), env.Get("ADMIN_PASS", "")))
	backups := gateway.NewBackups(client, services)
	admin.GET("/backups", backups.Download)
	if folder := env.Get("BACKUP_DIR", ""); folder != "" {
		keep, err := strconv.Atoi(env.Get("BACKUPS_KEPT", "7"))
		if err != nil || keep < 1 {
			log.Fatalf("BACKUPS_KEPT has to be 1 or more: %v", err)
		}
		go backups.SaveEveryNight(folder, keep)
	}

	server.Run(e)
}
