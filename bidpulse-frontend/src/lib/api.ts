import {
  BoardType,
  CheckoutPayload,
  CheckoutResponse,
  Listing,
} from "@/types/bidpulse";

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080/api/v1";

interface ApiEnvelope<T> {
  success?: boolean;
  message?: string;
  error?: string;
  data?: T;
}

async function requestJson<T>(
  path: string,
  init?: RequestInit
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
  });

  const rawText = await res.text().catch(() => "");
  let parsed: ApiEnvelope<T> | null = null;

  if (rawText) {
    try {
      parsed = JSON.parse(rawText) as ApiEnvelope<T>;
    } catch {
      if (!res.ok) {
        throw new Error(`Request failed (${res.status}): ${rawText}`);
      }
      throw new Error("Invalid JSON response from server");
    }
  }

  if (!res.ok || parsed?.success === false) {
    const detail = parsed?.error ? `: ${parsed.error}` : "";
    throw new Error(
      `${parsed?.message || `Request failed (${res.status})`}${detail}`
    );
  }

  return (parsed?.data as T) ?? (parsed as unknown as T);
}

export async function fetchLeaderboard(
  board: BoardType = "daily",
  category?: string,
  signal?: AbortSignal
): Promise<Listing[]> {
  const params = new URLSearchParams({ board });
  if (category && category !== "all") {
    params.append("category", category);
  }

  const data = await requestJson<Listing[]>(
    `/leaderboard?${params.toString()}`,
    { cache: "no-store", signal }
  );

  return Array.isArray(data) ? data : [];
}

export function createBidCheckout(
  payload: CheckoutPayload
): Promise<CheckoutResponse> {
  return requestJson<CheckoutResponse>("/bids/checkout", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function confirmSandboxPayment(orderId: string): Promise<Listing> {
  return requestJson<Listing>("/webhooks/sandbox-pay", {
    method: "POST",
    body: JSON.stringify({ order_id: orderId }),
  });
}

export function boostListing(id: string): Promise<{ boost_count: number }> {
  return requestJson<{ boost_count: number }>(`/listings/${id}/boost`, {
    method: "POST",
  });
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