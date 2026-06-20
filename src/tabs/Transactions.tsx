import React, { useState, useMemo, useRef, useCallback } from 'react'
import { useStore } from '../store/useStore'
import {
  fmt, monthKey, monthLabel, todayISO, availableMonths, spendByCategory,
  last6Months, merchantKey,
} from '../lib/utils'
import { autoCategory, aiCategorize } from '../lib/categorize'
import { parseCSVImport } from '../lib/csvImport'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { FormField } from '../components/ui/FormField'
import { ModalActions } from '../components/ui/ModalActions'
import { CatTag } from '../components/ui/CatTag'
import { Seg } from '../components/ui/Seg'
import { Empty } from '../components/ui/Empty'
import { PageHeader } from '../components/PageHeader'
import {
  darkTooltipStyle, formatYAxis, formatTooltipValue, CHART_GRID_COLOR, CHART_TICK_COLOR,
} from '../components/charts/ChartDefaults'
import { useModal } from '../contexts/ModalContext'
import { useToast } from '../contexts/ToastContext'
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import type { Transaction, Category } from '../types'

type View = 'granular' | 'category' | 'trend'
type SortKey = 'date' | 'desc' | 'amount' | 'category'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function catById(categories: Category[], id: string): Category {
  return categories.find((c) => c.id === id) ?? { id, name: id, icon: '?', color: '#8a8a96' }
}

// ─── Inline Category Edit Modal ───────────────────────────────────────────────

function CategoryEditModal({ tx, onClose }: { tx: Transaction; onClose: () => void }) {
  const { closeModal } = useModal()
  const categories = useStore((s) => s.categories)
  const updateTransaction = useStore((s) => s.updateTransaction)
  const learnMerchant = useStore((s) => s.learnMerchant)

  const [cat, setCat] = useState(tx.category)
  const [remember, setRemember] = useState(false)

  function handleSave() {
    updateTransaction(tx.id, { category: cat, needsCat: false, lowConf: false })
    if (remember) learnMerchant(merchantKey(tx.desc), cat)
    onClose()
    closeModal()
  }

  const expenseCats = categories.filter((c) => c.id !== 'income')

  return (
    <div>
      <h2 className="text-base font-semibold mb-1">Edit Category</h2>
      <p className="text-xs text-app-muted mb-4 truncate">{tx.desc}</p>
      <FormField label="Category">
        <select value={cat} onChange={(e) => setCat(e.target.value)}>
          {expenseCats.map((c) => (
            <option key={c.id} value={c.id}>{c.icon} {c.name}</option>
          ))}
        </select>
      </FormField>
      <label className="flex items-center gap-2 text-xs text-app-muted mb-4 cursor-pointer">
        <input
          type="checkbox"
          checked={remember}
          onChange={(e) => setRemember(e.target.checked)}
        />
        Remember for "{merchantKey(tx.desc).slice(0, 24)}"
      </label>
      <ModalActions onSave={handleSave} saveLabel="Update" />
    </div>
  )
}

// ─── Full Edit Modal ──────────────────────────────────────────────────────────

function FullEditModal({ tx }: { tx: Transaction }) {
  const { closeModal } = useModal()
  const categories = useStore((s) => s.categories)
  const updateTransaction = useStore((s) => s.updateTransaction)
  const deleteTransaction = useStore((s) => s.deleteTransaction)

  const [date, setDate] = useState(tx.date)
  const [desc, setDesc] = useState(tx.desc)
  const [amount, setAmount] = useState(String(Math.abs(tx.amount)))
  const [method, setMethod] = useState(tx.method || 'card')
  const [category, setCategory] = useState(tx.category)
  const [note, setNote] = useState(tx.note || '')

  const isExpense = tx.amount <= 0

  function handleSave() {
    const amt = parseFloat(amount)
    if (isNaN(amt)) return
    updateTransaction(tx.id, {
      date,
      desc: desc.trim(),
      amount: isExpense ? -Math.abs(amt) : Math.abs(amt),
      method,
      category,
      note,
      needsCat: false,
      lowConf: false,
    })
    closeModal()
  }

  function handleDelete() {
    deleteTransaction(tx.id)
    closeModal()
  }

  return (
    <div>
      <h2 className="text-base font-semibold mb-4">Edit Transaction</h2>
      <FormField label="Date">
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </FormField>
      <FormField label="Description">
        <input type="text" value={desc} onChange={(e) => setDesc(e.target.value)} />
      </FormField>
      <FormField label="Amount ($)">
        <input type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
      </FormField>
      <FormField label="Method">
        <select value={method} onChange={(e) => setMethod(e.target.value)}>
          <option value="card">Card</option>
          <option value="cash">Cash</option>
          <option value="transfer">Transfer</option>
          <option value="check">Check</option>
          <option value="other">Other</option>
        </select>
      </FormField>
      <FormField label="Category">
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.icon} {c.name}</option>
          ))}
        </select>
      </FormField>
      <FormField label="Note">
        <input type="text" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional note…" />
      </FormField>
      <ModalActions onSave={handleSave} saveLabel="Save" onDelete={handleDelete} />
    </div>
  )
}

