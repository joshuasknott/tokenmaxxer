/** Formatting helpers for the dashboard (countdowns, percentages, refresh times). */

/** Format a future ISO timestamp as "in 4h 23m" / "in 3d 11h" style countdown. */
export function formatCountdown(resetsAtIso: string, now = Date.now()): string {
  const target = new Date(resetsAtIso).getTime();
  if (!Number.isFinite(target)) return "Reset unknown";
  const diffMs = target - now;
  if (diffMs <= 0) return "Reset passed · refresh";
  if (diffMs < 60000) return "resets in <1m";

  const totalMinutes = Math.round(diffMs / 60000);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;

  if (days > 0) return `resets in ${days}d ${hours}h`;
  if (hours > 0) return `resets in ${hours}h ${minutes}m`;
  return `resets in ${minutes}m`;
}

/** "refreshed 12s ago" / "5m ago" relative-time label. */
export function formatAgo(timestampMs: number): string {
  const diffSec = Math.round((Date.now() - timestampMs) / 1000);
  if (diffSec < 5) return "just now";
  if (diffSec < 60) return `${diffSec}s ago`;
  const m = Math.floor(diffSec / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  return `${h}h ago`;
}

/** Format a GBP amount: GBP 1.23, GBP 12, GBP 0.04. Drops pence when large. */
export function formatGbp(n: number): string {
  if (!isFinite(n) || n <= 0) return "\u00a30";
  if (n >= 100) return `\u00a3${Math.round(n)}`;
  return `\u00a3${n.toFixed(2)}`;
}

/** Format a token count compactly: 1.2M, 340K, 980. */
export function formatTokens(n: number): string {
  if (!isFinite(n) || n <= 0) return "0";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${Math.round(n / 1000)}K`;
  return `${Math.round(n)}`;
}

export function remainingPercent(used: number | null): number | null {
  return used !== null && Number.isFinite(used) && used >= 0 && used <= 100
    ? 100 - used
    : null;
}

export function quotaLabel(remaining: number | null): string {
  if (remaining === null) return "Quota unknown";
  if (remaining > 0 && remaining < 1) return "<1% remaining";
  if (remaining > 99 && remaining < 100) return ">99% remaining";
  return `${Math.round(remaining)}% remaining`;
}

export function creditLabel(balance?: number | null): string {
  if (balance == null || !Number.isFinite(balance)) return "Unknown";
  return balance.toLocaleString("en-GB", { style: "currency", currency: "GBP" });
}
