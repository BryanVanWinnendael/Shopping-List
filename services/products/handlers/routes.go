package handlers

import (
	"shopping-list/products/internal/config"
	"shopping-list/shared/data"

	"github.com/labstack/echo/v4"
)

func SetupRoutes(e *echo.Echo, ph *ProductsHandler, wh *WeeklyProductsHandler, ch *CategoryHandler, mh *ModelHandler, sh *SuggestionsHandler) {
	products := e.Group("/api/products")
	products.GET("/search", ph.SearchProducts)
	products.GET("/search/fuzzy", ph.FuzzySearchProducts)
	products.GET("/backup", data.BackupFolderHandler(config.Vars.DataDir, "products"))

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
	categories.POST("/train", mh.TrainModel)

	// What each user usually adds, to suggest it at the right time
	suggestions := products.Group("/suggestions")
	suggestions.POST("", sh.RecordProduct)
	suggestions.GET("/users/:user", sh.GetSuggestions)
}
