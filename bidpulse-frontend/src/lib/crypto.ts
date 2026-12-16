/**
 * Generates a salted SHA-256 hash of the card identifier using Web Crypto API.
 * Raw card number, CVV, and expiry are NEVER stored or persisted anywhere.
 */
export async function generateCardSha256Hash(rawCardNumber: string): Promise<{
  cardHash: string;
  last4: string;
}> {
  const digitsOnly = rawCardNumber.replace(/\D/g, "");
  const last4 = digitsOnly.slice(-4) || "0000";
  const salt =
    process.env.NEXT_PUBLIC_CARD_HASH_SALT || "bidpulse-ice-vault-salt-2026";

  const encoder = new TextEncoder();
  const data = encoder.encode(`${salt}:${digitsOnly}`);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const cardHash = hashArray
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  return { cardHash, last4 };
}