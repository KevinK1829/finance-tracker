# Ledger — Claude Context

Personal finance tracker app. React + Vite + TypeScript, dark theme, no backend.

## Two-build system

One codebase, two output variants controlled by `VITE_BUILD_VARIANT`:

| Variant | Script | Output dir | localStorage key | Defaults |
|---|---|---|---|---|
| `personal` | `npm run build:personal` | `dist-personal/` | `finance-tracker-personal` | Real balances/rates/positions |
| `template` | `npm run build:template` | `dist-template/` | `finance-tracker-template` | All zeros/blank |

```sh
VITE_BUILD_VARIANT=personal npm run dev   # dev with personal defaults
npm run dev                                # dev with template defaults
```

## Key files

```
src/
├── env.ts                  # isPersonalBuild flag (reads VITE_BUILD_VARIANT)
├── types/index.ts          # All TypeScript interfaces (AppData, Transaction, etc.)
├── defaults/
│   ├── categories.ts       # 15 default categories shared by both variants
│   ├── personal.ts         # Pre-filled personal data (checking, loans, investments)
│   └── template.ts         # All-zeros safe-to-share defaults
├── store/useStore.ts       # Zustand store + persist middleware + all mutations
├── lib/
│   ├── utils.ts            # fmt, fmtNoSign, monthKey, expensesForMonth, etc.
│   ├── loans.ts            # unsubAccruedInterest, loanBalance (DO NOT change formulas)
│   ├── healthScore.ts      # computeHealthScore, scoreTier (DO NOT change formulas)
│   ├── categorize.ts       # CAT_RULES regex array + aiCategorize (Claude API)
│   ├── csvImport.ts        # BMO CSV parser, dedup logic
│   └── paychecks.ts        # paycheckDates, netPerCheck, projectedIncomeRemaining
├── contexts/
│   ├── ModalContext.tsx     # openModal(ReactNode) / closeModal() — use useModal()
│   └── ToastContext.tsx     # toast(string) — use useToast()
├── components/
│   ├── Layout.tsx           # Sidebar nav, keyboard shortcuts 0-6, mobile hamburger
│   ├── PageHeader.tsx       # eyebrow/title/subtitle/actions pattern
│   └── ui/                  # StatCard, Card, Button, Badge, Alert, ProgressBar,
│                            # ModalActions, FormField, Note, Seg, Empty, Eyebrow,
│                            # KV, CatTag
└── tabs/
    ├── Dashboard.tsx        # Health score gauge, stat cards, alerts, Quick Add
    ├── Transactions.tsx     # CSV import, drag-drop, 3 views, AI categorization
    ├── Income.tsx           # Paycheck projection, pending tips ledger
    ├── Investments.tsx      # Alpha Vantage prices, allocation donut, snapshots
    ├── Debt.tsx             # Live interest ticker, payment logging, advisor
    ├── Planning.tsx         # EF tracker, cashflow projection, wishlist, Roth calc
    ├── Analytics.tsx        # 6 charts (stacked spend, IE combo, savings rate, NW, donut, debt scenarios)
    └── Settings.tsx         # API keys, balances, categories, export/import, reset
```

## Formulas — port exactly, do not "improve" without explicit request

These were validated by the user before the project started.

### Health score (src/lib/healthScore.ts)
```
savingsRate = (monthlyIncome - monthlyExpenses) / monthlyIncome   // 0 if income=0
savingsComponent = clamp(0, 100, (savingsRate / 0.15) * 100)      // 15% = 100 pts

efComponent = clamp(0, 100, (emergencyFund / emergencyTarget) * 100)

accruedRatio = currentAccruedInterest / (outstandingInterestAtSnapshot || 1)
debtComponent = clamp(0, 100, 100 - (accruedRatio - 1) * 200)

total = round(0.45 * savingsComponent + 0.35 * efComponent + 0.20 * debtComponent)

tier: ≤40 → "At Risk" (red) | ≤65 → "Building" (amber) | ≤85 → "Solid" (teal) | >85 → "Strong" (green)
```

### Unsubsidized loan daily accrual (src/lib/loans.ts)
```
dailyAccrual = (principal + outstandingInterest) * (rate/100) / 365
accruedInterest = outstandingInterestAtSnapshot + (daysSinceSnapshot * dailyAccrual) - interestPayments
```
Accrual is paused when `loans.unsub.status === "paused"`. Subsidized loan does NOT accrue while in-school.

