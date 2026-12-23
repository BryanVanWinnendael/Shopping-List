package handlers

import (
	"shopping-list/products/internal/config"
	"shopping-list/shared/data"

	"github.com/labstack/echo/v4"
)

func SetupRoutes(e *echo.Echo, ph *ProductsHandler, ch *CronHandler, cah *CategoryHandler, mh *ModelHandler) {
	products := e.Group("/api/products")
	products.GET("/search", ph.SearchProducts)
	products.GET("/search/fuzzy", ph.FuzzySearchProducts)
	products.GET("/backup", data.BackupFolderHandler(config.Vars.DataDir, "products"))

	// Products that are added to the list every week
	cron := products.Group("/cron")
	cron.GET("", ch.GetAllCronProducts)
	cron.POST("", ch.CreateCronProduct)
	cron.PUT("/:id", ch.UpdateCronProductCategory)
	cron.DELETE("/:id", ch.DeleteCronProduct)
	cron.GET("/users/:user", ch.GetCronProductsByUser)

	// Categories of products, predicted by a model
	products.GET("/category", cah.GetCategory)
	products.POST("/category", cah.CreateCategory)
	products.POST("/model", mh.TrainModel)
}
