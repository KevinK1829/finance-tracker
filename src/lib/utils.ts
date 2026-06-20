import type { Investment, Transaction, ConfirmedIncome } from '../types'

export function fmt(n: number | null | undefined, dec = 2): string {
  if (n == null || isNaN(n)) return '—'
  const s = Math.abs(n).toLocaleString('en-US', {
    minimumFractionDigits: dec,
    maximumFractionDigits: dec,
  })
  return (n < 0 ? '-$' : '$') + s
}

export function fmtNoSign(n: number | null | undefined, dec = 2): string {
  return '$' + Number(n ?? 0).toLocaleString('en-US', {
    minimumFractionDigits: dec,
    maximumFractionDigits: dec,
  })
}

export function pct(n: number | null | undefined, dec = 1): string {
  if (n == null || isNaN(n)) return '—'
  return (n * 100).toFixed(dec) + '%'
}

export function monthKey(d: Date | string): string {
  const date = d instanceof Date ? d : new Date(String(d) + (String(d).length <= 10 ? 'T00:00:00' : ''))
  return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0')
}

export function monthLabel(k: string): string {
  const [y, m] = k.split('-')
  return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
  })
}

export function parseDate(s: string): Date {
  return new Date(s + (s.length <= 10 ? 'T00:00:00' : ''))
}

export function daysBetween(a: Date, b: Date): number {
  return Math.floor((b.getTime() - a.getTime()) / 86400000)
}

export function todayISO(): string {
  const d = new Date()
  return (
    d.getFullYear() +
    '-' +
    String(d.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(d.getDate()).padStart(2, '0')
  )
}

export function uid(): string {
  return Math.random().toString(36).slice(2, 9)
}

export function clamp(min: number, max: number, value: number): number {
  return Math.max(min, Math.min(max, value))
}

export function last3Months(): string[] {
  const ks: string[] = []
  const d = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  for (let i = 0; i < 3; i++) {
    ks.push(monthKey(new Date(d)))
    d.setMonth(d.getMonth() - 1)
  }
  return ks
}

export function last6Months(): string[] {
  const ks: string[] = []
  const d = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  for (let i = 0; i < 6; i++) {
    ks.unshift(monthKey(new Date(d)))
    d.setMonth(d.getMonth() - 1)
  }
  return ks
}

export function availableMonths(transactions: Transaction[]): string[] {
  const set = new Set(transactions.map((t) => monthKey(t.date)))
  set.add(monthKey(new Date()))
  return [...set].sort().reverse()
}

export function expensesForMonth(transactions: Transaction[], mk: string): number {
  return transactions
    .filter((t) => monthKey(t.date) === mk && t.amount < 0 && t.category !== 'income')
    .reduce((s, t) => s + Math.abs(t.amount), 0)
}

export function spendByCategory(transactions: Transaction[], mk: string): Record<string, number> {
  const m: Record<string, number> = {}
  transactions
    .filter((t) => monthKey(t.date) === mk && t.amount < 0 && t.category !== 'income')
    .forEach((t) => {
      m[t.category] = (m[t.category] ?? 0) + Math.abs(t.amount)
    })
  return m
}

export function confirmedIncomeForMonth(confirmedIncome: ConfirmedIncome[], mk: string): number {
  return confirmedIncome
    .filter((i) => monthKey(i.date) === mk)
    .reduce((s, i) => s + i.amount, 0)
}

export function monthlyBurn(transactions: Transaction[]): number {
  const ks = last3Months()
  let tot = 0, cnt = 0
  ks.forEach((k) => {
    const e = expensesForMonth(transactions, k)
    if (e > 0) { tot += e; cnt++ }
  })
  return cnt ? tot / cnt : expensesForMonth(transactions, monthKey(new Date()))
}

export function pendingTotal(pendingIncome: Array<{ amount: number; deposited?: boolean }>): number {
  return pendingIncome.filter((p) => !p.deposited).reduce((s, p) => s + p.amount, 0)
}

export function investTotal(investments: Investment[]): number {
  return investments.reduce((s, p) => s + (p.last ?? p.cost) * p.shares, 0)
}

export function investCost(investments: Investment[]): number {
  return investments.reduce((s, p) => s + p.cost * p.shares, 0)
}

export function merchantKey(desc: string): string {
  return String(desc)
    .toUpperCase()
    .replace(/[0-9#*]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 28)
}
