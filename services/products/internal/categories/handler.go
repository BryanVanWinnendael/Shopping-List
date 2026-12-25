// Package categories predicts the category of a product.
package categories

import (
	"fmt"
	"shopping-list/shared/apierror"
	"shopping-list/shared/contracts"
	"shopping-list/shared/models"
	"shopping-list/shared/server"
	"strings"

	"github.com/labstack/echo/v4"
)

type handler struct {
	model *Model
}

// Register adds the endpoints for the categories.
func Register(routes *echo.Group, model *Model) {
	h := handler{model}
	routes.POST("", h.create)
	routes.GET("/predict", h.predict)
	routes.POST("/train", h.train)
}

func (h handler) predict(c echo.Context) error {
	product := strings.TrimSpace(c.QueryParam("product"))
	if product == "" {
		return apierror.BadRequest("missing query parameter ?product=")
	}
	return server.Reply(c, models.CategoryProduct{Product: product, Category: h.model.Predict(product)}, nil)
}

// create adds a product to the known ones. The model uses it after the next training.
func (h handler) create(c echo.Context) error {
	request, err := server.Body[contracts.CreateCategoryRequest](c)
	if err != nil {
		return err
	}

	known := models.CategoryProduct{
		Product:  strings.TrimSpace(request.Product),
		Category: models.Category(strings.TrimSpace(string(request.Category))),
	}
	if known.Product == "" || known.Category == "" {
		return apierror.BadRequest("both 'product' and 'category' are required")
	}
	return server.Reply(c, known, h.model.Add(known))
}

func (h handler) train(c echo.Context) error {
	accuracy, err := h.model.Train()
	if err != nil {
		return fmt.Errorf("error training model: %w", err)
	}
	return server.Reply(c, contracts.TrainModelResponse{Model: "NaiveBayes", Accuracy: accuracy}, nil)
}
