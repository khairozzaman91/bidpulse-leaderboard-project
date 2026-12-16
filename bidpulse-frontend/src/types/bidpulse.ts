export type BoardType = "daily" | "weekly" | "all_time";

export interface Listing {
  id: string;
  title: string;
  tagline: string;
  url: string;
  preview_image_url: string;
  favicon_url: string;
  category: string;
  promo_code?: string;
  promo_discount?: string;
  founder_x_handle?: string;
  founder_email?: string;
  all_time_spent: number;
  weekly_spent: number;
  daily_spent: number;
  boost_count: number;
  clicks_count: number;
  last_bid_at: string;
  is_active: boolean;
  created_at: string;
}

export interface CheckoutPayload {
  title: string;
  tagline: string;
  url: string;
  category: string;
  promo_code?: string;
  promo_discount?: string;
  founder_x_handle?: string;
  founder_email: string;
  amount_usd: number;
  claim_top_spot: boolean;
}

export interface CheckoutResponse {
  listing_id: string;
  gateway_order_id: string;
  amount_usd: number;
  status: string;
}

export interface UserSession {
  name: string;
  email: string;
}

export interface UserPaymentLog {
  listingId: string;
  listingTitle: string;
  url: string;
  category: string;
  amountUsd: number;
  cardHash: string;      // Salted SHA-256 hash only (raw card never stored)
  cardLast4: string;     // Only last 4 digits for user reference
  paidAt: string;
}