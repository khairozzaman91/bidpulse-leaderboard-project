package main

import (
	"context"
	"errors"
	"log"
	"net/http"
	"os/signal"
	"syscall"
	"time"

	"bidpulse-backend/internal/application"
	"bidpulse-backend/internal/infrastructure/config"
	"bidpulse-backend/internal/infrastructure/database"
	"bidpulse-backend/internal/infrastructure/persistence"
	"bidpulse-backend/internal/infrastructure/security"
	httpDelivery "bidpulse-backend/internal/interfaces"
	"bidpulse-backend/internal/interfaces/handler"

	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"
)

func main() {
	_ = godotenv.Load()

	// 1. Load Configuration
	cfg := config.Load()

	if cfg.PaymentMode == "production" {
		gin.SetMode(gin.ReleaseMode)
	}

	// 2. Initialize Infrastructure (PostgreSQL) & Run Migrations
	db, err := database.NewPostgres(cfg.DatabaseURL)
	if err != nil {
		log.Fatalf("failed to connect database: %v", err)
	}
	defer func() {
		if closeErr := db.Close(); closeErr != nil {
			log.Printf("error closing database: %v", closeErr)
		}
	}()

	migCtx, migCancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer migCancel()

	if err := database.RunMigrationsContext(migCtx, db, "migrations"); err != nil {
		log.Fatalf("database migration failed: %v", err)
	}

	// 3. Wire Persistence & Security Infrastructure
	listingRepo := persistence.NewPostgresListingRepo(db)
	userRepo := persistence.NewPostgresUserRepo(db)
	metadataFetcher := security.NewSSRFSafeFetcher()

	// 4. Wire Application Use Cases
	bidUseCase := application.NewBidUseCase(listingRepo, metadataFetcher, cfg)

	// 5. Wire HTTP Delivery Handlers & Router
	bidHandler := handler.NewBidHandler(bidUseCase)
	authHandler := handler.NewAuthHandler(userRepo, cfg.JWTSecret)
	router := httpDelivery.NewRouter(bidHandler, authHandler, cfg)

	// 6. Configure HTTP Server with Timeouts
	srv := &http.Server{
		Addr:              ":" + cfg.Port,
		Handler:           router,
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       10 * time.Second,
		WriteTimeout:      15 * time.Second,
		IdleTimeout:       60 * time.Second,
	}

	// 7. Start Server in Background Goroutine
	srvErrCh := make(chan error, 1)
	go func() {
		log.Printf("bidpulse-backend starting on :%s [mode=%s]", cfg.Port, cfg.PaymentMode)
		if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			srvErrCh <- err
		}
		close(srvErrCh)
	}()

	// 8. Graceful Shutdown on SIGINT / SIGTERM or Server Error
	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
	defer stop()

	select {
	case err := <-srvErrCh:
		if err != nil {
			log.Fatalf("server failed: %v", err)
		}
		return
	case <-ctx.Done():
		log.Println("Shutdown signal received, draining active requests...")
	}

	shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	if err := srv.Shutdown(shutdownCtx); err != nil {
		log.Fatalf("graceful shutdown failed: %v", err)
	}

	log.Println("Server stopped cleanly")
}