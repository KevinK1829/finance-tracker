import type { Income } from '../types'
import { parseDate } from './utils'

export function paycheckDates(income: Income): Date[] {
  if (!income.lastPaycheckDate || !income.startDate) return []
  const last = parseDate(income.lastPaycheckDate)
  const start = parseDate(income.startDate)
  const out: Date[] = []
  let d = new Date(last)
  while (d >= start) {
    out.unshift(new Date(d))
    d.setDate(d.getDate() - 14)
  }
  return out
}

export function netPerCheck(income: Income): number {
  if (income.netPerCheck) return income.netPerCheck
  return Math.round(income.hourlyRate * income.hoursPerWeek * 2 * 0.82)
}

export function projectedIncomeRemaining(income: Income): number {
  const np = netPerCheck(income)
  const today = new Date()
  return paycheckDates(income).filter((d) => d >= today).length * np
}
