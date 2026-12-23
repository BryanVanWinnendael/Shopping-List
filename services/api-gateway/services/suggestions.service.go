package services

import (
	"context"
	"fmt"
	"net/http"
	"net/url"
	"shopping-list/shared/contracts"
	httphelper "shopping-list/shared/http"
)

type SuggestionsService struct {
	client  *httphelper.Client
	baseURL string
}

func NewSuggestionsService(client *httphelper.Client, baseURL string) *SuggestionsService {
	return &SuggestionsService{
		client:  client,
		baseURL: baseURL,
	}
}

func (ss *SuggestionsService) RecordProduct(ctx context.Context, request *contracts.RecordAddedProductRequest) (*contracts.RecordAddedProductResponse, error) {
	var response contracts.RecordAddedProductResponse

	_, err := ss.client.DoRequest(
		ctx,
		http.MethodPost,
		ss.baseURL,
		nil,
		request,
		&response,
	)
	if err != nil {
		return nil, err
	}

	return &response, nil
}

func (ss *SuggestionsService) GetSuggestions(ctx context.Context, user string, date string) (*contracts.GetSuggestionsResponse, error) {
	requestUrl := fmt.Sprintf("%s/users/%s?date=%s", ss.baseURL, url.PathEscape(user), url.QueryEscape(date))

	var response contracts.GetSuggestionsResponse

	_, err := ss.client.DoRequest(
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
