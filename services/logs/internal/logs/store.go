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
	"slices"
	"sync"
)

const (
	// maxLogs is how many logs are kept. The oldest ones go first.
	maxLogs = 1000
	// spareLogs is how many more can be in the file, so it isn't written again for every log.
	spareLogs = 100
)

// Store keeps the logs in memory, and in a file for the next start. The file has one per line, oldest first.
type Store struct {
	path string

	mu   sync.Mutex
	logs []models.Log
	// lines is how many the file has.
	lines int
}

// OpenStore reads the logs of before.
func OpenStore(path string) (*Store, error) {
	content, err := os.ReadFile(path)
	if err != nil && !errors.Is(err, fs.ErrNotExist) {
		return nil, err
	}

	s := &Store{path: path}
	for line := range bytes.Lines(content) {
		s.lines++
		var log models.Log
		// Without a trace it can't be shown.
		if err := json.Unmarshal(line, &log); err == nil && log.TraceId != "" {
			s.logs = append(s.logs, log)
		}
	}
	s.logs = newest(s.logs)
	return s, nil
}

func (s *Store) Add(log models.Log) error {
	line, err := encode(log)
	if err != nil {
		return err
	}

	s.mu.Lock()
	defer s.mu.Unlock()

	if log.TraceId != "" {
		s.logs = newest(append(s.logs, log))
	}
	if s.lines >= maxLogs+spareLogs {
		return s.rewrite()
	}
	if err := s.append(line); err != nil {
		return err
	}
	s.lines++
	return nil
}

func (s *Store) All() []models.Log {
	s.mu.Lock()
	defer s.mu.Unlock()
	return slices.Clone(s.logs)
}

func (s *Store) Clear() error {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.logs = nil
	return s.rewrite()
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

// rewrite saves only the logs that are kept. The old file stays until the new one is complete.
func (s *Store) rewrite() error {
	var content bytes.Buffer
	for _, log := range s.logs {
		line, err := encode(log)
		if err != nil {
			return err
		}
		content.Write(line)
	}

	unfinished := s.path + ".new"
	if err := os.WriteFile(unfinished, content.Bytes(), 0644); err != nil {
		return err
	}
	if err := os.Rename(unfinished, s.path); err != nil {
		return err
	}
	s.lines = len(s.logs)
	return nil
}

func encode(log models.Log) ([]byte, error) {
	line, err := json.Marshal(log)
	return append(line, '\n'), err
}

func newest(logs []models.Log) []models.Log {
	return logs[max(0, len(logs)-maxLogs):]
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
