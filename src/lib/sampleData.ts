import type { Account, Transaction } from '../types'
import { categorize } from './categorize'

// Small seeded random generator so the sample data is the same every time.
function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const SAMPLE_ACCOUNT: Account = {
  id: 'sample-account',
  bank: 'Chase',
  type: 'checking',
  ownerName: 'Alex Morgan',
  last4: '4417',
}

export function generateSampleData(): Transaction[] {
  const rand = mulberry32(42)
  const between = (a: number, b: number) => Math.round((a + rand() * (b - a)) * 100) / 100
  const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)]
  const out: Transaction[] = []
  let id = 0

  const add = (y: number, m: number, d: number, description: string, amount: number) => {
    const date = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    out.push({ id: `s-${id++}`, accountId: SAMPLE_ACCOUNT.id, date, description, amount, category: categorize(description, amount) })
  }

  // 14 months (Oct 2025 – Nov 2026). "mood" scales dining; December is festive,
  // November 2026 is a heavier month so the insights have something to say.
  const moods = [1.0, 1.0, 1.35, 0.9, 0.85, 1.0, 1.05, 0.95, 1.1, 1.15, 1.0, 1.0, 1.05, 1.3]
  const months: [number, number, number][] = moods.map((mood, i) => {
    const m0 = 9 + i // 0-based month index starting Oct 2025
    return [2025 + Math.floor(m0 / 12), (m0 % 12) + 1, mood]
  })

  for (const [y, m, mood] of months) {
    add(y, m, 1, 'APARTMENT RENT - CAMDEN', -1450)
    add(y, m, 15, 'ACME CORP PAYROLL DIRECT DEP', 2450)
    add(y, m, 28, 'ACME CORP PAYROLL DIRECT DEP', 2450)

    add(y, m, 3, 'NETFLIX.COM', -15.49)
    add(y, m, 7, 'SPOTIFY USA', -11.99)
    add(y, m, 12, 'APPLE.COM/BILL ICLOUD', -2.99)
    add(y, m, 9, 'DUKE ENERGY ELECTRIC', -between(78, 130))
    add(y, m, 14, 'SPECTRUM INTERNET', -65)
    add(y, m, 20, 'T-MOBILE AUTOPAY', -55)
    add(y, m, 18, 'PLANET FITNESS', -24.99)
    add(y, m, 25, 'TRANSFER TO SAVINGS', -400)

    const groceries = ['HARRIS TEETER #312', 'TRADER JOE S #742', 'ALDI 88123', 'PATEL BROTHERS', 'COSTCO WHSE #1201']
    for (let i = 0; i < 6; i++) add(y, m, 2 + i * 5, pick(groceries), -between(35, 120))

    const dining = ['STARBUCKS STORE 1423', 'CHIPOTLE 2231', 'UBER EATS ORDER', 'CHICK-FIL-A #0921', 'PANERA BREAD', 'DOORDASH*THAI HOUSE']
    const diningCount = Math.round(9 * mood)
    for (let i = 0; i < diningCount; i++) add(y, m, 1 + Math.floor(rand() * 28), pick(dining), -between(8, 42) * mood)

    for (let i = 0; i < 4; i++) add(y, m, 4 + i * 7, pick(['SHELL OIL 5741', 'EXXONMOBIL 4410', 'CIRCLE K 2290']), -between(32, 52))
    for (let i = 0; i < 2; i++) add(y, m, 6 + i * 11, 'UBER TRIP', -between(12, 28))

    const shopCount = m === 11 || m === 12 ? 6 : 3
    for (let i = 0; i < shopCount; i++) add(y, m, 3 + Math.floor(rand() * 25), pick(['AMAZON.COM*MK1', 'TARGET 00012', 'BEST BUY 0391']), -between(18, 110))

    add(y, m, 16, 'CVS PHARMACY 04123', -between(9, 35))
    add(y, m, 22, 'AMC THEATRES 1120', -between(14, 32))
  }

  return out.sort((a, b) => a.date.localeCompare(b.date))
}

export const DEFAULT_BUDGETS: Record<string, number> = {
  Housing: 1500,
  Groceries: 450,
  Dining: 250,
  Transport: 250,
  Shopping: 250,
  Utilities: 300,
  Subscriptions: 40,
  Health: 80,
  Entertainment: 60,
}
