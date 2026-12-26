import type { Snapshot, UsageWindow } from "../types";
import { formatCountdown, remainingPercent } from "./format.ts";

export function accountSnapshot(id: string, snapshot: Snapshot | null) {
  return snapshot?.accountId === id ? snapshot : null;
}

export function windowStatus(window: UsageWindow, fetched: number, now: number) {
  const reset = Date.parse(window.resetsAt);
  // Native adapters use the fetch time as a placeholder when no reset was supplied.
  const known = Number.isFinite(reset) && reset !== fetched;
  const expired = known && reset <= now;
  const missingUsage = window.models?.length && window.models.every(
    (model) => remainingPercent(model.usedPercent) === null
  );
  return {
    remaining: expired || missingUsage ? null : remainingPercent(window.usedPercent),
    countdown: known ? formatCountdown(window.resetsAt, now) : "Reset unknown",
    local: known ? new Date(reset).toLocaleString(undefined, {
      month: "short", day: "numeric", hour: "numeric", minute: "2-digit",
    }) : null,
    expired,
  };
}
