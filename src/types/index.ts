export interface Settings {
  anthropicKey: string
  alphaKey: string
  checking: number
  savings: number
  emergencyFund: number
  emergencyTarget: number
}

export interface Income {
  hourlyRate: number
  hoursPerWeek: number
  frequency: 'biweekly' | 'weekly' | 'monthly'
  lastPaycheckDate: string
  netPerCheck: number | null
  grossPerCheck: number
  startDate: string
}

export interface Rent {
  current: number
  newAmt: number
  newStart: string
  currentEnds: string
  lastCurrentPayment: string
  utilities: number
}

export interface SubLoan {
  name: string
  balance: number
  originalPrincipal: number
  rate: number
  status: 'inschool' | 'grace' | 'repayment' | 'paused'
}

export interface UnsubLoan {
  name: string
  principal: number
  originalPrincipal: number
  outstandingInterest: number
  interestAsOf: string
  rate: number
  status: string
}

export interface Loans {
  sub: SubLoan
  unsub: UnsubLoan
}

export interface LoanPayment {
  id: string
  loan: 'sub' | 'unsub'
  date: string
  amount: number
  toInterest?: boolean
}

export interface Category {
  id: string
  name: string
  icon: string
  color: string
}

export interface Transaction {
  id: string
  date: string
  desc: string
  amount: number
  category: string
  method: string
  note: string
  needsCat?: boolean
  lowConf?: boolean
}

export interface ConfirmedIncome {
  id: string
  date: string
  amount: number
  source: string
  kind: string
}

export interface PendingIncome {
  id: string
  date: string
  amount: number
  note: string
  deposited?: boolean
}

export interface Investment {
  ticker: string
  shares: number
  cost: number
  last: number | null
  name: string
}

export interface PortfolioSnap {
  date: string
  value: number
}

export interface PlannedExpense {
  id: string
  name: string
  amount: number
  date: string
  category: string
  note: string
}

export interface WishlistItem {
  id: string
  name: string
  amount: number
  date: string
  note: string
  priority?: string
}

export interface AppData {
  settings: Settings
  income: Income
  rent: Rent
  loans: Loans
  loanPayments: LoanPayment[]
  categories: Category[]
  merchantMap: Record<string, string>
  transactions: Transaction[]
  confirmedIncome: ConfirmedIncome[]
  pendingIncome: PendingIncome[]
  investments: Investment[]
  portfolioSnaps: PortfolioSnap[]
  plannedExpenses: PlannedExpense[]
  wishlist: WishlistItem[]
  retirementNote: string
}
