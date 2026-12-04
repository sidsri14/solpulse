# SolPulse — Solana Narrative & Sector Rotation Tracker

Built for the **Long Tail: Analytics, Data & Media with CoinGecko Data** Solana hackathon.

SolPulse tracks capital rotation across Solana and crypto narrative sectors (Solana Ecosystem, Solana Meme, AI, DePIN, RWA, DeFi), ranks 7-day Solana ecosystem leaders/laggards, and auto-generates a data-grounded Markdown market brief for newsletters and research desks.

## How CoinGecko API is used
- Queries `GET /api/v3/coins/categories` for sector market caps, 24h volume, and 24h market-cap momentum.
- Queries `GET /api/v3/coins/markets?vs_currency=usd&category=solana-ecosystem&price_change_percentage=24h,7d` for 7-day leader/laggard rankings.
- Computes sector market share and 24h volume-to-market-cap turnover ratios directly from live CoinGecko responses.
- Data provided by [CoinGecko](https://www.coingecko.com/).

## How Solana is used
- Queries Solana Mainnet JSON-RPC (`getEpochInfo` and `getRecentPerformanceSamples`) to include live epoch progress, slot height, and average TPS alongside market rotation data.

## Screenshots

![Overview](docs/screenshots/01-overview.png)
![Sector Rotation](docs/screenshots/02-sectors.png)
![Weekly Brief](docs/screenshots/03-brief.png)
![Tests and CI](docs/screenshots/04-tests.png)

## Setup & Usage
```bash
cp .env.example .env
npm test
npm run brief
```
