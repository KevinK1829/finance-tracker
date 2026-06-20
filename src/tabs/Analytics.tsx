import React, { useState, useMemo } from 'react'
import { useStore } from '../store/useStore'
import {
  fmt, monthLabel, monthKey, last6Months, expensesForMonth,
  confirmedIncomeForMonth, spendByCategory, investTotal,
} from '../lib/utils'
import { loanBalance } from '../lib/loans'
import { Card } from '../components/ui/Card'
import { Eyebrow } from '../components/ui/Eyebrow'
import { PageHeader } from '../components/PageHeader'
import {
  darkTooltipStyle, formatYAxis, formatTooltipValue, CHART_TICK_COLOR, CHART_GRID_COLOR,
} from '../components/charts/ChartDefaults'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend,
  LineChart, Line, PieChart, Pie, Cell, ComposedChart, ReferenceLine, CartesianGrid,
} from 'recharts'

const PIE_COLORS = ['#00d4aa', '#5b9dff', '#a78bfa', '#f5a623', '#3ddc84', '#ff4d4d']

// ─── Analytics Tab ────────────────────────────────────────────────────────────

export function Analytics() {
  const transactions = useStore((s) => s.transactions)
  const confirmedIncome = useStore((s) => s.confirmedIncome)
  const categories = useStore((s) => s.categories)
  const investments = useStore((s) => s.investments)
  const loans = useStore((s) => s.loans)
  const loanPayments = useStore((s) => s.loanPayments)
  const settings = useStore((s) => s.settings)

  const months = useMemo(() => last6Months(), [])
  const curMK = useMemo(() => monthKey(new Date()), [])
  const [donutMonth, setDonutMonth] = useState(curMK)

  // Unique expense categories from last 6 months
  const expenseCats = useMemo(() => {
    const ids = new Set<string>()
    months.forEach((mk) => {
      transactions
        .filter((t) => monthKey(t.date) === mk && t.amount < 0 && t.category !== 'income')
        .forEach((t) => ids.add(t.category))
    })
    return [...ids].map((id) => categories.find((c) => c.id === id) ?? { id, name: id, icon: '', color: '#8a8a96' })
  }, [months, transactions, categories])

  // ── Chart 1: Stacked spending by category ─────────────────────────────────
  const stackedData = useMemo(() =>
    months.map((mk) => {
      const spend = spendByCategory(transactions, mk)
      const row: Record<string, number | string> = { name: monthLabel(mk).split(' ')[0] }
      expenseCats.forEach((cat) => {
        row[cat.id] = spend[cat.id] ?? 0
      })
      return row
    }),
    [months, transactions, expenseCats]
  )

  // ── Chart 2: Income vs expenses + net ─────────────────────────────────────
  const incomeExpenseData = useMemo(() =>
    months.map((mk) => {
      const inc = confirmedIncomeForMonth(confirmedIncome, mk)
      const exp = expensesForMonth(transactions, mk)
      return {
        name: monthLabel(mk).split(' ')[0],
        income: inc,
        expenses: exp,
        net: inc - exp,
      }
    }),
    [months, confirmedIncome, transactions]
  )

  // ── Chart 3: Savings rate ─────────────────────────────────────────────────
  const savingsRateData = useMemo(() =>
    months.map((mk) => {
      const inc = confirmedIncomeForMonth(confirmedIncome, mk)
      const exp = expensesForMonth(transactions, mk)
      const rate = inc > 0 ? ((inc - exp) / inc) * 100 : 0
      return {
        name: monthLabel(mk).split(' ')[0],
        rate: parseFloat(rate.toFixed(1)),
        color: rate >= 15 ? '#00d4aa' : rate >= 0 ? '#f5a623' : '#ff4d4d',
      }
    }),
    [months, confirmedIncome, transactions]
  )

  // ── Chart 4: Net worth over time ──────────────────────────────────────────
  const subBal = useMemo(() => loanBalance('sub', loans, loanPayments), [loans, loanPayments])
  const unsubBal = useMemo(() => loanBalance('unsub', loans, loanPayments), [loans, loanPayments])
  const investValue = useMemo(() => investTotal(investments), [investments])

  const netWorthData = useMemo(() =>
    months.map((mk, i) => {
      // We only have current state values; approximate by using same figures flat.
      // A real historical tracking would need snapshots per month.
      const netWorth = settings.checking + investValue - subBal - unsubBal
      return { name: monthLabel(mk).split(' ')[0], netWorth }
    }),
    [months, settings.checking, investValue, subBal, unsubBal]
  )

  // ── Chart 5: Category donut for selected month ────────────────────────────
  const donutData = useMemo(() => {
    const spend = spendByCategory(transactions, donutMonth)
    return Object.entries(spend).map(([catId, value]) => {
      const cat = categories.find((c) => c.id === catId)
      return {
        name: cat ? `${cat.icon} ${cat.name}` : catId,
        value,
        color: cat?.color ?? '#8a8a96',
      }
    })
  }, [transactions, donutMonth, categories])

  // ── Chart 6: Debt payoff scenarios ───────────────────────────────────────
  const debtScenarios = useMemo(() => {
    const rate = loans.unsub.rate / 100 / 12
    const startBal = unsubBal
    const scenarios = [
      { label: 'Min (interest only)', extra: 0, color: '#ff4d4d' },
      { label: '+$50/mo', extra: 50, color: '#f5a623' },
      { label: '+$100/mo', extra: 100, color: '#00d4aa' },
    ]
    const data: Array<Record<string, number | string>> = []
    for (let i = 0; i <= 24; i++) {
      const row: Record<string, number | string> = { month: `M${i}` }
      scenarios.forEach(({ label, extra }) => {
        if (i === 0) {
          row[label] = parseFloat(startBal.toFixed(2))
          return
        }
        const prev = row[label] as number | undefined
        // We need to carry forward from previous row
        const prevBal = (data[i - 1]?.[label] as number) ?? startBal
        let nextBal: number
        if (extra === 0) {
          // Interest only: balance stays flat (paying exactly monthly interest)
          nextBal = prevBal
        } else {
          nextBal = prevBal * (1 + rate) - extra
          if (nextBal < 0) nextBal = 0
        }
        row[label] = parseFloat(nextBal.toFixed(2))
      })
      data.push(row)
    }
    return { data, scenarios }
  }, [loans.unsub.rate, unsubBal])

  return (
    <div>
      <PageHeader eyebrow="Trends & insights" title="Analytics" />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        {/* Chart 1: Stacked spending by category */}
        <Card>
          <Eyebrow className="mb-3">Spending by category (6 mo)</Eyebrow>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={stackedData} barCategoryGap="25%">
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: CHART_TICK_COLOR }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tickFormatter={formatYAxis}
                tick={{ fontSize: 10, fill: CHART_TICK_COLOR }}
                axisLine={false}
                tickLine={false}
                width={52}
              />
              <Tooltip
                contentStyle={darkTooltipStyle}
                formatter={(value: number) => [formatTooltipValue(value)]}
                cursor={{ fill: CHART_GRID_COLOR }}
              />
              <Legend
                iconType="square"
                iconSize={8}
                wrapperStyle={{ fontSize: 10, color: CHART_TICK_COLOR }}
              />
              {expenseCats.map((cat) => (
                <Bar
                  key={cat.id}
                  dataKey={cat.id}
                  name={`${cat.icon} ${cat.name}`}
                  stackId="a"
                  fill={cat.color}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </Card>

        {/* Chart 2: Income vs expenses + net */}
        <Card>
          <Eyebrow className="mb-3">Income vs expenses + net (6 mo)</Eyebrow>
          <ResponsiveContainer width="100%" height={280}>
            <ComposedChart data={incomeExpenseData} barCategoryGap="20%">
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: CHART_TICK_COLOR }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tickFormatter={formatYAxis}
                tick={{ fontSize: 10, fill: CHART_TICK_COLOR }}
                axisLine={false}
                tickLine={false}
                width={52}
              />
              <Tooltip
                contentStyle={darkTooltipStyle}
                formatter={(value: number, name: string) => [formatTooltipValue(value), name]}
                cursor={{ fill: CHART_GRID_COLOR }}
              />
              <Legend
                iconType="square"
                iconSize={8}
                wrapperStyle={{ fontSize: 10, color: CHART_TICK_COLOR }}
              />
              <Bar dataKey="income" name="Income" fill="#00d4aa" radius={[3, 3, 0, 0]} />
              <Bar dataKey="expenses" name="Expenses" fill="#ff4d4d" radius={[3, 3, 0, 0]} />
              <Line
                type="monotone"
                dataKey="net"
                name="Net"
                stroke="#f5a623"
                strokeWidth={2}
                dot={{ r: 3, fill: '#f5a623' }}
                activeDot={{ r: 5 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </Card>

        {/* Chart 3: Savings rate */}
        <Card>
          <Eyebrow className="mb-3">Savings rate % (6 mo)</Eyebrow>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={savingsRateData} barCategoryGap="28%">
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: CHART_TICK_COLOR }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 10, fill: CHART_TICK_COLOR }}
                axisLine={false}
                tickLine={false}
                width={40}
                tickFormatter={(v: number) => `${v}%`}
              />
              <Tooltip
                contentStyle={darkTooltipStyle}
                formatter={(v: number) => [`${v.toFixed(1)}%`, 'Savings rate']}
                cursor={{ fill: CHART_GRID_COLOR }}
              />
              <ReferenceLine y={15} stroke="#5b9dff" strokeDasharray="4 3" label={{ value: '15%', fill: '#5b9dff', fontSize: 10 }} />
              <Bar dataKey="rate" name="Savings rate" radius={[3, 3, 0, 0]}>
                {savingsRateData.map((entry, i) => (
                  <Cell key={i} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>

        {/* Chart 4: Net worth over time */}
        <Card>
          <Eyebrow className="mb-3">Net worth estimate (6 mo snapshot)</Eyebrow>
          <div className="text-[10.5px] text-app-faint mb-2">
            checking + investments − loans · uses current balances for all months
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={netWorthData}>
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: CHART_TICK_COLOR }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tickFormatter={formatYAxis}
                tick={{ fontSize: 10, fill: CHART_TICK_COLOR }}
                axisLine={false}
                tickLine={false}
                width={58}
              />
              <Tooltip
                contentStyle={darkTooltipStyle}
                formatter={(v: number) => [fmt(v), 'Net worth']}
              />
              <Line
                type="monotone"
                dataKey="netWorth"
                name="Net worth"
                stroke="#5b9dff"
                strokeWidth={2}
                dot={{ r: 3, fill: '#5b9dff' }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </Card>

        {/* Chart 5: Category donut for selectable month */}
        <Card>
          <div className="flex items-center justify-between mb-3">
            <Eyebrow>Spending by category</Eyebrow>
            <select
              value={donutMonth}
              onChange={(e) => setDonutMonth(e.target.value)}
              style={{ width: 130, fontSize: 12 }}
            >
              {months.map((mk) => (
                <option key={mk} value={mk}>{monthLabel(mk)}</option>
              ))}
            </select>
          </div>
          {donutData.length === 0 ? (
            <div className="py-10 text-center text-app-muted text-sm">No expense data for this month.</div>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={donutData}
                  cx="50%"
                  cy="50%"
                  innerRadius="60%"
                  outerRadius="78%"
                  dataKey="value"
                  nameKey="name"
                  paddingAngle={2}
                >
                  {donutData.map((entry, i) => (
                    <Cell key={i} fill={entry.color || PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={darkTooltipStyle}
                  formatter={(v: number) => [formatTooltipValue(v)]}
                />
                <Legend
                  iconType="circle"
                  iconSize={8}
                  wrapperStyle={{ fontSize: 10, color: CHART_TICK_COLOR }}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Card>

        {/* Chart 6: Debt payoff scenarios */}
        <Card>
          <Eyebrow className="mb-1">Unsubsidized loan payoff scenarios</Eyebrow>
          <div className="text-[10.5px] text-app-faint mb-3">
            Starting balance {fmt(unsubBal)} · {loans.unsub.rate}% APR · 24-month projection
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={debtScenarios.data}>
              <XAxis
                dataKey="month"
                tick={{ fontSize: 10, fill: CHART_TICK_COLOR }}
                axisLine={false}
                tickLine={false}
                interval={3}
              />
              <YAxis
                tickFormatter={formatYAxis}
                tick={{ fontSize: 10, fill: CHART_TICK_COLOR }}
                axisLine={false}
                tickLine={false}
                width={58}
              />
              <Tooltip
                contentStyle={darkTooltipStyle}
                formatter={(v: number, name: string) => [fmt(v), name]}
              />
              <Legend
                iconType="circle"
                iconSize={8}
                wrapperStyle={{ fontSize: 10, color: CHART_TICK_COLOR }}
              />
              {debtScenarios.scenarios.map(({ label, color }) => (
                <Line
                  key={label}
                  type="monotone"
                  dataKey={label}
                  stroke={color}
                  strokeWidth={1.5}
                  dot={false}
                  activeDot={{ r: 4 }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </Card>
      </div>
    </div>
  )
}
