import {
  BoardType,
  CheckoutPayload,
  CheckoutResponse,
  Listing,
} from "@/types/bidpulse";

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080/api/v1";

export async function fetchLeaderboard(
  board: BoardType = "daily",
  category?: string
): Promise<Listing[]> {
  const params = new URLSearchParams({ board });
  if (category && category !== "all") {
    params.append("category", category);
  }

  const res = await fetch(`${API_BASE}/leaderboard?${params.toString()}`, {
    cache: "no-store",
  });

 if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Failed to load leaderboard (${res.status}): ${text}`);
  }

  const json = await res.json();
  return Array.isArray(json.data) ? json.data : [];
}

export async function createBidCheckout(
  payload: CheckoutPayload
): Promise<CheckoutResponse> {
  const res = await fetch(`${API_BASE}/bids/checkout`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.message || "Checkout failed");
  }

  return json.data;
}

export async function confirmSandboxPayment(orderId: string): Promise<Listing> {
  const res = await fetch(`${API_BASE}/webhooks/sandbox-pay`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ order_id: orderId }),
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.message || "Payment confirmation failed");
  }

  return json.data;
}

export async function boostListing(id: string): Promise<{ boost_count: number }> {
  const res = await fetch(`${API_BASE}/listings/${id}/boost`, {
    method: "POST",
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.message || "Already boosted today");
  }

  return json.data;
}

export async function trackListingClick(id: string): Promise<void> {
  try {
    await fetch(`${API_BASE}/listings/${id}/click`, {
      method: "POST",
      keepalive: true,
    });
  } catch {
    // Ignore background click telemetry failures
  }
}