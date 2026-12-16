package repository

import (
	"bidpulse-backend/internal/domain/entity"
	"context"

	"github.com/google/uuid"
)

type ListingRepository interface {
	GetLeaderboard(ctx context.Context, board string, category string, limit int) ([]entity.Listing, error)
	GetTopDailyBid(ctx context.Context) (int, error)
	FindByURL(ctx context.Context, url string) (*entity.Listing, error)
	CreateListingWithPendingTx(ctx context.Context, listing *entity.Listing, tx *entity.BidTransaction) error
	CreatePendingTopUpTx(ctx context.Context, tx *entity.BidTransaction) error
	ConfirmPaymentAtomic(ctx context.Context, gatewayOrderID string) (*entity.Listing, error)
	IncrementBoostAtomic(ctx context.Context, listingID uuid.UUID, ipHash string) error
	IncrementClick(ctx context.Context, listingID uuid.UUID) error
}