// ─── Quick Add Modal ──────────────────────────────────────────────────────────

function QuickAddModal() {
  const { closeModal } = useModal()
  const { toast } = useToast()
  const categories = useStore((s) => s.categories)
  const addTransaction = useStore((s) => s.addTransaction)
  const addConfirmedIncome = useStore((s) => s.addConfirmedIncome)
  const setSettings = useStore((s) => s.setSettings)
  const settings = useStore((s) => s.settings)

  const [date, setDate] = useState(todayISO())
  const [desc, setDesc] = useState('')
  const [amount, setAmount] = useState('')
  const [type, setType] = useState<'expense' | 'income'>('expense')
  const [category, setCategory] = useState('misc')

  function handleSave() {
    const amt = parseFloat(amount)
    if (!desc.trim() || isNaN(amt) || amt <= 0) return
    if (type === 'expense') {
      addTransaction({ date, desc: desc.trim(), amount: -amt, category, method: 'card', note: '' })
    } else {
      addConfirmedIncome({ date, amount: amt, source: desc.trim(), kind: 'onetime' })
      addTransaction({ date, desc: desc.trim(), amount: amt, category: 'income', method: 'card', note: '' })
      setSettings({ checking: settings.checking + amt })
    }
    toast(type === 'expense' ? 'Expense logged.' : 'Income logged.')
    closeModal()
  }

  const expenseCats = categories.filter((c) => c.id !== 'income')

  return (
    <div>
      <h2 className="text-base font-semibold mb-4">Quick Add</h2>
      <FormField label="Date">
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </FormField>
      <FormField label="Description">
        <input type="text" placeholder="e.g. Chipotle" value={desc} onChange={(e) => setDesc(e.target.value)} />
      </FormField>
      <FormField label="Amount ($)">
        <input type="number" min="0" step="0.01" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} />
      </FormField>
      <FormField label="Type">
        <select value={type} onChange={(e) => setType(e.target.value as 'expense' | 'income')}>
          <option value="expense">Expense</option>
          <option value="income">Income</option>
        </select>
      </FormField>
      {type === 'expense' && (
        <FormField label="Category">
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            {expenseCats.map((c) => (
              <option key={c.id} value={c.id}>{c.icon} {c.name}</option>
            ))}
          </select>
        </FormField>
      )}
      <ModalActions onSave={handleSave} saveLabel="Add" />
    </div>
  )
}

// ─── Main Transactions Tab ────────────────────────────────────────────────────

