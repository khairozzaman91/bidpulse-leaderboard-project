package application

import (
	"bidpulse-backend/internal/domain"
	"bidpulse-backend/internal/domain/entity"
	"bidpulse-backend/internal/domain/repository"
	"bidpulse-backend/internal/infrastructure/config"
	"bidpulse-backend/internal/infrastructure/security"
	"bidpulse-backend/pkg/utils"
	"context"
	"fmt"
	"strings"
	"time"

	"github.com/google/uuid"
)

type SubmitBidInput struct {
	Title          string  `json:"title" binding:"required,min=2,max=80"`
	Tagline        string  `json:"tagline" binding:"required,min=5,max=100"`
	URL            string  `json:"url" binding:"required,max=300"`
	Category       string  `json:"category" binding:"required"`
	PromoCode      *string `json:"promo_code" binding:"omitempty,max=30"`
	PromoDiscount  *string `json:"promo_discount" binding:"omitempty,max=40"`
	FounderXHandle *string `json:"founder_x_handle" binding:"omitempty,max=50"`
	FounderEmail   string  `json:"founder_email" binding:"required,email,max=120"`
	AmountUSD      int     `json:"amount_usd" binding:"required,min=1,max=999999"`
	ClaimTopSpot   bool    `json:"claim_top_spot"`
}

type CheckoutResult struct {
	ListingID      uuid.UUID `json:"listing_id"`
	GatewayOrderID string    `json:"gateway_order_id"`
	AmountUSD      int       `json:"amount_usd"`
	CheckoutURL    string    `json:"checkout_url"`
	PaymentMode    string    `json:"payment_mode"`
}

type BidUseCase struct {
	repo    repository.ListingRepository
	fetcher *security.SSRFSafeFetcher
	cfg     *config.Config
}

func NewBidUseCase(repo repository.ListingRepository, fetcher *security.SSRFSafeFetcher, cfg *config.Config) *BidUseCase {
	return &BidUseCase{
		repo:    repo,
		fetcher: fetcher,
		cfg:     cfg,
	}
}

func (uc *BidUseCase) GetLeaderboard(ctx context.Context, board, category string, limit int) ([]entity.Listing, error) {
	if limit <= 0 || limit > 100 {
		limit = 50
	}
	return uc.repo.GetLeaderboard(ctx, board, category, limit)
}

func (uc *BidUseCase) CreateBidCheckout(ctx context.Context, in SubmitBidInput) (*CheckoutResult, error) {
	normalizedURL, ok := utils.NormalizeHTTPURL(in.URL)
	if !ok {
		return nil, domain.ErrUnsafeURL
	}
	if !utils.IsAllowedCategory(in.Category) {
		return nil, fmt.Errorf("invalid category")
	}

	existing, err := uc.repo.FindByURL(ctx, normalizedURL)
	if err != nil {
		return nil, err
	}

	topDaily, err := uc.repo.GetTopDailyBid(ctx)
	if err != nil {
		return nil, err
	}

	currentSpent := 0
	if existing != nil {
		currentSpent = existing.DailySpent
	}

	if err := entity.ValidateBidRule(existing != nil, in.AmountUSD, currentSpent, topDaily, in.ClaimTopSpot); err != nil {
		return nil, err
	}

	orderID := fmt.Sprintf("ord_%s_%d", uuid.NewString()[:8], time.Now().Unix())
	var listingID uuid.UUID

	if existing != nil {
		listingID = existing.ID
		tx := &entity.BidTransaction{
			ID:             uuid.New(),
			ListingID:      listingID,
			AmountUSD:      in.AmountUSD,
			GatewayOrderID: orderID,
			Status:         "pending",
		}
		if err := uc.repo.CreatePendingTopUpTx(ctx, tx); err != nil {
			return nil, err
		}
	} else {
		meta := uc.fetcher.FetchMetadata(ctx, normalizedURL)
		var xHandle *string
		if in.FounderXHandle != nil {
			clean := utils.NormalizeXHandle(*in.FounderXHandle)
			if clean != "" {
				xHandle = &clean
			}
		}

		listingID = uuid.New()
		newListing := &entity.Listing{
			ID:              listingID,
			Title:           strings.TrimSpace(in.Title),
			Tagline:         strings.TrimSpace(in.Tagline),
			URL:             normalizedURL,
			PreviewImageURL: meta.PreviewImageURL,
			FaviconURL:      meta.FaviconURL,
			Category:        strings.ToLower(strings.TrimSpace(in.Category)),
			PromoCode:       in.PromoCode,
			PromoDiscount:   in.PromoDiscount,
			FounderXHandle:  xHandle,
			FounderEmail:    strings.TrimSpace(in.FounderEmail),
			IsActive:        true,
		}
		tx := &entity.BidTransaction{
			ID:             uuid.New(),
			ListingID:      listingID,
			AmountUSD:      in.AmountUSD,
			GatewayOrderID: orderID,
			Status:         "pending",
		}
		if err := uc.repo.CreateListingWithPendingTx(ctx, newListing, tx); err != nil {
			return nil, err
		}
	}

	checkoutURL := fmt.Sprintf("http://localhost:3000/sandbox-pay?order_id=%s&amount=%d", orderID, in.AmountUSD)
	if uc.cfg.PaymentMode == "production" {
		// পরবর্তীতে এখানে Lemon Squeezy / Paddle API Checkout URL বসবে
		checkoutURL = "https://checkout.lemonsqueezy.com/placeholder"
	}

	return &CheckoutResult{
		ListingID:      listingID,
		GatewayOrderID: orderID,
		AmountUSD:      in.AmountUSD,
		CheckoutURL:    checkoutURL,
		PaymentMode:    uc.cfg.PaymentMode,
	}, nil
}

func (uc *BidUseCase) ConfirmPaymentWebhook(ctx context.Context, rawBody []byte, signature string, orderID string) (*entity.Listing, error) {
	if !utils.VerifyHMACSHA256Hex(rawBody, signature, uc.cfg.WebhookSecret) {
		return nil, domain.ErrInvalidSignature
	}
	return uc.repo.ConfirmPaymentAtomic(ctx, orderID)
}

func (uc *BidUseCase) ConfirmSandboxPayment(ctx context.Context, orderID string) (*entity.Listing, error) {
	if uc.cfg.PaymentMode != "sandbox" {
		return nil, domain.ErrInvalidSignature
	}
	return uc.repo.ConfirmPaymentAtomic(ctx, orderID)
}

func (uc *BidUseCase) BoostListing(ctx context.Context, listingID uuid.UUID, clientIP string) error {
	ipHash := utils.HashWithSalt(clientIP, uc.cfg.IPHashSalt)
	return uc.repo.IncrementBoostAtomic(ctx, listingID, ipHash)
}

func (uc *BidUseCase) TrackClick(ctx context.Context, listingID uuid.UUID) error {
	return uc.repo.IncrementClick(ctx, listingID)
}
