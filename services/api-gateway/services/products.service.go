package services

import (
	"context"
	"fmt"
	"net/http"
	"net/url"
	netUrl "net/url"
	"shopping-list/shared/contracts"
	httphelper "shopping-list/shared/http"
	"strings"
)

type ProductsService struct {
	client  *httphelper.Client
	baseURL string
}

func NewProductsService(client *httphelper.Client, baseURL string) *ProductsService {
	return &ProductsService{
		client:  client,
		baseURL: baseURL,
	}
}

func (ps *ProductsService) SearchProducts(ctx context.Context, query string, categories []string, page string) (*contracts.ProductsSearchResponse, error) {
	var requestUrl strings.Builder
	_, err2 := fmt.Fprintf(&requestUrl, "%s/search?query=%s&page=%s", ps.baseURL, netUrl.QueryEscape(query), page)
	if err2 != nil {
		return nil, err2
	}

	for _, category := range categories {
		_, err := fmt.Fprintf(&requestUrl, "&category=%s", netUrl.QueryEscape(category))
		if err != nil {
			return nil, err
		}
	}

	var response contracts.ProductsSearchResponse

	_, err := ps.client.DoRequest(
		ctx,
		http.MethodGet,
		requestUrl.String(),
		nil,
		nil,
		&response,
	)

	if err != nil {
		return nil, err
	}

	return &response, nil
}

func (ps *ProductsService) FuzzySearchProducts(ctx context.Context, query string, category string, page string) (*contracts.ProductsSearchResponse, error) {
	requestUrl := fmt.Sprintf("%s/search/fuzzy?query=%s&category=%s&page=%s", ps.baseURL, url.QueryEscape(query), category, page)

	var response contracts.ProductsSearchResponse

	_, err := ps.client.DoRequest(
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

func (ps *ProductsService) GetBackup(ctx context.Context) (*http.Response, error) {
	requestUrl := fmt.Sprintf("%s/backup", ps.baseURL)

	response, err := ps.client.DoGetBackup(ctx, requestUrl)

	if err != nil {
		return nil, err
	}

	return response, nil
}
