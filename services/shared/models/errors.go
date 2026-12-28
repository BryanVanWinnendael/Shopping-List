package models

// ErrorCode tells the app what went wrong, so it can tell the user what to do.
type ErrorCode string

const (
	ErrorInvalidRequest ErrorCode = "invalid_request"
	ErrorInvalidImage   ErrorCode = "invalid_image"
	ErrorUnauthorized   ErrorCode = "unauthorized"
	ErrorNotFound       ErrorCode = "not_found"
	ErrorTooLarge       ErrorCode = "too_large"
	// ErrorRateLimited: too much was asked, so it has to wait.
	ErrorRateLimited ErrorCode = "rate_limited"
	// ErrorInternal: the service itself failed.
	ErrorInternal ErrorCode = "internal"
	// ErrorUnavailable: the service that has the answer can't be reached.
	ErrorUnavailable ErrorCode = "unavailable"
	// ErrorTimeout: the service that has the answer takes too long.
	ErrorTimeout ErrorCode = "timeout"
	// ErrorWebsiteUnavailable: the website with the online recipes doesn't work.
	ErrorWebsiteUnavailable ErrorCode = "website_unavailable"
)
