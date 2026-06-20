import type { AppData } from '../types'
import { DEFAULT_CATEGORIES } from './categories'

export const personalDefaults: AppData = {
  settings: {
    anthropicKey: '',
    alphaKey: '',
    checking: 3180,
    savings: 0,
    emergencyFund: 0,
    emergencyTarget: 1500,
  },
  income: {
    hourlyRate: 24,
    hoursPerWeek: 40,
    frequency: 'biweekly',
    lastPaycheckDate: '2026-08-15',
    netPerCheck: null,
    grossPerCheck: 1920,
    startDate: '2026-06-06',
  },
  rent: {
    current: 743,
    newAmt: 920,
    newStart: '2026-08-18',
    currentEnds: '2026-07-31',
    lastCurrentPayment: '2026-07-01',
    utilities: 91.50,
  },
  loans: {
    sub: {
      name: 'Subsidized',
      balance: 3500,
      originalPrincipal: 3500,
      rate: 5.5,
      status: 'inschool',
    },
    unsub: {
      name: 'Unsubsidized',
      principal: 2000,
      originalPrincipal: 2240.61,
      outstandingInterest: 240.61,
      interestAsOf: '2026-06-02',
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
  investments: [
    { ticker: 'AG',   shares: 10,       cost: 185.40,  last: null, name: 'First Majestic Silver' },
    { ticker: 'PAAS', shares: 17,       cost: 926.54,  last: null, name: 'Pan American Silver' },
    { ticker: 'PSLV', shares: 92.5681,  cost: 2563.00, last: null, name: 'Sprott Physical Silver' },
  ],
  portfolioSnaps: [],
  plannedExpenses: [],
  wishlist: [],
  retirementNote: '',
}
