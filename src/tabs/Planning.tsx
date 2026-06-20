import React, { useState, useMemo } from 'react'
import { useStore } from '../store/useStore'
import {
  fmt, todayISO, monthKey, monthLabel, daysBetween, parseDate,
  monthlyBurn, confirmedIncomeForMonth, last6Months, investTotal,
} from '../lib/utils'
import { paycheckDates, netPerCheck } from '../lib/paychecks'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { Note } from '../components/ui/Note'
import { ProgressBar } from '../components/ui/ProgressBar'
import { ModalActions } from '../components/ui/ModalActions'
import { FormField } from '../components/ui/FormField'
import { Empty } from '../components/ui/Empty'
import { Eyebrow } from '../components/ui/Eyebrow'
import { PageHeader } from '../components/PageHeader'
import {
  darkTooltipStyle, CHART_TICK_COLOR,
} from '../components/charts/ChartDefaults'
import { useModal } from '../contexts/ModalContext'
import { useToast } from '../contexts/ToastContext'
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine,
} from 'recharts'

// ─── Emergency Fund Update Modal ──────────────────────────────────────────────

function EFUpdateModal() {
  const { closeModal } = useModal()
  const { toast } = useToast()
  const settings = useStore((s) => s.settings)
  const setSettings = useStore((s) => s.setSettings)

  const [balance, setBalance] = useState(String(settings.emergencyFund))
  const [target, setTarget] = useState(String(settings.emergencyTarget))

  function handleSave() {
    const b = parseFloat(balance)
    const t = parseFloat(target)
    if (!isNaN(b)) setSettings({ emergencyFund: b })
    if (!isNaN(t)) setSettings({ emergencyTarget: t })
    toast('Emergency fund updated.')
    closeModal()
  }

  return (
    <div>
      <h2 className="text-base font-semibold mb-4">Update Emergency Fund</h2>
      <FormField label="Current balance ($)">
        <input type="number" min="0" step="0.01" value={balance} onChange={(e) => setBalance(e.target.value)} />
      </FormField>
      <FormField label="Target ($)">
        <input type="number" min="0" step="0.01" value={target} onChange={(e) => setTarget(e.target.value)} />
      </FormField>
      <ModalActions onSave={handleSave} saveLabel="Save" />
    </div>
  )
}

// ─── Add Planned Expense Modal ────────────────────────────────────────────────

function AddPlannedExpenseModal() {
  const { closeModal } = useModal()
  const { toast } = useToast()
  const categories = useStore((s) => s.categories)
  const addPlannedExpense = useStore((s) => s.addPlannedExpense)

  const [name, setName] = useState('')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(todayISO())
  const [category, setCategory] = useState('misc')
  const [note, setNote] = useState('')

  function handleSave() {
    const amt = parseFloat(amount)
    if (!name.trim() || isNaN(amt) || amt <= 0) return
    addPlannedExpense({ name: name.trim(), amount: amt, date, category, note })
    toast('Planned expense added.')
    closeModal()
  }

  return (
    <div>
      <h2 className="text-base font-semibold mb-4">Add Planned Expense</h2>
      <FormField label="Name">
        <input type="text" placeholder="e.g. Security deposit" value={name} onChange={(e) => setName(e.target.value)} />
      </FormField>
      <FormField label="Amount ($)">
        <input type="number" min="0" step="0.01" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} />
      </FormField>
      <FormField label="Date">
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </FormField>
      <FormField label="Category">
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          {categories.filter((c) => c.id !== 'income').map((c) => (
            <option key={c.id} value={c.id}>{c.icon} {c.name}</option>
          ))}
        </select>
      </FormField>
      <FormField label="Note">
        <input type="text" placeholder="Optional…" value={note} onChange={(e) => setNote(e.target.value)} />
      </FormField>
      <ModalActions onSave={handleSave} saveLabel="Add" />
    </div>
  )
}

// ─── Add Wishlist Item Modal ───────────────────────────────────────────────────

function AddWishlistModal() {
  const { closeModal } = useModal()
  const { toast } = useToast()
  const addWishlistItem = useStore((s) => s.addWishlistItem)

  const [name, setName] = useState('')
  const [amount, setAmount] = useState('')
  const [priority, setPriority] = useState<string>('want')
  const [note, setNote] = useState('')

  function handleSave() {
    const amt = parseFloat(amount)
    if (!name.trim() || isNaN(amt) || amt <= 0) return
    addWishlistItem({ name: name.trim(), amount: amt, date: todayISO(), note, priority })
    toast('Added to wishlist.')
    closeModal()
  }

  return (
    <div>
      <h2 className="text-base font-semibold mb-4">Add Wishlist Item</h2>
      <FormField label="Item name">
        <input type="text" placeholder="e.g. Mechanical keyboard" value={name} onChange={(e) => setName(e.target.value)} />
      </FormField>
      <FormField label="Cost ($)">
        <input type="number" min="0" step="0.01" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} />
      </FormField>
      <FormField label="Priority">
        <select value={priority} onChange={(e) => setPriority(e.target.value)}>
          <option value="want">Want</option>
          <option value="really want">Really want</option>
          <option value="need">Need</option>
        </select>
      </FormField>
      <FormField label="Note">
        <input type="text" placeholder="Optional…" value={note} onChange={(e) => setNote(e.target.value)} />
      </FormField>
      <ModalActions onSave={handleSave} saveLabel="Add" />
    </div>
  )
}

