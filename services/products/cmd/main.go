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
	cs := services.NewCronService(firebaseClient, bbolt, ns)
	ch := handlers.NewCronHandler(cs)

	ms := services.NewModelService(services.NewNaiveBayes())
	mh := handlers.NewModelHandler(ms)

	cas, err := services.NewCategoryService(ms)
	if err != nil {
		log.Fatal("Failed to initialize CategoryService: " + err.Error())
	}
	cah := handlers.NewCategoryHandler(cas)

	handlers.SetupRoutes(e, ph, ch, cah, mh)

	c := jobs.StartCronJobs(cs)
	defer c.Stop()

	e.Logger.Fatal(e.Start(":" + config.Vars.Port))
}
