package main

import (
	"log"
	"shopping-list/products/handlers"
	"shopping-list/products/internal/config"
	"shopping-list/products/jobs"
	"shopping-list/products/services"
	"shopping-list/shared/db"
	httphelper "shopping-list/shared/http"
	"shopping-list/shared/logger"
	"shopping-list/shared/middlewares"
	"time"

	"github.com/labstack/echo/v4"
)

func main() {
	config.LoadEnv()

	bbolt := db.InitBbolt(config.Vars.DataDir, config.Vars.DB, config.Vars.Bucket)
	firebase := db.InitFirebase(config.Vars.GoogleApplicationCred, config.Vars.FireBaseUrl)

	e := echo.New()

	httpClient := httphelper.NewClient(60*time.Second, "")
	loggerClient := logger.New(httpClient, config.Vars.LogsAPIURL, "Products µS")

	e.Use(middlewares.TraceMiddleware)
	e.Use(middlewares.RequestLogger(loggerClient))
	e.Use(middlewares.ResponseLogger(loggerClient))

	ps := services.NewProductsService()
	ph := handlers.NewProductsHandler(ps)

	ns := services.NewNotificationService(httpClient, config.Vars.NotificationsAPIUrl)
	firebaseClient := services.NewFirebaseClient(firebase)
	ws := services.NewWeeklyProductsService(firebaseClient, bbolt, ns)
	wh := handlers.NewWeeklyProductsHandler(ws)

	ms := services.NewModelService(services.NewNaiveBayes())
	mh := handlers.NewModelHandler(ms)

	cs, err := services.NewCategoryService(ms)
	if err != nil {
		log.Fatal("Failed to initialize CategoryService: " + err.Error())
	}
	ch := handlers.NewCategoryHandler(cs)

	ss := services.NewSuggestionsService(bbolt)
	sh := handlers.NewSuggestionsHandler(ss)

	handlers.SetupRoutes(e, ph, wh, ch, mh, sh)

	c := jobs.StartJobs(ws)
	defer c.Stop()

	e.Logger.Fatal(e.Start(":" + config.Vars.Port))
}
