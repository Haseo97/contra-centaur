# CONTRA — CT Divergence Radar & Receipt Audit Engine

**Detect when Crypto Twitter (CT) is about to become exit liquidity — and audit every trader's live vs hindsight receipts.**

- **Live App (Vercel):** https://contra-centaur.vercel.app
- **Open Source Repo:** https://github.com/Haseo97/contra-centaur

Built for the **Centaur Builder Challenge** and powered end-to-end by **Centaur API v2**.  
Open-source under the **MIT License** · Next.js 15 · TypeScript · Tailwind CSS · Framer Motion.

---

## The Problem CONTRA Solves

Most social-trading dashboards just mirror a feed of calls. Retail traders still get burned by two blind spots:

1. **Consensus Crowding (Exit Liquidity Risk):** When 80–90% of CT piles into the same direction while top-Sharpe traders quietly position on the opposite side, following the crowd is a trap.
2. **Hindsight Flexing & Alpha Decay:** Accounts frequently boast about winning trades *after* the move (`retrospective`) or pump an asset on Day 1 only to bleed out by Day 30.

**CONTRA** turns raw Centaur v2 data into four actionable tools:

| Module | What It Does | Powered By Centaur Data |
| :--- | :--- | :--- |
| **Pre-Trade Sanity Check** | Pick `LONG` or `SHORT` + any tracked asset to see in 1 second whether you are aligned with Smart Money or walking into a Crowd Trap. | Open positions + Sharpe-ranked trader cohorts |
| **Divergence Radar** | Ranks assets by **Smart Money vs CT Crowd split** (`EXTREME` / `HIGH` / `MODERATE` / `ALIGNED`), with expandable War Room receipts & original X/Telegram links. | `positions/open`, `traders`, `assets`, `feed` |
| **CT Receipt & Alpha Decay Audit** | Scores any trader (`0–100` Credibility), exposes their `live` vs `retrospective` vs `assumed` provenance breakdown, plots their `1D → 7D → 30D` **Alpha Decay Curve**, and exports a **1-click 1200×675 PNG Receipt Card** for X. | `events`, `positions`, `traders/rankings` |
| **30D Fade Simulator** | Interactive position-size slider (`$500`–`$25,000`) comparing 30-day PnL of **Copy-Trading** vs **Fading (Counter-Trading)** any tracked account. | `positions`, `traders/rankings` |

---

## How Centaur API v2 Powers CONTRA

CONTRA is **100% data-driven by Centaur API v2** — zero hardcoded mock traders in live mode. Every page load (SSR in [`src/app/page.tsx`](src/app/page.tsx)) and every live refresh (`GET /api/contra`) runs a two-stage parallel pipeline in [`src/lib/centaur.ts`](src/lib/centaur.ts):

```mermaid
flowchart LR
    A["Next.js SSR / /api/contra"] --> B["Stage 1: 6 Parallel Centaur v2 Calls"]
    B --> C["/v2/positions/open & /v2/positions"]
    B --> D["/v2/traders/rankings (sharpe_ratio & position_count)"]
    B --> E["/v2/events (retrospective & assumed flags)"]
    B --> F["/v2/feed (X & Telegram source posts)"]
    C & D & E --> G["Stage 2: Batch ID Resolution"]
    G --> H["/v2/traders?traderIds=..."]
    G --> I["/v2/assets?assetIds=..."]
    H & I & F --> J["CONTRA Analytics Engine"]
    J --> K["Divergence Radar + Sanity Check + CT Receipts + 30D Fade Sim"]
```

### Stage 1 — Parallel Signal & Performance Ingestion
All requests authenticate via the `x-api-key: $CENTAUR_API_KEY` header against `https://api.centaur.io`:

| Endpoint | Purpose in CONTRA | Key Fields Consumed |
| :--- | :--- | :--- |
| `GET /v2/positions/open?limit=100` | Captures active long/short positioning across CT right now | `id`, `direction`, `openPrice`, `currentReturnPercentage`, `traderId`, `assetId` |
| `GET /v2/positions?limit=100` | Pulls sequential post-call returns for the Alpha Decay curve | `timeBasedPerformances["1D" \| "7D" \| "30D"].returnPercentage` |
| `GET /v2/traders/rankings?metric=sharpe_ratio&limit=100` | Separates **Smart Money** from **Crowd / Fade** cohorts | `timeBasedPerformance.sharpeRatio`, `winRatePercentage`, `averageReturnPercentage`, `medianReturnPercentage` |
| `GET /v2/traders/rankings?metric=position_count&limit=100` | Broadens active trader coverage for consensus skew | `traderId`, `positionCount`, `directionBias` |
| `GET /v2/events?limit=100` | Extracts exact call provenance per position & trader | `retrospective` (bool), `assumed` (bool), `positionId`, `messageId` |
| `GET /v2/feed?limit=80` | Links each trade back to its original X / Telegram receipt | `id` (joins `messageId`), `source.url`, `source.text`, `source.identity.handle` |

