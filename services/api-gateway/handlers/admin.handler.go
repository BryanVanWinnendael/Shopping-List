package handlers

import (
	"archive/zip"
	"io"
	"net/http"
	"shopping-list/api-gateway/response"
	"time"

	"github.com/labstack/echo/v4"
)

type AdminService interface {
}

func NewAdminHandler(cms CategoryModelService, ls LogsService, ns NotificationsService,
	ps ProductsService, rs RecipesService, ss StorageService) *AdminHandler {
	return &AdminHandler{
		CategoryModelService: cms,
		LogsService:          ls,
		NotificationsService: ns,
		ProductsService:      ps,
		RecipesService:       rs,
		StorageService:       ss,
	}
}

type AdminHandler struct {
	CategoryModelService CategoryModelService
	LogsService          LogsService
	NotificationsService NotificationsService
	ProductsService      ProductsService
	RecipesService       RecipesService
	StorageService       StorageService
}

func (ah *AdminHandler) GetBackups(c echo.Context) error {
	ctx := c.Request().Context()

	categoryModelResp, err := ah.CategoryModelService.GetBackup(ctx)
	if err != nil {
		return response.Error(c, http.StatusBadRequest, err.Error())
	}

	logsResp, err := ah.LogsService.GetBackup(ctx)
	if err != nil {
		_ = categoryModelResp.Body.Close()
		return response.Error(c, http.StatusBadRequest, err.Error())
	}

	notifResp, err := ah.NotificationsService.GetBackup(ctx)
	if err != nil {
		_ = categoryModelResp.Body.Close()
		_ = logsResp.Body.Close()
		return response.Error(c, http.StatusBadRequest, err.Error())
	}

	productsResp, err := ah.ProductsService.GetBackup(ctx)
	if err != nil {
		_ = categoryModelResp.Body.Close()
		_ = logsResp.Body.Close()
		_ = notifResp.Body.Close()
		return response.Error(c, http.StatusBadRequest, err.Error())
	}

	recipeResp, err := ah.RecipesService.GetBackup(ctx)
	if err != nil {
		_ = categoryModelResp.Body.Close()
		_ = logsResp.Body.Close()
		_ = notifResp.Body.Close()
		_ = productsResp.Body.Close()
		return response.Error(c, http.StatusBadRequest, err.Error())
	}

	storageResp, err := ah.StorageService.GetBackup(ctx)
	if err != nil {
		_ = categoryModelResp.Body.Close()
		_ = logsResp.Body.Close()
		_ = notifResp.Body.Close()
		_ = productsResp.Body.Close()
		_ = recipeResp.Body.Close()
		return response.Error(c, http.StatusBadRequest, err.Error())
	}

	defer func() {
		_ = categoryModelResp.Body.Close()
		_ = logsResp.Body.Close()
		_ = notifResp.Body.Close()
		_ = productsResp.Body.Close()
		_ = recipeResp.Body.Close()
		_ = storageResp.Body.Close()
	}()

	filename := "shopping-list-backup-" + time.Now().Format("2006-01-02") + ".zip"

	c.Response().Header().Set(echo.HeaderContentType, "application/zip")
	c.Response().Header().Set(
		echo.HeaderContentDisposition,
		`attachment; filename="`+filename+`"`,
	)

	zipWriter := zip.NewWriter(c.Response().Writer)
	defer func() {
		if err := zipWriter.Close(); err != nil {
			c.Logger().Errorf("failed to close zip writer: %v", err)
		}
	}()

	files := []struct {
		name string
		body io.ReadCloser
	}{
		{"category-model.zip", categoryModelResp.Body},
		{"logs.zip", logsResp.Body},
		{"notifications.zip", notifResp.Body},
		{"products.zip", productsResp.Body},
		{"recipes.zip", recipeResp.Body},
		{"storage.zip", storageResp.Body},
	}

	for _, f := range files {
		w, err := zipWriter.Create(f.name)
		if err != nil {
			return response.Error(c, http.StatusInternalServerError, err.Error())
		}

		if _, err := io.Copy(w, f.body); err != nil {
			return response.Error(c, http.StatusInternalServerError, err.Error())
		}
	}

	return nil
}
