import type { Transaction, ConfirmedIncome } from '../types'
import { uid, monthKey } from './utils'
import { autoCategory } from './categorize'
import { merchantKey } from './utils'

function parseCSVText(text: string): string[][] {
  const lines = text.split(/\r?\n/).filter((l) => l.trim())
  return lines.map((l) => {
    const out: string[] = []
    let cur = '', q = false
    for (let i = 0; i < l.length; i++) {
      const ch = l[i]
      if (ch === '"') {
        if (q && l[i + 1] === '"') { cur += '"'; i++ }
        else q = !q
      } else if (ch === ',' && !q) {
        out.push(cur); cur = ''
      } else {
        cur += ch
      }
    }
    out.push(cur)
    return out.map((s) => s.trim())
  })
}

function normDate(s: string): string | null {
  s = String(s).trim()
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (m) return `${m[1]}-${m[2]}-${m[3]}`
  m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/)
  if (m) {
    let [, a, b, y] = m
    if (y.length === 2) y = '20' + y
    return `${y}-${String(a).padStart(2, '0')}-${String(b).padStart(2, '0')}`
  }
  const d = new Date(s)
  if (!isNaN(d.getTime())) return d.toISOString().slice(0, 10)
  return null
}

export interface ImportResult {
  transactions: Transaction[]
  confirmedIncome: ConfirmedIncome[]
  added: number
  dupes: number
  needsCategorization: Transaction[]
}

export function parseCSVImport(
  text: string,
  existingTransactions: Transaction[],
  merchantMap: Record<string, string>
): ImportResult {
  const rows = parseCSVText(text)
  if (!rows.length) return { transactions: [], confirmedIncome: [], added: 0, dupes: 0, needsCategorization: [] }

  const header = rows[0].map((h) => h.toLowerCase())
  const hasHeader = header.some((h) => /date|desc|amount|debit|credit|balance|transaction/.test(h))
  const body = hasHeader ? rows.slice(1) : rows

  const idx = { date: -1, desc: -1, amount: -1, debit: -1, credit: -1 }
  if (hasHeader) {
    header.forEach((h, i) => {
      if (/date/.test(h) && idx.date < 0) idx.date = i
      if (/desc|narrative|detail|transaction/.test(h) && idx.desc < 0) idx.desc = i
      if (/^amount|transaction amount/.test(h)) idx.amount = i
      if (/debit|withdrawal/.test(h)) idx.debit = i
      if (/credit|deposit/.test(h)) idx.credit = i
    })
  }
  if (idx.date < 0) idx.date = 0
  if (idx.desc < 0) idx.desc = 1

  const newTransactions: Transaction[] = []
  const newIncome: ConfirmedIncome[] = []
  const needsCategorization: Transaction[] = []
  let added = 0, dupes = 0

  for (const r of body) {
    if (r.length < 2) continue
    const dateRaw = r[idx.date]
    const desc = r[idx.desc] || '(no description)'

    let amt: number
    if (idx.amount >= 0) {
      amt = parseFloat(String(r[idx.amount]).replace(/[$,]/g, ''))
    } else if (idx.debit >= 0 || idx.credit >= 0) {
      const d = parseFloat(String(r[idx.debit] ?? '').replace(/[$,]/g, '')) || 0
      const c = parseFloat(String(r[idx.credit] ?? '').replace(/[$,]/g, '')) || 0
      amt = c - d
    } else {
      amt = parseFloat(String(r[2] ?? '').replace(/[$,]/g, ''))
    }
    if (isNaN(amt)) continue

    const date = normDate(dateRaw)
    if (!date) continue

    const dup = existingTransactions.some(
      (t) => t.date === date && Math.abs(t.amount - amt) < 0.005 && t.desc === desc
    )
    if (dup) { dupes++; continue }

    const isIncome = amt > 0
    const mapped = merchantMap[merchantKey(desc)]
    const autoCat = !isIncome ? autoCategory(desc) : null
    const category = isIncome ? 'income' : (mapped ?? autoCat ?? 'misc')
    const needsCat = !isIncome && !mapped && !autoCat

    const tx: Transaction = {
      id: uid(), date, desc, amount: amt, category, method: 'card', note: '', needsCat,
    }

    if (isIncome) {
      newIncome.push({ id: uid(), date, amount: amt, source: desc, kind: 'other' })
    }

    newTransactions.push(tx)
    if (needsCat) needsCategorization.push(tx)
    added++
  }

  return { transactions: newTransactions, confirmedIncome: newIncome, added, dupes, needsCategorization }
}
