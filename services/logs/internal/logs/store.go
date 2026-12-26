package logs

import (
	"bytes"
	"compress/gzip"
	"encoding/base64"
	"encoding/json"
	"errors"
	"io/fs"
	"os"
	"shopping-list/shared/models"
	"sync"
)

const (
	// maxLogs is how many logs are kept. The oldest ones go first.
	maxLogs = 1000
	// spareLogs is how many more can be in the file, so it isn't written again for every log.
	spareLogs = 100
)

// Store keeps the logs in a file, one per line, oldest first.
type Store struct {
	mu   sync.Mutex
	path string
}

func NewStore(path string) *Store {
	return &Store{path: path}
}

func (s *Store) Add(log models.Log) error {
	entry, err := json.Marshal(log)
	if err != nil {
		return err
	}

	s.mu.Lock()
	defer s.mu.Unlock()

	if err := s.append(append(entry, '\n')); err != nil {
		return err
	}
	lines, err := s.lines()
	if err != nil || len(lines) <= maxLogs+spareLogs {
		return err
	}
	return os.WriteFile(s.path, bytes.Join(newest(lines), nil), 0644)
}

func (s *Store) All() ([]models.Log, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	lines, err := s.lines()
	if err != nil {
		return nil, err
	}

	logs := make([]models.Log, 0, maxLogs)
	for _, line := range newest(lines) {
		var log models.Log
		// Without a trace it can't be shown.
		if err := json.Unmarshal(line, &log); err == nil && log.TraceId != "" {
			logs = append(logs, log)
		}
	}
	return logs, nil
}

func (s *Store) Clear() error {
	s.mu.Lock()
	defer s.mu.Unlock()
	return os.WriteFile(s.path, nil, 0644)
}

func (s *Store) append(line []byte) error {
	file, err := os.OpenFile(s.path, os.O_APPEND|os.O_CREATE|os.O_WRONLY, 0644)
	if err != nil {
		return err
	}
	defer file.Close()
	_, err = file.Write(line)
	return err
}

// lines returns the lines of the file, each with its line break.
func (s *Store) lines() ([][]byte, error) {
	content, err := os.ReadFile(s.path)
	if err != nil && !errors.Is(err, fs.ErrNotExist) {
		return nil, err
	}

	lines := bytes.SplitAfter(content, []byte("\n"))
	return lines[:len(lines)-1], nil
}

func newest(lines [][]byte) [][]byte {
	return lines[max(0, len(lines)-maxLogs):]
}

// compress makes a body small enough to keep. The app unpacks it.
func compress(text *string) *string {
	if text == nil || *text == "" {
		return nil
	}

	// Writing to a buffer can't fail.
	var buffer bytes.Buffer
	writer := gzip.NewWriter(&buffer)
	writer.Write([]byte(*text))
	writer.Close()

	encoded := base64.StdEncoding.EncodeToString(buffer.Bytes())
	return &encoded
}
