// Package paging splits a list into pages.
package paging

// Page returns the items on the page, which starts at 1, and how many pages there are.
func Page[T any](items []T, page, size int) ([]T, int) {
	pages := (len(items) + size - 1) / size
	if page < 1 || page > pages {
		return []T{}, pages
	}

	start := (page - 1) * size
	return items[start:min(start+size, len(items))], pages
}