### Stage 2 — Batch ID Hydration
Because Centaur v2 positions and events reference normalized numeric `traderId` and `assetId` keys, CONTRA deduplicates all IDs and batch-resolves them in chunks of 50:
- `GET /v2/traders?traderIds=7,37,...` → resolves handles (`source.handle` / `slug`), display names, and profile URLs.
- `GET /v2/assets?assetIds=1,839,...` → resolves ticker symbols (`BTC`, `ETH`, `HYPE`, `ZEC`, `NVDA`, `QQQ`, etc.).

### Quick API Test (`curl`)
Verify your key directly against Centaur API v2 before running CONTRA:
```bash
curl --get "https://api.centaur.io/v2/traders/rankings" \
  -H "x-api-key: $CENTAUR_API_KEY" \
  --data-urlencode "metric=sharpe_ratio" \
  --data-urlencode "limit=5"
```

### How CONTRA Computes Scores From Raw Centaur Data
- **Smart Money vs Crowd Tiering:** Traders with `sharpeRatio >= 0.8` (or `winRate >= 58%` with positive 30D return) are grouped into `SMART_MONEY`; traders with negative Sharpe, `winRate <= 42%`, or `fadeReturn30d >= 10%` are flagged as `FADE_CANDIDATE`.
- **Divergence Score (`0–99`):** When Smart Money and CT Crowd hold opposite directional biases on an asset, `divergenceScore = avg(smartMoneyPct, crowdPct)` (`>= 75%` triggers an **`EXTREME`** alert).
- **Credibility Score (`5–99`):** Weighted blend of **Live Provenance Ratio (`40%`)**, **Win Rate (`35%`)**, and **Sharpe Ratio (`25%`)**.
- **30D Fade ROI:** `fadeReturn30d = -avgReturn30d`, quantifying the exact counter-trading edge of taking the opposite side of a trader's calls.

---

## Run Locally in Under 10 Minutes

### Prerequisites
- **Node.js 18+** (or 20 / 22 / 26 LTS)
- A **Centaur API Key** from [app.centaur.io/signup](https://app.centaur.io/signup) → *User Settings → API Keys*

### Step 1 — Clone & Install
```bash
git clone https://github.com/Haseo97/contra-centaur.git
cd contra-centaur
npm install
```

### Step 2 — Configure Environment
```bash
cp .env.example .env.local
```

Edit `.env.local`:
```env
CENTAUR_API_KEY=your_centaur_api_key_here
CENTAUR_API_BASE_URL=https://api.centaur.io
NEXT_PUBLIC_GITHUB_URL=https://github.com/Haseo97/contra-centaur
```

### Step 3 — Start the App
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

> **Runtime Key Option:** Even without `.env.local`, you can click **CONNECT API KEY** in the top-right header (or press `K`) to test any Centaur API key directly in your browser session.

---

## Deploy to Vercel (2 Minutes)

1. Fork or push this repo to GitHub.
2. Go to [vercel.com/new](https://vercel.com/new) and import the repository.
3. Add Environment Variables:
   - `CENTAUR_API_KEY` — Your Centaur API key
   - `NEXT_PUBLIC_GITHUB_URL` — Your GitHub repository URL
4. Click **Deploy**. Vercel builds Next.js 15 automatically and serves live Centaur data via SSR and `/api/contra`.

---

## Keyboard Shortcuts

- `1` — Divergence Radar & Pre-Trade Sanity Check
- `2` — CT Receipt & Alpha Decay Audit
- `3` — 30D Fade Simulator
- `R` — Force refresh live Centaur v2 data
- `K` — Open Centaur API Key modal

---

## Project Structure

```text
src/
├── app/
│   ├── api/contra/route.ts      # Live Centaur API v2 proxy & analytics route
│   ├── globals.css              # Acid Tape Brutalist theme & marquee keyframes
│   ├── icon.tsx                 # Dynamic Acid Lime C/ favicon
│   ├── layout.tsx               # Space Grotesk & JetBrains Mono fonts
│   └── page.tsx                 # SSR entry loading live Centaur payload
├── components/
│   ├── ContraApp.tsx            # Framer Motion shell, shortcuts, toast & GitHub link
│   ├── TickerTape.tsx           # Kinetic live divergence marquee
│   ├── DivergenceRadar.tsx      # Pre-Trade Sanity Check + Smart Money vs Crowd cards
│   ├── ReceiptAudit.tsx         # Provenance bar, animated Alpha Decay SVG & PNG export
│   ├── FadeSimulator.tsx        # Interactive 30D Copy vs Fade PnL simulator
│   └── ApiKeyModal.tsx          # Runtime x-api-key connector modal
├── lib/
│   ├── centaur.ts               # Centaur API v2 client, batch resolvers & analytics
│   ├── demo-data.ts             # Fallback snapshot when no API key is provided
│   └── receipt-canvas.ts        # Client-side 1200x675 PNG Receipt card generator
└── types/
    └── centaur.ts               # Strict TypeScript interfaces
```

---

## License

MIT — fork it, remix it, or build on top of it. Built with [Centaur API](https://www.centaur.io).
