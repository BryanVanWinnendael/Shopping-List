// Package database keeps values in a bbolt file.
package database

import (
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"os"
	"path/filepath"
	"slices"
	"time"

	"go.etcd.io/bbolt"
)

var ErrNotFound = errors.New("not found")

// MustOpen opens the file, and creates it when needed. A service can't run without its database.
func MustOpen(dir, name string) *bbolt.DB {
	if err := os.MkdirAll(dir, os.ModePerm); err != nil {
		log.Fatalf("Failed to create data directory: %v", err)
	}

	path := filepath.Join(dir, name)
	db, err := bbolt.Open(path, 0600, &bbolt.Options{Timeout: 10 * time.Second})
	if err != nil {
		log.Fatalf("Failed to open database %s: %v", path, err)
	}

	log.Println("Connected to database", path)
	return db
}

// Bucket is a collection of values of one type, saved as JSON under their id.
type Bucket[T any] struct {
	db   *bbolt.DB
	name []byte
	item string
}

// NewBucket returns the bucket with that name. The item is what one value is called in errors, like "recipe".
func NewBucket[T any](db *bbolt.DB, name, item string) *Bucket[T] {
	return &Bucket[T]{db: db, name: []byte(name), item: item}
}

// Filter returns the values that fit, in the order of their id.
func (b *Bucket[T]) Filter(fits func(T) bool) ([]T, error) {
	var values []T
	err := b.db.View(func(tx *bbolt.Tx) error {
		return b.each(tx, func(_ []byte, value T) {
			if fits(value) {
				values = append(values, value)
			}
		})
	})
	return values, err
}

func (b *Bucket[T]) All() ([]T, error) {
	return b.Filter(func(T) bool { return true })
}

func (b *Bucket[T]) Get(id string) (T, error) {
	var value T
	err := b.db.View(func(tx *bbolt.Tx) error {
		return b.read(tx, id, &value)
	})
	return value, err
}

func (b *Bucket[T]) Put(id string, value T) error {
	return b.db.Update(func(tx *bbolt.Tx) error {
		return b.write(tx, id, value)
	})
}

// Update changes the value and returns the new one.
func (b *Bucket[T]) Update(id string, change func(*T)) (T, error) {
	var value T
	err := b.db.Update(func(tx *bbolt.Tx) error {
		if err := b.read(tx, id, &value); err != nil {
			return err
		}
		change(&value)
		return b.write(tx, id, value)
	})
	return value, err
}

func (b *Bucket[T]) Delete(id string) error {
	return b.db.Update(func(tx *bbolt.Tx) error {
		// Fails when there is nothing to delete.
		if _, err := b.find(tx, id); err != nil {
			return err
		}
		return tx.Bucket(b.name).Delete([]byte(id))
	})
}

// DeleteWhere deletes all values that fit. There has to be at least one.
func (b *Bucket[T]) DeleteWhere(fits func(T) bool) error {
	return b.db.Update(func(tx *bbolt.Tx) error {
		var ids [][]byte
		err := b.each(tx, func(id []byte, value T) {
			if fits(value) {
				ids = append(ids, slices.Clone(id))
			}
		})
		if err != nil {
			return err
		}
		if len(ids) == 0 {
			return b.notFound()
		}

		for _, id := range ids {
			if err := tx.Bucket(b.name).Delete(id); err != nil {
				return err
			}
		}
		return nil
	})
}

func (b *Bucket[T]) notFound() error {
	return fmt.Errorf("%s %w", b.item, ErrNotFound)
}

func (b *Bucket[T]) each(tx *bbolt.Tx, do func(id []byte, value T)) error {
	bucket := tx.Bucket(b.name)
	if bucket == nil {
		return nil
	}
	return bucket.ForEach(func(id, data []byte) error {
		var value T
		if err := json.Unmarshal(data, &value); err != nil {
			return err
		}
		do(id, value)
		return nil
	})
}

func (b *Bucket[T]) find(tx *bbolt.Tx, id string) ([]byte, error) {
	if bucket := tx.Bucket(b.name); bucket != nil {
		if data := bucket.Get([]byte(id)); data != nil {
			return data, nil
		}
	}
	return nil, b.notFound()
}

func (b *Bucket[T]) read(tx *bbolt.Tx, id string, value *T) error {
	data, err := b.find(tx, id)
	if err != nil {
		return err
	}
	return json.Unmarshal(data, value)
}

func (b *Bucket[T]) write(tx *bbolt.Tx, id string, value T) error {
	bucket, err := tx.CreateBucketIfNotExists(b.name)
	if err != nil {
		return err
	}
	data, err := json.Marshal(value)
	if err != nil {
		return err
	}
	return bucket.Put([]byte(id), data)
}
