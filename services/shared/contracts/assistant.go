package contracts

type AssistantUsageResponse struct {
	// Without a key of any provider, the assistant can't answer.
	HasKey bool `json:"hasKey"`
	// How many requests are left today, for everyone together. Null until the provider told it.
	Left  *int `json:"left,omitempty"`
	Limit *int `json:"limit,omitempty"`
	// How long the main provider can't answer, in milliseconds. 0 when it can.
	MainBusyMs int64 `json:"mainBusyMs"`
	// The same for all of them.
	BusyMs int64 `json:"busyMs"`
}
