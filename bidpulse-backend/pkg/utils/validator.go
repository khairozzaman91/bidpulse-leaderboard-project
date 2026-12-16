package utils

import (
	"net/url"
	"strings"
)

var allowedCategories = map[string]bool{
	"ai-agents":      true,
	"saas":           true,
	"dev-tools":      true,
	"marketing-seo":  true,
	"design":         true,
	"productivity":   true,
}

func IsAllowedCategory(cat string) bool {
	return allowedCategories[strings.ToLower(strings.TrimSpace(cat))]
}

func NormalizeHTTPURL(raw string) (string, bool) {
	trimmed := strings.TrimSpace(raw)
	if trimmed == "" {
		return "", false
	}
	if !strings.HasPrefix(trimmed, "http://") && !strings.HasPrefix(trimmed, "https://") {
		trimmed = "https://" + trimmed
	}
	parsed, err := url.ParseRequestURI(trimmed)
	if err != nil || parsed.Host == "" {
		return "", false
	}
	if parsed.Scheme != "http" && parsed.Scheme != "https" {
		return "", false
	}
	return parsed.String(), true
}

func NormalizeXHandle(handle string) string {
	h := strings.TrimSpace(handle)
	h = strings.TrimPrefix(h, "@")
	if h == "" {
		return ""
	}
	return "@" + h
}