### Wishlist affordability signal (src/tabs/Planning.tsx)
```
avgTakeHome = 3-month avg confirmed income, fallback to netPerCheck * 2.166
green:  cost < avgTakeHome * 0.10 AND emergencyFund > 500
amber:  cost 10–25% of avgTakeHome
red:    cost > 25% OR emergencyFund < 500
```

### Paycheck projection (src/lib/paychecks.ts)
```
netPerCheck = income.netPerCheck ?? round(hourlyRate * hoursPerWeek * 2 * 0.82)
```
Biweekly schedule reconstructed by walking back 14-day intervals from `lastPaycheckDate` to `startDate`.

## Design system

Tailwind custom colors — all prefixed `app-*`:

| Token | Hex | Use |
|---|---|---|
| `app-bg` | `#0d0d0f` | Page background |
| `app-bg2` | `#121216` | Sidebar, alternate bg |
| `app-card` | `#1a1a1f` | Card backgrounds |
| `app-card2` | `#1f1f26` | Input backgrounds, hover |
| `app-border` | `#2a2a35` | Card borders |
| `app-border2` | `#34343f` | Input borders, tighter borders |
| `app-text` | `#e8e8ec` | Primary text |
| `app-muted` | `#8a8a96` | Secondary text, labels |
| `app-faint` | `#5a5a66` | Tertiary text, eyebrows |
| `app-teal` | `#00d4aa` | Primary accent, positive values |
| `app-amber` | `#f5a623` | Warnings, pending items |
| `app-red` | `#ff4d4d` | Errors, negative values |
| `app-green` | `#3ddc84` | Strong positive |
| `app-blue` | `#5b9dff` | Charts, subsidized loan |
| `app-purple` | `#a78bfa` | Going out category, charts |

`num` CSS class (defined in `src/index.css`): monospace font + `font-variant-numeric: tabular-nums` — apply to all monetary values so columns align.

## State mutations

All state changes go through Zustand actions in `useStore`. Never mutate state directly.

```ts
const { setSettings, addTransaction, addLoanPayment, ... } = useStore()
```

Key actions: `setSettings`, `setIncome`, `setRent`, `setLoanStatus`, `setLoanField`, `addTransaction`, `updateTransaction`, `deleteTransaction`, `batchUpdateTransactions`, `addConfirmedIncome`, `addPendingIncome`, `depositPending`, `addLoanPayment`, `setInvestment`, `addInvestment`, `addPortfolioSnap`, `addPlannedExpense`, `addWishlistItem`, `learnMerchant`, `addCategory`, `updateCategory`, `deleteCategory`, `importData`, `reset`.

## Personal defaults (personal.ts)

```
checking: 3180, emergencyTarget: 1500
income: hourlyRate=24, hoursPerWeek=40, biweekly, lastPaycheckDate=2026-08-15, startDate=2026-06-06
rent: current=743, newAmt=920, newStart=2026-08-18, currentEnds=2026-07-31, utilities=91.50
loans.sub: balance=3500, originalPrincipal=3500, rate=5.5, inschool
loans.unsub: principal=2000, originalPrincipal=2240.61, outstandingInterest=240.61, interestAsOf=2026-06-02, rate=5.5, inschool
investments: AG(10sh/$185.40), PAAS(17sh/$926.54), PSLV(92.5681sh/$2563)
```

## External APIs (client-side only, keys in localStorage)

- **Anthropic** — `claude-sonnet-4-6` for transaction categorization fallback. Called from `src/lib/categorize.ts:aiCategorize()`. Requires header `anthropic-dangerous-direct-browser-access: true`.
- **Alpha Vantage** — `GLOBAL_QUOTE` endpoint for live investment prices. Rate-limited to one request per 15 seconds in `src/tabs/Investments.tsx:handleRefresh()`. Free tier: 25 req/day.

Keys are stored in `localStorage` only — never committed. Users set them via Settings tab.

## Routing

HashRouter (`/#/path`) for GitHub Pages compatibility. Routes: `/dashboard`, `/transactions`, `/income`, `/investments`, `/debt`, `/planning`, `/analytics`, `/settings`. Keyboard shortcuts 0–6 navigate tabs.

## Adding a new tab

1. Create `src/tabs/NewTab.tsx` — export a named component.
2. Add route in `src/App.tsx`.
3. Add nav entry in `src/components/Layout.tsx` NAV array with path/label/icon/key.
4. If new state is needed, add types in `src/types/index.ts`, defaults in both `personal.ts` and `template.ts`, and actions in `useStore.ts`.
