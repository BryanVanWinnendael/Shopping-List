package online

import (
	"sync"
	"time"
)

const (
	keepPage = 10 * time.Minute
	maxPages = 100
)

// pages remembers what the website answered, since the same pages are opened again and again.
type pages struct {
	mu    sync.Mutex
	saved map[string]page
}

type page struct {
	content []byte
	until   time.Time
}

func (p *pages) get(url string) ([]byte, bool) {
	p.mu.Lock()
	defer p.mu.Unlock()
	page, ok := p.saved[url]
	return page.content, ok && time.Now().Before(page.until)
}

func (p *pages) add(url string, content []byte) {
	p.mu.Lock()
	defer p.mu.Unlock()

	if len(p.saved) >= maxPages {
		oldest := ""
		for other, page := range p.saved {
			if oldest == "" || page.until.Before(p.saved[oldest].until) {
				oldest = other
			}
		}
		delete(p.saved, oldest)
	}
	p.saved[url] = page{content, time.Now().Add(keepPage)}
}
