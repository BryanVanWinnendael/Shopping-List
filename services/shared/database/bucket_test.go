package database_test

import (
	"path/filepath"
	"shopping-list/shared/database"
	"shopping-list/shared/testkit"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestBucket(t *testing.T) {
	names := database.NewBucket[string](testkit.DB(t), "names", "name")
	isShort := func(name string) bool { return len(name) < 4 }

	t.Run("Given nothing is saved, Then nothing is found", func(t *testing.T) {
		all, err := names.All()
		require.NoError(t, err)
		assert.Empty(t, all)

		_, err = names.Get("1")
		assert.ErrorIs(t, err, database.ErrNotFound)
		assert.EqualError(t, err, "name not found")
		assert.ErrorIs(t, names.Delete("1"), database.ErrNotFound)
		assert.ErrorIs(t, names.DeleteWhere(isShort), database.ErrNotFound)
	})

	require.NoError(t, names.Put("1", "Ann"))
	require.NoError(t, names.Put("2", "Bob"))
	require.NoError(t, names.Put("3", "Charlie"))

	t.Run("Given values, Then they are found", func(t *testing.T) {
		name, err := names.Get("2")
		require.NoError(t, err)
		assert.Equal(t, "Bob", name)

		short, err := names.Filter(isShort)
		require.NoError(t, err)
		assert.Equal(t, []string{"Ann", "Bob"}, short)
	})

	t.Run("When a value is updated, Then the new one is saved", func(t *testing.T) {
		updated, err := names.Update("1", func(name *string) { *name += "a" })
		require.NoError(t, err)
		assert.Equal(t, "Anna", updated)
		saved, _ := names.Get("1")
		assert.Equal(t, "Anna", saved)

		_, err = names.Update("4", func(*string) {})
		assert.ErrorIs(t, err, database.ErrNotFound)
	})

	t.Run("When values are deleted, Then the others stay", func(t *testing.T) {
		require.NoError(t, names.DeleteWhere(isShort))
		require.NoError(t, names.Delete("1"))
		all, err := names.All()
		require.NoError(t, err)
		assert.Equal(t, []string{"Charlie"}, all)
	})
}

func TestMustOpen(t *testing.T) {
	dir := filepath.Join(t.TempDir(), "new")
	db := database.MustOpen(dir, "test.db")
	defer db.Close()
	assert.FileExists(t, filepath.Join(dir, "test.db"))
}
