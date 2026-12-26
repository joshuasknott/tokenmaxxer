import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";

const vite = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false, watch: null },
});
after(() => vite.close());
const { AccountCard } = await vite.ssrLoadModule("/src/components/AccountCard.tsx");
const { AccountDetailsModal } = await vite.ssrLoadModule("/src/components/AccountDetailsModal.tsx");
const { windowStatus } = await vite.ssrLoadModule("/src/lib/availability.ts");

const timestamp = Date.now();
const quota = {
  label: "Weekly window", usedPercent: 75, models: [],
  resetsAt: new Date(timestamp + 3600000).toISOString(),
};
const snapshot = {
  accountId: "a", timestamp, windows: [quota], balanceGbp: 0,
  cost: { tokensUsed: 2500, estimatedGbp: 42 },
};

function render(changes, Component = AccountDetailsModal) {
  return renderToStaticMarkup(createElement(Component, {
    account: { id: "a", provider: "codex", label: "Selected account" },
    snapshot: changes === null ? null : { ...snapshot, ...changes },
    historyOverride: [],
  }));
}

for (const Component of [AccountCard, AccountDetailsModal]) {
  test(Component.name + " separates reported credits and remaining quota", () => {
    const html = render({}, Component);
    assert.match(html, /25% remaining/);
    assert.match(html, /API credits.*£0.00/);
    assert.match(html, / local/);
    assert.match(render({ windows: [], balanceGbp: 7.25 }, Component), /API credits.*£7.25/);
    assert.match(render({ windows: [], balanceGbp: null }, Component), /No quota windows reported.*API credits.*Unknown/);
  });

  test(Component.name + " isolates accounts and identifies stale or missing data", () => {
    assert.match(render(null, Component), /Waiting for first local sync/);
    const other = render({ accountId: "b", accountDetail: "Other", balanceGbp: 123 }, Component);
    assert.doesNotMatch(other, /Other|123\.00|25% remaining/);
    assert.match(render({ isStale: true }, Component), /Cached · 25% remaining.*Cached API credits/);
    assert.match(render({ isStale: true, error: "failed" }, Component), /Cached · 25% remaining.*Cached API credits/);
    assert.doesNotMatch(render({ error: "failed" }, Component), /25% remaining|£0.00/);
  });
}

test("unknown or elapsed resets never suggest a refill", () => {
  for (const resetsAt of ["invalid", "", null, new Date(timestamp).toISOString()]) {
    const status = windowStatus({ ...quota, resetsAt }, timestamp, timestamp);
    assert.equal(status.countdown, "Reset unknown");
    assert.equal(status.local, null);
    assert.equal(status.remaining, 25);
  }
  const elapsed = windowStatus(quota, timestamp, timestamp + 3600000);
  assert.equal(elapsed.remaining, null);
  assert.match(elapsed.countdown, /Reset passed/);
});

test("unknown model usage and invalid percentages cannot imply available quota", () => {
  for (const usedPercent of [null, NaN, -1, 101]) {
    assert.match(render({ windows: [{ ...quota, usedPercent }] }), /Quota unknown/);
  }
  const models = [{ modelId: "one", vendor: "gemini", label: "Model", usedPercent: null }];
  const html = render({ windows: [{ ...quota, models, usedPercent: 0 }] });
  assert.match(html, /Model.*Quota unknown/);
  assert.doesNotMatch(html, /100% remaining|No usage limit/);
});

test("each window keeps its own local reset and remaining quota", () => {
  const resetsAt = new Date(timestamp + 86400000).toISOString();
  const local = new Date(resetsAt).toLocaleString(undefined, {
    month: "short", day: "numeric", hour: "numeric", minute: "2-digit",
  });
  const html = render({ windows: [quota, { ...quota, label: "Other window", resetsAt, usedPercent: 100 }] });
  assert.match(html, /Weekly window.*25% remaining.*Other window.*0% remaining/);
  assert.ok(html.includes(local + " local"));
});
