const TRACKED_CATEGORY_IDS = new Set([
  "solana-ecosystem",
  "solana-meme-coins",
  "artificial-intelligence",
  "depin",
  "real-world-assets-rwa",
  "decentralized-finance-defi",
]);

const DEFAULT_SOLANA_RPC = "https://api.mainnet-beta.solana.com";

export async function fetchSectorCategories(apiKey = process.env.COINGECKO_API_KEY) {
  const base = apiKey ? "https://pro-api.coingecko.com/api/v3" : "https://api.coingecko.com/api/v3";
  const headers = apiKey ? { "x-cg-pro-api-key": apiKey } : {};
  const res = await fetch(`${base}/coins/categories`, { headers });
  if (!res.ok) throw new Error(`CoinGecko categories error ${res.status}`);
  const all = await res.json();
  return all.filter((c) => TRACKED_CATEGORY_IDS.has(c.id));
}

export async function fetchSolanaLeaders(apiKey = process.env.COINGECKO_API_KEY) {
  const base = apiKey ? "https://pro-api.coingecko.com/api/v3" : "https://api.coingecko.com/api/v3";
  const headers = apiKey ? { "x-cg-pro-api-key": apiKey } : {};
  const url = `${base}/coins/markets?vs_currency=usd&category=solana-ecosystem&order=market_cap_desc&per_page=40&page=1&price_change_percentage=24h,7d`;
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`CoinGecko markets error ${res.status}`);
  return res.json();
}

export async function fetchTrendingSolanaPools(apiKey = process.env.COINGECKO_API_KEY) {
  if (!apiKey) return [];
  try {
    const res = await fetch("https://pro-api.coingecko.com/api/v3/onchain/networks/solana/trending_pools", {
      headers: { "x-cg-pro-api-key": apiKey },
    });
    if (!res.ok) return [];
    const json = await res.json();
    return (json.data || []).slice(0, 5).map((p) => ({
      name: p.attributes?.name || p.id,
      reserveUsd: Number(p.attributes?.reserve_in_usd || 0),
      volume24hUsd: Number(p.attributes?.volume_usd?.h24 || 0),
      change24hPct: Number(p.attributes?.price_change_percentage?.h24 || 0),
    }));
  } catch {
    return [];
  }
}

export async function fetchSolanaNetworkPulse(rpcUrl = process.env.SOLANA_RPC_URL || DEFAULT_SOLANA_RPC) {
  const [epochRes, perfRes] = await Promise.all([
    fetch(rpcUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getEpochInfo" }),
    }),
    fetch(rpcUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "getRecentPerformanceSamples", params: [4] }),
    }),
  ]);
  const epochJson = await epochRes.json();
  const perfJson = await perfRes.json();
  const ep = epochJson.result || {};
  const samples = perfJson.result || [];
  const avgTps =
    samples.length > 0
      ? samples.reduce((acc, s) => acc + s.numTransactions / Math.max(1, s.samplePeriodSecs), 0) / samples.length
      : null;

  return {
    epoch: ep.epoch ?? null,
    slot: ep.absoluteSlot ?? null,
    epochProgressPct:
      ep.slotIndex && ep.slotsInEpoch ? Number(((ep.slotIndex / ep.slotsInEpoch) * 100).toFixed(2)) : null,
    avgTps: avgTps !== null ? Math.round(avgTps) : null,
    rpcUrl,
  };
}

