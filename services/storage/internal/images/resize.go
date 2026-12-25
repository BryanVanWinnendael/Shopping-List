package images

import (
	"bytes"
	"image"
	"image/jpeg"
	"os"

	"github.com/disintegration/imaging"
)

const (
	smallWidth   = 200
	smallQuality = 40

	maxLargeSide  = 1600
	maxLargeBytes = 1 << 20
	startQuality  = 90
	minQuality    = 50
)

func saveSmall(original image.Image, path string) error {
	return imaging.Save(imaging.Resize(original, smallWidth, 0, imaging.Lanczos), path, imaging.JPEGQuality(smallQuality))
}

// saveLarge lowers the quality until the file is small enough.
func saveLarge(original image.Image, path string) error {
	large := imaging.Fit(original, maxLargeSide, maxLargeSide, imaging.Lanczos)

	var file bytes.Buffer
	for quality := startQuality; ; quality -= 5 {
		file.Reset()
		if err := jpeg.Encode(&file, large, &jpeg.Options{Quality: quality}); err != nil {
			return err
		}
		if file.Len() <= maxLargeBytes || quality <= minQuality {
			return os.WriteFile(path, file.Bytes(), 0644)
		}
	}
}
