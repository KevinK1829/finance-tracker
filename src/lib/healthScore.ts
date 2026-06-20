import { clamp } from './utils'

interface HealthInput {
  monthlyIncome: number
  monthlyExpenses: number
  emergencyFund: number
  emergencyTarget: number
  currentAccruedInterest: number
  outstandingInterestAtSnapshot: number
}

export interface HealthScore {
  total: number
  savingsComponent: number
  efComponent: number
  debtComponent: number
  savingsRate: number
}

export function computeHealthScore(input: HealthInput): HealthScore {
  const { monthlyIncome, monthlyExpenses, emergencyFund, emergencyTarget,
          currentAccruedInterest, outstandingInterestAtSnapshot } = input

  const savingsRate = monthlyIncome > 0
    ? (monthlyIncome - monthlyExpenses) / monthlyIncome
    : 0

  const savingsComponent = clamp(0, 100, (savingsRate / 0.15) * 100)
  const efComponent = clamp(0, 100, (emergencyFund / (emergencyTarget || 1)) * 100)

  const accruedRatio = currentAccruedInterest / (outstandingInterestAtSnapshot || 1)
  const debtComponent = clamp(0, 100, 100 - (accruedRatio - 1) * 200)

  const total = Math.round(0.45 * savingsComponent + 0.35 * efComponent + 0.20 * debtComponent)

  return {
    total,
    savingsComponent: Math.round(savingsComponent),
    efComponent: Math.round(efComponent),
    debtComponent: Math.round(debtComponent),
    savingsRate,
  }
}

export function scoreTier(score: number): { label: string; color: string; cls: string } {
  if (score <= 40) return { label: 'At Risk',  color: '#ff4d4d', cls: 'red' }
  if (score <= 65) return { label: 'Building', color: '#f5a623', cls: 'amber' }
  if (score <= 85) return { label: 'Solid',    color: '#00d4aa', cls: 'teal' }
  return                  { label: 'Strong',   color: '#3ddc84', cls: 'green' }
}
