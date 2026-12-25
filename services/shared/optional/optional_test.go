package optional

import (
	"testing"

	"github.com/stretchr/testify/assert"
)

func TestText(t *testing.T) {
	text, blank := " soup ", "  "
	assert.Equal(t, "soup", *Text(&text))
	assert.Nil(t, Text(&blank))
	assert.Nil(t, Text[string](nil))
}

func TestNonZero(t *testing.T) {
	five, zero := 5, 0
	assert.Equal(t, 5, *NonZero(&five))
	assert.Nil(t, NonZero(&zero))
	assert.Nil(t, NonZero[int](nil))
}
