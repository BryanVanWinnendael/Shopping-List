// Coverage runs the tests of the given services, or of all services, and fails when a package is tested for less than 80%.
package main

import (
	"fmt"
	"os"
	"os/exec"
	"regexp"
	"strconv"
)

const minimum = 80

var coverage = regexp.MustCompile(`(?m)^.*?(shopping-list/\S+).*coverage: ([\d.]+)% of statements`)

func main() {
	packages := []string{"./.../internal/..."}
	if services := os.Args[1:]; len(services) > 0 {
		packages = nil
		for _, service := range services {
			packages = append(packages, "./"+service+"/internal/...")
		}
	}

	command := exec.Command("go", append([]string{"test", "-cover"}, packages...)...)
	command.Stderr = os.Stderr
	output, err := command.Output()
	if err != nil {
		fmt.Printf("%s\nThe tests failed\n", output)
		os.Exit(1)
	}

	results := coverage.FindAllStringSubmatch(string(output), -1)
	passed := len(results) > 0
	for _, result := range results {
		percentage, _ := strconv.ParseFloat(result[2], 64)
		mark := "✅"
		if percentage < minimum {
			mark, passed = "❌", false
		}
		fmt.Printf("%s %5.1f%%  %s\n", mark, percentage, result[1])
	}

	if !passed {
		fmt.Printf("Every package should be tested for at least %d%%\n", minimum)
		os.Exit(1)
	}
}
