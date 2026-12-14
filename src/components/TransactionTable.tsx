import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import type { Transaction } from '../types'
import { CATEGORY_NAMES, categoryColor } from '../lib/categorize'
import { formatMoney } from '../lib/stats'

interface Props {
  transactions: Transaction[]
  onCategoryChange: (id: string, category: string) => void
}

const PAGE = 25

export default function TransactionTable({ transactions, onCategoryChange }: Props) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All')
  const [limit, setLimit] = useState(PAGE)

  const rows = useMemo(() => {
    const q = query.toLowerCase()
    return transactions
      .filter((t) => (filter === 'All' || t.category === filter) && t.description.toLowerCase().includes(q))
      .sort((a, b) => b.date.localeCompare(a.date))
  }, [transactions, query, filter])

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-bold text-stone-900">
          Transactions <span className="font-normal text-stone-400">({rows.length})</span>
        </h3>
        <div className="flex gap-2">
          <label className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-stone-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search"
              className="w-44 rounded-lg border border-stone-200 py-2 pl-8 pr-3 text-sm outline-none focus:border-emerald-400"
            />
          </label>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="rounded-lg border border-stone-200 px-2 py-2 text-sm outline-none focus:border-emerald-400"
          >
            <option>All</option>
            {CATEGORY_NAMES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-stone-200 text-left text-xs uppercase tracking-wide text-stone-500">
              <th className="py-2 pr-4 font-semibold">Date</th>
              <th className="py-2 pr-4 font-semibold">Description</th>
              <th className="py-2 pr-4 font-semibold">Category</th>
              <th className="py-2 text-right font-semibold">Amount</th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, limit).map((t) => (
              <tr key={t.id} className="border-b border-stone-100 last:border-0">
                <td className="whitespace-nowrap py-2.5 pr-4 text-stone-500">
                  {new Date(t.date + 'T00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </td>
                <td className="py-2.5 pr-4 font-medium text-stone-800">{t.description}</td>
                <td className="py-2.5 pr-4">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full" style={{ background: categoryColor(t.category) }} />
                    <select
                      value={t.category}
                      onChange={(e) => onCategoryChange(t.id, e.target.value)}
                      title="Change category (applies to similar transactions too)"
                      className="cursor-pointer rounded bg-transparent py-0.5 text-stone-700 hover:bg-stone-100"
                    >
                      {CATEGORY_NAMES.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </span>
                </td>
                <td className={`whitespace-nowrap py-2.5 text-right font-semibold ${t.amount > 0 ? 'text-emerald-600' : 'text-stone-900'}`}>
                  {t.amount > 0 ? '+' : ''}
                  {formatMoney(t.amount, true)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {rows.length > limit && (
        <button onClick={() => setLimit(limit + PAGE)} className="mt-3 text-sm font-semibold text-emerald-700 hover:underline">
          Show more ({rows.length - limit} left)
        </button>
      )}
    </section>
  )
}
