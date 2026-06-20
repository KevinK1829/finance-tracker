import React, { useState, useMemo } from 'react'
import { useStore } from '../store/useStore'
import {
  fmt, monthKey, monthLabel, todayISO, monthlyBurn, confirmedIncomeForMonth,
  pendingTotal, last3Months, last6Months, expensesForMonth,
} from '../lib/utils'
import { unsubAccruedInterest, unsubDailyAccrual } from '../lib/loans'
import { paycheckDates, netPerCheck, projectedIncomeRemaining } from '../lib/paychecks'
import { computeHealthScore, scoreTier } from '../lib/healthScore'
import { StatCard } from '../components/ui/StatCard'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { Alert } from '../components/ui/Alert'
import { ProgressBar } from '../components/ui/ProgressBar'
import { ModalActions } from '../components/ui/ModalActions'
import { FormField } from '../components/ui/FormField'
import { KV } from '../components/ui/KV'
import { PageHeader } from '../components/PageHeader'
import {
  darkTooltipStyle, formatYAxis, formatTooltipValue, CHART_GRID_COLOR, CHART_TICK_COLOR,
} from '../components/charts/ChartDefaults'
import { useModal } from '../contexts/ModalContext'
import { useToast } from '../contexts/ToastContext'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'

// ─── Quick Add Modal ──────────────────────────────────────────────────────────

function QuickAddModal() {
  const { closeModal } = useModal()
  const { toast } = useToast()
  const categories = useStore((s) => s.categories)
  const addTransaction = useStore((s) => s.addTransaction)
  const addConfirmedIncome = useStore((s) => s.addConfirmedIncome)
  const setSettings = useStore((s) => s.setSettings)
  const settings = useStore((s) => s.settings)

  const [date, setDate] = useState(todayISO())
  const [desc, setDesc] = useState('')
  const [amount, setAmount] = useState('')
  const [type, setType] = useState<'expense' | 'income'>('expense')
  const [category, setCategory] = useState('misc')

  function handleSave() {
    const amt = parseFloat(amount)
    if (!desc.trim() || isNaN(amt) || amt <= 0) return
    if (type === 'expense') {
      addTransaction({ date, desc: desc.trim(), amount: -amt, category, method: 'card', note: '' })
    } else {
      addConfirmedIncome({ date, amount: amt, source: desc.trim(), kind: 'onetime' })
      addTransaction({ date, desc: desc.trim(), amount: amt, category: 'income', method: 'card', note: '' })
      setSettings({ checking: settings.checking + amt })
    }
    toast(type === 'expense' ? 'Expense logged.' : 'Income logged + added to checking.')
    closeModal()
  }

  const expenseCats = categories.filter((c) => c.id !== 'income')

  return (
    <div>
      <h2 className="text-base font-semibold mb-4">Quick Add</h2>
      <FormField label="Date">
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </FormField>
      <FormField label="Description">
        <input type="text" placeholder="e.g. Chipotle" value={desc} onChange={(e) => setDesc(e.target.value)} />
      </FormField>
      <FormField label="Amount ($)">
        <input type="number" min="0" step="0.01" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} />
      </FormField>
      <FormField label="Type">
        <select value={type} onChange={(e) => setType(e.target.value as 'expense' | 'income')}>
          <option value="expense">Expense</option>
          <option value="income">Income</option>
        </select>
      </FormField>
      {type === 'expense' && (
        <FormField label="Category">
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            {expenseCats.map((c) => (
              <option key={c.id} value={c.id}>{c.icon} {c.name}</option>
            ))}
          </select>
        </FormField>
      )}
      <ModalActions onSave={handleSave} saveLabel="Add" />
    </div>
  )
}

// ─── Health Gauge SVG ─────────────────────────────────────────────────────────

