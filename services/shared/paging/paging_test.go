package paging

import (
	"math"
	"testing"

	"github.com/stretchr/testify/assert"
)

func TestPage(t *testing.T) {
	items := []int{1, 2, 3, 4, 5}
	for page, expected := range map[int][]int{1: {1, 2}, 3: {5}, 4: {}, 0: {}, math.MaxInt: {}} {
		shown, pages := Page(items, page, 2)
		assert.Equal(t, expected, shown, page)
		assert.Equal(t, 3, pages)
	}

	shown, pages := Page([]int(nil), 1, 2)
	assert.Equal(t, []int{}, shown, "an empty page should be a list, not null")
	assert.Zero(t, pages)
}
