import { useEffect, useState, type ReactNode } from "react";
import type { Snapshot, UsageWindow } from "../types";
import { windowStatus } from "../lib/availability";
import { creditLabel, quotaLabel } from "../lib/format";
import { UsageBar } from "./UsageBar";

interface Props {
  snapshot: Snapshot;
  accent: string;
  renderModels?: (window: UsageWindow, now: number, expired: boolean) => ReactNode;
}

export function AccountAvailability({ snapshot, accent, renderModels }: Props) {
  const [, setTick] = useState(0);
  const now = Date.now();
  const { windows, isStale, balanceGbp } = snapshot;

  useEffect(() => {
    if (!windows.length) return;
    const timer = setInterval(() => setTick((tick) => tick + 1), 15000);
    return () => clearInterval(timer);
  }, [windows.length]);

  if (snapshot.error && !isStale) return <p className="text-xs">Quota and credits unavailable</p>;

  return (
    <section className="space-y-3 text-xs">
      {!windows.length && <p className="text-[var(--text-muted)]">No quota windows reported</p>}
      {windows.map((window) => {
        const status = windowStatus(window, snapshot.timestamp, now);
        return (
          <div key={window.label} className="space-y-2">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <div className="font-semibold text-[var(--text-muted)]">{window.label}</div>
                <div className="tnum mt-1 text-lg font-bold leading-tight">
                  {isStale && status.remaining !== null && "Cached · "}
                  {quotaLabel(status.remaining)}
                </div>
              </div>
              <div className="text-right">
                <div className="font-semibold">{status.countdown}</div>
                {status.local && <div className="text-[var(--text-muted)]">{status.local} local</div>}
              </div>
            </div>
            {status.remaining !== null && (
              <UsageBar availablePercent={status.remaining} muted={isStale} accent={accent} />
            )}
            {renderModels?.(window, now, status.expired)}
          </div>
        );
      })}
      {(balanceGbp != null || !windows.length) && (
        <div className="flex justify-between gap-3 border-t border-[var(--border)] pt-3">
          <span>{isStale && "Cached "}API credits</span>
          <strong className="tnum">{creditLabel(balanceGbp)}</strong>
        </div>
      )}
    </section>
  );
}
