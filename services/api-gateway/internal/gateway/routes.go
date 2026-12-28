// Package gateway is what the app talks to. It checks the requests and forwards them to the services.
package gateway

import (
	"shopping-list/shared/contracts"
	"shopping-list/shared/httpclient"
	"strconv"

	"github.com/labstack/echo/v4"
)

// Services holds the base URL of each service.
type Services struct {
	Logs          string
	Notifications string
	Products      string
	Recipes       string
	Storage       string
}

// Register adds the endpoints that the app uses.
func Register(api *echo.Group, client *httpclient.Client, services Services) {
	logs, toLogs := api.Group("/api/logs"), target{client, services.Logs}
	logs.GET("", toLogs.forward(""))
	logs.GET("/search", toLogs.forward("/search", needs("query")))
	logs.POST("", forwardBody[contracts.CreateLogRequest](toLogs, ""))
	logs.DELETE("", toLogs.forward(""))

	notifications, toNotifications := api.Group("/api/notifications"), target{client, services.Notifications}
	notifications.GET("", toNotifications.forward(""))
	notifications.GET("/users/:user", toNotifications.forward("/users/:user"))
	notifications.POST("", forwardBody[contracts.CreateNotificationRequest](toNotifications, ""))
	notifications.DELETE("/:user/:notificationType",
		forwardBody[contracts.DeleteUserNotificationRequest](toNotifications, "/:user/:notificationType"))
	notifications.POST("/push/:notificationType/:user",
		forwardBody[contracts.PushUserNotificationByTypeRequest](toNotifications, "/push/:notificationType/:user"))

	products, toProducts := api.Group("/api/products"), target{client, services.Products}
	products.GET("/search", toProducts.forward("/search"))
	products.GET("/search/fuzzy", toProducts.forward("/search/fuzzy", needs("query")))

	// Products that are added to the list every week
	products.GET("/weekly", toProducts.forward("/weekly"))
	products.GET("/weekly/users/:user", toProducts.forward("/weekly/users/:user"))
	products.POST("/weekly", forwardBody[contracts.CreateWeeklyProductRequest](toProducts, "/weekly"))
	products.PUT("/weekly/:id/category",
		forwardBody[contracts.UpdateWeeklyProductCategoryRequest](toProducts, "/weekly/:id/category"))
	products.DELETE("/weekly/:id", toProducts.forward("/weekly/:id"))

	// Known products with their category, and the model that predicts the category of others
	products.POST("/categories", forwardBody[contracts.CreateCategoryRequest](toProducts, "/categories"))
	products.GET("/categories/predict", toProducts.forward("/categories/predict", needs("product")))
	products.POST("/categories/train", toProducts.forward("/categories/train"))

	// What each user usually adds, to suggest it at the right time
	products.POST("/suggestions", forwardBody[contracts.RecordAddedProductRequest](toProducts, "/suggestions"))
	products.GET("/suggestions/users/:user", toProducts.forward("/suggestions/users/:user", needs("date")))

	recipes, toRecipes := api.Group("/api/recipes"), target{client, services.Recipes}
	validFilter := []check{
		optionalParam("public", strconv.ParseBool), optionalParam("time", strconv.Atoi), optionalParam("isSaved", strconv.ParseBool),
	}
	recipes.GET("", toRecipes.forward("/recipes", validFilter...))
	recipes.GET("/search", toRecipes.forward("/recipes/search", append([]check{needs("query")}, validFilter...)...))
	recipes.GET("/countries", toRecipes.forward("/recipes/countries"))
	recipes.GET("/users/:user", toRecipes.forward("/recipes/users/:user"))
	recipes.POST("", forwardBody[contracts.CreateRecipeRequest](toRecipes, "/recipes"))
	recipes.GET("/:id", toRecipes.forward("/recipes/:id"))
	recipes.PUT("/:id", forwardBody[contracts.UpdateRecipeRequest](toRecipes, "/recipes/:id"))
	recipes.DELETE("/:id", toRecipes.forward("/recipes/:id"))

	// Recipes from a website
	recipes.GET("/online", toRecipes.forward("/online-recipes", optionalParam("page", strconv.Atoi)))
	recipes.GET("/online/search",
		toRecipes.forward("/online-recipes/search", needsQueryOrFilter, optionalParam("page", strconv.Atoi)))
	recipes.GET("/online/details", toRecipes.forward("/online-recipes/details", needs("url")))

	storage, toStorage := api.Group("/api/storage"), target{client, services.Storage}
	storage.POST("/recipes/images/:id", toStorage.forwardImage("/recipes/images/:id"))
	storage.DELETE("/recipes/images/:id", forwardBody[contracts.DeleteImageRequest](toStorage, "/recipes/images/:id"))
	storage.DELETE("/recipes/:id", toStorage.forward("/recipes/:id"))
	storage.POST("/list/images/:id", toStorage.forwardImage("/list/images/:id"))
	storage.DELETE("/list/images/:id", toStorage.forward("/list/images/:id"))
}
