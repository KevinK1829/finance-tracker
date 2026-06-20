import React, { useState, useMemo } from 'react'
import { useStore } from '../store/useStore'
import {
  fmt, monthKey, monthLabel, todayISO, confirmedIncomeForMonth, last6Months,
} from '../lib/utils'
import { paycheckDates, netPerCheck, projectedIncomeRemaining } from '../lib/paychecks'
import { StatCard } from '../components/ui/StatCard'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { FormField } from '../components/ui/FormField'
import { ModalActions } from '../components/ui/ModalActions'
import { Note } from '../components/ui/Note'
import { KV } from '../components/ui/KV'
import { Empty } from '../components/ui/Empty'
import { PageHeader } from '../components/PageHeader'
import {
  darkTooltipStyle, formatYAxis, formatTooltipValue, CHART_GRID_COLOR, CHART_TICK_COLOR,
} from '../components/charts/ChartDefaults'
import { useModal } from '../contexts/ModalContext'
import { useToast } from '../contexts/ToastContext'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import type { ConfirmedIncome } from '../types'

// Kind colors
const KIND_COLORS: Record<string, string> = {
  paycheck: '#00d4aa',
  tips:     '#f5a623',
  onetime:  '#5b9dff',
  gift:     '#a78bfa',
  other:    '#8a8a96',
}

const KIND_LABELS: Record<string, string> = {
  paycheck: 'Paycheck',
  tips:     'Tips',
  onetime:  'One-time',
  gift:     'Gift',
  other:    'Other',
}

// ─── Log Tips Modal ───────────────────────────────────────────────────────────

function LogTipsModal() {
  const { closeModal } = useModal()
  const { toast } = useToast()
  const addPendingIncome = useStore((s) => s.addPendingIncome)

  const [date, setDate] = useState(todayISO())
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')

  function handleSave() {
    const amt = parseFloat(amount)
    if (isNaN(amt) || amt <= 0) return
    addPendingIncome({ date, amount: amt, note: note.trim() })
    toast('Tips logged as pending.')
    closeModal()
  }

  return (
    <div>
      <h2 className="text-base font-semibold mb-4">Log Tips</h2>
      <FormField label="Date">
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </FormField>
      <FormField label="Amount ($)">
        <input
          type="number"
          min="0"
          step="0.01"
          placeholder="0.00"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
      </FormField>
      <FormField label="Shift / Note">
        <input
          type="text"
          placeholder="e.g. Friday night shift"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </FormField>
      <ModalActions onSave={handleSave} saveLabel="Log Tips" />
    </div>
  )
}

// ─── Add Income Modal ─────────────────────────────────────────────────────────

function AddIncomeModal() {
  const { closeModal } = useModal()
  const { toast } = useToast()
  const addConfirmedIncome = useStore((s) => s.addConfirmedIncome)
  const setSettings = useStore((s) => s.setSettings)
  const settings = useStore((s) => s.settings)

  const [kind, setKind] = useState<'paycheck' | 'onetime' | 'gift'>('paycheck')
  const [date, setDate] = useState(todayISO())
  const [amount, setAmount] = useState('')
  const [source, setSource] = useState('')
  const [addToChecking, setAddToChecking] = useState(false)

  function handleSave() {
    const amt = parseFloat(amount)
    if (isNaN(amt) || amt <= 0) return
    addConfirmedIncome({
      date,
      amount: amt,
      source: source.trim() || KIND_LABELS[kind],
      kind,
    })
    if (addToChecking) {
      setSettings({ checking: settings.checking + amt })
    }
    toast(`Income logged${addToChecking ? ' + added to checking' : ''}.`)
    closeModal()
  }

  return (
    <div>
      <h2 className="text-base font-semibold mb-4">Add Income</h2>
      <FormField label="Type">
        <select value={kind} onChange={(e) => setKind(e.target.value as 'paycheck' | 'onetime' | 'gift')}>
          <option value="paycheck">Paycheck</option>
          <option value="onetime">One-time</option>
          <option value="gift">Gift</option>
        </select>
      </FormField>
      <FormField label="Date">
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </FormField>
      <FormField label="Amount ($)">
        <input
          type="number"
          min="0"
          step="0.01"
          placeholder="0.00"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
      </FormField>
      <FormField label="Source / Label">
        <input
          type="text"
          placeholder={`e.g. ${KIND_LABELS[kind]}`}
          value={source}
          onChange={(e) => setSource(e.target.value)}
        />
      </FormField>
      <label className="flex items-center gap-2 text-xs text-app-muted mb-4 cursor-pointer">
        <input
          type="checkbox"
          checked={addToChecking}
          onChange={(e) => setAddToChecking(e.target.checked)}
        />
        Add amount to checking balance
      </label>
      <ModalActions onSave={handleSave} saveLabel="Add Income" />
    </div>
  )
}

// ─── Main Income Tab ──────────────────────────────────────────────────────────

