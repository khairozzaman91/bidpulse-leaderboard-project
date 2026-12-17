package http

import (
	"bidpulse-backend/internal/infrastructure/config"
	"bidpulse-backend/internal/interfaces/handler"
	"bidpulse-backend/internal/interfaces/middleware"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
)

func NewRouter(h *handler.BidHandler, authHandler *handler.AuthHandler, cfg *config.Config) *gin.Engine {
	r := gin.New()
	r.Use(gin.Logger(), gin.Recovery())
	r.Use(middleware.SecurityHeaders(cfg.AllowedOrigin))

	r.GET("/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"status": "ok", "mode": cfg.PaymentMode})
	})

	v1 := r.Group("/api/v1")
	{
		// Auth routes
		authGroup := v1.Group("/auth")
		{
			authGroup.POST("/register", middleware.RateLimit(15, time.Minute), authHandler.Register)
			authGroup.POST("/login", middleware.RateLimit(20, time.Minute), authHandler.Login)
			authGroup.GET("/me", middleware.RequireAuth(cfg.JWTSecret), authHandler.Me)
		}

		// Leaderboard & bidding routes
		v1.GET("/leaderboard", middleware.RateLimit(120, time.Minute), h.GetLeaderboard)
		v1.POST("/bids/checkout", middleware.RateLimit(15, time.Minute), h.CreateCheckout)
		v1.POST("/listings/:id/boost", middleware.RateLimit(30, time.Minute), h.BoostListing)
		v1.POST("/listings/:id/click", middleware.RateLimit(60, time.Minute), h.TrackClick)

		// Webhooks
		v1.POST("/webhooks/payment", h.PaymentWebhook)
		if cfg.PaymentMode == "sandbox" {
			v1.POST("/webhooks/sandbox-pay", h.SandboxPay)
		}
	}

	return r
}