export function computeNarrativeRotation(categories = [], leaders = [], networkPulse = null, trendingPools = []) {
  const totalTrackedMcap = categories.reduce((sum, c) => sum + Number(c.market_cap || 0), 0);

  const sectors = categories
    .map((c) => {
      const mcap = Number(c.market_cap || 0);
      const vol = Number(c.volume_24h || 0);
      const chg24h = Number(c.market_cap_change_24h || 0);
      return {
        id: c.id,
        name: c.name,
        marketCapUsd: mcap,
        volume24hUsd: vol,
        change24hPct: Number(chg24h.toFixed(2)),
        sharePct: totalTrackedMcap > 0 ? Number(((mcap / totalTrackedMcap) * 100).toFixed(2)) : 0,
        turnoverPct: mcap > 0 ? Number(((vol / mcap) * 100).toFixed(2)) : 0,
      };
    })
    .sort((a, b) => b.change24hPct - a.change24hPct);

  const validLeaders = (leaders || []).filter(
    (t) => typeof t.price_change_percentage_7d_in_currency === "number"
  );
  const sorted7d = [...validLeaders].sort(
    (a, b) => b.price_change_percentage_7d_in_currency - a.price_change_percentage_7d_in_currency
  );

  const topGainers7d = sorted7d.slice(0, 5).map((t) => ({
    id: t.id,
    symbol: (t.symbol || "").toUpperCase(),
    name: t.name,
    priceUsd: t.current_price,
    change7dPct: Number(t.price_change_percentage_7d_in_currency.toFixed(2)),
    volume24hUsd: t.total_volume,
  }));

  const topLaggards7d = sorted7d.slice(-3).reverse().map((t) => ({
    id: t.id,
    symbol: (t.symbol || "").toUpperCase(),
    name: t.name,
    priceUsd: t.current_price,
    change7dPct: Number(t.price_change_percentage_7d_in_currency.toFixed(2)),
    volume24hUsd: t.total_volume,
  }));

  const leadingSector = sectors[0] || null;
  const highestTurnover = [...sectors].sort((a, b) => b.turnoverPct - a.turnoverPct)[0] || null;

  const lines = [
    `# SolPulse Narrative Rotation Brief`,
    ``,
    leadingSector
      ? `- **Fastest-Rotating Sector (24h)**: **${leadingSector.name}** (${leadingSector.change24hPct >= 0 ? "+" : ""}${leadingSector.change24hPct}% 24h, $${(leadingSector.marketCapUsd / 1e9).toFixed(2)}B mcap, ${leadingSector.sharePct}% tracked share).`
      : `- **Sector Data**: Unavailable.`,
    highestTurnover
      ? `- **Highest Volume Turnover**: **${highestTurnover.name}** (${highestTurnover.turnoverPct}% 24h volume/mcap, $${(highestTurnover.volume24hUsd / 1e9).toFixed(2)}B 24h vol).`
      : ``,
    topGainers7d.length > 0
      ? `- **Top 7d Solana Ecosystem Movers**: ${topGainers7d
          .slice(0, 3)
          .map((g) => `${g.symbol} (${g.change7dPct >= 0 ? "+" : ""}${g.change7dPct}% at $${g.priceUsd})`)
          .join(", ")}.`
      : ``,
    networkPulse?.slot
      ? `- **Solana Mainnet Pulse**: Epoch ${networkPulse.epoch} (${networkPulse.epochProgressPct ?? "?"}% complete), Slot ${networkPulse.slot}, ~${networkPulse.avgTps ?? "?"} TPS.`
      : ``,
    trendingPools?.length > 0
      ? `- **Trending Solana DEX Pools**: ${trendingPools
          .slice(0, 3)
          .map((p) => `${p.name} ($${Math.round(p.reserveUsd).toLocaleString("en-US")} reserve, ${p.change24hPct >= 0 ? "+" : ""}${p.change24hPct.toFixed(1)}% 24h)`)
          .join("; ")}.`
      : ``,
    ``,
    `_Data provided by CoinGecko (https://www.coingecko.com/) & Solana Mainnet JSON-RPC._`,
  ].filter(Boolean);

  return {
    sectors,
    topGainers7d,
    topLaggards7d,
    networkPulse,
    trendingPools,
    briefMarkdown: lines.join("\n"),
    attribution: "Data provided by CoinGecko (https://www.coingecko.com/)",
  };
}
