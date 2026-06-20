import type { Loans, LoanPayment } from '../types'
import { parseDate, daysBetween } from './utils'

export function unsubDailyAccrual(loans: Loans): number {
  const bal = loans.unsub.principal + loans.unsub.outstandingInterest
  return bal * (loans.unsub.rate / 100) / 365
}

export function unsubAccruedInterest(loans: Loans, loanPayments: LoanPayment[]): number {
  const base = loans.unsub.outstandingInterest
  if (!loans.unsub.interestAsOf) return base

  const asOf = parseDate(loans.unsub.interestAsOf)
  const days = Math.max(0, daysBetween(asOf, new Date()))
  const accrued = loans.unsub.status === 'paused' ? 0 : days * unsubDailyAccrual(loans)
  const paid = loanPayments
    .filter((p) => p.loan === 'unsub' && p.toInterest)
    .reduce((s, p) => s + p.amount, 0)
  return Math.max(0, base + accrued - paid)
}

export function loanBalance(
  which: 'sub' | 'unsub',
  loans: Loans,
  loanPayments: LoanPayment[]
): number {
  if (which === 'sub') {
    const paid = loanPayments
      .filter((p) => p.loan === 'sub')
      .reduce((s, p) => s + p.amount, 0)
    return Math.max(0, loans.sub.balance - paid)
  } else {
    const principalPaid = loanPayments
      .filter((p) => p.loan === 'unsub' && !p.toInterest)
      .reduce((s, p) => s + p.amount, 0)
    return Math.max(0, loans.unsub.principal + unsubAccruedInterest(loans, loanPayments) - principalPaid)
  }
}
