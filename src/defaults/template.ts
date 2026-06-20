import type { AppData } from '../types'
import { DEFAULT_CATEGORIES } from './categories'

export const templateDefaults: AppData = {
  settings: {
    anthropicKey: '',
    alphaKey: '',
    checking: 0,
    savings: 0,
    emergencyFund: 0,
    emergencyTarget: 1500,
  },
  income: {
    hourlyRate: 0,
    hoursPerWeek: 0,
    frequency: 'biweekly',
    lastPaycheckDate: '',
    netPerCheck: null,
    grossPerCheck: 0,
    startDate: '',
  },
  rent: {
    current: 0,
    newAmt: 0,
    newStart: '',
    currentEnds: '',
    lastCurrentPayment: '',
    utilities: 0,
  },
  loans: {
    sub: {
      name: 'Subsidized',
      balance: 0,
      originalPrincipal: 0,
      rate: 5.5,
      status: 'inschool',
    },
    unsub: {
      name: 'Unsubsidized',
      principal: 0,
      originalPrincipal: 0,
      outstandingInterest: 0,
      interestAsOf: '',
      rate: 5.5,
      status: 'inschool',
    },
  },
  loanPayments: [],
  categories: JSON.parse(JSON.stringify(DEFAULT_CATEGORIES)),
  merchantMap: {},
  transactions: [],
  confirmedIncome: [],
  pendingIncome: [],
  investments: [],
  portfolioSnaps: [],
  plannedExpenses: [],
  wishlist: [],
  retirementNote: '',
}
