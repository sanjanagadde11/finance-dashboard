import { useEffect, useMemo, useState } from 'react'
import { Trash2, Upload, Wallet } from 'lucide-react'
import type { Account, Budgets, Rules, Transaction } from './types'
import { merchantKey } from './lib/categorize'
import { parseTransactionsCsv, type ParseResult } from './lib/parseCsv'
import { DEFAULT_BUDGETS, SAMPLE_ACCOUNT, generateSampleData } from './lib/sampleData'
import { availableMonths, buildInsights, monthKey, monthLabel, monthStats } from './lib/stats'
import { KEYS, load, save } from './lib/storage'
import UploadPanel from './components/UploadPanel'
import AccountHeader from './components/AccountHeader'
import AccountConfirm from './components/AccountConfirm'
import SummaryCards from './components/SummaryCards'
import CategoryChart from './components/CategoryChart'
import TrendChart from './components/TrendChart'
import BudgetPanel from './components/BudgetPanel'
import Insights from './components/Insights'
import TransactionTable from './components/TransactionTable'

const txKey = (t: Transaction) => `${t.accountId}|${t.date}|${t.description}|${t.amount}`

/** Load saved data, upgrading data saved by the first version (no accounts yet). */
function loadInitial(): { transactions: Transaction[]; accounts: Account[] } {
  const accounts = load<Account[]>(KEYS.accounts, [])
  let transactions = load<Transaction[]>(KEYS.transactions, [])
  if (transactions.some((t) => !t.accountId)) {
    const legacy: Account = { id: 'legacy', bank: 'Unlabeled bank', type: 'other', ownerName: '', last4: '' }
    transactions = transactions.map((t) => (t.accountId ? t : { ...t, accountId: legacy.id }))
    if (!accounts.some((a) => a.id === legacy.id)) accounts.push(legacy)
  }
  return { transactions, accounts }
}

