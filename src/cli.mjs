#!/usr/bin/env node
import {
  fetchSectorCategories,
  fetchSolanaLeaders,
  fetchSolanaNetworkPulse,
  computeNarrativeRotation,
} from "./core.mjs";

async function main() {
  const args = process.argv.slice(2);
  const asJson = args.includes("--json");

  const [categories, leaders, networkPulse] = await Promise.all([
    fetchSectorCategories(),
    fetchSolanaLeaders(),
    fetchSolanaNetworkPulse(),
  ]);

  const report = computeNarrativeRotation(categories, leaders, networkPulse);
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
