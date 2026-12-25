package gateway

import (
	"encoding/json"
	"net/url"
	"shopping-list/shared/apierror"
	"shopping-list/shared/httpclient"
	"shopping-list/shared/server"
	"strings"

	"github.com/labstack/echo/v4"
)

// target is a service to forward requests to.
type target struct {
	client *httpclient.Client
	url    string
}

// forward sends the request to the path of the service, with the same method, :params and query.
func (t target) forward(path string, checks ...check) echo.HandlerFunc {
	return func(c echo.Context) error {
		for _, check := range checks {
			if err := check(c); err != nil {
				return err
			}
		}
		return t.send(c, path, nil)
	}
}

// forwardBody does the same for a request with a body, which must have all required fields of T.
func forwardBody[T any](t target, path string) echo.HandlerFunc {
	return func(c echo.Context) error {
		body, err := server.Body[T](c)
		if err != nil {
			return err
		}
		if missing := missingFields(body); len(missing) > 0 {
			return apierror.BadRequest("Missing required body field(s)", missing...)
		}
		return t.send(c, path, body)
	}
}

func (t target) forwardImage(path string) echo.HandlerFunc {
	return func(c echo.Context) error {
		image, err := c.FormFile("image")
		if err != nil {
			return apierror.BadRequest("Missing or invalid image file", "image")
		}

		var data json.RawMessage
		err = t.client.Upload(c.Request().Context(), t.urlOf(c, path), "image", image, &data)
		return reply(c, data, err)
	}
}

func (t target) send(c echo.Context, path string, body any) error {
	var data json.RawMessage
	err := t.client.JSON(c.Request().Context(), c.Request().Method, t.urlOf(c, path), body, &data)
	return reply(c, data, err)
}

// urlOf fills in the :params of the path and adds the query.
func (t target) urlOf(c echo.Context, path string) string {
	parts := strings.Split(path, "/")
	for i, part := range parts {
		if name, ok := strings.CutPrefix(part, ":"); ok {
			parts[i] = url.PathEscape(server.Param(c, name))
		}
	}

	target := t.url + strings.Join(parts, "/")
	if query := c.QueryString(); query != "" {
		target += "?" + query
	}
	return target
}

// reply wraps the answer of the service, as the app expects it.
func reply(c echo.Context, data json.RawMessage, err error) error {
	return server.Reply(c, map[string]json.RawMessage{"data": data}, err)
}
