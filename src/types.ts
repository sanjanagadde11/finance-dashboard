/** A single bank transaction. Positive amount = money in, negative = money out. */
export interface Transaction {
  id: string
  accountId: string
  date: string // YYYY-MM-DD
  description: string
  amount: number
  category: string
}

export type AccountType = 'checking' | 'savings' | 'credit' | 'other'

/**
 * A bank account the user confirmed after uploading.
 * Only the last 4 digits are ever stored, never a full account number.
 */
export interface Account {
  id: string
  bank: string
  type: AccountType
  ownerName: string
  last4: string
}

/** Monthly budget limit per category, e.g. { Groceries: 450 } */
export type Budgets = Record<string, number>

/** Learned merchant -> category rules from the user's manual edits */
export type Rules = Record<string, string>

export interface MonthStats {
  income: number
  spending: number
  net: number
  savingsRate: number
  byCategory: Record<string, number>
  count: number
}
