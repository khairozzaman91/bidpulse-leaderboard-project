package entity

import (
"bidpulse-backend/internal/domain"
"time"

"github.com/google/uuid"
)

const (
MinInitialBidUSD = 10
MinTopUpUSD      = 1
OutbidStepUSD    = 5
)

type Listing struct {
ID              uuid.UUID `db:"id" json:"id"`
UserID          *int64    `db:"user_id" json:"user_id"`
Title           string    `db:"title" json:"title"`
Tagline         string    `db:"tagline" json:"tagline"`
URL             string    `db:"url" json:"url"`
PreviewImageURL *string   `db:"preview_image_url" json:"preview_image_url"`
FaviconURL      *string   `db:"favicon_url" json:"favicon_url"`
Category        string    `db:"category" json:"category"`
PromoCode       *string   `db:"promo_code" json:"promo_code"`
PromoDiscount   *string   `db:"promo_discount" json:"promo_discount"`
FounderXHandle  *string   `db:"founder_x_handle" json:"founder_x_handle"`
FounderEmail    string    `db:"founder_email" json:"-"`
AllTimeSpent    int       `db:"all_time_spent" json:"all_time_spent"`
WeeklySpent     int       `db:"weekly_spent" json:"weekly_spent"`
DailySpent      int       `db:"daily_spent" json:"daily_spent"`
BoostCount      int       `db:"boost_count" json:"boost_count"`
ClicksCount     int       `db:"clicks_count" json:"clicks_count"`
LastBidAt       time.Time `db:"last_bid_at" json:"last_bid_at"`
IsActive        bool      `db:"is_active" json:"is_active"`
CreatedAt       time.Time `db:"created_at" json:"created_at"`
}

type BidTransaction struct {
ID             uuid.UUID `db:"id" json:"id"`
ListingID      uuid.UUID `db:"listing_id" json:"listing_id"`
AmountUSD      int       `db:"amount_usd" json:"amount_usd"`
GatewayOrderID string    `db:"gateway_order_id" json:"gateway_order_id"`
Status         string    `db:"status" json:"status"`
CreatedAt      time.Time `db:"created_at" json:"created_at"`
}

// ValidateBidRule checks minimum entry/top-up limits and ensures #1 outbid step rules hold.
func ValidateBidRule(isExisting bool, addAmount int, currentDailySpent int, topDailySpent int, claimTopSpot bool) error {
if !isExisting && addAmount < MinInitialBidUSD {
return domain.ErrInvalidBidAmount
}
if isExisting && addAmount < MinTopUpUSD {
return domain.ErrInvalidBidAmount
}
if claimTopSpot {
newTotal := currentDailySpent + addAmount
if topDailySpent > 0 && newTotal < topDailySpent+OutbidStepUSD {
return domain.ErrOutbidInsufficient
}
}
return nil
}
