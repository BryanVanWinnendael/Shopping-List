package gateway

import (
	"shopping-list/shared/contracts"
	"shopping-list/shared/httpclient"

	"github.com/labstack/echo/v4"
)

// RegisterDeprecated adds the endpoints that app versions before 3.1.0 use.
//
// Deprecated: remove this file, its test and the call in cmd/main.go once everyone has updated.
// The logs page of the app shows whether these paths are still used.
func RegisterDeprecated(api *echo.Group, client *httpclient.Client, services Services) {
	toProducts := target{client, services.Products}

	search := api.Group("/api/products-search", deprecated("/api/products/search"))
	search.GET("/search", toProducts.forward("/search"))
	search.GET("/search/fuzzy", toProducts.forward("/search/fuzzy", needs("query")))

	weekly := api.Group("/api/cron", deprecated("/api/products/weekly"))
	weekly.GET("", toProducts.forward("/weekly"))
	weekly.GET("/users/:user", toProducts.forward("/weekly/users/:user"))
	weekly.POST("", forwardBody[contracts.CreateWeeklyProductRequest](toProducts, "/weekly"))
	weekly.PUT("/:id", forwardBody[contracts.UpdateWeeklyProductCategoryRequest](toProducts, "/weekly/:id/category"))
	weekly.DELETE("/:id", toProducts.forward("/weekly/:id"))

	categories := api.Group("/api/category-model", deprecated("/api/products/categories"))
	categories.GET("/category", toProducts.forward("/categories/predict", needs("product")))
	categories.POST("/category", forwardBody[contracts.CreateCategoryRequest](toProducts, "/categories"))
	categories.POST("/train", toProducts.forward("/categories/train"))
}

// deprecated tells the caller in the headers that the endpoint goes away, and what replaces it.
func deprecated(successor string) echo.MiddlewareFunc {
	return func(next echo.HandlerFunc) echo.HandlerFunc {
		return func(c echo.Context) error {
			c.Response().Header().Set("Deprecation", "true")
			c.Response().Header().Set("Link", "<"+successor+`>; rel="successor-version"`)
			return next(c)
		}
	}
}
