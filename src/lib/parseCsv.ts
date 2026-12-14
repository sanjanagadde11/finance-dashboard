import Papa from 'papaparse'
import type { Rules, Transaction } from '../types'
import { categorize } from './categorize'
import { detectAccount, type DetectedAccount } from './accounts'

export interface ParseResult {
  transactions: Transaction[] // accountId is empty until the user confirms the account
  skipped: number
  detected: DetectedAccount
  fileName: string
  error?: string
}

/** Banks like Bank of America put summary lines above the real table. Find where it starts. */
function splitPreamble(text: string): { preamble: string[]; table: string } {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/)
  const headerIndex = lines.findIndex((l) => {
    const lower = l.toLowerCase()
    return lower.includes('date') && /amount|debit|credit|description|payee/.test(lower)
  })
  if (headerIndex <= 0) return { preamble: [], table: lines.join('\n') }
  return { preamble: lines.slice(0, headerIndex).filter((l) => l.trim()), table: lines.slice(headerIndex).join('\n') }
}

/** Find a column by exact name first, then by "contains". */
function findColumn(headers: string[], candidates: string[]): string | undefined {
  const lower = headers.map((h) => h.toLowerCase().trim())
  for (const c of candidates) {
    const i = lower.indexOf(c)
    if (i !== -1) return headers[i]
  }
  for (const c of candidates) {
    const i = lower.findIndex((h) => h.includes(c))
    if (i !== -1) return headers[i]
  }
  return undefined
}

/** Handles "$1,234.56", "-45.00", "(45.00)" and blanks. */
export function parseAmount(value: unknown): number {
  if (value === null || value === undefined) return NaN
  let s = String(value).trim()
  if (!s) return NaN
  let negative = false
  if (/^\(.*\)$/.test(s)) {
    negative = true
    s = s.slice(1, -1)
  }
  s = s.replace(/[$,\s]/g, '')
  if (s.startsWith('-')) {
    negative = !negative
    s = s.slice(1)
  }
  const n = parseFloat(s)
  if (Number.isNaN(n)) return NaN
  return negative ? -n : n
}

function toIsoDate(y: number, m: number, d: number): string | null {
  if (m < 1 || m > 12 || d < 1 || d > 31) return null
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

/** Accepts YYYY-MM-DD, MM/DD/YYYY, MM/DD/YY and anything Date can read. */
export function parseDate(value: string): string | null {
  const s = value.trim()
  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/)
  if (m) return toIsoDate(+m[1], +m[2], +m[3])
  m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/)
  if (m) {
    let year = +m[3]
    if (year < 100) year += 2000
    return toIsoDate(year, +m[1], +m[2])
  }
  const d = new Date(s)
  if (!Number.isNaN(d.getTime())) return toIsoDate(d.getFullYear(), d.getMonth() + 1, d.getDate())
  return null
}

export async function parseTransactionsCsv(file: File, rules: Rules): Promise<ParseResult> {
  const { preamble, table } = splitPreamble(await file.text())
  const detected = detectAccount(file.name, preamble)
  const base = { detected, fileName: file.name }

  return new Promise((resolve) => {
    Papa.parse<Record<string, string>>(table, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const headers = results.meta.fields ?? []
        const dateCol = findColumn(headers, ['date', 'transaction date', 'posted date', 'posting date'])
        const descCol = findColumn(headers, ['description', 'merchant', 'payee', 'name', 'memo', 'details', 'narrative'])
        const amountCol = findColumn(headers, ['amount', 'transaction amount'])
        const debitCol = findColumn(headers, ['debit', 'withdrawal', 'money out'])
        const creditCol = findColumn(headers, ['credit', 'deposit', 'money in'])

        if (!dateCol || !descCol || (!amountCol && !debitCol && !creditCol)) {
          resolve({
            ...base,
            transactions: [],
            skipped: 0,
            error: `Couldn't find the date, description and amount columns. Found: ${headers.join(', ') || 'no headers'}.`,
          })
          return
        }

        const stamp = Date.now().toString(36)
        const rows: { date: string; description: string; amount: number }[] = []
        let skipped = 0

        for (const row of results.data) {
          const date = parseDate(row[dateCol] ?? '')
          const description = (row[descCol] ?? '').trim()
          let amount: number
          if (amountCol) {
            amount = parseAmount(row[amountCol])
          } else {
            const credit = creditCol ? parseAmount(row[creditCol]) : NaN
            const debit = debitCol ? parseAmount(row[debitCol]) : NaN
            amount = (Number.isNaN(credit) ? 0 : Math.abs(credit)) - (Number.isNaN(debit) ? 0 : Math.abs(debit))
          }
          if (!date || !description || Number.isNaN(amount) || amount === 0) {
            skipped++
            continue
          }
          rows.push({ date, description, amount })
        }

        // Some banks export every amount as positive. If so, treat everything
        // as spending unless it looks like income.
        const allPositive = amountCol !== undefined && rows.length > 0 && rows.every((r) => r.amount > 0)

        const transactions = rows.map((r, i) => {
          let amount = r.amount
          if (allPositive && categorize(r.description, -1, rules) !== 'Income') amount = -amount
          return {
            id: `t-${stamp}-${i}`,
            accountId: '',
            date: r.date,
            description: r.description,
            amount,
            category: categorize(r.description, amount, rules),
          }
        })

        resolve({ ...base, transactions, skipped })
      },
      error: (err: Error) => resolve({ ...base, transactions: [], skipped: 0, error: err.message }),
    })
  })
}
