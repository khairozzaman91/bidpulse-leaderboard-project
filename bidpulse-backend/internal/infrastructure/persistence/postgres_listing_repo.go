package persistence

import (
"bidpulse-backend/internal/domain"
"bidpulse-backend/internal/domain/entity"
"context"
"database/sql"
"errors"
"fmt"

"github.com/google/uuid"
"github.com/jmoiron/sqlx"
)

const listingColumns = `
id, user_id, title, tagline, url, preview_image_url, favicon_url,
category, promo_code, promo_discount, founder_x_handle, founder_email,
all_time_spent, weekly_spent, daily_spent, boost_count, clicks_count,
last_bid_at, is_active, created_at
`

const bidTxColumns = `
id, listing_id, amount_usd, gateway_order_id, status, created_at
`

type PostgresListingRepo struct {
db *sqlx.DB
}

func NewPostgresListingRepo(db *sqlx.DB) *PostgresListingRepo {
return &PostgresListingRepo{db: db}
}

func (r *PostgresListingRepo) GetLeaderboard(ctx context.Context, board string, category string, limit int) ([]entity.Listing, error) {
orderCol := "daily_spent"
switch board {
case "weekly":
orderCol = "weekly_spent"
case "all_time":
orderCol = "all_time_spent"
}

var listings []entity.Listing
if category != "" && category != "all" {
query := fmt.Sprintf(`
SELECT %s FROM listings
WHERE is_active = TRUE AND all_time_spent > 0 AND category = $1
ORDER BY %s DESC, last_bid_at ASC
LIMIT $2`, listingColumns, orderCol)
if err := r.db.SelectContext(ctx, &listings, query, category, limit); err != nil {
return nil, fmt.Errorf("select leaderboard by category: %w", err)
}
return listings, nil
}

query := fmt.Sprintf(`
SELECT %s FROM listings
WHERE is_active = TRUE AND all_time_spent > 0
ORDER BY %s DESC, last_bid_at ASC
LIMIT $1`, listingColumns, orderCol)
if err := r.db.SelectContext(ctx, &listings, query, limit); err != nil {
return nil, fmt.Errorf("select leaderboard: %w", err)
}
return listings, nil
}

func (r *PostgresListingRepo) GetTopDailyBid(ctx context.Context) (int, error) {
var top int
query := `SELECT COALESCE(MAX(daily_spent), 0) FROM listings WHERE is_active = TRUE`
if err := r.db.GetContext(ctx, &top, query); err != nil {
return 0, fmt.Errorf("get top daily bid: %w", err)
}
return top, nil
}

func (r *PostgresListingRepo) FindByURL(ctx context.Context, targetURL string) (*entity.Listing, error) {
var l entity.Listing
query := fmt.Sprintf(`SELECT %s FROM listings WHERE url = $1`, listingColumns)
err := r.db.GetContext(ctx, &l, query, targetURL)
if errors.Is(err, sql.ErrNoRows) {
return nil, nil
}
if err != nil {
return nil, fmt.Errorf("find listing by url: %w", err)
}
return &l, nil
}

func (r *PostgresListingRepo) CreateListingWithPendingTx(ctx context.Context, l *entity.Listing, bidTx *entity.BidTransaction) error {
tx, err := r.db.BeginTxx(ctx, nil)
if err != nil {
return fmt.Errorf("begin tx for create listing: %w", err)
}
defer func() {
_ = tx.Rollback()
}()

queryListing := `
INSERT INTO listings (
id, user_id, title, tagline, url, preview_image_url, favicon_url,
category, promo_code, promo_discount, founder_x_handle, founder_email
)
VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`
if _, err := tx.ExecContext(
ctx,
queryListing,
l.ID, l.UserID, l.Title, l.Tagline, l.URL, l.PreviewImageURL, l.FaviconURL,
l.Category, l.PromoCode, l.PromoDiscount, l.FounderXHandle, l.FounderEmail,
); err != nil {
return fmt.Errorf("insert listing: %w", err)
}

queryTx := `
INSERT INTO bid_transactions (id, listing_id, amount_usd, gateway_order_id, status)
VALUES ($1, $2, $3, $4, 'pending')`
if _, err := tx.ExecContext(ctx, queryTx, bidTx.ID, bidTx.ListingID, bidTx.AmountUSD, bidTx.GatewayOrderID); err != nil {
return fmt.Errorf("insert pending bid transaction: %w", err)
}

if err := tx.Commit(); err != nil {
return fmt.Errorf("commit create listing tx: %w", err)
}
return nil
}

