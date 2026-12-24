package handler

import (
	"bidpulse-backend/internal/application"
	"bidpulse-backend/internal/domain"
	"bidpulse-backend/pkg/utils"
	"errors"
	"io"
	"log"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type BidHandler struct {
	uc *application.BidUseCase
}

func NewBidHandler(uc *application.BidUseCase) *BidHandler {
	return &BidHandler{uc: uc}
}

func (h *BidHandler) GetLeaderboard(c *gin.Context) {
	board := c.DefaultQuery("board", "daily")
	category := c.DefaultQuery("category", "all")

	listings, err := h.uc.GetLeaderboard(c.Request.Context(), board, category, 50)
	if err != nil {
		utils.JSONError(c, http.StatusInternalServerError, "Failed to load leaderboard", err.Error())
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "Leaderboard fetched", listings)
}

func (h *BidHandler) CreateCheckout(c *gin.Context) {
	var req application.SubmitBidInput
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.JSONError(c, http.StatusBadRequest, "Invalid submission data", err.Error())
		return
	}

	res, err := h.uc.CreateBidCheckout(c.Request.Context(), req)
	if err != nil {
		status := http.StatusBadRequest
		if !errors.Is(err, domain.ErrInvalidBidAmount) &&
			!errors.Is(err, domain.ErrOutbidInsufficient) &&
			!errors.Is(err, domain.ErrUnsafeURL) {
			status = http.StatusInternalServerError
		}
		utils.JSONError(c, status, err.Error(), "checkout_failed")
		return
	}
	utils.JSONSuccess(c, http.StatusCreated, "Checkout session created", res)
}

type webhookPayload struct {
	OrderID string `json:"order_id" binding:"required"`
}

// SandboxPay টেস্ট মোডে পেমেন্ট কনফার্ম করার জন্য (Postman থেকে এক ক্লিকে টেস্ট হবে)
func (h *BidHandler) SandboxPay(c *gin.Context) {
	var body webhookPayload
	if err := c.ShouldBindJSON(&body); err != nil {
		utils.JSONError(c, http.StatusBadRequest, "order_id is required", err.Error())
		return
	}

	updated, err := h.uc.ConfirmSandboxPayment(c.Request.Context(), body.OrderID)
	if err != nil {
		status := http.StatusBadRequest
		if errors.Is(err, domain.ErrDuplicateWebhook) {
			status = http.StatusConflict
		}
		utils.JSONError(c, status, err.Error(), "sandbox_payment_failed")
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "Sandbox payment confirmed & rank updated", updated)
}

func (h *BidHandler) PaymentWebhook(c *gin.Context) {
	rawBody, err := io.ReadAll(io.LimitReader(c.Request.Body, 1024*1024))
	if err != nil {
		utils.JSONError(c, http.StatusBadRequest, "Invalid payload", err.Error())
		return
	}

	sig := c.GetHeader("X-Signature")
	var payload webhookPayload
	if err := c.ShouldBindJSON(&payload); err != nil {
		utils.JSONError(c, http.StatusBadRequest, "Invalid JSON", err.Error())
		return
	}

	updated, err := h.uc.ConfirmPaymentWebhook(c.Request.Context(), rawBody, sig, payload.OrderID)
	if err != nil {
		status := http.StatusBadRequest
		code := "webhook_failed"
		switch {
		case errors.Is(err, domain.ErrInvalidSignature):
			status = http.StatusUnauthorized
			code = "webhook_rejected"
		case errors.Is(err, domain.ErrDuplicateWebhook):
			status = http.StatusConflict
			code = "duplicate_webhook"
		case errors.Is(err, domain.ErrListingNotFound):
			status = http.StatusNotFound
			code = "listing_not_found"
		}
		utils.JSONError(c, status, err.Error(), code)
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "Payment verified", updated)
}

func (h *BidHandler) BoostListing(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		utils.JSONError(c, http.StatusBadRequest, "Invalid listing ID", err.Error())
		return
	}

	if err := h.uc.BoostListing(c.Request.Context(), id, c.ClientIP()); err != nil {
		status := http.StatusBadRequest
		if errors.Is(err, domain.ErrAlreadyBoosted) {
			status = http.StatusConflict
		}
		utils.JSONError(c, status, err.Error(), "boost_failed")
		return
	}
	utils.JSONSuccess(c, http.StatusOK, "Product boosted!", nil)
}

func (h *BidHandler) TrackClick(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		utils.JSONError(c, http.StatusBadRequest, "Invalid listing ID", err.Error())
		return
	}
	if err := h.uc.TrackClick(c.Request.Context(), id); err != nil {
		log.Printf("track click failed for listing %s: %v", id, err)
	}
	utils.JSONSuccess(c, http.StatusOK, "Click recorded", nil)
}