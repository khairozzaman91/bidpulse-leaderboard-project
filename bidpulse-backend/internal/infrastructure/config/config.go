package config

import (
	"log"
	"os"
)

type Config struct {
	Port          string
	AppEnv        string
	DatabaseURL   string
	PaymentMode   string // "sandbox" or "production"
	WebhookSecret string
	IPHashSalt    string
	JWTSecret     string
	AllowedOrigin string
}

func Load() *Config {
	return &Config{
		Port:          getEnv("PORT", "8080"),
		AppEnv:        getEnv("APP_ENV", "development"),
		DatabaseURL:   mustGetEnv("DATABASE_URL"),
		PaymentMode:   getEnv("PAYMENT_MODE", "sandbox"),
		WebhookSecret: mustGetEnv("WEBHOOK_SECRET"),
		IPHashSalt:    mustGetEnv("IP_HASH_SALT"),
		JWTSecret:     mustGetEnv("JWT_SECRET"),
		AllowedOrigin: mustGetEnv("ALLOWED_ORIGIN"),
	}
}

func getEnv(key, fallback string) string {
	if val, ok := os.LookupEnv(key); ok && val != "" {
		return val
	}
	return fallback
}

func mustGetEnv(key string) string {
	val, ok := os.LookupEnv(key)
	if !ok || val == "" {
		log.Fatalf("CRITICAL: required environment variable %q is not set", key)
	}
	return val
}