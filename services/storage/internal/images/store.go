package images

import (
	"errors"
	"fmt"
	"image"
	"io"
	"io/fs"
	"log"
	"mime/multipart"
	"os"
	"path/filepath"
	"shopping-list/shared/apierror"
	"shopping-list/shared/models"
	"strings"
	"time"

	"github.com/disintegration/imaging"
	"github.com/google/uuid"
)

const (
	smallPrefix = "small-"
	largePrefix = "large-"

	// maxPixels is a bit more than the largest photo of an iPhone.
	maxPixels = 60_000_000
)

// Store keeps every image twice, small and large, in <dir>/<category>/images/<id>.
type Store struct {
	dir  string
	host string
}

// NewStore returns the store of a folder. The host is the URL on which the folder can be seen.
func NewStore(dir, host string) *Store {
	return &Store{dir: dir, host: strings.TrimRight(host, "/") + "/"}
}

func (s *Store) Save(file *multipart.FileHeader, category, id string) (*models.Image, error) {
	folder, err := s.folder(category, id)
	if err != nil {
		return nil, err
	}

	source, err := file.Open()
	if err != nil {
		return nil, err
	}
	defer source.Close()

	original, err := decode(source)
	if err != nil {
		return nil, apierror.InvalidImage("invalid image: " + err.Error())
	}
	if err := os.MkdirAll(folder, os.ModePerm); err != nil {
		return nil, fmt.Errorf("failed to create directory: %w", err)
	}

	name := filepath.Base(strings.ReplaceAll(file.Filename, " ", "_"))
	name = fmt.Sprintf("%d-%s-%s", time.Now().Unix(), uuid.NewString(), name)
	small, large := filepath.Join(folder, smallPrefix+name), filepath.Join(folder, largePrefix+name)
	if err := saveSmall(original, small); errors.Is(err, imaging.ErrUnsupportedFormat) {
		return nil, apierror.InvalidImage("invalid image: " + err.Error())
	} else if err != nil {
		return nil, fmt.Errorf("failed to upload small image: %w", err)
	}
	if err := saveLarge(original, large); err != nil {
		return nil, fmt.Errorf("failed to upload large image: %w", err)
	}

	return &models.Image{Small: s.url(small), Large: s.url(large)}, nil
}

// decode reads a JPEG or PNG. The app doesn't send anything else, and other formats had more security problems.
func decode(source io.ReadSeeker) (image.Image, error) {
	config, format, err := image.DecodeConfig(source)
	if err != nil {
		return nil, err
	}
	if format != "jpeg" && format != "png" {
		return nil, fmt.Errorf("%s is not supported", format)
	}
	// A small file can hold an image that doesn't fit in memory.
	if config.Width*config.Height > maxPixels {
		return nil, errors.New("too many pixels")
	}
	if _, err := source.Seek(0, io.SeekStart); err != nil {
		return nil, err
	}
	original, _, err := image.Decode(source)
	return original, err
}

// Has tells whether the URL is one of this store.
func (s *Store) Has(url string) bool {
	return strings.HasPrefix(url, s.host)
}

// Delete removes both sizes of the image. The URL can be of either one.
func (s *Store) Delete(url, category, id string) error {
	folder, err := s.folder(category, id)
	if err != nil {
		return err
	}
	path := filepath.Join(s.dir, strings.TrimPrefix(url, s.host))
	if filepath.Dir(path) != folder {
		return apierror.BadRequest(fmt.Sprintf("image does not belong to %s %s", category, id))
	}

	if err := os.Remove(path); errors.Is(err, fs.ErrNotExist) {
		return apierror.NotFound("image not found")
	} else if err != nil {
		return fmt.Errorf("failed to delete image: %w", err)
	}

	if other := otherSize(path); other != path {
		if err := os.Remove(other); err != nil && !errors.Is(err, fs.ErrNotExist) {
			log.Printf("Failed to delete the other size: %v", err)
		}
	}
	return nil
}

// DeleteAll removes all images of the ID, and tells whether there were any.
func (s *Store) DeleteAll(category, id string) (bool, error) {
	folder, err := s.folder(category, id)
	if err != nil {
		return false, err
	}
	if _, err := os.Stat(folder); errors.Is(err, fs.ErrNotExist) {
		return false, nil
	}
	return true, os.RemoveAll(folder)
}

// folder refuses an ID that leads to another folder, like "..".
func (s *Store) folder(category, id string) (string, error) {
	if id == "." || id == ".." || id != filepath.Base(id) {
		return "", apierror.BadRequest("invalid Id")
	}
	return filepath.Join(s.dir, category, "images", id), nil
}

func (s *Store) url(path string) string {
	relative, _ := filepath.Rel(s.dir, path)
	return s.host + filepath.ToSlash(relative)
}

func otherSize(path string) string {
	folder, name := filepath.Split(path)
	if small, ok := strings.CutPrefix(name, largePrefix); ok {
		return folder + smallPrefix + small
	}
	if large, ok := strings.CutPrefix(name, smallPrefix); ok {
		return folder + largePrefix + large
	}
	return path
}
