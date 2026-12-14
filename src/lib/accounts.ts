import type { Account, AccountType } from '../types'

export const BANKS = [
  'Bank of America', 'Chase', 'Wells Fargo', 'Capital One', 'Citi', 'U.S. Bank', 'PNC', 'Truist', 'Ally',
  'Discover', 'American Express', 'Navy Federal', 'Fifth Third', 'TD Bank', 'Charles Schwab', 'SoFi', 'Chime',
]

// Matched against lowercase text where every non-letter/digit is a space.
const BANK_PATTERNS: [string, RegExp][] = [
  ['Bank of America', /bank ?of ?america|\bbofa\b/],
  ['Chase', /\bchase/],
  ['Wells Fargo', /wells ?fargo/],
  ['Capital One', /capital ?one/],
  ['Citi', /\bciti/],
  ['U.S. Bank', /\bus ?bank\b|\bu s bank\b/],
  ['PNC', /\bpnc\b/],
  ['Truist', /\btruist\b/],
  ['Ally', /\bally\b/],
  ['American Express', /american ?express|\bamex\b/],
  ['Discover', /\bdiscover\b/],
  ['Navy Federal', /navy ?federal/],
  ['Fifth Third', /fifth ?third/],
  ['TD Bank', /\btd ?bank\b/],
  ['Charles Schwab', /schwab/],
  ['SoFi', /\bsofi\b/],
  ['Chime', /\bchime\b/],
]

export const ACCOUNT_TYPES: { value: AccountType; label: string }[] = [
  { value: 'checking', label: 'Checking' },
  { value: 'savings', label: 'Savings' },
  { value: 'credit', label: 'Credit card' },
  { value: 'other', label: 'Other' },
]

export const typeLabel = (t: AccountType) => ACCOUNT_TYPES.find((a) => a.value === t)?.label ?? 'Account'

export const accountTitle = (a: Pick<Account, 'bank' | 'type'>) => `${a.bank || 'Unnamed bank'} ${typeLabel(a.type)}`

export const maskedNumber = (last4: string) => (last4 ? `•••• ${last4}` : '')

/** Two-letter badge for an account, e.g. "Bank of America" -> "BA". */
export function bankInitials(bank: string): string {
  const words = bank.replace(/[^A-Za-z ]/g, ' ').split(/\s+/).filter((w) => w && w.toLowerCase() !== 'of')
  if (!words.length) return '?'
  return (words.length === 1 ? words[0].slice(0, 2) : words[0][0] + words[1][0]).toUpperCase()
}

const BADGE_COLORS = ['#0f766e', '#1d4ed8', '#7c3aed', '#be123c', '#b45309', '#15803d', '#0369a1', '#4338ca']
export function bankColor(bank: string): string {
  let h = 0
  for (const ch of bank) h = (h * 31 + ch.charCodeAt(0)) | 0
  return BADGE_COLORS[Math.abs(h) % BADGE_COLORS.length]
}

export interface DetectedAccount {
  bank?: string
  type?: AccountType
  last4?: string
  ownerName?: string
}

/**
 * Most bank CSVs only contain date/description/amount, but the file name
 * (e.g. "Chase4417_Activity_20261213.csv") and any summary lines above the
 * table often reveal the bank, account type and last 4 digits.
 */
export function detectAccount(fileName: string, preamble: string[]): DetectedAccount {
  const raw = `${fileName} ${preamble.join(' ')}`
  const norm = raw.toLowerCase().replace(/[^a-z0-9]+/g, ' ')
  const out: DetectedAccount = {}

  out.bank = BANK_PATTERNS.find(([, re]) => re.test(norm))?.[0]

  if (/savings/.test(norm)) out.type = 'savings'
  else if (/credit ?card|\bcard\b|\bvisa\b|mastercard|\bamex\b|american express/.test(norm)) out.type = 'credit'
  else if (/checking/.test(norm)) out.type = 'checking'

  const last4 =
    raw.match(/chase(\d{4})(?!\d)/i) ??
    raw.match(/(?:(?<![a-z])x+|\*{2,}|•{2,}|\.{3}|ending(?: in)?\s*|acct\.?\s*#?\s*|account\s*(?:number|no\.?)?\s*#?\s*)(\d{4})(?!\d)/i)
  if (last4) out.last4 = last4[1]

  const owner = preamble.join('\n').match(/(?:account holder|owner|customer name|name)\s*[:,]\s*"?([A-Za-z][A-Za-z .'-]{2,40})/i)
  if (owner) out.ownerName = owner[1].trim()

  return out
}
