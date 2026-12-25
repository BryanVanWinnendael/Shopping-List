package env

import (
	"os"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestGet(t *testing.T) {
	t.Setenv("NAME", "Ann")
	t.Setenv("EMPTY", "")
	assert.Equal(t, "Ann", Get("NAME", "Bob"))
	assert.Equal(t, "Bob", Get("EMPTY", "Bob"))
}

func TestLoad(t *testing.T) {
	t.Chdir(t.TempDir())
	require.NoError(t, os.WriteFile(".env", []byte("FROM_FILE=yes"), 0600))
	t.Cleanup(func() { os.Unsetenv("FROM_FILE") })

	t.Setenv("ENV", "production")
	Load()
	assert.Empty(t, os.Getenv("FROM_FILE"), "production should not use the file")

	t.Setenv("ENV", "")
	Load()
	assert.Equal(t, "yes", os.Getenv("FROM_FILE"))
}
