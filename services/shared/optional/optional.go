// Package optional cleans up values that may be missing.
package optional

import "strings"

// Text trims the text. A blank one is the same as none.
func Text[T ~string](text *T) *T {
	if text == nil {
		return nil
	}
	trimmed := T(strings.TrimSpace(string(*text)))
	return NonZero(&trimmed)
}

// NonZero returns nil for a zero value.
func NonZero[T comparable](value *T) *T {
	var zero T
	if value == nil || *value == zero {
		return nil
	}
	return value
}
