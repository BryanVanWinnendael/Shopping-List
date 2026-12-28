// Package httpclient calls the other services and external APIs.
package httpclient

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"mime/multipart"
	"net/http"
	"shopping-list/shared/apierror"
	"shopping-list/shared/contracts"
	"shopping-list/shared/trace"
	"time"
)

type Client struct {
	http *http.Client
	// files has no limit for the whole download, only for the start of it.
	files *http.Client
	token string
}

// New makes a client. The token is sent along with every request, unless it is empty.
func New(timeout time.Duration, token string) *Client {
	c := NewWith(&http.Client{}, timeout)
	c.token = token
	return c
}

// NewWith makes a client of one that signs in by itself.
func NewWith(client *http.Client, timeout time.Duration) *Client {
	transport := http.DefaultTransport.(*http.Transport).Clone()
	transport.ResponseHeaderTimeout = timeout
	return &Client{
		http:  &http.Client{Transport: client.Transport, Timeout: timeout},
		files: &http.Client{Transport: transport},
	}
}

// JSON sends the body, if any, and reads the answer into result. Both may be nil.
func (c *Client) JSON(ctx context.Context, method, url string, body, result any) error {
	var reader io.Reader
	if body != nil {
		data, err := json.Marshal(body)
		if err != nil {
			return fmt.Errorf("failed to marshal request body: %w", err)
		}
		reader = bytes.NewReader(data)
	}

	return c.exchange(ctx, method, url, "application/json", reader, result)
}

// Upload sends the file as a form and reads the answer into result.
func (c *Client) Upload(ctx context.Context, url, field string, header *multipart.FileHeader, result any) error {
	file, err := header.Open()
	if err != nil {
		return fmt.Errorf("failed to open file: %w", err)
	}
	defer file.Close()

	var form bytes.Buffer
	writer := multipart.NewWriter(&form)
	part, err := writer.CreateFormFile(field, header.Filename)
	if err != nil {
		return fmt.Errorf("failed to create form file: %w", err)
	}
	if _, err := io.Copy(part, file); err != nil {
		return fmt.Errorf("failed to copy file: %w", err)
	}
	if err := writer.Close(); err != nil {
		return fmt.Errorf("failed to close form: %w", err)
	}

	return c.exchange(ctx, http.MethodPost, url, writer.FormDataContentType(), &form, result)
}

// Download returns the body of the answer, however long that takes. The caller closes it.
func (c *Client) Download(ctx context.Context, url string) (io.ReadCloser, error) {
	return c.send(ctx, c.files, http.MethodGet, url, "application/json", nil)
}

func (c *Client) exchange(ctx context.Context, method, url, contentType string, body io.Reader, result any) error {
	response, err := c.send(ctx, c.http, method, url, contentType, body)
	if err != nil {
		return err
	}
	defer response.Close()

	if result == nil {
		// Only a connection that is read to the end can be used again.
		_, err := io.Copy(io.Discard, response)
		return err
	}
	if err := json.NewDecoder(response).Decode(result); err != nil {
		return fmt.Errorf("failed to read response: %w", err)
	}
	return nil
}

// send fails when the answer is an error.
func (c *Client) send(ctx context.Context, client *http.Client, method, url, contentType string, body io.Reader) (io.ReadCloser, error) {
	request, err := http.NewRequestWithContext(ctx, method, url, body)
	if err != nil {
		return nil, fmt.Errorf("failed to create request: %w", err)
	}
	request.Header.Set("Content-Type", contentType)
	if c.token != "" {
		request.Header.Set("Authorization", "Bearer "+c.token)
	}
	trace.FromContext(ctx).SetHeaders(request.Header)

	response, err := client.Do(request)
	if err != nil {
		return nil, apierror.NoAnswer(err)
	}

	if response.StatusCode >= http.StatusBadRequest {
		defer response.Body.Close()
		return nil, readError(response)
	}
	return response.Body, nil
}

// readError returns the error that one of our services answered with, to answer with it again. Only those have a code:
// without one the answer comes from somewhere else, so the service itself can't be reached.
func readError(response *http.Response) error {
	text, _ := io.ReadAll(response.Body)

	var answer contracts.ErrorResponse
	if err := json.Unmarshal(text, &answer); err != nil || answer.Code == "" {
		return apierror.Unavailable(fmt.Sprintf("error response: %d %s", response.StatusCode, text))
	}
	return &apierror.Error{Status: response.StatusCode, Answer: answer}
}