func (r *PostgresListingRepo) CreatePendingTopUpTx(ctx context.Context, bidTx *entity.BidTransaction) error {
query := `
INSERT INTO bid_transactions (id, listing_id, amount_usd, gateway_order_id, status)
VALUES ($1, $2, $3, $4, 'pending')`
if _, err := r.db.ExecContext(ctx, query, bidTx.ID, bidTx.ListingID, bidTx.AmountUSD, bidTx.GatewayOrderID); err != nil {
return fmt.Errorf("insert pending top-up tx: %w", err)
}
return nil
}

func (r *PostgresListingRepo) ConfirmPaymentAtomic(ctx context.Context, gatewayOrderID string) (*entity.Listing, error) {
tx, err := r.db.BeginTxx(ctx, nil)
if err != nil {
return nil, fmt.Errorf("begin tx for confirm payment: %w", err)
}
defer func() {
_ = tx.Rollback()
}()

var bidTx entity.BidTransaction
selectTxQuery := fmt.Sprintf(`SELECT %s FROM bid_transactions WHERE gateway_order_id = $1 FOR UPDATE`, bidTxColumns)
err = tx.GetContext(ctx, &bidTx, selectTxQuery, gatewayOrderID)
if errors.Is(err, sql.ErrNoRows) {
return nil, domain.ErrListingNotFound
}
if err != nil {
return nil, fmt.Errorf("select bid transaction for update: %w", err)
}
if bidTx.Status == "paid" {
return nil, domain.ErrDuplicateWebhook
}

if _, err := tx.ExecContext(ctx, `UPDATE bid_transactions SET status = 'paid' WHERE id = $1`, bidTx.ID); err != nil {
return nil, fmt.Errorf("mark bid transaction paid: %w", err)
}

var updated entity.Listing
updateListing := fmt.Sprintf(`
UPDATE listings
SET all_time_spent = all_time_spent + $1,
    weekly_spent   = weekly_spent + $1,
    daily_spent    = daily_spent + $1,
    last_bid_at    = NOW()
WHERE id = $2
RETURNING %s`, listingColumns)
if err := tx.GetContext(ctx, &updated, updateListing, bidTx.AmountUSD, bidTx.ListingID); err != nil {
return nil, fmt.Errorf("update listing spend totals: %w", err)
}

if err := tx.Commit(); err != nil {
return nil, fmt.Errorf("commit confirm payment tx: %w", err)
}
return &updated, nil
}

func (r *PostgresListingRepo) IncrementBoostAtomic(ctx context.Context, listingID uuid.UUID, ipHash string) error {
tx, err := r.db.BeginTxx(ctx, nil)
if err != nil {
return fmt.Errorf("begin tx for boost: %w", err)
}
defer func() {
_ = tx.Rollback()
}()

res, err := tx.ExecContext(
ctx,
`INSERT INTO listing_boosts (listing_id, voter_ip_hash) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
listingID, ipHash,
)
if err != nil {
return fmt.Errorf("insert listing boost: %w", err)
}
affected, err := res.RowsAffected()
if err != nil {
return fmt.Errorf("check boost rows affected: %w", err)
}
if affected == 0 {
return domain.ErrAlreadyBoosted
}

if _, err := tx.ExecContext(ctx, `UPDATE listings SET boost_count = boost_count + 1 WHERE id = $1`, listingID); err != nil {
return fmt.Errorf("increment listing boost count: %w", err)
}

if err := tx.Commit(); err != nil {
return fmt.Errorf("commit boost tx: %w", err)
}
return nil
}

func (r *PostgresListingRepo) IncrementClick(ctx context.Context, listingID uuid.UUID) error {
if _, err := r.db.ExecContext(ctx, `UPDATE listings SET clicks_count = clicks_count + 1 WHERE id = $1`, listingID); err != nil {
return fmt.Errorf("increment clicks count: %w", err)
}
return nil
}
