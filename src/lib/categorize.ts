import type { Rules } from '../types'

interface CategoryDef {
  name: string
  color: string
  keywords: string[]
}

// Order matters: the first category whose keyword matches wins.
// e.g. "Uber Eats" must hit Dining before "uber" hits Transport.
export const CATEGORIES: CategoryDef[] = [
  { name: 'Income', color: '#16a34a', keywords: ['payroll', 'salary', 'direct dep', 'paycheck', 'refund', 'interest paid', 'dividend'] },
  { name: 'Transfers', color: '#94a3b8', keywords: ['transfer', 'zelle', 'venmo', 'cash app', 'paypal transfer', 'credit card payment'] },
  { name: 'Housing', color: '#7c3aed', keywords: ['rent', 'mortgage', 'apartment', 'property mgmt', 'hoa'] },
  { name: 'Subscriptions', color: '#db2777', keywords: ['netflix', 'spotify', 'hulu', 'disney+', 'disney plus', 'icloud', 'apple.com/bill', 'youtube premium', 'prime video', 'amazon prime', 'chatgpt', 'adobe', 'max.com'] },
  { name: 'Dining', color: '#ea580c', keywords: ['uber eats', 'doordash', 'grubhub', 'starbucks', 'dunkin', 'mcdonald', 'chipotle', 'chick-fil-a', 'subway', 'pizza', 'restaurant', 'cafe', 'coffee', 'taco', 'panera', 'burger'] },
  { name: 'Groceries', color: '#65a30d', keywords: ['kroger', 'trader joe', 'whole foods', 'aldi', 'publix', 'harris teeter', 'food lion', 'costco', 'safeway', 'wegmans', 'grocery', 'market', 'patel brothers', 'h mart'] },
  { name: 'Transport', color: '#0891b2', keywords: ['uber', 'lyft', 'shell', 'exxon', 'chevron', 'sunoco', 'circle k', 'gas station', 'parking', 'transit', 'metro', 'toll', 'auto insurance', 'geico'] },
  { name: 'Utilities', color: '#2563eb', keywords: ['electric', 'duke energy', 'water', 'internet', 'comcast', 'xfinity', 'spectrum', 'verizon', 'at&t', 't-mobile', 'utility', 'piedmont natural gas'] },
  { name: 'Health', color: '#0d9488', keywords: ['pharmacy', 'cvs', 'walgreens', 'doctor', 'clinic', 'dental', 'hospital', 'medical', 'gym', 'planet fitness', 'ymca'] },
  { name: 'Entertainment', color: '#9333ea', keywords: ['amc', 'cinema', 'movie', 'steam', 'playstation', 'xbox', 'ticketmaster', 'concert', 'bowling', 'museum'] },
  { name: 'Travel', color: '#0284c7', keywords: ['airline', 'airlines', 'delta air', 'american air', 'southwest', 'united air', 'hotel', 'airbnb', 'marriott', 'hilton', 'expedia', 'booking.com'] },
  { name: 'Shopping', color: '#ca8a04', keywords: ['amazon', 'amzn', 'target', 'walmart', 'best buy', 'etsy', 'ebay', 'macy', 'tj maxx', 'marshalls', 'ikea', 'sephora', 'ulta'] },
  { name: 'Other', color: '#78716c', keywords: [] },
]

export const CATEGORY_NAMES = CATEGORIES.map((c) => c.name)

/** Categories that count as spending (for charts and budgets). */
export const EXPENSE_CATEGORIES = CATEGORY_NAMES.filter((c) => c !== 'Income' && c !== 'Transfers')

export function categoryColor(name: string): string {
  return CATEGORIES.find((c) => c.name === name)?.color ?? '#78716c'
}

/**
 * A rough "merchant identity" for a description, so a manual fix to
 * "STARBUCKS #1234 CHARLOTTE" also applies to "STARBUCKS #987 CHARLOTTE".
 */
export function merchantKey(description: string): string {
  return description
    .toLowerCase()
    .replace(/[^a-z& ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .slice(0, 2)
    .join(' ')
}

/** Keyword must start at a word boundary, so "rent" doesn't match "current". */
function startsWord(text: string, keyword: string): boolean {
  let i = text.indexOf(keyword)
  while (i !== -1) {
    if (!/[a-z0-9]/.test(text[i - 1] ?? ' ')) return true
    i = text.indexOf(keyword, i + 1)
  }
  return false
}

export function categorize(description: string, amount: number, rules: Rules = {}): string {
  const learned = rules[merchantKey(description)]
  if (learned) return learned

  const d = ` ${description.toLowerCase()}`
  for (const cat of CATEGORIES) {
    if (cat.keywords.some((k) => startsWord(d, k))) return cat.name
  }
  return amount > 0 ? 'Income' : 'Other'
}
