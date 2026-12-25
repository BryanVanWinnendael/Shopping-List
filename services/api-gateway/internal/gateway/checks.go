package gateway

import (
	"fmt"
	"reflect"
	"shopping-list/shared/apierror"
	"strings"

	"github.com/labstack/echo/v4"
)

// check returns an error when something is wrong with the request.
type check func(c echo.Context) error

// needs makes a parameter in the query required.
func needs(param string) check {
	return func(c echo.Context) error {
		if strings.TrimSpace(c.QueryParam(param)) == "" {
			return apierror.BadRequest("Missing required query parameter(s)", param)
		}
		return nil
	}
}

// optionalParam checks that a parameter in the query can be parsed, when there is one.
func optionalParam[T any](param string, parse func(string) (T, error)) check {
	return func(c echo.Context) error {
		value := strings.TrimSpace(c.QueryParam(param))
		if value == "" {
			return nil
		}
		if _, err := parse(value); err != nil {
			return apierror.BadRequest("invalid " + param + " query parameter")
		}
		return nil
	}
}

// needsQueryOrFilter allows searching the online recipes with only a filter.
func needsQueryOrFilter(c echo.Context) error {
	for _, filter := range []string{"kitchen", "course", "dish", "special"} {
		if params := c.QueryParams(); params.Has(filter) || params.Has(filter+"[]") {
			return nil
		}
	}
	return needs("query")(c)
}

// missingFields returns the empty fields that are tagged as required, also those in lists, like "ingredients[0].type".
func missingFields(body any) []string {
	return missingIn(reflect.ValueOf(body).Elem(), "")
}

func missingIn(value reflect.Value, prefix string) []string {
	if value.Kind() != reflect.Struct {
		return nil
	}

	var missing []string
	for i := range value.NumField() {
		field, info := value.Field(i), value.Type().Field(i)
		name, _, _ := strings.Cut(info.Tag.Get("json"), ",")
		name = prefix + name

		if info.Tag.Get("validate") == "required" && field.Kind() == reflect.String && strings.TrimSpace(field.String()) == "" {
			missing = append(missing, name)
		}
		if field.Kind() == reflect.Slice {
			for j := range field.Len() {
				missing = append(missing, missingIn(field.Index(j), fmt.Sprintf("%s[%d].", name, j))...)
			}
		}
	}
	return missing
}
