#!/usr/bin/env node
import {
  fetchSectorCategories,
  fetchSolanaLeaders,
  fetchSolanaNetworkPulse,
  fetchTrendingSolanaPools,
  computeNarrativeRotation,
} from "./core.mjs";

async function main() {
  const args = process.argv.slice(2);
  const asJson = args.includes("--json");

  const [categories, leaders, networkPulse, trendingPools] = await Promise.all([
    fetchSectorCategories(),
    fetchSolanaLeaders(),
    fetchSolanaNetworkPulse(),
    fetchTrendingSolanaPools(),
  ]);

  const report = computeNarrativeRotation(categories, leaders, networkPulse, trendingPools);
  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(report.briefMarkdown);
  }
}

main().catch((err) => {
  console.error("Error:", err.message);
  process.exit(1);
});
