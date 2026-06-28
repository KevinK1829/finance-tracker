# Ledger — Personal Finance Tracker

React + Vite + TypeScript personal finance app. No backend, no auth — all state lives in `localStorage`.

## Two-build system


| Variant | Script | Output | localStorage key |
|---|---|---|---|
| `personal` | `npm run build:personal` | `dist-personal/` | `finance-tracker-personal` |
| `template` | `npm run build:template` | `dist-template/` | `finance-tracker-template` |

Both variants are identical code. On first run (no existing key in `localStorage`), the app loads either your pre-filled personal defaults or blank/zero template defaults, controlled by `VITE_BUILD_VARIANT`.

To run locally in personal mode:
```sh
VITE_BUILD_VARIANT=personal npm run dev
```

## Dev setup

```sh
npm install
npm run dev            # template defaults
VITE_BUILD_VARIANT=personal npm run dev  # personal defaults
```

## Deploying to GitHub Pages

### Option A — Two separate repos

Deploy `dist-personal/` to a private repo's `gh-pages` branch and `dist-template/` to a public repo's `gh-pages` branch.

```sh
npm run build:personal
npx gh-pages -d dist-personal --repo git@github.com:YOU/finance-personal.git

npm run build:template
npx gh-pages -d dist-template --repo git@github.com:YOU/finance-template.git
```

### Option B — One repo, two subpaths

Set `VITE_BASE_URL` to the subpath before building:

```sh
VITE_BUILD_VARIANT=personal VITE_BASE_URL=/personal/ npm run build:personal
VITE_BUILD_VARIANT=template VITE_BASE_URL=/template/ npm run build:template
```

Then push both output directories into the repo's `gh-pages` branch under `/personal/` and `/template/` respectively.

### Option C — GitHub Actions (recommended)

Add `.github/workflows/deploy.yml`:

```yaml
name: Deploy

on:
  push:
    branches: [master, main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm

      - run: npm ci

      - name: Build template (public)
        run: VITE_BUILD_VARIANT=template VITE_BASE_URL=/template/ npm run build:template

      - name: Build personal (private — only on private repo)
        run: VITE_BUILD_VARIANT=personal VITE_BASE_URL=/personal/ npm run build:personal

      - name: Deploy to gh-pages
        uses: peaceiris/actions-gh-pages@v4
        with:
          github_token: ${{ secrets.GITHUB_TOKEN }}
          publish_dir: ./dist-template
          destination_dir: template

      # Add a second deploy step for the personal build if using a private repo
```

> **Note:** Use a **private** repo for the personal build — your checking balance and loan details would be visible to anyone who can read the source.

## Features

- **Dashboard** — health score (0-100), runway, monthly burn, income vs expenses chart, contextual alerts
- **Transactions** — BMO CSV import with drag-drop, regex auto-categorization, optional Claude AI fallback, 3 views (granular / by-category / trend)
- **Income** — biweekly paycheck projection, pending tips ledger (excluded from spendable balance until deposited), YTD totals
- **Investments** — live prices via Alpha Vantage (15s rate-limited), allocation donut, portfolio snapshots
- **Debt** — live interest ticker, payment logging, priority recommendation, allocation advisor
- **Planning** — emergency fund tracker, 6-month cashflow projection, planned expenses, wishlist with affordability signal, Roth FV calculator
- **Analytics** — stacked spending, income vs expenses combo chart, savings rate vs 15% reference, net worth, debt payoff scenarios
- **Settings** — API keys (stored in localStorage only), category editor, JSON export/import, full reset

## API keys

Both keys are set via the **Settings** tab inside the app and stored in `localStorage` only — never committed or sent to a server.

| Key | Purpose |
|---|---|
| Anthropic | AI fallback categorization (claude-sonnet-4-6) — optional |
| Alpha Vantage | Live stock/ETF prices (free tier: 25 req/day) — optional |

## Stack

- React 18 + Vite 5 + TypeScript 5
- Tailwind CSS 3 (dark theme, custom design tokens)
- Recharts 2 (all charts)
- Zustand 4 with `persist` middleware
- React Router 6 (HashRouter for GitHub Pages compatibility)
