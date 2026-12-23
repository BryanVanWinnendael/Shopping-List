package handlers

import "github.com/labstack/echo/v4"

func SetupRoutes(e *echo.Group, cmh *CategoryModelHandler, lh *LogsHandler,
	nh *NotificationsHandler, ph *ProductsHandler, sh *StorageHandler,
	rh *RecipesHandler, ch *CronHandler) {
	// Category Model routes, handled by the products service
	categoryModel := e.Group("/api/category-model")
	categoryModel.POST("/train", cmh.TrainModel)
	categoryModel.GET("/category", cmh.GetCategory)
	categoryModel.POST("/category", cmh.CreateCategory)

	// Logs routes
	logs := e.Group("/api/logs")
	logs.GET("", lh.GetLogs)
	logs.GET("/search", lh.SearchLogs)
	logs.POST("", lh.CreateLog)
	logs.DELETE("", lh.DeleteLogs)

	// Notifications routes
	notifications := e.Group("/api/notifications")
	notifications.POST("", nh.Subscribe)
	notifications.GET("/users/:user", nh.GetUserNotifications)
	notifications.GET("", nh.GetAllNotifications)
	notifications.DELETE("/:user/:notificationType", nh.DeleteUserNotification)
	notifications.POST("/push/:notificationType/:user", nh.PushUserNotificationByType)

	// Products routes
	products := e.Group("/api/products-search")
	products.GET("/search", ph.SearchProducts)
	products.GET("/search/fuzzy", ph.FuzzySearchProducts)

	// Storage routes
	storage := e.Group("/api/storage")
	storage.POST("/recipes/images/:id", sh.UploadRecipeImage)
	storage.DELETE("/recipes/images/:id", sh.DeleteRecipeImage)
	storage.DELETE("/recipes/:id", sh.DeleteRecipeStorage)
	storage.POST("/list/images/:id", sh.UploadListImage)
	storage.DELETE("/list/images/:id", sh.DeleteListImage)

	// Recipes routes
	recipes := e.Group("/api/recipes")
	recipes.GET("", rh.GetRecipes)
	recipes.GET("/search", rh.SearchRecipes)
	recipes.POST("", rh.CreateRecipe)
	recipes.GET("/:id", rh.GetRecipe)
	recipes.DELETE("/:id", rh.DeleteRecipe)
	recipes.PUT("/:id", rh.UpdateRecipe)
	recipes.GET("/users/:user", rh.GetRecipesByUser)
	recipes.GET("/countries", rh.GetDistinctCountries)
	recipes.GET("/online", rh.GetOnlineRecipes)
	recipes.GET("/online/details", rh.GetOnlineRecipeDetails)
	recipes.GET("/online/search", rh.SearchOnlineRecipes)

	// Cron routes, handled by the products service
	cron := e.Group("/api/cron")
	cron.GET("", ch.GetAllCronProducts)
	cron.POST("", ch.CreateCronProduct)
	cron.DELETE("/:id", ch.DeleteCronProduct)
	cron.GET("/users/:user", ch.GetCronProductsByUser)
	cron.PUT("/:id", ch.UpdateCronProductCategory)
}
