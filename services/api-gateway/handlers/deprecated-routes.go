package handlers

import "github.com/labstack/echo/v4"

// SetupDeprecatedRoutes keeps the endpoints that app versions before 3.1.0 use.
//
// Deprecated: remove this file, its test and the call in cmd/main.go once everyone has updated.
// The logs page of the app shows whether these paths are still used.
func SetupDeprecatedRoutes(e *echo.Group, ch *CategoriesHandler, ph *ProductsHandler, wh *WeeklyProductsHandler) {
	// Now /api/products/search
	productsSearch := e.Group("/api/products-search", deprecated("/api/products/search"))
	productsSearch.GET("/search", ph.SearchProducts)
	productsSearch.GET("/search/fuzzy", ph.FuzzySearchProducts)

	// Now /api/products/weekly
	cron := e.Group("/api/cron", deprecated("/api/products/weekly"))
	cron.GET("", wh.GetAllWeeklyProducts)
	cron.POST("", wh.CreateWeeklyProduct)
	cron.GET("/users/:user", wh.GetWeeklyProductsByUser)
	cron.PUT("/:id", wh.UpdateWeeklyProductCategory)
	cron.DELETE("/:id", wh.DeleteWeeklyProduct)

	// Now /api/products/categories
	categoryModel := e.Group("/api/category-model", deprecated("/api/products/categories"))
	categoryModel.GET("/category", ch.GetCategory)
	categoryModel.POST("/category", ch.CreateCategory)
	categoryModel.POST("/train", ch.TrainModel)
}

// deprecated tells the caller in the headers that the endpoint goes away and what replaces it.
func deprecated(successor string) echo.MiddlewareFunc {
	return func(next echo.HandlerFunc) echo.HandlerFunc {
		return func(c echo.Context) error {
			c.Response().Header().Set("Deprecation", "true")
			c.Response().Header().Set("Link", "<"+successor+`>; rel="successor-version"`)
			return next(c)
		}
	}
}
