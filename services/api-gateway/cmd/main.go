package main

import (
	"shopping-list/api-gateway/handlers"
	"shopping-list/api-gateway/internal/config"
	"shopping-list/api-gateway/services"
	httphelper "shopping-list/shared/http"
	"shopping-list/shared/logger"
	"shopping-list/shared/middlewares"
	"time"

	"github.com/labstack/echo/v4"
)

func main() {
	config.LoadEnv()

	httpClient := httphelper.NewClient(60*time.Second, config.Vars.APIAuthToken)
	loggerClient := logger.New(httpClient, config.Vars.LogsAPIURL, "API Gateway")

	e := echo.New()

	e.Use(middlewares.TraceMiddleware)
	e.Use(middlewares.RequestLogger(loggerClient))
	e.Use(middlewares.ResponseLogger(loggerClient))

	api := e.Group("")
	api.Use(func(next echo.HandlerFunc) echo.HandlerFunc {
		return middlewares.AuthMiddleware(next, config.Vars.APIAuthToken)
	})

	cs := services.NewCategoriesService(httpClient, config.Vars.ProductsAPIURL+"/categories")
	ch := handlers.NewCategoriesHandler(cs)

	ls := services.NewLogsService(httpClient, config.Vars.LogsAPIURL)
	lh := handlers.NewLogsHandler(ls)

	ns := services.NewNotificationsService(httpClient, config.Vars.NotificationsAPIURL)
	nh := handlers.NewNotificationsHandler(ns)

	ps := services.NewProductsService(httpClient, config.Vars.ProductsAPIURL)
	ph := handlers.NewProductsHandler(ps)

	ss := services.NewStorageService(httpClient, config.Vars.StorageAPIURL)
	sh := handlers.NewStorageHandler(ss)

	rs := services.NewRecipesService(httpClient, config.Vars.RecipesAPIURL)
	rh := handlers.NewRecipesHandler(rs)

	ws := services.NewWeeklyProductsService(httpClient, config.Vars.ProductsAPIURL+"/weekly")
	wh := handlers.NewWeeklyProductsHandler(ws)

	sgs := services.NewSuggestionsService(httpClient, config.Vars.ProductsAPIURL+"/suggestions")
	sgh := handlers.NewSuggestionsHandler(sgs)

	ah := handlers.NewAdminHandler(ls, ns, ps, rs, ss)

	handlers.SetupRoutes(api, ch, lh, nh, ph, sh, rh, wh, sgh)
	handlers.SetupDeprecatedRoutes(api, ch, ph, wh)

	admin := e.Group("/admin")
	admin.Use(middlewares.BasicAuthMiddleware(config.Vars.AdminUser, config.Vars.AdminPass))

	handlers.SetupAdminRoutes(admin, ah)

	e.Logger.Fatal(e.Start(":" + config.Vars.Port))
}
