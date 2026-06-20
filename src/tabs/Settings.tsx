import React, { useState, useRef } from 'react'
import { useStore } from '../store/useStore'
import { fmt, todayISO, confirmedIncomeForMonth } from '../lib/utils'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Note } from '../components/ui/Note'
import { ModalActions } from '../components/ui/ModalActions'
import { FormField } from '../components/ui/FormField'
import { Eyebrow } from '../components/ui/Eyebrow'
import { CatTag } from '../components/ui/CatTag'
import { PageHeader } from '../components/PageHeader'
import { useModal } from '../contexts/ModalContext'
import { useToast } from '../contexts/ToastContext'
import type { Category, AppData } from '../types'

// ─── Edit Category Modal ──────────────────────────────────────────────────────

function EditCategoryModal({ cat }: { cat: Category }) {
  const { closeModal } = useModal()
  const { toast } = useToast()
  const updateCategory = useStore((s) => s.updateCategory)

  const [name, setName] = useState(cat.name)
  const [icon, setIcon] = useState(cat.icon)
  const [color, setColor] = useState(cat.color)

  function handleSave() {
    if (!name.trim()) return
    updateCategory(cat.id, { name: name.trim(), icon, color })
    toast('Category updated.')
    closeModal()
  }

  return (
    <div>
      <h2 className="text-base font-semibold mb-4">Edit Category</h2>
      <FormField label="Name">
        <input type="text" value={name} onChange={(e) => setName(e.target.value)} />
      </FormField>
      <FormField label="Icon (emoji)">
        <input type="text" value={icon} onChange={(e) => setIcon(e.target.value)} placeholder="e.g. 🍔" />
      </FormField>
      <FormField label="Color">
        <input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
      </FormField>
      <ModalActions onSave={handleSave} saveLabel="Save" />
    </div>
  )
}

// ─── Add Category Modal ───────────────────────────────────────────────────────

function AddCategoryModal() {
  const { closeModal } = useModal()
  const { toast } = useToast()
  const addCategory = useStore((s) => s.addCategory)

  const [name, setName] = useState('')
  const [icon, setIcon] = useState('')
  const [color, setColor] = useState('#8a8a96')

  function handleSave() {
    if (!name.trim()) return
    addCategory({ name: name.trim(), icon, color })
    toast('Category added.')
    closeModal()
  }

  return (
    <div>
      <h2 className="text-base font-semibold mb-4">Add Category</h2>
      <FormField label="Name">
        <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Subscriptions" />
      </FormField>
      <FormField label="Icon (emoji)">
        <input type="text" value={icon} onChange={(e) => setIcon(e.target.value)} placeholder="e.g. 📺" />
      </FormField>
      <FormField label="Color">
        <input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
      </FormField>
      <ModalActions onSave={handleSave} saveLabel="Add" />
    </div>
  )
}

// ─── Reset Confirm Modal ──────────────────────────────────────────────────────

function ResetConfirmModal() {
  const { closeModal } = useModal()
  const { toast } = useToast()
  const reset = useStore((s) => s.reset)

  function handleReset() {
    reset()
    toast('All data reset to defaults.')
    closeModal()
  }

  return (
    <div>
      <h2 className="text-base font-semibold mb-3">Reset everything?</h2>
      <p className="text-sm text-app-muted mb-4">
        This will erase all transactions, income, loans, investments, and settings and restore
        factory defaults. <strong className="text-app-red">This cannot be undone.</strong>
      </p>
      <div className="flex justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={closeModal}>Cancel</Button>
        <Button variant="danger" size="sm" onClick={handleReset}>Yes, reset everything</Button>
      </div>
    </div>
  )
}

// ─── Settings Tab ─────────────────────────────────────────────────────────────