// ─── Planning Tab ─────────────────────────────────────────────────────────────

export function Planning() {
  const { openModal } = useModal()
  const { toast } = useToast()

  const settings = useStore((s) => s.settings)
  const income = useStore((s) => s.income)
  const rent = useStore((s) => s.rent)
  const transactions = useStore((s) => s.transactions)
  const confirmedIncome = useStore((s) => s.confirmedIncome)
  const investments = useStore((s) => s.investments)
  const plannedExpenses = useStore((s) => s.plannedExpenses)
  const wishlist = useStore((s) => s.wishlist)
  const retirementNote = useStore((s) => s.retirementNote)
  const deletePlannedExpense = useStore((s) => s.deletePlannedExpense)
  const deleteWishlistItem = useStore((s) => s.deleteWishlistItem)
  const setRetirementNote = useStore((s) => s.setRetirementNote)

  const today = useMemo(() => new Date(), [])
  const burn = useMemo(() => monthlyBurn(transactions), [transactions])
  const npc = useMemo(() => netPerCheck(income), [income])
  const investValue = useMemo(() => investTotal(investments), [investments])

  // EF stats
  const efPct = settings.emergencyTarget > 0
    ? (settings.emergencyFund / settings.emergencyTarget) * 100
    : 0
  const monthsCovered = burn > 0 ? settings.emergencyFund / burn : 0

  // Cash-flow projection — 6 months forward
  const cashFlowData = useMemo(() => {
    const allDates = paycheckDates(income)
    let runningBalance = settings.checking
    const data: Array<{ label: string; balance: number }> = []

    for (let m = 0; m < 6; m++) {
      const projDate = new Date(today.getFullYear(), today.getMonth() + m, 1)
      const projMK = monthKey(projDate)
      const monthEnd = new Date(projDate.getFullYear(), projDate.getMonth() + 1, 0)

      // Paychecks landing in this month
      const monthChecks = allDates.filter((d) => {
        const dk = monthKey(d)
        return dk === projMK && d >= today
      })
      const incomeThisMonth = m === 0
        ? confirmedIncomeForMonth(confirmedIncome, projMK) + monthChecks.length * npc
        : monthChecks.length * npc

      // Rent for this month
      const newRentStart = rent.newStart ? parseDate(rent.newStart) : null
      const rentThisMonth =
        newRentStart && newRentStart <= monthEnd ? rent.newAmt : rent.current

      // Planned expenses in this month
      const plannedThisMonth = plannedExpenses
        .filter((pe) => monthKey(pe.date) === projMK)
        .reduce((s, pe) => s + pe.amount, 0)

      // Discretionary burn (avg burn minus current rent, since rent changes)
      const discBurn = Math.max(0, burn - rent.current)
      const totalExpenses = rentThisMonth + rent.utilities + discBurn + plannedThisMonth

      runningBalance += incomeThisMonth - totalExpenses

      data.push({
        label: monthLabel(projMK).split(' ')[0],
        balance: Math.round(runningBalance),
      })
    }
    return data
  }, [income, settings.checking, confirmedIncome, rent, burn, plannedExpenses, npc, today])

  // 3-month avg income for wishlist signal
  const avgTakeHome = useMemo(() => {
    const months = last6Months().slice(-3)
    const vals = months.map((mk) => confirmedIncomeForMonth(confirmedIncome, mk)).filter((v) => v > 0)
    return vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : npc * 2.166
  }, [confirmedIncome, npc])

  function wishlistSignal(amount: number): { label: string; color: 'teal' | 'amber' | 'red' } {
    const isGreen = amount < avgTakeHome * 0.10 && settings.emergencyFund > 500
    const isAmber = !isGreen && amount >= avgTakeHome * 0.10 && amount <= avgTakeHome * 0.25
    if (isGreen) return { label: 'Go for it', color: 'teal' }
    if (isAmber) return { label: 'Stretch', color: 'amber' }
    return { label: 'Wait', color: 'red' }
  }

  function affordVerdict(amount: number): { label: string; color: string } {
    if (settings.checking - amount > burn) return { label: 'yes', color: '#3ddc84' }
    if (settings.checking - amount > 0) return { label: 'tight', color: '#f5a623' }
    return { label: 'no', color: '#ff4d4d' }
  }

  // Retirement calculator
  const [monthly, setMonthly] = useState(200)
  const [annualReturn, setAnnualReturn] = useState(7)
  const [currentAge, setCurrentAge] = useState(20)

  const retirementFV = useMemo(() => {
    const years = Math.max(0, 65 - currentAge)
    const r = annualReturn / 100 / 12
    const n = years * 12
    const fv = r > 0 ? monthly * ((Math.pow(1 + r, n) - 1) / r) : monthly * n
    const contrib = monthly * n
    const growth = fv - contrib
    return { fv, contrib, growth, years }
  }, [monthly, annualReturn, currentAge])

  const minBalance = Math.min(...cashFlowData.map((d) => d.balance))

  return (
    <div>
      <PageHeader eyebrow="Looking ahead" title="Planning" />

      {/* Two-column top row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
        {/* Emergency fund tracker */}
        <Card>
          <div className="flex items-center justify-between mb-1">
            <Eyebrow>Emergency fund</Eyebrow>
            <span className="num text-sm font-semibold">
              {fmt(settings.emergencyFund)} / {fmt(settings.emergencyTarget)}
            </span>
          </div>
          <ProgressBar value={efPct} color="#00d4aa" height={10} />
          <div className="flex items-center justify-between mt-2 mb-3">
            <span className="text-xs text-app-muted">
              {monthsCovered.toFixed(1)} months of expenses covered
            </span>
            <Button variant="ghost" size="sm" onClick={() => openModal(<EFUpdateModal />)}>
              Update
            </Button>
          </div>
          <Note>
            Investments (~{fmt(investValue)}) are a secondary buffer. This HYSA is the
            primary — keep it liquid, no market risk, no selling at a loss when you need cash.
          </Note>
        </Card>

        {/* Cash-flow projection */}
        <Card>
          <Eyebrow className="mb-3">Cash-flow projection (6 mo)</Eyebrow>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={cashFlowData}>
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: CHART_TICK_COLOR }}
                axisLine={false}
                tickLine={false}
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
                formatter={(v: number) => [fmt(v), 'Projected balance']}
              />
              {minBalance < 0 && (
                <ReferenceLine y={0} stroke="#ff4d4d" strokeDasharray="4 3" />
              )}
              <Line
                type="monotone"
                dataKey="balance"
                stroke={minBalance < 0 ? '#ff4d4d' : '#00d4aa'}
                strokeWidth={2}
                dot={(props: { cx: number; cy: number; payload: { balance: number }; index: number }) => (
                  <circle
                    key={props.index}
                    cx={props.cx}
                    cy={props.cy}
                    r={3}
                    fill={props.payload.balance < 0 ? '#ff4d4d' : '#00d4aa'}
                  />
                )}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
          {minBalance < 0 && (
            <Note type="red" className="mt-2">
              Projected balance goes negative — review planned expenses or income sources.
            </Note>
          )}
        </Card>
      </div>

      {/* Planned big expenses */}
      <Card className="mb-4">
        <div className="flex items-center justify-between mb-3">
          <Eyebrow>Planned big expenses</Eyebrow>
          <Button variant="ghost" size="sm" onClick={() => openModal(<AddPlannedExpenseModal />)}>
            + Add
          </Button>
        </div>
        {plannedExpenses.length === 0 ? (
          <Empty title="No planned expenses" sub="Add upcoming big purchases to track affordability." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-app-border">
                  {['Name', 'Date', 'Amount', 'Afford?', ''].map((h) => (
                    <th key={h} className="text-left py-2 px-2 text-[11px] uppercase tracking-wide text-app-muted font-semibold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {plannedExpenses
                  .slice()
                  .sort((a, b) => a.date.localeCompare(b.date))
                  .map((pe) => {
                    const daysAway = daysBetween(today, parseDate(pe.date))
                    const verdict = affordVerdict(pe.amount)
                    return (
                      <tr key={pe.id} className="border-b border-app-border hover:bg-app-bg2 transition-colors">
                        <td className="py-2 px-2">{pe.name}</td>
                        <td className="py-2 px-2 num text-app-muted">
                          {pe.date}
                          {daysAway >= 0 && (
                            <div className="text-[10px] text-app-faint">{daysAway}d away</div>
                          )}
                        </td>
                        <td className="py-2 px-2 num">{fmt(pe.amount)}</td>
                        <td className="py-2 px-2">
                          <span className="font-semibold num text-sm" style={{ color: verdict.color }}>
                            {verdict.label}
                          </span>
                        </td>
                        <td className="py-2 px-2">
                          <button
                            onClick={() => deletePlannedExpense(pe.id)}
                            className="text-app-muted hover:text-app-red transition-colors text-base bg-transparent border-none cursor-pointer px-1"
                            title="Remove"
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

      {/* Wishlist */}
      <Card className="mb-4">
        <div className="flex items-center justify-between mb-3">
          <Eyebrow>Wishlist</Eyebrow>
          <Button variant="ghost" size="sm" onClick={() => openModal(<AddWishlistModal />)}>
            + Add
          </Button>
        </div>
        {wishlist.length === 0 ? (
          <Empty title="Wishlist is empty" sub="Add items to track whether now's a good time to buy." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-app-border">
                  {['Item', 'Priority', 'Cost', 'Signal', ''].map((h) => (
                    <th key={h} className="text-left py-2 px-2 text-[11px] uppercase tracking-wide text-app-muted font-semibold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {wishlist.map((w) => {
                  const sig = wishlistSignal(w.amount)
                  return (
                    <tr key={w.id} className="border-b border-app-border hover:bg-app-bg2 transition-colors">
                      <td className="py-2 px-2">{w.name}</td>
                      <td className="py-2 px-2 text-app-muted capitalize">{w.priority ?? 'want'}</td>
                      <td className="py-2 px-2 num">{fmt(w.amount)}</td>
                      <td className="py-2 px-2">
                        <Badge color={sig.color}>{sig.label}</Badge>
                      </td>
                      <td className="py-2 px-2">
                        <button
                          onClick={() => deleteWishlistItem(w.id)}
                          className="text-app-muted hover:text-app-red transition-colors text-base bg-transparent border-none cursor-pointer px-1"
                          title="Remove"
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

      {/* Retirement section */}
      <Card>
        <Eyebrow className="mb-3">Retirement planning</Eyebrow>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Action items */}
          <div>
            <div className="text-sm font-semibold mb-2">Action items</div>
            <ul className="space-y-2 text-sm text-app-muted">
              <li className="flex gap-2">
                <span className="text-app-teal">•</span>
                <span>
                  <strong className="text-app-text">Schwab 401(k)</strong> — once employed full-time,
                  contribute at least enough to capture any employer match (free money).
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-app-teal">•</span>
                <span>
                  <strong className="text-app-text">Roth IRA</strong> — max contribution is $7,000/yr
                  (2024). Tax-free growth since contributions are post-tax. Best opened early.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-app-teal">•</span>
                <span>
                  <strong className="text-app-text">20% savings rate target</strong> — includes
                  retirement contributions. Build toward this gradually.
                </span>
              </li>
            </ul>
          </div>

          {/* Roth calculator */}
          <div>
            <div className="text-sm font-semibold mb-3">Roth IRA projection calculator</div>
            <div className="grid grid-cols-3 gap-2 mb-3">
              <FormField label="Mo. contribution ($)">
                <input
                  type="number"
                  min="0"
                  step="10"
                  value={monthly}
                  onChange={(e) => setMonthly(parseFloat(e.target.value) || 0)}
                />
              </FormField>
              <FormField label="Annual return (%)">
                <input
                  type="number"
                  min="0"
                  max="30"
                  step="0.5"
                  value={annualReturn}
                  onChange={(e) => setAnnualReturn(parseFloat(e.target.value) || 0)}
                />
              </FormField>
              <FormField label="Current age">
                <input
                  type="number"
                  min="15"
                  max="64"
                  step="1"
                  value={currentAge}
                  onChange={(e) => setCurrentAge(parseInt(e.target.value) || 20)}
                />
              </FormField>
            </div>
            <div className="bg-app-bg2 border border-app-border rounded-lg p-3 text-sm">
              Contributing <strong className="text-app-teal">{fmt(monthly)}/mo</strong> from age{' '}
              <strong>{currentAge}</strong> at{' '}
              <strong>{annualReturn}%</strong> →{' '}
              by 65 you'd have{' '}
              <strong className="text-app-teal num text-base">{fmt(retirementFV.fv, 0)}</strong>.{' '}
              <span className="text-app-muted">
                You'd contribute {fmt(retirementFV.contrib, 0)}; growth adds{' '}
                {fmt(retirementFV.growth, 0)}.
              </span>
            </div>
          </div>
        </div>

        {/* Retirement notes textarea */}
        <div className="mt-4">
          <div className="text-[11px] text-app-muted uppercase tracking-wide mb-1.5">
            Retirement notes (persisted)
          </div>
          <textarea
            rows={3}
            value={retirementNote}
            onChange={(e) => setRetirementNote(e.target.value)}
            placeholder="e.g. Open Roth IRA at Fidelity once internship ends, target $583/mo…"
            style={{ resize: 'vertical' }}
          />
        </div>
      </Card>
    </div>
  )
}
