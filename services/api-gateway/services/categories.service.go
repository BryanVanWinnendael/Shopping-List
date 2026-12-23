package services

import (
	"context"
	"fmt"
	"net/http"
	"net/url"
	"shopping-list/shared/contracts"
	httphelper "shopping-list/shared/http"
)

type CategoriesService struct {
	client  *httphelper.Client
	baseURL string
}

func NewCategoriesService(client *httphelper.Client, baseURL string) *CategoriesService {
	return &CategoriesService{
		client:  client,
		baseURL: baseURL,
	}
}

func (cs *CategoriesService) TrainModel(ctx context.Context) (*contracts.TrainModelResponse, error) {
	requestUrl := fmt.Sprintf("%s/train", cs.baseURL)

	var response contracts.TrainModelResponse

	_, err := cs.client.DoRequest(
		ctx,
		http.MethodPost,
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

func (cs *CategoriesService) GetCategory(ctx context.Context, product string) (*contracts.GetCategoryResponse, error) {
	requestUrl := fmt.Sprintf("%s/predict?product=%s",
		cs.baseURL,
		url.QueryEscape(product),
	)

	var response contracts.GetCategoryResponse

	_, err := cs.client.DoRequest(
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

func (cs *CategoriesService) CreateCategory(
	ctx context.Context,
	request *contracts.CreateCategoryRequest,
) (*contracts.CreateCategoryResponse, error) {
	requestUrl := cs.baseURL

	var response contracts.CreateCategoryResponse

	_, err := cs.client.DoRequest(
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