export function Settings() {
  const { openModal } = useModal()
  const { toast } = useToast()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const settings = useStore((s) => s.settings)
  const rent = useStore((s) => s.rent)
  const loans = useStore((s) => s.loans)
  const categories = useStore((s) => s.categories)
  const transactions = useStore((s) => s.transactions)
  const confirmedIncome = useStore((s) => s.confirmedIncome)
  const investments = useStore((s) => s.investments)

  const setSettings = useStore((s) => s.setSettings)
  const setRent = useStore((s) => s.setRent)
  const setLoanField = useStore((s) => s.setLoanField)
  const setLoanStatus = useStore((s) => s.setLoanStatus)
  const deleteCategory = useStore((s) => s.deleteCategory)
  const importData = useStore((s) => s.importData)

  // ── API keys state ─────────────────────────────────────────────────────────
  const [anthropicKey, setAnthropicKey] = useState(settings.anthropicKey)
  const [alphaKey, setAlphaKey] = useState(settings.alphaKey)

  function saveKeys() {
    setSettings({ anthropicKey, alphaKey })
    toast('API keys saved.')
  }

  // ── Balances & rent state ──────────────────────────────────────────────────
  const [checking, setChecking] = useState(String(settings.checking))
  const [savings, setSavings] = useState(String(settings.savings))
  const [curRent, setCurRent] = useState(String(rent.current))
  const [newAmt, setNewAmt] = useState(String(rent.newAmt))
  const [newStart, setNewStart] = useState(rent.newStart)
  const [utilities, setUtilities] = useState(String(rent.utilities))

  function saveBalances() {
    setSettings({
      checking: parseFloat(checking) || settings.checking,
      savings: parseFloat(savings) || settings.savings,
    })
    setRent({
      current: parseFloat(curRent) || rent.current,
      newAmt: parseFloat(newAmt) || rent.newAmt,
      newStart,
      utilities: parseFloat(utilities) || rent.utilities,
    })
    toast('Balances & rent saved.')
  }

  // ── Loan settings state ────────────────────────────────────────────────────
  // Sub loan
  const [subBalance, setSubBalance] = useState(String(loans.sub.balance))
  const [subOrigPrincipal, setSubOrigPrincipal] = useState(String(loans.sub.originalPrincipal))
  const [subRate, setSubRate] = useState(String(loans.sub.rate))
  const [subStatus, setSubStatus] = useState(loans.sub.status)

  // Unsub loan
  const [unsubPrincipal, setUnsubPrincipal] = useState(String(loans.unsub.principal))
  const [unsubOrigPrincipal, setUnsubOrigPrincipal] = useState(String(loans.unsub.originalPrincipal))
  const [unsubInterest, setUnsubInterest] = useState(String(loans.unsub.outstandingInterest))
  const [unsubAsOf, setUnsubAsOf] = useState(loans.unsub.interestAsOf)
  const [unsubRate, setUnsubRate] = useState(String(loans.unsub.rate))
  const [unsubStatus, setUnsubStatus] = useState(loans.unsub.status)

  function saveLoans() {
    setLoanField('sub', 'balance', parseFloat(subBalance) || loans.sub.balance)
    setLoanField('sub', 'originalPrincipal', parseFloat(subOrigPrincipal) || loans.sub.originalPrincipal)
    setLoanField('sub', 'rate', parseFloat(subRate) || loans.sub.rate)
    setLoanStatus('sub', subStatus)
    setLoanField('unsub', 'principal', parseFloat(unsubPrincipal) || loans.unsub.principal)
    setLoanField('unsub', 'originalPrincipal', parseFloat(unsubOrigPrincipal) || loans.unsub.originalPrincipal)
    setLoanField('unsub', 'outstandingInterest', parseFloat(unsubInterest) || 0)
    setLoanField('unsub', 'interestAsOf', unsubAsOf)
    setLoanField('unsub', 'rate', parseFloat(unsubRate) || loans.unsub.rate)
    setLoanStatus('unsub', unsubStatus)
    toast('Loan settings saved.')
  }

  // ── Data export / import ───────────────────────────────────────────────────
  function handleExport() {
    const state = useStore.getState()
    const json = JSON.stringify(state, null, 2)
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `ledger-backup-${todayISO()}.json`
    a.click()
    URL.revokeObjectURL(url)
    toast('Backup downloaded.')
  }

  function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      try {
        const data: Partial<AppData> = JSON.parse(ev.target?.result as string)
        importData(data)
        toast('Data imported successfully.')
      } catch {
        toast('Failed to parse backup file.')
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  // ── Stats for data card ────────────────────────────────────────────────────
  const txCount = transactions.length
  const incomeCount = confirmedIncome.length
  const investCount = investments.length

  return (
    <div>
      <PageHeader eyebrow="Configuration" title="Settings" />

      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        className="hidden"
        onChange={handleImportFile}
      />

      {/* Two-column top row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
        {/* API keys */}
        <Card>
          <Eyebrow className="mb-3">API keys</Eyebrow>
          <FormField label="Anthropic API key">
            <input
              type="password"
              value={anthropicKey}
              onChange={(e) => setAnthropicKey(e.target.value)}
              placeholder="sk-ant-…"
              autoComplete="off"
            />
          </FormField>
          <FormField label="Alpha Vantage API key">
            <input
              type="password"
              value={alphaKey}
              onChange={(e) => setAlphaKey(e.target.value)}
              placeholder="Your free key from alphavantage.co"
              autoComplete="off"
            />
          </FormField>
          <div className="flex justify-end mb-3">
            <Button variant="primary" onClick={saveKeys}>Save keys</Button>
          </div>
          <Note type="amber">
            Keys are stored in this browser's localStorage only. The Anthropic call runs
            client-side — fine for a local personal file, don't host publicly with keys saved.
          </Note>
        </Card>

        {/* Balances & rent */}
        <Card>
          <Eyebrow className="mb-3">Balances &amp; rent</Eyebrow>
          <div className="grid grid-cols-2 gap-x-3">
            <FormField label="Checking ($)">
              <input
                type="number"
                step="0.01"
                value={checking}
                onChange={(e) => setChecking(e.target.value)}
              />
            </FormField>
            <FormField label="Savings / HYSA ($)">
              <input
                type="number"
                step="0.01"
                value={savings}
                onChange={(e) => setSavings(e.target.value)}
              />
            </FormField>
            <FormField label="Current rent ($)">
              <input
                type="number"
                step="0.01"
                value={curRent}
                onChange={(e) => setCurRent(e.target.value)}
              />
            </FormField>
            <FormField label="New rent ($)">
              <input
                type="number"
                step="0.01"
                value={newAmt}
                onChange={(e) => setNewAmt(e.target.value)}
              />
            </FormField>
            <FormField label="New rent starts">
              <input
                type="date"
                value={newStart}
                onChange={(e) => setNewStart(e.target.value)}
              />
            </FormField>
            <FormField label="Utilities ($)">
              <input
                type="number"
                step="0.01"
                value={utilities}
                onChange={(e) => setUtilities(e.target.value)}
              />
            </FormField>
          </div>
          <div className="flex justify-end">
            <Button variant="primary" onClick={saveBalances}>Save</Button>
          </div>
        </Card>
      </div>

      {/* Categories card */}
      <Card className="mb-4">
        <div className="flex items-center justify-between mb-3">
          <Eyebrow>Categories</Eyebrow>
          <Button variant="ghost" size="sm" onClick={() => openModal(<AddCategoryModal />)}>
            + Add
          </Button>
        </div>
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => {
            const canDelete = cat.id !== 'income' && cat.id !== 'misc'
            return (
              <div
                key={cat.id}
                className="flex items-center gap-1 bg-app-bg2 border border-app-border rounded-full pl-2 pr-1 py-0.5"
                style={{ borderColor: cat.color + '44' }}
              >
                <CatTag cat={cat} />
                <button
                  onClick={() => openModal(<EditCategoryModal cat={cat} />)}
                  className="text-app-faint hover:text-app-text transition-colors text-xs bg-transparent border-none cursor-pointer px-0.5"
                  title="Edit"
                >
                  ✎
                </button>
                {canDelete && (
                  <button
                    onClick={() => {
                      deleteCategory(cat.id)
                      toast(`Category "${cat.name}" deleted — transactions moved to misc.`)
                    }}
                    className="text-app-faint hover:text-app-red transition-colors text-xs bg-transparent border-none cursor-pointer px-0.5"
                    title="Delete"
                  >
                    ✕
                  </button>
                )}
              </div>
            )
          })}
        </div>
      </Card>

      {/* Data card */}
      <Card className="mb-4">
        <Eyebrow className="mb-3">Data management</Eyebrow>
        <div className="flex flex-wrap gap-2 mb-3">
          <Button variant="default" onClick={handleExport}>
            Export backup (JSON)
          </Button>
          <Button variant="default" onClick={() => fileInputRef.current?.click()}>
            Import backup
          </Button>
          <Button variant="danger" onClick={() => openModal(<ResetConfirmModal />)}>
            Reset everything
          </Button>
        </div>
        <p className="text-[11px] text-app-faint">
          {txCount} transaction{txCount !== 1 ? 's' : ''} · {incomeCount} income entr{incomeCount !== 1 ? 'ies' : 'y'} · {investCount} position{investCount !== 1 ? 's' : ''}
        </p>
      </Card>

      {/* Loan settings card */}
      <Card>
        <Eyebrow className="mb-4">Loan settings</Eyebrow>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Subsidized */}
          <div>
            <div className="text-sm font-semibold mb-3 text-app-teal">{loans.sub.name} (Subsidized)</div>
            <div className="grid grid-cols-2 gap-x-3">
              <FormField label="Current balance ($)">
                <input
                  type="number"
                  step="0.01"
                  value={subBalance}
                  onChange={(e) => setSubBalance(e.target.value)}
                />
              </FormField>
              <FormField label="Original principal ($)">
                <input
                  type="number"
                  step="0.01"
                  value={subOrigPrincipal}
                  onChange={(e) => setSubOrigPrincipal(e.target.value)}
                />
              </FormField>
              <FormField label="Interest rate (%)">
                <input
                  type="number"
                  step="0.001"
                  value={subRate}
                  onChange={(e) => setSubRate(e.target.value)}
                />
              </FormField>
              <FormField label="Status">
                <select value={subStatus} onChange={(e) => setSubStatus(e.target.value as typeof loans.sub.status)}>
                  <option value="inschool">In-school</option>
                  <option value="grace">Grace period</option>
                  <option value="repayment">Repayment</option>
                  <option value="paused">Paused</option>
                </select>
              </FormField>
            </div>
          </div>

          {/* Unsubsidized */}
          <div>
            <div className="text-sm font-semibold mb-3 text-app-amber">{loans.unsub.name} (Unsubsidized)</div>
            <div className="grid grid-cols-2 gap-x-3">
              <FormField label="Principal ($)">
                <input
                  type="number"
                  step="0.01"
                  value={unsubPrincipal}
                  onChange={(e) => setUnsubPrincipal(e.target.value)}
                />
              </FormField>
              <FormField label="Original principal ($)">
                <input
                  type="number"
                  step="0.01"
                  value={unsubOrigPrincipal}
                  onChange={(e) => setUnsubOrigPrincipal(e.target.value)}
                />
              </FormField>
              <FormField label="Outstanding interest ($)">
                <input
                  type="number"
                  step="0.01"
                  value={unsubInterest}
                  onChange={(e) => setUnsubInterest(e.target.value)}
                />
              </FormField>
              <FormField label="Interest as-of date">
                <input
                  type="date"
                  value={unsubAsOf}
                  onChange={(e) => setUnsubAsOf(e.target.value)}
                />
              </FormField>
              <FormField label="Interest rate (%)">
                <input
                  type="number"
                  step="0.001"
                  value={unsubRate}
                  onChange={(e) => setUnsubRate(e.target.value)}
                />
              </FormField>
              <FormField label="Status">
                <select value={unsubStatus} onChange={(e) => setUnsubStatus(e.target.value)}>
                  <option value="inschool">In-school</option>
                  <option value="grace">Grace period</option>
                  <option value="repayment">Repayment</option>
                  <option value="paused">Paused</option>
                </select>
              </FormField>
            </div>
          </div>
        </div>
        <div className="flex justify-end mt-2">
          <Button variant="primary" onClick={saveLoans}>Save loans</Button>
        </div>
      </Card>
    </div>
  )
}
