package services

import (
	"context"
	"fmt"
	"net/http"
	"shopping-list/shared/contracts"
	httphelper "shopping-list/shared/http"
)

type WeeklyProductsService struct {
	client  *httphelper.Client
	baseURL string
}

func NewWeeklyProductsService(client *httphelper.Client, baseURL string) *WeeklyProductsService {
	return &WeeklyProductsService{
		client:  client,
		baseURL: baseURL,
	}
}

func (ws *WeeklyProductsService) CreateWeeklyProduct(ctx context.Context, request *contracts.CreateWeeklyProductRequest) (*contracts.CreateWeeklyProductResponse, error) {
	requestUrl := ws.baseURL

	var response contracts.CreateWeeklyProductResponse

	_, err := ws.client.DoRequest(
		ctx,
		http.MethodPost,
		requestUrl,
		nil,
		request,
		&response,
	)

	if err != nil {
		return nil, err
	}

	return &response, nil
}

func (ws *WeeklyProductsService) GetAllWeeklyProducts(ctx context.Context) (*contracts.GetAllWeeklyProductsResponse, error) {
	requestUrl := ws.baseURL

	var response contracts.GetAllWeeklyProductsResponse

	_, err := ws.client.DoRequest(
		ctx,
		http.MethodGet,
		requestUrl,
		nil,
		nil,
		&response,
	)

	if err != nil {
		return nil, err
	}

	return &response, nil
}

func (ws *WeeklyProductsService) DeleteWeeklyProduct(ctx context.Context, id string) (*contracts.DeleteWeeklyProductResponse, error) {
	requestUrl := fmt.Sprintf("%s/%s", ws.baseURL, id)

	var response contracts.DeleteWeeklyProductResponse

	_, err := ws.client.DoRequest(
		ctx,
		http.MethodDelete,
		requestUrl,
		nil,
		nil,
		&response,
	)

	if err != nil {
		return nil, err
	}

	return &response, nil
}

func (ws *WeeklyProductsService) GetWeeklyProductsByUser(ctx context.Context, user string) (*contracts.GetWeeklyProductsByUserResponse, error) {
	requestUrl := fmt.Sprintf("%s/users/%s", ws.baseURL, user)

	var response contracts.GetWeeklyProductsByUserResponse

	_, err := ws.client.DoRequest(
		ctx,
		http.MethodGet,
		requestUrl,
		nil,
		nil,
		&response,
	)

	if err != nil {
		return nil, err
	}

	return &response, nil
}

func (ws *WeeklyProductsService) UpdateWeeklyProductCategory(ctx context.Context, id string, request *contracts.UpdateWeeklyProductCategoryRequest) (*contracts.UpdateWeeklyProductCategoryResponse, error) {
	requestUrl := fmt.Sprintf("%s/%s/category", ws.baseURL, id)

	var response contracts.UpdateWeeklyProductCategoryResponse

	_, err := ws.client.DoRequest(
		ctx,
		http.MethodPut,
		requestUrl,
		nil,
		request,
		&response,
	)

	if err != nil {
		return nil, err
	}

	return &response, nil
}
