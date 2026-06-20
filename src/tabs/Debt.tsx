import React, { useState, useEffect, useMemo } from 'react'
import { useStore } from '../store/useStore'
import {
  fmt, todayISO, monthKey, monthlyBurn, confirmedIncomeForMonth,
  expensesForMonth, last6Months,
} from '../lib/utils'
import { unsubAccruedInterest, unsubDailyAccrual, loanBalance } from '../lib/loans'
import { StatCard } from '../components/ui/StatCard'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { Note } from '../components/ui/Note'
import { ProgressBar } from '../components/ui/ProgressBar'
import { ModalActions } from '../components/ui/ModalActions'
import { FormField } from '../components/ui/FormField'
import { Eyebrow } from '../components/ui/Eyebrow'
import { PageHeader } from '../components/PageHeader'
import { useModal } from '../contexts/ModalContext'
import { useToast } from '../contexts/ToastContext'

// ─── Log Payment Modal ────────────────────────────────────────────────────────

function LogPaymentModal() {
  const { closeModal } = useModal()
  const { toast } = useToast()

  const settings = useStore((s) => s.settings)
  const loans = useStore((s) => s.loans)
  const loanPayments = useStore((s) => s.loanPayments)
  const addLoanPayment = useStore((s) => s.addLoanPayment)
  const addTransaction = useStore((s) => s.addTransaction)
  const setSettings = useStore((s) => s.setSettings)

  const [loan, setLoan] = useState<'unsub' | 'sub'>('unsub')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(todayISO())
  const [toInterest, setToInterest] = useState(true)
  const [deductChecking, setDeductChecking] = useState(false)

  const currentAccrued = useMemo(
    () => unsubAccruedInterest(loans, loanPayments),
    [loans, loanPayments]
  )

  function handleSave() {
    const amt = parseFloat(amount)
    if (isNaN(amt) || amt <= 0) return
    addLoanPayment({ loan, amount: amt, date, toInterest: loan === 'unsub' ? toInterest : false })
    addTransaction({
      date,
      desc: loan === 'unsub' ? 'Unsubsidized loan payment' : 'Subsidized loan payment',
      amount: -amt,
      category: 'debt',
      method: 'card',
      note: toInterest && loan === 'unsub' ? 'Applied to interest' : '',
    })
    if (deductChecking) {
      setSettings({ checking: settings.checking - amt })
    }
    toast(`Payment of ${fmt(amt)} logged.`)
    closeModal()
  }

  return (
    <div>
      <h2 className="text-base font-semibold mb-4">Log Payment</h2>
      <FormField label="Loan">
        <select value={loan} onChange={(e) => setLoan(e.target.value as 'unsub' | 'sub')}>
          <option value="unsub">Unsubsidized — {loans.unsub.name}</option>
          <option value="sub">Subsidized — {loans.sub.name}</option>
        </select>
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
      <FormField label="Date">
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </FormField>
      {loan === 'unsub' && (
        <label className="flex items-center gap-2 text-xs text-app-muted mb-3 cursor-pointer">
          <input
            type="checkbox"
            checked={toInterest}
            onChange={(e) => setToInterest(e.target.checked)}
          />
          Apply to outstanding interest first (currently {fmt(currentAccrued)})
        </label>
      )}
      <label className="flex items-center gap-2 text-xs text-app-muted mb-3 cursor-pointer">
        <input
          type="checkbox"
          checked={deductChecking}
          onChange={(e) => setDeductChecking(e.target.checked)}
        />
        Deduct from checking balance
      </label>
      <ModalActions onSave={handleSave} saveLabel="Log Payment" />
    </div>
  )
}

// ─── Status label helper ──────────────────────────────────────────────────────

function statusLabel(status: string, isUnsub: boolean): string {
  if (status === 'inschool') return isUnsub ? 'In-school · interest accruing' : 'In-school · interest paused'
  if (status === 'grace') return 'Grace period'
  if (status === 'repayment') return 'In repayment'
  if (status === 'paused') return 'Paused / forbearance'
  return status
}

function statusBadgeColor(status: string): 'teal' | 'amber' | 'red' | 'muted' {
  if (status === 'inschool') return 'teal'
  if (status === 'grace') return 'amber'
  if (status === 'repayment') return 'red'
  return 'muted'
}

// ─── Debt Tab ─────────────────────────────────────────────────────────────────

