package handlers

import "github.com/labstack/echo/v4"

func SetupRoutes(e *echo.Group, ch *CategoriesHandler, lh *LogsHandler,
	nh *NotificationsHandler, ph *ProductsHandler, sh *StorageHandler,
	rh *RecipesHandler, wh *WeeklyProductsHandler, sgh *SuggestionsHandler) {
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
	products := e.Group("/api/products")
	products.GET("/search", ph.SearchProducts)
	products.GET("/search/fuzzy", ph.FuzzySearchProducts)

	// Products that are added to the list every week
	weekly := products.Group("/weekly")
	weekly.GET("", wh.GetAllWeeklyProducts)
	weekly.POST("", wh.CreateWeeklyProduct)
	weekly.GET("/users/:user", wh.GetWeeklyProductsByUser)
	weekly.PUT("/:id/category", wh.UpdateWeeklyProductCategory)
	weekly.DELETE("/:id", wh.DeleteWeeklyProduct)

	// Known products with their category, and the model that predicts the category of others
	categories := products.Group("/categories")
	categories.POST("", ch.CreateCategory)
	categories.GET("/predict", ch.GetCategory)
	categories.POST("/train", ch.TrainModel)

	// What each user usually adds, to suggest it at the right time
	suggestions := products.Group("/suggestions")
	suggestions.POST("", sgh.RecordProduct)
	suggestions.GET("/users/:user", sgh.GetSuggestions)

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
}
