import React, { useState, useMemo } from 'react'
import { useStore } from '../store/useStore'
import { fmt, fmtNoSign, todayISO, investTotal, investCost } from '../lib/utils'
import { StatCard } from '../components/ui/StatCard'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Note } from '../components/ui/Note'
import { Empty } from '../components/ui/Empty'
import { Eyebrow } from '../components/ui/Eyebrow'
import { PageHeader } from '../components/PageHeader'
import {
  darkTooltipStyle, CHART_TICK_COLOR,
} from '../components/charts/ChartDefaults'
import { useToast } from '../contexts/ToastContext'
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend,
  LineChart, Line, XAxis, YAxis,
} from 'recharts'

const PIE_COLORS = ['#00d4aa', '#5b9dff', '#a78bfa', '#f5a623', '#3ddc84', '#ff4d4d']

// ─── Investments Tab ──────────────────────────────────────────────────────────

export function Investments() {
  const { toast } = useToast()

  const settings = useStore((s) => s.settings)
  const investments = useStore((s) => s.investments)
  const portfolioSnaps = useStore((s) => s.portfolioSnaps)
  const setInvestment = useStore((s) => s.setInvestment)
  const addInvestment = useStore((s) => s.addInvestment)
  const deleteInvestment = useStore((s) => s.deleteInvestment)
  const addPortfolioSnap = useStore((s) => s.addPortfolioSnap)

  const [refreshing, setRefreshing] = useState(false)

  const totalValue = useMemo(() => investTotal(investments), [investments])
  const totalCost = useMemo(() => investCost(investments), [investments])
  const totalGain = totalValue - totalCost
  const gainPct = totalCost > 0 ? (totalGain / totalCost) * 100 : 0

  // Donut chart data
  const pieData = useMemo(() =>
    investments
      .filter((p) => p.shares > 0)
      .map((p) => ({
        name: p.ticker || p.name || '?',
        value: (p.last ?? p.cost) * p.shares,
      })),
    [investments]
  )

  // Portfolio snap chart data — if no snaps, show one synthetic point
  const snapData = useMemo(() => {
    if (portfolioSnaps.length === 0) {
      return [{ date: todayISO(), value: totalValue }]
    }
    return [...portfolioSnaps].sort((a, b) => a.date.localeCompare(b.date))
  }, [portfolioSnaps, totalValue])

  async function handleRefresh() {
    if (!settings.alphaKey) {
      toast('No Alpha Vantage key set — add one in Settings.')
      return
    }
    const tickers = investments.map((inv, i) => ({ ticker: inv.ticker, i })).filter((x) => x.ticker)
    if (tickers.length === 0) {
      toast('No tickers to fetch.')
      return
    }
    setRefreshing(true)
    let ok = 0
    for (let idx = 0; idx < tickers.length; idx++) {
      const { ticker, i } = tickers[idx]
      if (idx > 0) {
        await new Promise((res) => setTimeout(res, 15000))
      }
      toast(`Fetching ${ticker}…`)
      try {
        const url = `https://www.alphavantage.co/query?function=GLOBAL_QUOTE&symbol=${ticker}&apikey=${settings.alphaKey}`
        const resp = await fetch(url)
        const data = await resp.json()
        if (data['Information'] || data['Note']) {
          toast(`Rate limit hit — stopping after ${ok} tickers.`)
          break
        }
        const price = parseFloat(data['Global Quote']?.['05. price'])
        if (!isNaN(price) && price > 0) {
          setInvestment(i, { last: price })
          ok++
        }
      } catch {
        // skip failed ticker
      }
    }
    toast(`Prices updated (${ok}/${tickers.length} tickers)`)
    setRefreshing(false)
  }

  function handleSnapshot() {
    addPortfolioSnap()
    toast('Snapshot saved')
  }

  const gainColor = totalGain >= 0 ? '#3ddc84' : '#ff4d4d'

  return (
    <div>
      <PageHeader
        title="Investments"
        actions={
          <>
            <Button variant="ghost" onClick={handleRefresh} disabled={refreshing}>
              {refreshing ? 'Fetching…' : '↻ Refresh prices'}
            </Button>
            <Button variant="primary" onClick={() => addInvestment()}>
              + Position
            </Button>
          </>
        }
      />

      {/* 3 Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
        <StatCard label="Portfolio Value" value={fmt(totalValue)} />
        <StatCard
          label="Cost Basis"
          value={<span className="text-app-faint">{fmt(totalCost)}</span>}
        />
        <StatCard
          label="Total Gain / Loss"
          value={<span style={{ color: gainColor }}>{fmt(totalGain)}</span>}
          sub={`${gainPct >= 0 ? '+' : ''}${gainPct.toFixed(2)}%`}
        />
      </div>

      {/* Emergency buffer note */}
      <Note className="mb-4">
        Your investments (~{fmt(totalValue)}) are a secondary emergency buffer. Primary target stays
        $1,500 in a HYSA — liquid, no market risk, no selling at a loss when you need cash.
      </Note>

      {/* No API key warning */}
      {!settings.alphaKey && (
        <Note type="amber" className="mb-4">
          Add a free Alpha Vantage key in Settings to pull live prices.
        </Note>
      )}

      {/* Position table */}
      <Card className="mb-4">
        <Eyebrow className="mb-3">Positions</Eyebrow>
        {investments.length === 0 ? (
          <Empty title="No positions yet" sub='Click "+ Position" to add one.' />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-app-border">
                  {['Ticker', 'Shares', 'Avg Cost/Share', 'Live Price', 'Value', 'Gain / Loss', ''].map((h) => (
                    <th
                      key={h}
                      className="text-left py-2 px-2 text-[11px] uppercase tracking-wide text-app-muted font-semibold"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {investments.map((inv, i) => {
                  const price = inv.last ?? inv.cost
                  const value = price * inv.shares
                  const gain = (price - inv.cost) * inv.shares
                  const gainP = inv.cost > 0 ? ((price - inv.cost) / inv.cost) * 100 : 0
                  const gc = gain >= 0 ? '#3ddc84' : '#ff4d4d'
                  return (
                    <tr key={i} className="border-b border-app-border hover:bg-app-bg2 transition-colors">
                      <td className="py-2 px-2">
                        <input
                          type="text"
                          value={inv.ticker}
                          onChange={(e) => setInvestment(i, { ticker: e.target.value.toUpperCase() })}
                          placeholder="AAPL"
                          style={{ width: 72 }}
                        />
                      </td>
                      <td className="py-2 px-2">
                        <input
                          type="number"
                          min="0"
                          step="0.0001"
                          value={inv.shares}
                          onChange={(e) => setInvestment(i, { shares: parseFloat(e.target.value) || 0 })}
                          style={{ width: 80 }}
                        />
                      </td>
                      <td className="py-2 px-2">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={inv.cost}
                          onChange={(e) => setInvestment(i, { cost: parseFloat(e.target.value) || 0 })}
                          style={{ width: 90 }}
                        />
                      </td>
                      <td className="py-2 px-2 num text-app-muted">
                        {inv.last != null ? fmtNoSign(inv.last) : '—'}
                      </td>
                      <td className="py-2 px-2 num">{fmt(value)}</td>
                      <td className="py-2 px-2 num" style={{ color: gc }}>
                        {fmt(gain)}{' '}
                        <span className="text-[11px] opacity-70">
                          ({gainP >= 0 ? '+' : ''}{gainP.toFixed(2)}%)
                        </span>
                      </td>
                      <td className="py-2 px-2">
                        <button
                          onClick={() => deleteInvestment(i)}
                          className="text-app-muted hover:text-app-red transition-colors text-base leading-none bg-transparent border-none cursor-pointer px-1"
                          title="Remove position"
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Two charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Allocation donut */}
        <Card>
          <Eyebrow className="mb-3">Allocation</Eyebrow>
          {pieData.length === 0 ? (
            <Empty title="No positions with shares > 0" />
          ) : (
            <>
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius="62%"
                    outerRadius="80%"
                    dataKey="value"
                    nameKey="name"
                    paddingAngle={2}
                  >
                    {pieData.map((_, idx) => (
                      <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={darkTooltipStyle}
                    formatter={(v: number) => ['$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })]}
                  />
                  <Legend
                    iconType="circle"
                    iconSize={8}
                    wrapperStyle={{ fontSize: 11, color: CHART_TICK_COLOR }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </>
          )}
        </Card>

        {/* Value over time */}
        <Card>
          <div className="flex items-center justify-between mb-3">
            <Eyebrow>Value over time</Eyebrow>
            <Button variant="ghost" size="sm" onClick={handleSnapshot}>
              + Snapshot now
            </Button>
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={snapData}>
              <XAxis
                dataKey="date"
                tick={{ fontSize: 10, fill: CHART_TICK_COLOR }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(d: string) => d.slice(5)}
              />
              <YAxis
                tick={{ fontSize: 10, fill: CHART_TICK_COLOR }}
                axisLine={false}
                tickLine={false}
                width={58}
                tickFormatter={(v: number) =>
                  v >= 1000 ? '$' + (v / 1000).toFixed(1) + 'k' : '$' + v
                }
              />
              <Tooltip
                contentStyle={darkTooltipStyle}
                formatter={(v: number) => ['$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), 'Portfolio']}
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke="#5b9dff"
                strokeWidth={2}
                dot={{ r: 3, fill: '#5b9dff' }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </Card>
      </div>
    </div>
  )
}
