-- Drop indexes
DROP INDEX IF EXISTS idx_bid_transactions_user_id;
DROP INDEX IF EXISTS idx_bid_transactions_listing_id;
DROP INDEX IF EXISTS idx_listings_category;
DROP INDEX IF EXISTS idx_listings_all_time_rank;
DROP INDEX IF EXISTS idx_listings_weekly_rank;
DROP INDEX IF EXISTS idx_listings_daily_rank;
DROP INDEX IF EXISTS idx_listings_user_id;
DROP INDEX IF EXISTS idx_users_email;

-- Drop tables in FK-safe order
DROP TABLE IF EXISTS listing_boosts;
DROP TABLE IF EXISTS bid_transactions;
DROP TABLE IF EXISTS listings;
DROP TABLE IF EXISTS users;