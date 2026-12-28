package main

import (
	"shopping-list/recipes/internal/online"
	"shopping-list/recipes/internal/recipes"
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
	db := database.MustOpen(dataDir, env.Get("DB", "recipes.db"))
	log := logger.New(httpclient.New(60*time.Second, ""), env.Get("LOGS_API_URL", env.LogsAPIURL), "Recipes µS")

	e := server.New()
	e.Use(server.Trace, server.Logging(log))

	routes := e.Group("/api/recipes")
	routes.GET("/backup", backup.Handler(dataDir, "recipes", db))
	recipes.Register(routes, recipes.NewStore(db, env.Get("BUCKET", "recipes")))

	online.Register(e.Group("/api/online-recipes"), online.NewSite(env.Get("ONLINE_RECIPES_API_URL", "")))

	server.Run(e)
}
