import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type {
  AppData, Settings, Income, Rent, Transaction, ConfirmedIncome,
  PendingIncome, LoanPayment, Investment, PortfolioSnap,
  PlannedExpense, WishlistItem, Category,
} from '../types'
import { isPersonalBuild } from '../env'
import { personalDefaults } from '../defaults/personal'
import { templateDefaults } from '../defaults/template'
import { uid, todayISO, investTotal } from '../lib/utils'

const STORAGE_KEY = isPersonalBuild ? 'finance-tracker-personal' : 'finance-tracker-template'
const defaults = isPersonalBuild ? personalDefaults : templateDefaults

type Store = AppData & {
  // Settings
  setSettings: (s: Partial<Settings>) => void
  // Income config
  setIncome: (i: Partial<Income>) => void
  // Rent
  setRent: (r: Partial<Rent>) => void
  // Loans
  setLoanStatus: (loan: 'sub' | 'unsub', status: string) => void
  setLoanField: (loan: 'sub' | 'unsub', field: string, value: unknown) => void
  // Transactions
  addTransaction: (tx: Omit<Transaction, 'id'>) => Transaction
  updateTransaction: (id: string, data: Partial<Transaction>) => void
  deleteTransaction: (id: string) => void
  batchUpdateTransactions: (updates: Array<{ id: string; data: Partial<Transaction> }>) => void
  // Confirmed income
  addConfirmedIncome: (i: Omit<ConfirmedIncome, 'id'>) => void
  deleteConfirmedIncome: (id: string) => void
  // Pending income (tips)
  addPendingIncome: (p: Omit<PendingIncome, 'id'>) => void
  depositPending: (id: string) => void
  deletePendingIncome: (id: string) => void
  // Loan payments
  addLoanPayment: (p: Omit<LoanPayment, 'id'>) => void
  // Investments
  setInvestment: (index: number, data: Partial<Investment>) => void
  addInvestment: () => void
  deleteInvestment: (index: number) => void
  addPortfolioSnap: () => void
  // Planning
  addPlannedExpense: (e: Omit<PlannedExpense, 'id'>) => void
  deletePlannedExpense: (id: string) => void
  addWishlistItem: (w: Omit<WishlistItem, 'id'>) => void
  deleteWishlistItem: (id: string) => void
  setRetirementNote: (note: string) => void
  // Merchant map
  learnMerchant: (key: string, catId: string) => void
  // Categories
  addCategory: (c: Omit<Category, 'id'>) => void
  updateCategory: (id: string, data: Partial<Category>) => void
  deleteCategory: (id: string) => void
  // Data management
  importData: (data: Partial<AppData>) => void
  reset: () => void
}

