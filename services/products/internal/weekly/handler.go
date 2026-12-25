// Package weekly adds products to the shopping list every week.
package weekly

import (
	"shopping-list/shared/apierror"
	"shopping-list/shared/contracts"
	"shopping-list/shared/database"
	"shopping-list/shared/models"
	"shopping-list/shared/server"

	"github.com/google/uuid"
	"github.com/labstack/echo/v4"
	"go.etcd.io/bbolt"
)

// Products are the products that the users want every week.
type Products = database.Bucket[models.WeeklyProduct]

func NewProducts(db *bbolt.DB, bucket string) *Products {
	return database.NewBucket[models.WeeklyProduct](db, bucket, "weekly product")
}

type handler struct {
	products *Products
}

// Register adds the endpoints for the weekly products.
func Register(routes *echo.Group, products *Products) {
	h := handler{products}
	routes.GET("", h.list)
	routes.POST("", h.create)
	routes.GET("/users/:user", h.listOfUser)
	routes.PUT("/:id/category", h.updateCategory)
	routes.DELETE("/:id", h.delete)
}

func (h handler) list(c echo.Context) error {
	products, err := h.products.All()
	return server.Reply(c, products, err)
}

func (h handler) listOfUser(c echo.Context) error {
	user := server.Param(c, "user")
	products, err := h.products.Filter(func(product models.WeeklyProduct) bool { return product.User == user })
	return server.Reply(c, products, err)
}

func (h handler) create(c echo.Context) error {
	request, err := server.Body[contracts.CreateWeeklyProductRequest](c)
	if err != nil {
		return err
	}

	product := models.WeeklyProduct{
		Id:       uuid.NewString(),
		Category: request.Category,
		User:     request.User,
		Product:  request.Product,
	}
	return server.Reply(c, product, h.products.Put(product.Id, product))
}

func (h handler) updateCategory(c echo.Context) error {
	request, err := server.Body[contracts.UpdateWeeklyProductCategoryRequest](c)
	if err != nil {
		return err
	}
	if request.Category == "" {
		return apierror.BadRequest("category cannot be empty")
	}

	product, err := h.products.Update(server.Param(c, "id"), func(product *models.WeeklyProduct) {
		product.Category = request.Category
	})
	return server.Reply(c, product, err)
}

func (h handler) delete(c echo.Context) error {
	id := server.Param(c, "id")
	return server.Reply(c, contracts.DeleteWeeklyProductResponse{Id: id, Message: "weekly product deleted"}, h.products.Delete(id))
}