export function Income() {
  const { openModal } = useModal()
  const { toast } = useToast()

  const income = useStore((s) => s.income)
  const settings = useStore((s) => s.settings)
  const confirmedIncome = useStore((s) => s.confirmedIncome)
  const pendingIncome = useStore((s) => s.pendingIncome)
  const setIncome = useStore((s) => s.setIncome)
  const depositPending = useStore((s) => s.depositPending)
  const deletePendingIncome = useStore((s) => s.deletePendingIncome)
  const deleteConfirmedIncome = useStore((s) => s.deleteConfirmedIncome)

  const today = useMemo(() => new Date(), [])
  const curMK = useMemo(() => monthKey(today), [today])

  // Paycheck calcs
  const npc = useMemo(() => netPerCheck(income), [income])
  const allDates = useMemo(() => paycheckDates(income), [income])
  const remaining = useMemo(() => projectedIncomeRemaining(income), [income])
  const futureChecks = useMemo(() => allDates.filter((d) => d >= today), [allDates, today])
  const gross = income.hourlyRate * income.hoursPerWeek * 2

  // Stat card values
  const confirmedThisMonth = useMemo(() => confirmedIncomeForMonth(confirmedIncome, curMK), [confirmedIncome, curMK])
  const pendingTotal = useMemo(() => pendingIncome.filter((p) => !p.deposited).reduce((s, p) => s + p.amount, 0), [pendingIncome])

  const ytdIncome = useMemo(() => {
    const yr = today.getFullYear()
    return confirmedIncome
      .filter((i) => new Date(i.date + 'T00:00:00').getFullYear() === yr)
      .reduce((s, i) => s + i.amount, 0)
  }, [confirmedIncome, today])

  // Undeposited pending
  const undeposited = useMemo(() => pendingIncome.filter((p) => !p.deposited).sort((a, b) => b.date.localeCompare(a.date)), [pendingIncome])

  // Recent confirmed (last 12, newest first)
  const recentConfirmed = useMemo(() =>
    [...confirmedIncome]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 12),
    [confirmedIncome]
  )

  // Chart data — 6 months, stacked by kind
  const chartMonths = useMemo(() => last6Months(), [])
  const chartData = useMemo(() => {
    return chartMonths.map((mk) => {
      const row: Record<string, number | string> = { name: monthLabel(mk).split(' ')[0] }
      const monthEntries = confirmedIncome.filter((i) => monthKey(i.date) === mk)
      Object.keys(KIND_COLORS).forEach((k) => {
        row[k] = monthEntries.filter((i) => i.kind === k).reduce((s, i) => s + i.amount, 0)
      })
      return row
    })
  }, [chartMonths, confirmedIncome])

  return (
    <div>
      <PageHeader
        title="Income"
        actions={
          <>
            <Button variant="default" onClick={() => openModal(<LogTipsModal />)}>
              + Log Tips
            </Button>
            <Button variant="primary" onClick={() => openModal(<AddIncomeModal />)}>
              + Add Income
            </Button>
          </>
        }
      />

      {/* 4 Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        <StatCard
          label="Confirmed This Month"
          value={<span style={{ color: '#00d4aa' }}>{fmt(confirmedThisMonth)}</span>}
          sub={monthLabel(curMK)}
        />
        <StatCard
          label="Pending Tips"
          value={<span style={{ color: '#f5a623' }}>{fmt(pendingTotal)}</span>}
          sub="Not yet deposited"
        />
        <StatCard
          label="YTD Income"
          value={fmt(ytdIncome)}
          sub={`${today.getFullYear()} year-to-date`}
        />
        <StatCard
          label="Projected Remaining"
          value={fmt(remaining)}
          sub={income.lastPaycheckDate ? `Through ${income.lastPaycheckDate}` : 'Set last paycheck date'}
        />
      </div>

      {/* Pay lag note */}
      {income.lastPaycheckDate && (
        <Note type="amber" className="mb-5">
          <strong>Pay lag:</strong> Your final biweekly check lands on{' '}
          <strong>{income.lastPaycheckDate}</strong> even though work ends ~July 31.{' '}
          August still receives <strong>{allDates.filter((d) => d.getFullYear() === 2026 && d.getMonth() === 7).length} paycheck(s)</strong> ({fmt(allDates.filter((d) => d.getFullYear() === 2026 && d.getMonth() === 7).length * npc)}).
        </Note>
      )}

      {/* Paycheck setup + Monthly chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">

        {/* Paycheck setup */}
        <Card>
          <div className="text-[11px] uppercase tracking-wider text-app-muted mb-3">Paycheck Setup</div>
          <FormField label="Hourly Rate ($)">
            <input
              type="number"
              min="0"
              step="0.01"
              value={income.hourlyRate || ''}
              onChange={(e) => setIncome({ hourlyRate: parseFloat(e.target.value) || 0 })}
            />
          </FormField>
          <FormField label="Hours / Week">
            <input
              type="number"
              min="0"
              step="0.5"
              value={income.hoursPerWeek || ''}
              onChange={(e) => setIncome({ hoursPerWeek: parseFloat(e.target.value) || 0 })}
            />
          </FormField>
          <FormField label="Actual Net / Check (override, optional)">
            <input
              type="number"
              min="0"
              step="0.01"
              placeholder="Leave blank to estimate"
              value={income.netPerCheck ?? ''}
              onChange={(e) => {
                const v = e.target.value.trim()
                setIncome({ netPerCheck: v ? parseFloat(v) : null })
              }}
            />
          </FormField>
          <FormField label="Last Paycheck Date">
            <input
              type="date"
              value={income.lastPaycheckDate || ''}
              onChange={(e) => setIncome({ lastPaycheckDate: e.target.value })}
            />
          </FormField>

          <div className="mt-3 border-t border-app-border pt-3">
            <KV k="Gross / check" v={fmt(gross)} />
            <KV k="Net / check (used)" v={<span style={{ color: '#00d4aa' }}>{fmt(npc)}</span>} />
            <KV k="Remaining checks" v={futureChecks.length} />
            <KV k="Projected remaining" v={fmt(remaining)} last />
          </div>

          {income.netPerCheck == null && (
            <p className="text-[11px] text-app-faint mt-2">
              No override set — using 82% gross estimate ({fmt(gross)} × 0.82 = {fmt(npc)}).
            </p>
          )}
        </Card>

        {/* Monthly income by type stacked chart */}
        <Card>
          <div className="text-[11px] uppercase tracking-wider text-app-muted mb-3">Monthly Income by Type</div>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={chartData} barCategoryGap="25%">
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
                formatter={(value: number, name: string) => [formatTooltipValue(value), KIND_LABELS[name] ?? name]}
                cursor={{ fill: '#1f1f26' }}
              />
              <Legend
                iconType="square"
                iconSize={8}
                wrapperStyle={{ fontSize: 11, color: CHART_TICK_COLOR }}
                formatter={(value) => KIND_LABELS[value] ?? value}
              />
              {Object.entries(KIND_COLORS).map(([kind, color]) => (
                <Bar
                  key={kind}
                  dataKey={kind}
                  name={kind}
                  fill={color}
                  stackId="a"
                  radius={kind === 'other' ? [3, 3, 0, 0] : [0, 0, 0, 0]}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* Pending tips ledger + Confirmed income */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        {/* Pending tips ledger */}
        <Card>
          <div className="text-[11px] uppercase tracking-wider text-app-muted mb-3">Pending Tips Ledger</div>
          {undeposited.length === 0 ? (
            <Empty title="No pending tips" sub="Log tips from your shifts using + Log Tips." />
          ) : (
            <div className="space-y-1">
              {undeposited.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center gap-2 py-2 border-b border-app-border last:border-b-0"
                >
                  <div className="flex-1 min-w-0">
                    <div className="text-xs text-app-muted">{p.date}</div>
                    <div className="text-sm truncate">{p.note || 'Tips'}</div>
                  </div>
                  <span className="num text-sm font-semibold" style={{ color: '#f5a623' }}>
                    {fmt(p.amount)}
                  </span>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      depositPending(p.id)
                      toast(`${fmt(p.amount)} deposited and added to checking.`)
                    }}
                  >
                    Deposit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => deletePendingIncome(p.id)}
                    className="px-1.5 text-app-muted"
                  >
                    ✕
                  </Button>
                </div>
              ))}
            </div>
          )}
          {undeposited.length > 0 && (
            <div className="mt-3 pt-2 border-t border-app-border flex justify-between text-sm">
              <span className="text-app-muted">Total pending</span>
              <span className="num font-semibold" style={{ color: '#f5a623' }}>{fmt(pendingTotal)}</span>
            </div>
          )}
        </Card>

        {/* Confirmed income */}
        <Card>
          <div className="text-[11px] uppercase tracking-wider text-app-muted mb-3">Confirmed Income (last 12)</div>
          {recentConfirmed.length === 0 ? (
            <Empty title="No confirmed income yet" sub="Add income or deposit pending tips to see entries here." />
          ) : (
            <div className="space-y-0">
              {recentConfirmed.map((ci) => (
                <div
                  key={ci.id}
                  className="flex items-center gap-2 py-2 border-b border-app-border last:border-b-0"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs text-app-muted">{ci.date}</span>
                      <span className="text-[10.5px] text-app-faint">·</span>
                      <span
                        className="text-[10.5px] px-1.5 py-0.5 rounded font-semibold uppercase tracking-wide"
                        style={{
                          background: (KIND_COLORS[ci.kind] ?? '#8a8a96') + '22',
                          color: KIND_COLORS[ci.kind] ?? '#8a8a96',
                        }}
                      >
                        {KIND_LABELS[ci.kind] ?? ci.kind}
                      </span>
                    </div>
                    <div className="text-sm truncate">{ci.source}</div>
                  </div>
                  <span className="num text-sm font-semibold" style={{ color: '#00d4aa' }}>
                    {fmt(ci.amount)}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => deleteConfirmedIncome(ci.id)}
                    className="px-1.5 text-app-muted"
                  >
                    ✕
                  </Button>
                </div>
              ))}
            </div>
          )}
          <p className="text-[11px] text-app-faint mt-3">
            Deleting does not adjust checking balance — handle that manually.
          </p>
        </Card>
      </div>
    </div>
  )
}
