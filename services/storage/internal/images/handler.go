// Package images keeps the images of the recipes and the shopping list.
package images

import (
	"shopping-list/shared/apierror"
	"shopping-list/shared/contracts"
	"shopping-list/shared/server"

	"github.com/labstack/echo/v4"
)

const (
	recipes = "recipes"
	list    = "list"
)

type handler struct {
	store *Store
}

// Register adds the endpoints for the images.
func Register(routes *echo.Group, store *Store) {
	h := handler{store}
	routes.POST("/recipes/images/:id", h.upload(recipes))
	routes.DELETE("/recipes/images/:id", h.deleteRecipeImage)
	routes.DELETE("/recipes/:id", h.deleteRecipe)
	routes.POST("/list/images/:id", h.upload(list))
	routes.DELETE("/list/images/:id", h.deleteListImage)
}

// Cache lets the app keep an image: it never changes, since a new one gets another name.
func Cache(next echo.HandlerFunc) echo.HandlerFunc {
	return func(c echo.Context) error {
		header := c.Response().Header()
		header.Set(echo.HeaderCacheControl, "public, max-age=31536000, immutable")
		err := next(c)
		if err != nil {
			header.Del(echo.HeaderCacheControl)
		}
		return err
	}
}

func (h handler) upload(category string) echo.HandlerFunc {
	return func(c echo.Context) error {
		file, err := c.FormFile("image")
		if err != nil {
			return apierror.BadRequest("missing or invalid image file")
		}
		image, err := h.store.Save(file, category, server.Param(c, "id"))
		return server.Reply(c, image, err)
	}
}

func (h handler) deleteRecipeImage(c echo.Context) error {
	request, err := server.Body[contracts.DeleteImageRequest](c)
	if err != nil {
		return err
	}
	if request.URL == "" {
		return apierror.BadRequest("missing Url")
	}
	// The image of an online recipe is on another website.
	if !h.store.Has(request.URL) {
		return server.Reply(c, contracts.DeleteImageResponse{Message: "image is not stored in the configured storage"}, nil)
	}

	err = h.store.Delete(request.URL, recipes, server.Param(c, "id"))
	return server.Reply(c, contracts.DeleteImageResponse{Message: "recipe image deleted successfully"}, err)
}

func (h handler) deleteRecipe(c echo.Context) error {
	id := server.Param(c, "id")
	message, err := h.deleteAll(recipes, id)
	return server.Reply(c, contracts.DeleteStorageResponse{Id: id, Message: message}, err)
}

func (h handler) deleteListImage(c echo.Context) error {
	message, err := h.deleteAll(list, server.Param(c, "id"))
	return server.Reply(c, contracts.DeleteImageResponse{Message: message}, err)
}

func (h handler) deleteAll(category, id string) (string, error) {
	existed, err := h.store.DeleteAll(category, id)
	if !existed {
		return "storage not found", err
	}
	return "storage deleted successfully", err
}
