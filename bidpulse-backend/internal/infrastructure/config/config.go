package config

import (
	"os"
)

type Config struct {
	Port          string
	AppEnv        string
	DatabaseURL   string
	PaymentMode   string // "sandbox" or "production"
	WebhookSecret string
	IPHashSalt    string
	AllowedOrigin string
}

func Load() *Config {
	return &Config{
		Port:          getEnv("PORT", "8080"),
		AppEnv:        getEnv("APP_ENV", "development"),
		DatabaseURL:   getEnv("DATABASE_URL", "postgres://postgres:postgres@localhost:5432/bidpulse?sslmode=disable"),
		PaymentMode:   getEnv("PAYMENT_MODE", "sandbox"),
		WebhookSecret: getEnv("WEBHOOK_SECRET", "dev-webhook-secret-change-in-prod"),
		IPHashSalt:    getEnv("IP_HASH_SALT", "dev-ip-hash-salt-change-in-prod"),
		AllowedOrigin: getEnv("ALLOWED_ORIGIN", "http://localhost:3000"),
	}
}

func getEnv(key, fallback string) string {
	if val, ok := os.LookupEnv(key); ok && val != "" {
		return val
	}
	return fallback
}