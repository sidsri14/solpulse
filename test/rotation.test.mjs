import test from "node:test";
import assert from "node:assert/strict";
import { computeNarrativeRotation } from "../src/core.mjs";

const sampleCategories = [
  { id: "solana-ecosystem", name: "Solana Ecosystem", market_cap: 80_000_000_000, volume_24h: 4_000_000_000, market_cap_change_24h: 2.5 },
  { id: "depin", name: "DePIN", market_cap: 10_000_000_000, volume_24h: 1_000_000_000, market_cap_change_24h: 5.1 },
  { id: "artificial-intelligence", name: "AI", market_cap: 10_000_000_000, volume_24h: 500_000_000, market_cap_change_24h: -1.2 },
];

const sampleLeaders = [
  { id: "jupiter-exchange-solana", symbol: "jup", name: "Jupiter", current_price: 0.23, total_volume: 64_000_000, price_change_percentage_7d_in_currency: 14.5 },
  { id: "bonk", symbol: "bonk", name: "Bonk", current_price: 0.00002, total_volume: 120_000_000, price_change_percentage_7d_in_currency: -3.2 },
  { id: "render-token", symbol: "render", name: "Render", current_price: 4.1, total_volume: 80_000_000, price_change_percentage_7d_in_currency: 21.8 },
];

test("sectors are sorted by 24h momentum and market share sums to ~100%", () => {
  const res = computeNarrativeRotation(sampleCategories, sampleLeaders);
  assert.equal(res.sectors[0].id, "depin");
  const shareSum = res.sectors.reduce((s, c) => s + c.sharePct, 0);
  assert.ok(Math.abs(shareSum - 100) < 0.1);
});

test("turnoverPct computes 24h volume / market cap correctly", () => {
  const res = computeNarrativeRotation(sampleCategories, sampleLeaders);
  const depin = res.sectors.find((s) => s.id === "depin");
  assert.equal(depin.turnoverPct, 10);
});

test("topGainers7d and topLaggards7d rank 7d movers accurately", () => {
  const res = computeNarrativeRotation(sampleCategories, sampleLeaders);
  assert.equal(res.topGainers7d[0].symbol, "RENDER");
  assert.equal(res.topLaggards7d[0].symbol, "BONK");
});

test("briefMarkdown includes leading sector, network pulse, and CoinGecko attribution", () => {
  const res = computeNarrativeRotation(sampleCategories, sampleLeaders, { epoch: 710, slot: 477000000, epochProgressPct: 45.2, avgTps: 3800 });
  assert.ok(res.briefMarkdown.includes("DePIN"));
  assert.ok(res.briefMarkdown.includes("Epoch 710"));
  assert.ok(res.briefMarkdown.includes("CoinGecko"));
});

test("briefMarkdown includes trending Solana DEX pools when provided", () => {
  const res = computeNarrativeRotation(sampleCategories, sampleLeaders, null, [
    { name: "JUP / SOL", reserveUsd: 1450000, volume24hUsd: 1800000, change24hPct: 12.5 },
  ]);
  assert.ok(res.briefMarkdown.includes("Trending Solana DEX Pools"));
  assert.ok(res.briefMarkdown.includes("JUP / SOL"));
});