export function Debt() {
  const { openModal } = useModal()

  const loans = useStore((s) => s.loans)
  const loanPayments = useStore((s) => s.loanPayments)
  const transactions = useStore((s) => s.transactions)
  const confirmedIncome = useStore((s) => s.confirmedIncome)
  const settings = useStore((s) => s.settings)
  const setLoanStatus = useStore((s) => s.setLoanStatus)

  // Live accrued interest (updates every second)
  const [liveInterest, setLiveInterest] = useState(() => unsubAccruedInterest(loans, loanPayments))

  useEffect(() => {
    const id = setInterval(() => {
      setLiveInterest(unsubAccruedInterest(loans, loanPayments))
    }, 1000)
    return () => clearInterval(id)
  }, [loans, loanPayments])

  const daily = useMemo(() => unsubDailyAccrual(loans), [loans])
  const annual = daily * 365

  const subBalance = useMemo(() => loanBalance('sub', loans, loanPayments), [loans, loanPayments])
  const unsubBalance = useMemo(() => loanBalance('unsub', loans, loanPayments), [loans, loanPayments])

  const subPaid = useMemo(
    () => loanPayments.filter((p) => p.loan === 'sub').reduce((s, p) => s + p.amount, 0),
    [loanPayments]
  )
  const unsubPaid = useMemo(
    () => loanPayments.filter((p) => p.loan === 'unsub').reduce((s, p) => s + p.amount, 0),
    [loanPayments]
  )

  const subPctDown = loans.sub.originalPrincipal > 0
    ? (subPaid / loans.sub.originalPrincipal) * 100
    : 0
  const unsubPctDown = loans.unsub.originalPrincipal > 0
    ? (unsubPaid / loans.unsub.originalPrincipal) * 100
    : 0

  // Income vs expenses for surplus calculation
  const curMK = useMemo(() => monthKey(new Date()), [])
  const curIncome = useMemo(() => confirmedIncomeForMonth(confirmedIncome, curMK), [confirmedIncome, curMK])
  const curExpenses = useMemo(() => expensesForMonth(transactions, curMK), [transactions, curMK])
  const surplus = curIncome - curExpenses

  const efNeed = Math.max(0, settings.emergencyTarget - settings.emergencyFund)
  const bothInschool = loans.sub.status === 'inschool' && loans.unsub.status === 'inschool'

  // Allocation advisor
  const advisorCards = useMemo(() => {
    if (surplus <= 0) return null
    let leftover = surplus
    const efPortion = Math.min(leftover * 0.5, efNeed)
    leftover -= efPortion
    const interestPortion = Math.min(leftover * 0.6, liveInterest)
    leftover -= interestPortion
    const investPortion = leftover * 0.5
    leftover -= investPortion
    const discretionary = leftover
    return { efPortion, interestPortion, investPortion, discretionary }
  }, [surplus, efNeed, liveInterest])

  return (
    <div>
      <PageHeader
        title="Debt"
        actions={
          <Button variant="primary" onClick={() => openModal(<LogPaymentModal />)}>
            + Log payment
          </Button>
        }
      />

      {/* Two loan cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
        {/* Subsidized */}
        <Card>
          <div className="flex items-center justify-between mb-3">
            <div>
              <div className="font-semibold text-sm">{loans.sub.name}</div>
              <div className="text-xs text-app-muted mt-0.5">{loans.sub.rate}% APR</div>
            </div>
            <Badge color={statusBadgeColor(loans.sub.status)}>
              {loans.sub.status}
            </Badge>
          </div>
          <div className="text-[32px] font-semibold num mb-3" style={{ color: '#5b9dff' }}>
            {fmt(subBalance)}
          </div>
          <ProgressBar value={subPctDown} color="#5b9dff" height={10} />
          <div className="flex gap-4 text-xs text-app-muted mt-2 mb-3">
            <span>{fmt(subPaid)} paid</span>
            <span>{subPctDown.toFixed(1)}% down</span>
          </div>
          <div className="text-xs text-app-faint mb-3">
            {statusLabel(loans.sub.status, false)}
          </div>
          <FormField label="Status">
            <select
              value={loans.sub.status}
              onChange={(e) => setLoanStatus('sub', e.target.value)}
            >
              <option value="inschool">In-school</option>
              <option value="grace">Grace period</option>
              <option value="repayment">Repayment</option>
              <option value="paused">Paused</option>
            </select>
          </FormField>
        </Card>

        {/* Unsubsidized */}
        <Card>
          <div className="flex items-center justify-between mb-3">
            <div>
              <div className="font-semibold text-sm">{loans.unsub.name}</div>
              <div className="text-xs text-app-muted mt-0.5">{loans.unsub.rate}% APR</div>
            </div>
            <Badge color={statusBadgeColor(loans.unsub.status)}>
              {loans.unsub.status}
            </Badge>
          </div>
          <div className="text-[32px] font-semibold num mb-3" style={{ color: '#f5a623' }}>
            {fmt(unsubBalance)}
          </div>
          <ProgressBar value={unsubPctDown} color="#f5a623" height={10} />
          <div className="flex gap-4 text-xs text-app-muted mt-2 mb-3">
            <span>{fmt(unsubPaid)} paid</span>
            <span>{unsubPctDown.toFixed(1)}% down</span>
          </div>
          <div className="text-xs text-app-faint mb-3">
            {statusLabel(loans.unsub.status, true)}
          </div>
          <FormField label="Status">
            <select
              value={loans.unsub.status}
              onChange={(e) => setLoanStatus('unsub', e.target.value)}
            >
              <option value="inschool">In-school</option>
              <option value="grace">Grace period</option>
              <option value="repayment">Repayment</option>
              <option value="paused">Paused</option>
            </select>
          </FormField>
        </Card>
      </div>

      {/* Live unsubsidized interest card */}
      <Card className="mb-4">
        <Eyebrow className="mb-3">Live unsubsidized interest</Eyebrow>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <StatCard
            label="Daily accrual"
            value={<span style={{ color: '#f5a623' }}>${daily.toFixed(4)}</span>}
            sub="per day"
          />
          <StatCard
            label="Outstanding interest"
            value={<span style={{ color: '#f5a623' }}>{fmt(liveInterest)}</span>}
            sub="live · updates every second"
          />
          <StatCard
            label="Annual at this rate"
            value={<span style={{ color: '#f5a623' }}>{fmt(annual)}</span>}
            sub={`${loans.unsub.rate}% APR`}
          />
        </div>
      </Card>

      {/* Priority recommendation */}
      <Card className="mb-4">
        <Eyebrow className="mb-3">Priority recommendation</Eyebrow>
        {bothInschool && (
          <Note className="mb-3">
            Both loans are in-school: not required to pay now.
          </Note>
        )}
        <ol className="space-y-2 text-sm">
          <li className="flex gap-2">
            <span className="text-app-teal font-semibold">1.</span>
            <span>
              Pay down <strong>outstanding unsubsidized interest</strong> ({fmt(liveInterest)}) before
              your grace period ends — this prevents it from capitalizing into the principal.
            </span>
          </li>
          {efNeed > 0 && (
            <li className="flex gap-2">
              <span className="text-app-teal font-semibold">2.</span>
              <span>
                Fill your emergency fund to target ({fmt(settings.emergencyFund)} /{' '}
                {fmt(settings.emergencyTarget)} · {fmt(efNeed)} to go). Keep it in a HYSA — liquid
                and zero market risk.
              </span>
            </li>
          )}
          <li className="flex gap-2">
            <span className="text-app-teal font-semibold">{efNeed > 0 ? '3.' : '2.'}</span>
            <span>
              Let the <strong>subsidized loan sit untouched</strong> — no interest accrues while
              you're in-school, so there's no cost to waiting.
            </span>
          </li>
        </ol>
      </Card>

      {/* Allocation advisor */}
      <Card>
        <Eyebrow className="mb-3">Allocation advisor</Eyebrow>
        {advisorCards ? (
          <>
            <div className="text-xs text-app-muted mb-3">
              This month's surplus: <span className="text-app-teal num font-semibold">{fmt(surplus)}</span>.
              Suggested split:
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <StatCard
                label="Emergency fund"
                value={<span style={{ color: '#00d4aa' }}>{fmt(advisorCards.efPortion)}</span>}
                sub="top up HYSA"
              />
              <StatCard
                label="Unsub interest"
                value={<span style={{ color: '#f5a623' }}>{fmt(advisorCards.interestPortion)}</span>}
                sub="prevent capitalization"
              />
              <StatCard
                label="Investments"
                value={<span style={{ color: '#5b9dff' }}>{fmt(advisorCards.investPortion)}</span>}
                sub="secondary buffer"
              />
              <StatCard
                label="Discretionary"
                value={<span style={{ color: '#a78bfa' }}>{fmt(advisorCards.discretionary)}</span>}
                sub="guilt-free"
              />
            </div>
          </>
        ) : (
          <p className="text-sm text-app-faint py-2">
            No surplus this month — expenses meet or exceed confirmed income. Focus on staying within
            budget before allocating.
          </p>
        )}
      </Card>
    </div>
  )
}