function HealthGauge({ score, color }: { score: number; color: string }) {
  const r = 72, cx = 85, cy = 88
  const a = Math.PI * (1 - score / 100)
  const x = cx + r * Math.cos(a)
  const y = cy - r * Math.sin(a)
  const fillD = `M13 88 A72 72 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)}`
  const bgD = 'M13 88 A72 72 0 0 1 157 88'

  return (
    <svg viewBox="0 0 170 100" className="w-full max-w-[200px] mx-auto block">
      <path d={bgD} fill="none" stroke="#1f1f26" strokeWidth="12" strokeLinecap="round" />
      <path d={fillD} fill="none" stroke={color} strokeWidth="12" strokeLinecap="round" />
      <text x={cx} y={cy - 4} textAnchor="middle" fontSize="26" fontWeight="600" fill={color} fontFamily="ui-monospace, monospace">
        {score}
      </text>
      <text x={cx} y={cy + 14} textAnchor="middle" fontSize="10" fill="#8a8a96" fontFamily="inherit">
        / 100
      </text>
    </svg>
  )
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────

export function Dashboard() {
  const { openModal } = useModal()
  const settings = useStore((s) => s.settings)
  const income = useStore((s) => s.income)
  const rent = useStore((s) => s.rent)
  const loans = useStore((s) => s.loans)
  const loanPayments = useStore((s) => s.loanPayments)
  const transactions = useStore((s) => s.transactions)
  const confirmedIncome = useStore((s) => s.confirmedIncome)
  const pendingIncome = useStore((s) => s.pendingIncome)
  const plannedExpenses = useStore((s) => s.plannedExpenses)
  const wishlist = useStore((s) => s.wishlist)

  const today = useMemo(() => new Date(), [])
  const curMK = useMemo(() => monthKey(today), [today])
  const curLabel = useMemo(() => monthLabel(curMK), [curMK])

  // Core financials
  const burn = useMemo(() => monthlyBurn(transactions), [transactions])
  const pendingTot = useMemo(() => pendingTotal(pendingIncome), [pendingIncome])
  const realBalance = settings.checking - pendingTot
  const runway = burn > 0 ? settings.checking / burn : Infinity
  const runwayWeeks = (runway * 4.33).toFixed(1)

  // Income vs expenses chart data (6 months)
  const chartData = useMemo(() => {
    return last6Months().map((mk) => ({
      name: monthLabel(mk).split(' ')[0],
      income: confirmedIncomeForMonth(confirmedIncome, mk),
      expenses: expensesForMonth(transactions, mk),
    }))
  }, [confirmedIncome, transactions])

  // Current month sums
  const curIncome = useMemo(() => confirmedIncomeForMonth(confirmedIncome, curMK), [confirmedIncome, curMK])
  const curExpenses = useMemo(() => expensesForMonth(transactions, curMK), [transactions, curMK])
  const curNet = curIncome - curExpenses

  // Health score
  const accrued = useMemo(() => unsubAccruedInterest(loans, loanPayments), [loans, loanPayments])
  const healthScore = useMemo(() => computeHealthScore({
    monthlyIncome: curIncome,
    monthlyExpenses: curExpenses,
    emergencyFund: settings.emergencyFund,
    emergencyTarget: settings.emergencyTarget,
    currentAccruedInterest: accrued,
    outstandingInterestAtSnapshot: loans.unsub.outstandingInterest || 1,
  }), [curIncome, curExpenses, settings.emergencyFund, settings.emergencyTarget, accrued, loans.unsub.outstandingInterest])

  const tier = useMemo(() => scoreTier(healthScore.total), [healthScore.total])

  // 3-month avg confirmed income
  const avgTakeHome = useMemo(() => {
    const months = last3Months()
    const vals = months.map((mk) => confirmedIncomeForMonth(confirmedIncome, mk)).filter((v) => v > 0)
    if (vals.length > 0) return vals.reduce((a, b) => a + b, 0) / vals.length
    return netPerCheck(income) * 2.166
  }, [confirmedIncome, income])

  // Alerts
  const alerts = useMemo(() => {
    const items: Array<{ type: 'red' | 'amber' | 'teal'; icon: string; title: string; desc: string }> = []
    const npc = netPerCheck(income)

    // Aug 2026 paycheck vs outflows
    const allDates = paycheckDates(income)
    const augChecks = allDates.filter((d) => d.getFullYear() === 2026 && d.getMonth() === 7)
    const augIncome = augChecks.length * npc
    const nonRentBurn = Math.max(0, burn - rent.current)
    const augExpenses = rent.newAmt + rent.utilities + nonRentBurn
    const augNet = augIncome - augExpenses
    if (augChecks.length > 0) {
      items.push({
        type: augNet < 0 ? 'red' : 'amber',
        icon: augNet < 0 ? '⚠️' : '📅',
        title: `August 2026: ${augChecks.length} paycheck${augChecks.length !== 1 ? 's' : ''} (${fmt(augIncome)}) vs ${fmt(augExpenses)} outflows`,
        desc: augNet < 0
          ? `Shortfall of ${fmt(Math.abs(augNet))} — plan ahead or reduce discretionary spend.`
          : `Buffer of ${fmt(augNet)} after new rent + utilities + ~${fmt(nonRentBurn)} other expenses.`,
      })
    }

    // Sep 2026 — income cliff check
    const sepChecks = allDates.filter((d) => d.getFullYear() === 2026 && d.getMonth() === 8)
    if (sepChecks.length === 0) {
      items.push({
        type: 'red',
        icon: '🚨',
        title: 'September 2026: No paychecks expected',
        desc: 'Income cliff — internship ends before Sep. Budget from savings or new income source.',
      })
    }

    // Unsubsidized interest
    const dailyRate = unsubDailyAccrual(loans)
    if (accrued > 0 && loans.unsub.status !== 'paused') {
      items.push({
        type: 'amber',
        icon: '📈',
        title: `Unsubsidized loan: ${fmt(accrued)} outstanding interest`,
        desc: `Accruing ${fmt(dailyRate)}/day at ${loans.unsub.rate}% APR. Pay interest before capitalization.`,
      })
    }

    // Emergency fund
    if (settings.emergencyFund < settings.emergencyTarget) {
      const gap = settings.emergencyTarget - settings.emergencyFund
      items.push({
        type: 'teal',
        icon: '🛡️',
        title: `Emergency fund ${fmt(settings.emergencyFund)} / ${fmt(settings.emergencyTarget)}`,
        desc: `${fmt(gap)} away from target. Aim to top this up before discretionary spending.`,
      })
    }

    // Planned expenses within 30 days
    const in30 = today.getTime() + 30 * 86400000
    plannedExpenses.forEach((pe) => {
      const dt = new Date(pe.date + 'T00:00:00')
      if (dt.getTime() >= today.getTime() && dt.getTime() <= in30) {
        items.push({
          type: 'amber',
          icon: '📋',
          title: `Planned: ${pe.name} — ${fmt(pe.amount)}`,
          desc: `Due ${pe.date}${pe.note ? ' · ' + pe.note : ''}`,
        })
      }
    })

    // Wishlist affordability signals
    wishlist.forEach((w) => {
      const isGreen = w.amount < avgTakeHome * 0.10 && settings.emergencyFund > 500
      const isAmber = !isGreen && w.amount >= avgTakeHome * 0.10 && w.amount <= avgTakeHome * 0.25
      const isRed = w.amount > avgTakeHome * 0.25 || settings.emergencyFund < 500
      if (isGreen) {
        items.push({
          type: 'teal',
          icon: '✅',
          title: `${w.name} looks affordable — ${fmt(w.amount)}`,
          desc: `Less than 10% of your avg monthly income (${fmt(avgTakeHome)}). Emergency fund is healthy.`,
        })
      } else if (isAmber) {
        items.push({
          type: 'amber',
          icon: '🤔',
          title: `${w.name} is a stretch — ${fmt(w.amount)}`,
          desc: `10–25% of avg monthly income. Plan before purchasing.`,
        })
      } else if (isRed) {
        items.push({
          type: 'red' as const,
          icon: '⛔',
          title: `${w.name} not recommended right now — ${fmt(w.amount)}`,
          desc: w.amount > avgTakeHome * 0.25
            ? `Over 25% of avg monthly income. Wait until finances are stronger.`
            : `Emergency fund is below $500. Build a cushion first.`,
        })
      }
    })

    return items
  }, [income, burn, rent, loans, loanPayments, accrued, settings, plannedExpenses, wishlist, today, avgTakeHome])

  // Stat card colors
  const runwayColor = runway < 2 ? '#ff4d4d' : runway < 4 ? '#f5a623' : '#e8e8ec'
  const runwayValue = isFinite(runway) ? runway.toFixed(1) + ' mo' : '∞'
  const runwaySub = isFinite(runway)
    ? runway >= 4 ? `${runwayWeeks} weeks`
    : runway >= 2 ? `${runwayWeeks} weeks — watch spending`
    : `${runwayWeeks} weeks — critical`
    : 'More than enough'

  return (
    <div>
      <PageHeader
        eyebrow={`Overview · ${curLabel}`}
        title="Dashboard"
        actions={
          <Button variant="primary" onClick={() => openModal(<QuickAddModal />)}>
            + Quick Add
          </Button>
        }
      />

      {/* 4 Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        <StatCard
          label="Checking"
          value={fmt(settings.checking)}
          sub={`Real (incl. pending): ${fmt(realBalance)}`}
        />
        <StatCard
          label="Monthly Burn"
          value={fmt(burn)}
          sub="3-mo avg expenses"
        />
        <StatCard
          label="Runway"
          value={<span style={{ color: runwayColor }}>{runwayValue}</span>}
          sub={runwaySub}
        />
        <StatCard
          label="Pending Income"
          value={<span style={{ color: '#f5a623' }}>{fmt(pendingTot)}</span>}
          sub="Tips not yet deposited"
        />
      </div>

      {/* Health + Income chart row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">

        {/* Financial Health Score */}
        <Card>
          <div className="text-[11px] uppercase tracking-wider text-app-muted mb-3">Financial Health Score</div>
          <HealthGauge score={healthScore.total} color={tier.color} />
          <div className="text-center mb-4">
            <Badge color={tier.cls as 'teal' | 'amber' | 'red' | 'green' | 'muted'}>{tier.label}</Badge>
          </div>

          {/* Breakdown bars */}
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-app-muted">Savings Rate</span>
                <span className="num">{healthScore.savingsComponent}/100</span>
              </div>
              <ProgressBar value={healthScore.savingsComponent} color="#00d4aa" />
              <div className="text-[10.5px] text-app-faint mt-0.5">45% weight · target: save 15%+ of income</div>
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-app-muted">Emergency Fund</span>
                <span className="num">{healthScore.efComponent}/100</span>
              </div>
              <ProgressBar value={healthScore.efComponent} color="#5b9dff" />
              <div className="text-[10.5px] text-app-faint mt-0.5">35% weight · {fmt(settings.emergencyFund)} / {fmt(settings.emergencyTarget)} target</div>
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-app-muted">Debt Awareness</span>
                <span className="num">{healthScore.debtComponent}/100</span>
              </div>
              <ProgressBar value={healthScore.debtComponent} color="#a78bfa" />
              <div className="text-[10.5px] text-app-faint mt-0.5">20% weight · based on interest accrual vs snapshot</div>
            </div>
          </div>
        </Card>

        {/* Income vs Expenses chart */}
        <Card>
          <div className="text-[11px] uppercase tracking-wider text-app-muted mb-3">Income vs Expenses</div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chartData} barGap={3} barCategoryGap="25%">
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: CHART_TICK_COLOR }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tickFormatter={formatYAxis}
                tick={{ fontSize: 11, fill: CHART_TICK_COLOR }}
                axisLine={false}
                tickLine={false}
                width={52}
              />
              <Tooltip
                contentStyle={darkTooltipStyle}
                formatter={(value: number) => [formatTooltipValue(value)]}
                cursor={{ fill: '#1f1f26' }}
              />
              <Legend
                iconType="square"
                iconSize={8}
                wrapperStyle={{ fontSize: 11, color: CHART_TICK_COLOR }}
              />
              <Bar dataKey="income" name="Income" fill="#00d4aa" radius={[3, 3, 0, 0]} />
              <Bar dataKey="expenses" name="Expenses" fill="#ff4d4d" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
          <div className="border-t border-app-border mt-2 pt-2">
            <KV
              k={`${curLabel} net`}
              v={<span style={{ color: curNet >= 0 ? '#00d4aa' : '#ff4d4d' }}>{fmt(curNet)}</span>}
              last
            />
          </div>
        </Card>
      </div>

      {/* Alerts panel */}
      <Card>
        <div className="text-[11px] uppercase tracking-wider text-app-muted mb-3">Alerts & Signals</div>
        {alerts.length === 0 ? (
          <p className="text-sm text-app-muted py-2">Nothing flagged. You're clear for now.</p>
        ) : (
          alerts.map((a, i) => (
            <Alert key={i} type={a.type} icon={a.icon} title={a.title} desc={a.desc} />
          ))
        )}
      </Card>
    </div>
  )
}
