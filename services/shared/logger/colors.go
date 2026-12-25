package logger

func color(code string) func(string) string {
	return func(text string) string { return "\033[" + code + "m" + text + "\033[0m" }
}

var (
	red    = color("31")
	green  = color("32")
	yellow = color("33")
	blue   = color("34")
	cyan   = color("36")
)

// grade picks the color for a value that is worse the higher it gets.
func grade(value, warning, bad int) func(string) string {
	switch {
	case value >= bad:
		return red
	case value >= warning:
		return yellow
	default:
		return green
	}
}