export default function App() {
  const [initial] = useState(loadInitial)
  const [transactions, setTransactions] = useState<Transaction[]>(initial.transactions)
  const [accounts, setAccounts] = useState<Account[]>(initial.accounts)
  const [budgets, setBudgets] = useState<Budgets>(() => load(KEYS.budgets, DEFAULT_BUDGETS))
  const [rules, setRules] = useState<Rules>(() => load(KEYS.rules, {}))
  const [selectedAccount, setSelectedAccount] = useState<string>('all')
  const [selectedMonth, setSelectedMonth] = useState<string>('')
  const [pending, setPending] = useState<ParseResult | null>(null)
  const [editingAccount, setEditingAccount] = useState<Account | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => save(KEYS.transactions, transactions), [transactions])
  useEffect(() => save(KEYS.accounts, accounts), [accounts])
  useEffect(() => save(KEYS.budgets, budgets), [budgets])
  useEffect(() => save(KEYS.rules, rules), [rules])

  useEffect(() => {
    if (!notice) return
    const t = setTimeout(() => setNotice(null), 4000)
    return () => clearTimeout(t)
  }, [notice])

  // With a single account there's nothing to switch between, so show it directly.
  const accountId =
    accounts.length === 1 ? accounts[0].id : accounts.some((a) => a.id === selectedAccount) ? selectedAccount : 'all'
  const scoped = useMemo(
    () => (accountId === 'all' ? transactions : transactions.filter((t) => t.accountId === accountId)),
    [transactions, accountId],
  )

  const months = useMemo(() => availableMonths(scoped), [scoped])
  const month = months.includes(selectedMonth) ? selectedMonth : (months[months.length - 1] ?? '')
  const monthIndex = months.indexOf(month)
  const prevMonth = months[monthIndex - 1]

  const current = useMemo(() => monthStats(scoped, month), [scoped, month])
  const previous = useMemo(() => (prevMonth ? monthStats(scoped, prevMonth) : null), [scoped, prevMonth])
  const history = useMemo(
    () => months.slice(Math.max(0, monthIndex - 6), monthIndex).map((m) => monthStats(scoped, m).byCategory),
    [scoped, months, monthIndex],
  )
  const insights = useMemo(() => buildInsights(current, previous, budgets), [current, previous, budgets])
  const monthTransactions = useMemo(() => scoped.filter((t) => monthKey(t.date) === month), [scoped, month])
  const years = [...new Set(months.map((m) => m.slice(0, 4)))].reverse()

  async function handleFile(file: File) {
    setError(null)
    const result = await parseTransactionsCsv(file, rules)
    if (result.error) return setError(result.error)
    if (result.transactions.length === 0) return setError('No transactions found in that file.')
    setPending(result) // ask the user to confirm which account this is
  }

  function confirmUpload(account: Account) {
    if (!pending) return
    setAccounts((prev) => (prev.some((a) => a.id === account.id) ? prev : [...prev, account]))
    const incoming = pending.transactions.map((t) => ({ ...t, accountId: account.id }))
    const seen = new Set(transactions.map(txKey))
    const fresh = incoming.filter((t) => !seen.has(txKey(t)))
    setTransactions((prev) => [...prev, ...fresh])
    setSelectedAccount(account.id)
    setSelectedMonth(incoming.map((t) => monthKey(t.date)).sort().pop() ?? '')
    const dupes = incoming.length - fresh.length
    setNotice(
      `Added ${fresh.length} transactions` +
        (dupes ? `, skipped ${dupes} already uploaded` : '') +
        (pending.skipped ? `, ignored ${pending.skipped} unreadable rows` : '') +
        '.',
    )
    setPending(null)
  }

  function handleCategoryChange(id: string, category: string) {
    const target = transactions.find((t) => t.id === id)
    if (!target) return
    const key = merchantKey(target.description)
    setRules((r) => ({ ...r, [key]: category }))
    const matches = (t: Transaction) => t.id === id || merchantKey(t.description) === key
    const changed = transactions.filter((t) => matches(t) && t.category !== category).length
    setTransactions((prev) => prev.map((t) => (matches(t) ? { ...t, category } : t)))
    if (changed > 1) setNotice(`Moved ${changed} similar transactions to ${category}. Future uploads will remember this.`)
  }

  function removeAccount(id: string) {
    setTransactions((prev) => prev.filter((t) => t.accountId !== id))
    setAccounts((prev) => prev.filter((a) => a.id !== id))
    setSelectedAccount('all')
    setEditingAccount(null)
    setNotice('Account and its transactions removed.')
  }

  function clearAll() {
    if (!window.confirm('Remove all accounts and transactions from this browser? Your spending limits are kept.')) return
    setTransactions([])
    setAccounts([])
    setRules({})
  }

  const hasData = transactions.length > 0
  const pendingDates = pending?.transactions.map((t) => t.date).sort() ?? []

  return (
    <div className="min-h-screen">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <Wallet className="h-5 w-5" />
            </div>
            <h1 className="text-lg font-extrabold tracking-tight text-stone-900">Finance Dashboard</h1>
          </div>
          {hasData && (
            <div className="flex items-center gap-2">
              <select
                value={month}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm font-semibold"
              >
                {years.map((y) => (
                  <optgroup key={y} label={y}>
                    {months
                      .filter((m) => m.startsWith(y))
                      .reverse()
                      .map((m) => (
                        <option key={m} value={m}>
                          {monthLabel(m, true)}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-2 text-sm font-semibold hover:bg-stone-50">
                <Upload className="h-4 w-4" /> Add CSV
                <input
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) handleFile(f)
                    e.target.value = ''
                  }}
                />
              </label>
              <button onClick={clearAll} title="Clear all data" className="rounded-lg border border-stone-200 p-2 text-stone-500 hover:bg-rose-50 hover:text-rose-600">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">
        {!hasData ? (
          <UploadPanel
            onFile={handleFile}
            onSample={() => {
              setAccounts([SAMPLE_ACCOUNT])
              setTransactions(generateSampleData())
              setSelectedMonth('')
              setNotice('Loaded 14 months of sample data.')
            }}
            error={error}
          />
        ) : (
          <div className="space-y-6">
            {error && <p className="rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}

            <AccountHeader
              accounts={accounts}
              selectedId={accountId}
              month={month}
              monthTransactions={monthTransactions}
              onSelect={setSelectedAccount}
              onEdit={setEditingAccount}
            />

            <h2 className="text-2xl font-extrabold tracking-tight text-stone-900">{monthLabel(month, true)}</h2>

            <SummaryCards current={current} previous={previous} />

            <div className="grid gap-6 lg:grid-cols-5">
              <div className="space-y-6 lg:col-span-3">
                <CategoryChart byCategory={current.byCategory} total={current.spending} />
                <TrendChart transactions={scoped} selected={month} onSelect={setSelectedMonth} />
              </div>
              <div className="space-y-6 lg:col-span-2">
                <Insights items={insights} />
                <BudgetPanel budgets={budgets} byCategory={current.byCategory} history={history} onSave={setBudgets} />
              </div>
            </div>

            <TransactionTable transactions={monthTransactions} onCategoryChange={handleCategoryChange} />
          </div>
        )}
      </main>

      {pending && (
        <AccountConfirm
          mode="new"
          initial={{ type: 'checking', ...pending.detected }}
          detected={pending.detected}
          existing={accounts}
          summary={{ fileName: pending.fileName, count: pending.transactions.length, from: pendingDates[0], to: pendingDates[pendingDates.length - 1] }}
          onConfirm={confirmUpload}
          onCancel={() => setPending(null)}
        />
      )}

      {editingAccount && (
        <AccountConfirm
          mode="edit"
          initial={editingAccount}
          onConfirm={(updated) => {
            setAccounts((prev) => prev.map((a) => (a.id === updated.id ? updated : a)))
            setEditingAccount(null)
          }}
          onCancel={() => setEditingAccount(null)}
          onDelete={() => removeAccount(editingAccount.id)}
        />
      )}

      {notice && (
        <div className="fixed bottom-6 left-1/2 z-40 -translate-x-1/2 rounded-full bg-stone-900 px-5 py-2.5 text-sm font-medium text-white shadow-lg">
          {notice}
        </div>
      )}
    </div>
  )
}