export const useStore = create<Store>()(
  persist(
    (set, get) => ({
      ...defaults,

      setSettings: (s) => set((state) => ({ settings: { ...state.settings, ...s } })),
      setIncome: (i) => set((state) => ({ income: { ...state.income, ...i } })),
      setRent: (r) => set((state) => ({ rent: { ...state.rent, ...r } })),

      setLoanStatus: (loan, status) =>
        set((state) => ({
          loans: {
            ...state.loans,
            [loan]: { ...state.loans[loan], status },
          },
        })),

      setLoanField: (loan, field, value) =>
        set((state) => ({
          loans: {
            ...state.loans,
            [loan]: { ...state.loans[loan], [field]: value },
          },
        })),

      addTransaction: (tx) => {
        const newTx: Transaction = { ...tx, id: uid() }
        set((state) => ({ transactions: [...state.transactions, newTx] }))
        return newTx
      },

      updateTransaction: (id, data) =>
        set((state) => ({
          transactions: state.transactions.map((t) =>
            t.id === id ? { ...t, ...data } : t
          ),
        })),

      deleteTransaction: (id) =>
        set((state) => ({
          transactions: state.transactions.filter((t) => t.id !== id),
        })),

      batchUpdateTransactions: (updates) =>
        set((state) => {
          const map = new Map(updates.map((u) => [u.id, u.data]))
          return {
            transactions: state.transactions.map((t) =>
              map.has(t.id) ? { ...t, ...map.get(t.id) } : t
            ),
          }
        }),

      addConfirmedIncome: (i) => {
        const newI: ConfirmedIncome = { ...i, id: uid() }
        set((state) => ({ confirmedIncome: [...state.confirmedIncome, newI] }))
      },

      deleteConfirmedIncome: (id) =>
        set((state) => ({
          confirmedIncome: state.confirmedIncome.filter((i) => i.id !== id),
        })),

      addPendingIncome: (p) => {
        const newP: PendingIncome = { ...p, id: uid(), deposited: false }
        set((state) => ({ pendingIncome: [...state.pendingIncome, newP] }))
      },

      depositPending: (id) => {
        const { pendingIncome, settings } = get()
        const p = pendingIncome.find((x) => x.id === id)
        if (!p) return
        set((state) => ({
          pendingIncome: state.pendingIncome.map((x) =>
            x.id === id ? { ...x, deposited: true } : x
          ),
          confirmedIncome: [
            ...state.confirmedIncome,
            { id: uid(), date: todayISO(), amount: p.amount, source: p.note || 'tips', kind: 'tips' },
          ],
          settings: { ...state.settings, checking: settings.checking + p.amount },
        }))
      },

      deletePendingIncome: (id) =>
        set((state) => ({
          pendingIncome: state.pendingIncome.filter((x) => x.id !== id),
        })),

      addLoanPayment: (p) => {
        const newP: LoanPayment = { ...p, id: uid() }
        set((state) => ({ loanPayments: [...state.loanPayments, newP] }))
      },

      setInvestment: (index, data) =>
        set((state) => ({
          investments: state.investments.map((inv, i) =>
            i === index ? { ...inv, ...data } : inv
          ),
        })),

      addInvestment: () =>
        set((state) => ({
          investments: [
            ...state.investments,
            { ticker: '', shares: 0, cost: 0, last: null, name: 'New position' },
          ],
        })),

      deleteInvestment: (index) =>
        set((state) => ({
          investments: state.investments.filter((_, i) => i !== index),
        })),

      addPortfolioSnap: () => {
        const value = investTotal(get().investments)
        set((state) => ({
          portfolioSnaps: [...state.portfolioSnaps, { date: todayISO(), value }],
        }))
      },

      addPlannedExpense: (e) => {
        const newE: PlannedExpense = { ...e, id: uid() }
        set((state) => ({ plannedExpenses: [...state.plannedExpenses, newE] }))
      },

      deletePlannedExpense: (id) =>
        set((state) => ({
          plannedExpenses: state.plannedExpenses.filter((x) => x.id !== id),
        })),

      addWishlistItem: (w) => {
        const newW: WishlistItem = { ...w, id: uid() }
        set((state) => ({ wishlist: [...state.wishlist, newW] }))
      },

      deleteWishlistItem: (id) =>
        set((state) => ({ wishlist: state.wishlist.filter((x) => x.id !== id) })),

      setRetirementNote: (note) => set({ retirementNote: note }),

      learnMerchant: (key, catId) =>
        set((state) => ({ merchantMap: { ...state.merchantMap, [key]: catId } })),

      addCategory: (c) => {
        const newC: Category = { ...c, id: uid() }
        set((state) => ({ categories: [...state.categories, newC] }))
      },

      updateCategory: (id, data) =>
        set((state) => ({
          categories: state.categories.map((c) =>
            c.id === id ? { ...c, ...data } : c
          ),
        })),

      deleteCategory: (id) =>
        set((state) => ({
          categories: state.categories.filter((c) => c.id !== id),
          transactions: state.transactions.map((t) =>
            t.category === id ? { ...t, category: 'misc' } : t
          ),
        })),

      importData: (data) =>
        set({ ...defaults, ...data }),

      reset: () => set({ ...defaults }),
    }),
    {
      name: STORAGE_KEY,
    }
  )
)
