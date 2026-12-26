import {
  FiAlertTriangle,
  FiBarChart2,
  FiClock,
  FiDollarSign,
  FiLayers,
  FiMoreHorizontal,
  FiRefreshCw,
  FiTrash2,
} from "react-icons/fi";
import type { ReactNode } from "react";
import type { AccountConfig, Snapshot } from "../types";
import { AccountAvailability } from "./AccountAvailability";
import { accountSnapshot } from "../lib/availability";
import { ProviderLogo } from "./ProviderLogo";
import {
  formatAgo,
  formatGbp,
  formatTokens,
} from "../lib/format";
import { providerStyle } from "../lib/providerStyle";

interface AccountCardProps {
  account: AccountConfig;
  snapshot: Snapshot | null;
  onRetry: (id: string) => void;
  onRemove: (id: string) => void;
  onClick?: () => void;
}

export function AccountCard({
  account,
  snapshot: candidate,
  onRetry,
  onRemove,
  onClick,
}: AccountCardProps) {
  const snapshot = accountSnapshot(account.id, candidate);
  const style = providerStyle(account.provider);
  const stale = snapshot?.isStale ?? false;
  const hasProblem = Boolean(snapshot?.error || stale);

  return (
    <article
      onClick={onClick}
      className={`group relative flex min-h-[218px] flex-col overflow-hidden rounded-lg border bg-[var(--bg-elev)] transition ${
        onClick ? "cursor-pointer hover:border-[var(--border-strong)] hover:shadow-sm" : ""
      } ${hasProblem ? "border-[var(--attention-border)]" : "border-[var(--border)]"}`}
    >
      <div className={`absolute inset-y-0 left-0 w-1 ${style.accentBar}`} />

      <div className="px-4 py-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${style.chipBg}`}
            >
              <ProviderLogo kind={account.provider} className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <div className="min-w-0">
                <span className="block truncate text-sm font-bold">
                  {style.label}
                </span>
                <span className="mt-0.5 block truncate text-xs font-medium text-[var(--text-muted)]">
                  {snapshot?.planName ?? style.tagline}
                </span>
              </div>
              <div className="mt-0.5 truncate text-xs text-[var(--text-muted)]">
                {snapshot?.accountDetail ?? account.label}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <HealthDot snapshot={snapshot} />
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onRetry(account.id);
              }}
              className="icon-button"
              title="Refresh account"
            >
              <FiRefreshCw className="h-4 w-4" />
            </button>
            <button
              type="button"
              className="icon-button"
              title="Open details"
              aria-label="Open account details"
            >
              <FiMoreHorizontal className="h-4 w-4" />
            </button>
          </div>
        </div>

        {snapshot?.error && (
          <div className="mt-3 flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-2.5 py-2 text-[11px] leading-relaxed text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300">
            <FiAlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <div className="min-w-0">
              <span className="font-semibold">Fetch failed.</span>{" "}
              <span className="break-all">{snapshot.error}</span>
            </div>
          </div>
        )}

        {stale && !snapshot?.error && (
          <div className="mt-3 flex items-center justify-between gap-2 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-2 text-[11px] text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300">
            <span className="flex min-w-0 items-center gap-2">
              <FiClock className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Cached data shown from last successful refresh.</span>
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onRetry(account.id);
              }}
              className="rounded border border-amber-300 px-2 py-0.5 font-semibold hover:bg-amber-100 dark:border-amber-700 dark:hover:bg-amber-900/50"
            >
              Retry
            </button>
          </div>
        )}

        {!snapshot ? (
          <div className="mt-4 rounded-md border border-dashed border-[var(--border)] bg-[var(--bg-elev-2)] px-3 py-7 text-center">
            <div className="mx-auto h-1.5 w-24 overflow-hidden rounded-full bg-[var(--track)]">
              <div className="h-full w-1/2 animate-pulse rounded-full bg-[var(--text-faint)]" />
            </div>
            <p className="mt-3 text-xs font-semibold text-[var(--text-muted)]">
              Waiting for first local sync
            </p>
            <p className="mt-1 text-[11px] text-[var(--text-faint)]">
              Refresh to validate credentials and hydrate usage.
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            <AccountAvailability snapshot={snapshot} accent={style.accentBar} />
          </div>
        )}
      </div>

      <div className="mt-auto grid grid-cols-[1fr_1fr_auto_auto] items-center gap-0 border-t border-[var(--border)] bg-[var(--bg-elev-2)] text-xs">
        <FooterMetric
          icon={<FiDollarSign className="h-3.5 w-3.5" />}
          value={snapshot && !snapshot.error ? formatGbp(snapshot.cost.estimatedGbp) : "-"}
          label="est. spend"
        />
        <FooterMetric
          icon={<FiLayers className="h-3.5 w-3.5" />}
          value={snapshot && !snapshot.error ? formatTokens(snapshot.cost.tokensUsed) : "-"}
          label="tokens"
        />
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRetry(account.id);
          }}
          className="icon-button mx-2"
          title={`Last sync: ${snapshot ? formatAgo(snapshot.timestamp) : "waiting"}`}
          aria-label={`Last sync: ${snapshot ? formatAgo(snapshot.timestamp) : "waiting"}`}
        >
          <FiBarChart2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (confirm(`Remove ${snapshot?.accountDetail ?? account.label}?`)) {
              onRemove(account.id);
            }
          }}
          className="icon-button mx-2 text-red-600 hover:text-red-700 dark:text-red-400"
          title="Remove account"
        >
          <FiTrash2 className="h-4 w-4" />
        </button>
      </div>
    </article>
  );
}

function HealthDot({ snapshot }: { snapshot: Snapshot | null }) {
  const className = !snapshot
    ? "bg-zinc-400"
    : snapshot.error
      ? "bg-red-500"
      : snapshot.isStale
        ? "bg-amber-500"
        : "bg-emerald-500";
  const title = !snapshot
    ? "Waiting for sync"
    : snapshot.error
      ? "Refresh failed"
      : snapshot.isStale
        ? "Cached data"
        : "Fresh data";

  return (
    <span
      className={`h-2.5 w-2.5 rounded-full ${className}`}
      title={title}
      aria-label={title}
    />
  );
}

function FooterMetric({
  icon,
  value,
  label,
}: {
  icon: ReactNode;
  value: string;
  label: string;
}) {
  return (
    <div className="flex min-w-0 items-center gap-2 border-r border-[var(--border)] px-3 py-2">
      <span className="text-[var(--text-muted)]">{icon}</span>
      <span className="min-w-0">
        <span className="tnum block truncate text-xs font-bold">{value}</span>
        <span className="block truncate text-[10px] text-[var(--text-muted)]">
          {label}
        </span>
      </span>
    </div>
  );
}
