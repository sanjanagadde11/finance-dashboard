import type { Budgets, MonthStats, Transaction } from '../types'

export const formatMoney = (n: number, cents = false) =>
  n.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: cents ? 2 : 0,
    maximumFractionDigits: cents ? 2 : 0,
  })

export const monthKey = (date: string) => date.slice(0, 7)

export function monthLabel(key: string, long = false): string {
  const [y, m] = key.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleString('en-US', { month: long ? 'long' : 'short', year: 'numeric' })
}

export function availableMonths(txs: Transaction[]): string[] {
  return [...new Set(txs.map((t) => monthKey(t.date)))].sort()
}

export function monthStats(txs: Transaction[], month: string): MonthStats {
  const list = txs.filter((t) => monthKey(t.date) === month && t.category !== 'Transfers')
  let income = 0
  let spending = 0
  const byCategory: Record<string, number> = {}
  for (const t of list) {
    if (t.amount > 0) {
      income += t.amount
    } else {
      spending += -t.amount
      byCategory[t.category] = (byCategory[t.category] ?? 0) + -t.amount
    }
  }
  const net = income - spending
  return {
    income,
    spending,
    net,
    savingsRate: income > 0 ? net / income : 0,
    byCategory,
    count: list.length,
  }
}

/** Plain-language observations. A good place to plug in an LLM later. */
export function buildInsights(current: MonthStats, previous: MonthStats | null, budgets: Budgets): string[] {
  const out: string[] = []
  const sorted = Object.entries(current.byCategory).sort((a, b) => b[1] - a[1])

  if (sorted.length) {
    const [top, amt] = sorted[0]
    const share = current.spending > 0 ? Math.round((amt / current.spending) * 100) : 0
    out.push(`${top} was your biggest expense at ${formatMoney(amt)}, ${share}% of everything you spent.`)
  }

  const over = Object.entries(budgets).filter(([cat, limit]) => limit > 0 && (current.byCategory[cat] ?? 0) > limit)
  for (const [cat, limit] of over) {
    out.push(`You went over your ${cat} budget by ${formatMoney((current.byCategory[cat] ?? 0) - limit)}.`)
  }

  if (previous) {
    const changes = Object.entries(current.byCategory)
      .map(([cat, amt]) => ({ cat, amt, prev: previous.byCategory[cat] ?? 0 }))
      .filter((c) => c.prev >= 30 && Math.abs(c.amt - c.prev) >= 25)
      .map((c) => ({ ...c, pct: (c.amt - c.prev) / c.prev }))
      .filter((c) => Math.abs(c.pct) >= 0.2)
      .sort((a, b) => Math.abs(b.amt - b.prev) - Math.abs(a.amt - a.prev))
      .slice(0, 2)
    for (const c of changes) {
      const dir = c.pct > 0 ? 'more' : 'less'
      out.push(`You spent ${Math.round(Math.abs(c.pct) * 100)}% ${dir} on ${c.cat} than last month (${formatMoney(c.amt)} vs ${formatMoney(c.prev)}).`)
    }
    const diff = current.spending - previous.spending
    if (Math.abs(diff) >= 50) {
      out.push(`Overall spending is ${diff > 0 ? 'up' : 'down'} ${formatMoney(Math.abs(diff))} compared with last month.`)
    }
  }

  if (current.income > 0) {
    const rate = Math.round(current.savingsRate * 100)
    out.push(
      rate >= 20
        ? `Nice: you kept ${rate}% of your income this month.`
        : rate >= 0
          ? `You kept ${rate}% of your income. A common target is 20%.`
          : `You spent ${formatMoney(-current.net)} more than you earned this month.`,
    )
  }

  const subs = current.byCategory['Subscriptions']
  if (subs) out.push(`Subscriptions cost you ${formatMoney(subs, true)} this month, about ${formatMoney(subs * 12)} a year.`)

  return out
}
