import type { Transaction } from '../types'
import { merchantKey } from './utils'

interface CatRule {
  cat: string
  match: RegExp
}

export const CAT_RULES: CatRule[] = [
  { cat: 'housing',       match: /campustown|rent|crs campus|university group/i },
  { cat: 'transport',     match: /uber|lyft|veo|metra|divvy|shell oil|circle k|bp |marathon|speedway|gas/i },
  { cat: 'groceries',     match: /walmart|wm super|jewel|mariano|aldi|target|whole foods|trader joe|costco|sam.s club|grocery|market/i },
  { cat: 'dining',        match: /taco bell|mcdonald|panera|chick.fil|domino|jimmy john|subway|cane|panda express|potbelly|noodles|portillo|whataburger|wingstop|shawarma|cafe|grill|shake shack|dunkin|starbucks|dutch bros/i },
  { cat: 'goingout',      match: /liquor|wine|spirits|bar |nightclub|venue|ticketmaster|stubhub|concert/i },
  { cat: 'subs',          match: /apple\.com\/bill|claude|openai|chatgpt|netflix|spotify|hulu|disney|amazon prime|google one|planet fitness|youtube|github|vercel/i },
  { cat: 'health',        match: /walgreen|cvs|rite aid|pharmacy|urgent care|dental|vision|doctor|clinic/i },
  { cat: 'shopping',      match: /amazon|ebay|etsy|h&m|zara|uniqlo|gap |old navy|best buy/i },
  { cat: 'entertainment', match: /amc |regal|cinemark|bowling|arcade|museum/i },
  { cat: 'carmaint',      match: /jiffy lube|autozone|o.reilly|advance auto|firestone|midas|car wash|parking/i },
  { cat: 'education',     match: /university|college|tuition|pearson|chegg|coursera/i },
  { cat: 'debt',          match: /loan|sallie mae|navient|great lakes|nelnet|credit card payment/i },
  { cat: 'misc',          match: /zelle|venmo|cash app|paypal|transfer|insurance|laundry|serviceworks/i },
]

export function autoCategory(desc: string): string | null {
  for (const rule of CAT_RULES) {
    if (rule.match.test(desc)) return rule.cat
  }
  return null
}

export async function aiCategorize(
  txns: Transaction[],
  anthropicKey: string,
  categories: Array<{ id: string }>,
  onLearn: (key: string, catId: string) => void,
  onUpdate: (updates: Array<{ id: string; data: Partial<Transaction> }>) => void,
  onToast: (msg: string) => void
): Promise<void> {
  onToast(`Categorizing ${txns.length} transactions with Claude…`)
  const merchants = [...new Set(txns.map((t) => merchantKey(t.desc)))]
  const catList = categories.filter((c) => c.id !== 'income').map((c) => c.id).join(', ')
  const sys = `You categorize bank transactions. Return ONLY a JSON array, no prose. For each merchant return {"merchant":"...","category":"<id>","confidence":0-1}. Valid category ids: ${catList}. Use "misc" only if truly unclear.`
  const user = 'Merchants:\n' + merchants.map((m) => '- ' + m).join('\n')

  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': anthropicKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 1024,
        system: sys,
        messages: [{ role: 'user', content: user }],
      }),
    })

    if (!res.ok) {
      onToast('API error — check key in Settings')
      return
    }

    const data = await res.json()
    let text = (data.content ?? [])
      .filter((b: { type: string }) => b.type === 'text')
      .map((b: { text: string }) => b.text)
      .join('')
    text = text.replace(/```json|```/g, '').trim()

    const arr: Array<{ merchant: string; category: string; confidence: number }> = JSON.parse(text)
    const map = new Map(arr.map((o) => [o.merchant, o]))

    const updates: Array<{ id: string; data: Partial<Transaction> }> = []
    for (const t of txns) {
      const r = map.get(merchantKey(t.desc))
      if (r && categories.some((c) => c.id === r.category)) {
        updates.push({
          id: t.id,
          data: { category: r.category, needsCat: false, lowConf: r.confidence < 0.7 },
        })
        if (r.confidence >= 0.85) onLearn(merchantKey(t.desc), r.category)
      }
    }

    onUpdate(updates)
    onToast('Auto-categorized. Amber dots = low confidence.')
  } catch {
    onToast('Categorization failed — review manually')
  }
}