export function Transactions() {
  const { openModal } = useModal()
  const { toast } = useToast()

  const transactions = useStore((s) => s.transactions)
  const categories = useStore((s) => s.categories)
  const merchantMap = useStore((s) => s.merchantMap)
  const settings = useStore((s) => s.settings)
  const addTransaction = useStore((s) => s.addTransaction)
  const addConfirmedIncome = useStore((s) => s.addConfirmedIncome)
  const batchUpdateTransactions = useStore((s) => s.batchUpdateTransactions)
  const learnMerchant = useStore((s) => s.learnMerchant)

  const [view, setView] = useState<View>('granular')
  const [search, setSearch] = useState('')
  const [sortKey, setSortKey] = useState<SortKey>('date')
  const [sortAsc, setSortAsc] = useState(false)
  const [dragOver, setDragOver] = useState(false)

  const months = useMemo(() => availableMonths(transactions), [transactions])
  const [selectedMonth, setSelectedMonth] = useState(months[0] ?? monthKey(new Date()))

  const fileInputRef = useRef<HTMLInputElement>(null)

  // Filtered transactions for selected month
  const monthTxs = useMemo(() => {
    return transactions.filter((t) => monthKey(t.date) === selectedMonth)
  }, [transactions, selectedMonth])

  // Search-filtered
  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim()
    if (!q) return monthTxs
    return monthTxs.filter((t) =>
      t.desc.toLowerCase().includes(q) ||
      (t.category && t.category.toLowerCase().includes(q)) ||
      (t.note && t.note.toLowerCase().includes(q))
    )
  }, [monthTxs, search])

  // Sorted
  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      let cmp = 0
      if (sortKey === 'date') cmp = a.date.localeCompare(b.date)
      else if (sortKey === 'desc') cmp = a.desc.localeCompare(b.desc)
      else if (sortKey === 'amount') cmp = a.amount - b.amount
      else if (sortKey === 'category') cmp = a.category.localeCompare(b.category)
      return sortAsc ? cmp : -cmp
    })
  }, [filtered, sortKey, sortAsc])

  function handleSort(key: SortKey) {
    if (sortKey === key) setSortAsc((p) => !p)
    else { setSortKey(key); setSortAsc(false) }
  }

  function sortArrow(key: SortKey) {
    if (sortKey !== key) return <span className="text-app-faint ml-0.5">↕</span>
    return <span className="text-app-teal ml-0.5">{sortAsc ? '↑' : '↓'}</span>
  }

  // CSV processing
  const processCSV = useCallback(async (text: string) => {
    const result = parseCSVImport(text, transactions, merchantMap)
    result.transactions.forEach((tx) => addTransaction(tx))
    result.confirmedIncome.forEach((ci) => addConfirmedIncome(ci))

    if (result.needsCategorization.length > 0 && settings.anthropicKey) {
      await aiCategorize(
        result.needsCategorization,
        settings.anthropicKey,
        categories,
        learnMerchant,
        batchUpdateTransactions,
        toast,
      )
    }
    toast(`Imported ${result.added}, skipped ${result.dupes} duplicates.`)
  }, [transactions, merchantMap, settings.anthropicKey, categories, addTransaction, addConfirmedIncome, learnMerchant, batchUpdateTransactions, toast])

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => processCSV(ev.target?.result as string)
    reader.readAsText(file)
    e.target.value = ''
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files?.[0]
    if (!file || !file.name.endsWith('.csv')) {
      toast('Please drop a .csv file.')
      return
    }
    const reader = new FileReader()
    reader.onload = (ev) => processCSV(ev.target?.result as string)
    reader.readAsText(file)
  }

  // Re-categorize all
  function handleRecategorize() {
    let count = 0
    const updates: Array<{ id: string; data: Partial<Transaction> }> = []
    transactions.forEach((t) => {
      if (t.category === 'income') return
      const mk = merchantMap[merchantKey(t.desc)]
      const auto = mk ?? autoCategory(t.desc)
      if (auto && (t.category === 'misc' || t.needsCat)) {
        updates.push({ id: t.id, data: { category: auto, needsCat: false } })
        count++
      }
    })
    if (updates.length) batchUpdateTransactions(updates)
    toast(`Re-categorized ${count} transaction${count !== 1 ? 's' : ''}.`)
  }

  // ── By Category view data ──────────────────────────────────────────────────
  const byCatData = useMemo(() => {
    const spend = spendByCategory(monthTxs, selectedMonth)
    const total = Object.values(spend).reduce((a, b) => a + b, 0)
    return Object.entries(spend)
      .sort(([, a], [, b]) => b - a)
      .map(([catId, amt]) => ({
        catId,
        cat: catById(categories, catId),
        amt,
        pct: total > 0 ? amt / total : 0,
      }))
  }, [monthTxs, selectedMonth, categories])

  const byCatTotal = useMemo(() => byCatData.reduce((s, r) => s + r.amt, 0), [byCatData])

  // ── Trend view data ────────────────────────────────────────────────────────
  const trendMonths = useMemo(() => last6Months(), [])
  const trendCats = useMemo(() => {
    const ids = new Set<string>()
    trendMonths.forEach((mk) => {
      transactions
        .filter((t) => monthKey(t.date) === mk && t.amount < 0 && t.category !== 'income')
        .forEach((t) => ids.add(t.category))
    })
    return [...ids].map((id) => catById(categories, id))
  }, [trendMonths, transactions, categories])

  const trendData = useMemo(() => {
    return trendMonths.map((mk) => {
      const row: Record<string, number | string> = { name: monthLabel(mk).split(' ')[0] }
      trendCats.forEach((cat) => {
        row[cat.id] = transactions
          .filter((t) => monthKey(t.date) === mk && t.amount < 0 && t.category === cat.id)
          .reduce((s, t) => s + Math.abs(t.amount), 0)
      })
      return row
    })
  }, [trendMonths, trendCats, transactions])

  return (
    <div>
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv"
        className="hidden"
        onChange={handleFileChange}
      />

      <PageHeader
        title="Transactions"
        actions={
          <>
            <Button variant="default" onClick={() => fileInputRef.current?.click()}>
              Import CSV
            </Button>
            <Button variant="default" onClick={handleRecategorize}>
              Re-categorize
            </Button>
            <Button variant="primary" onClick={() => openModal(<QuickAddModal />)}>
              + Add
            </Button>
          </>
        }
      />

      {/* Drag-drop zone */}
      <Card
        className={`mb-4 border-dashed border-2 transition-colors ${dragOver ? 'border-app-teal bg-[#0c1a17]' : 'border-app-border2'}`}
      >
        <div
          className="py-5 text-center cursor-pointer"
          onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <div className="text-2xl mb-2 opacity-50">📂</div>
          <p className="text-sm text-app-muted">
            Drag & drop your BMO CSV here, or click <span className="text-app-teal">Import CSV</span> above.
          </p>
          <p className="text-xs text-app-faint mt-1">Columns auto-detected · Duplicates skipped</p>
        </div>
      </Card>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <Seg
          options={[
            { value: 'granular', label: 'Granular' },
            { value: 'category', label: 'By Category' },
            { value: 'trend', label: 'Trend' },
          ]}
          value={view}
          onChange={setView}
        />
        <input
          type="text"
          placeholder="Search…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ width: 180 }}
        />
        <select
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(e.target.value)}
          style={{ width: 140 }}
        >
          {months.map((mk) => (
            <option key={mk} value={mk}>{monthLabel(mk)}</option>
          ))}
        </select>
      </div>

      {/* ── Granular View ──────────────────────────────────────────────────── */}
      {view === 'granular' && (
        <Card>
          {sorted.length === 0 ? (
            <Empty title="No transactions" sub="Import a CSV or add one manually." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-app-border">
                    {(
                      [
                        { key: 'date', label: 'Date' },
                        { key: 'desc', label: 'Description' },
                        { key: 'category', label: 'Category' },
                        { key: 'method', label: 'Method' },
                        { key: 'amount', label: 'Amount' },
                      ] as { key: SortKey | 'method'; label: string }[]
                    ).map(({ key, label }) => (
                      <th
                        key={key}
                        className="text-left py-2 px-2 text-[11px] uppercase tracking-wide text-app-muted font-semibold cursor-pointer select-none hover:text-app-text transition-colors"
                        onClick={() => key !== 'method' && handleSort(key as SortKey)}
                      >
                        {label}{key !== 'method' && sortArrow(key as SortKey)}
                      </th>
                    ))}
                    <th className="py-2 px-2 w-8" />
                  </tr>
                </thead>
                <tbody>
                  {sorted.map((tx) => {
                    const cat = catById(categories, tx.category)
                    const isPos = tx.amount > 0
                    return (
                      <tr
                        key={tx.id}
                        className={`border-b border-app-border hover:bg-app-bg2 transition-colors ${tx.lowConf ? 'relative' : ''}`}
                      >
                        <td className="py-2 px-2 text-app-muted num whitespace-nowrap">{tx.date}</td>
                        <td className="py-2 px-2 max-w-[220px] truncate">
                          <div className="flex items-center gap-1.5">
                            {tx.lowConf && (
                              <span
                                className="w-1.5 h-1.5 rounded-full bg-app-amber inline-block flex-shrink-0"
                                title="Low confidence category"
                              />
                            )}
                            <span className="truncate">{tx.desc}</span>
                          </div>
                          {tx.note && <div className="text-[11px] text-app-faint truncate">{tx.note}</div>}
                        </td>
                        <td className="py-2 px-2">
                          <CatTag
                            cat={cat}
                            flagDot={tx.lowConf}
                            onClick={() => openModal(
                              <CategoryEditModal tx={tx} onClose={() => {}} />
                            )}
                          />
                        </td>
                        <td className="py-2 px-2 text-app-muted capitalize">{tx.method || 'card'}</td>
                        <td className="py-2 px-2 num whitespace-nowrap" style={{ color: isPos ? '#00d4aa' : '#ff4d4d' }}>
                          {fmt(tx.amount)}
                        </td>
                        <td className="py-2 px-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openModal(<FullEditModal tx={tx} />)}
                            className="px-1.5"
                          >
                            ⋯
                          </Button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* ── By Category View ───────────────────────────────────────────────── */}
      {view === 'category' && (
        <Card>
          {byCatData.length === 0 ? (
            <Empty title="No expense data" sub="No expenses found for this month." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-app-border">
                    <th className="text-left py-2 px-2 text-[11px] uppercase tracking-wide text-app-muted font-semibold">Category</th>
                    <th className="text-right py-2 px-2 text-[11px] uppercase tracking-wide text-app-muted font-semibold">Spent</th>
                    <th className="text-right py-2 px-2 text-[11px] uppercase tracking-wide text-app-muted font-semibold">% of Total</th>
                    <th className="py-2 px-2 text-[11px] uppercase tracking-wide text-app-muted font-semibold">Share</th>
                  </tr>
                </thead>
                <tbody>
                  {byCatData.map(({ cat, amt, pct }) => (
                    <tr key={cat.id} className="border-b border-app-border hover:bg-app-bg2 transition-colors">
                      <td className="py-2 px-2">
                        <CatTag cat={cat} />
                      </td>
                      <td className="py-2 px-2 text-right num">{fmt(amt)}</td>
                      <td className="py-2 px-2 text-right text-app-muted num">{(pct * 100).toFixed(1)}%</td>
                      <td className="py-2 px-2 w-32">
                        <div className="h-1.5 bg-app-bg rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-[width] duration-500"
                            style={{ width: `${(pct * 100).toFixed(1)}%`, background: cat.color }}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                  {/* Total row */}
                  <tr className="border-t-2 border-app-border2 font-semibold">
                    <td className="py-2 px-2 text-app-muted">Total</td>
                    <td className="py-2 px-2 text-right num">{fmt(byCatTotal)}</td>
                    <td className="py-2 px-2 text-right text-app-muted">100%</td>
                    <td />
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* ── Trend View ─────────────────────────────────────────────────────── */}
      {view === 'trend' && (
        <Card>
          {trendCats.length === 0 ? (
            <Empty title="No trend data" sub="Not enough months of data yet." />
          ) : (
            <ResponsiveContainer width="100%" height={380}>
              <LineChart data={trendData}>
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: CHART_TICK_COLOR }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={formatYAxis}
                  tick={{ fontSize: 11, fill: CHART_TICK_COLOR }}
                  axisLine={false}
                  tickLine={false}
                  width={52}
                />
                <Tooltip
                  contentStyle={darkTooltipStyle}
                  formatter={(value: number, name: string) => [formatTooltipValue(value), name]}
                  cursor={{ stroke: '#34343f' }}
                />
                <Legend
                  iconType="circle"
                  iconSize={7}
                  wrapperStyle={{ fontSize: 11, color: CHART_TICK_COLOR }}
                />
                {trendCats.map((cat) => (
                  <Line
                    key={cat.id}
                    type="monotone"
                    dataKey={cat.id}
                    name={`${cat.icon} ${cat.name}`}
                    stroke={cat.color}
                    strokeWidth={1.5}
                    dot={{ r: 3, fill: cat.color }}
                    activeDot={{ r: 5 }}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          )}
        </Card>
      )}
    </div>
  )
}
