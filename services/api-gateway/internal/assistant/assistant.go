// Package assistant asks the AI providers for the answers of the assistant, so their keys never leave the server.
package assistant

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"shopping-list/shared/apierror"
	"shopping-list/shared/server"
	"strings"
	"sync"
	"time"

	"github.com/labstack/echo/v4"
)

const (
	// The app and nginx give up after a minute.
	totalTimeout = 55 * time.Second
	modelTimeout = 25 * time.Second

	maxTokens     = 1200
	maxAnswerSize = 1 << 20
)

// Provider is a service with an API like that of OpenAI.
type Provider struct {
	Name   string
	URL    string
	Key    string
	Models []string
}

// Providers are tried in this order. Groq is fast and good at actions, but has a limit per minute. The free models of
// OpenRouter take over then.
func Providers(groqKey, openRouterKey string) []Provider {
	return []Provider{
		{
			Name:   "Groq",
			URL:    "https://api.groq.com/openai/v1",
			Key:    groqKey,
			Models: []string{"openai/gpt-oss-20b", "openai/gpt-oss-120b"},
		},
		{
			Name:   "OpenRouter",
			URL:    "https://openrouter.ai/api/v1",
			Key:    openRouterKey,
			Models: []string{"nvidia/nemotron-3-super-120b-a12b:free", "openrouter/free"},
		},
	}
}

// model is one model of a provider, and what is known about its limits.
type model struct {
	provider Provider
	name     string
	isMain   bool

	mu        sync.Mutex
	busyUntil time.Time
	requests  *limit
}

type Assistant struct {
	client *http.Client
	models []*model
	probe  sync.Once
}

// New leaves out the providers without a key. The first one is the main one, the others are the backup.
func New(providers []Provider) *Assistant {
	assistant := &Assistant{client: &http.Client{Timeout: modelTimeout}}
	for i, provider := range providers {
		if provider.Key == "" {
			continue
		}
		for _, name := range provider.Models {
			assistant.models = append(assistant.models, &model{provider: provider, name: name, isMain: i == 0})
		}
	}
	return assistant
}

// Register adds the endpoints that the app uses.
func (a *Assistant) Register(api *echo.Group) {
	api.POST("/api/assistant/chat", a.chat)
	api.GET("/api/assistant/usage", a.usage)
}

// chatRequest is passed on as it is. Only the app knows what is in it.
type chatRequest struct {
	Messages json.RawMessage `json:"messages"`
	Tools    json.RawMessage `json:"tools,omitempty"`
}

type providerRequest struct {
	Model string `json:"model"`
	chatRequest
	Temperature float64 `json:"temperature"`
	MaxTokens   int     `json:"max_completion_tokens"`
}

type message struct {
	Content   *string         `json:"content"`
	ToolCalls json.RawMessage `json:"tool_calls,omitempty"`
}

func (m message) isEmpty() bool {
	hasText := m.Content != nil && strings.TrimSpace(*m.Content) != ""
	calls := strings.TrimSpace(string(m.ToolCalls))
	return !hasText && (calls == "" || calls == "null" || calls == "[]")
}

// chat answers with the first good answer of any model.
func (a *Assistant) chat(c echo.Context) error {
	body, err := server.Body[chatRequest](c)
	if err != nil {
		return err
	}
	if len(body.Messages) == 0 {
		return apierror.BadRequest("Missing required body field(s)", "messages")
	}
	if len(a.models) == 0 {
		return apierror.Unavailable("No key of an AI provider is set")
	}

	ctx, cancel := context.WithTimeout(c.Request().Context(), totalTimeout)
	defer cancel()

	var failures []error
	for _, model := range a.models {
		if model.busyFor(time.Now()) > 0 {
			continue
		}
		answer, err := a.ask(ctx, model, *body, maxTokens)
		if err == nil {
			return c.JSON(http.StatusOK, map[string]message{"data": *answer})
		}
		if ctx.Err() != nil {
			return apierror.NoAnswer(ctx.Err())
		}
		fmt.Printf("%s (%s) failed, trying the next model: %v\n", model.provider.Name, model.name, err)
		failures = append(failures, err)
	}

	if busyFor(a.models, time.Now()) > 0 {
		return apierror.RateLimited("Every AI model is at its limit")
	}
	return apierror.Unavailable("No AI model could answer: " + errors.Join(failures...).Error())
}

func (a *Assistant) ask(ctx context.Context, model *model, body chatRequest, maxTokens int) (*message, error) {
	data, err := json.Marshal(providerRequest{model.name, body, 0.3, maxTokens})
	if err != nil {
		return nil, err
	}
	url := model.provider.URL + "/chat/completions"
	request, err := http.NewRequestWithContext(ctx, http.MethodPost, url, bytes.NewReader(data))
	if err != nil {
		return nil, err
	}
	request.Header.Set("Content-Type", "application/json")
	request.Header.Set("Authorization", "Bearer "+model.provider.Key)

	response, err := a.client.Do(request)
	if err != nil {
		return nil, err
	}
	defer response.Body.Close()
	model.readLimits(response, time.Now())

	text, err := io.ReadAll(io.LimitReader(response.Body, maxAnswerSize))
	if err != nil {
		return nil, err
	}
	if response.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("status %d: %.300s", response.StatusCode, text)
	}

	var answer struct {
		Choices []struct {
			Message message `json:"message"`
		} `json:"choices"`
	}
	if err := json.Unmarshal(text, &answer); err != nil {
		return nil, err
	}
	if len(answer.Choices) == 0 || answer.Choices[0].Message.isEmpty() {
		return nil, errors.New("the answer is empty")
	}
	return &answer.Choices[0].Message, nil
}
