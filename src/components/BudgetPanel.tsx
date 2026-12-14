import { useState } from 'react'
import { Wand2 } from 'lucide-react'
import type { Budgets } from '../types'
import { EXPENSE_CATEGORIES } from '../lib/categorize'
import { formatMoney } from '../lib/stats'

interface Props {
  budgets: Budgets
  byCategory: Record<string, number>
  /** byCategory for each earlier month, used to suggest limits */
  history: Record<string, number>[]
  onSave: (budgets: Budgets) => void
}

type Status = 'over' | 'close' | 'ok'

const STATUS: Record<Status, { label: string; pill: string; bar: string }> = {
  over: { label: 'Over', pill: 'bg-rose-100 text-rose-700', bar: '#e11d48' },
  close: { label: 'Getting close', pill: 'bg-amber-100 text-amber-800', bar: '#f59e0b' },
  ok: { label: 'On track', pill: 'bg-emerald-100 text-emerald-700', bar: '#10b981' },
}

/** Average monthly spend per category, rounded up to the nearest $10. */
function suggestLimits(history: Record<string, number>[], current: Record<string, number>): Budgets {
  const source = history.length ? history : [current]
  const out: Budgets = {}
  for (const cat of EXPENSE_CATEGORIES) {
    const avg = source.reduce((sum, m) => sum + (m[cat] ?? 0), 0) / source.length
    if (avg >= 5) out[cat] = Math.ceil(avg / 10) * 10
  }
  return out
}

export default function BudgetPanel({ budgets, byCategory, history, onSave }: Props) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState<Record<string, string>>({})

  const rows = EXPENSE_CATEGORIES.filter((c) => (budgets[c] ?? 0) > 0)
    .map((cat) => {
      const spent = byCategory[cat] ?? 0
      const limit = budgets[cat]
      const pct = spent / limit
      const status: Status = pct > 1 ? 'over' : pct >= 0.8 ? 'close' : 'ok'
      return { cat, spent, limit, pct, status }
    })
    .sort((a, b) => b.pct - a.pct)

  const untracked = EXPENSE_CATEGORIES.filter((c) => !(budgets[c] > 0) && (byCategory[c] ?? 0) > 0)
  const totalLimit = rows.reduce((s, r) => s + r.limit, 0)
  const totalSpent = rows.reduce((s, r) => s + r.spent, 0)
  const left = totalLimit - totalSpent
  const overCount = rows.filter((r) => r.status === 'over').length
  const averages = suggestLimits(history, byCategory)

  const startEditing = () => {
    setDraft(Object.fromEntries(EXPENSE_CATEGORIES.map((c) => [c, budgets[c] ? String(budgets[c]) : ''])))
    setEditing(true)
  }

  const save = () => {
    const next: Budgets = {}
    for (const [cat, v] of Object.entries(draft)) {
      const n = parseFloat(v)
      if (!Number.isNaN(n) && n > 0) next[cat] = Math.round(n)
    }
    onSave(next)
    setEditing(false)
  }

  if (editing) {
    return (
      <section className="rounded-2xl border border-stone-200 bg-white p-5">
        <h3 className="font-bold text-stone-900">Set your monthly limits</h3>
        <p className="mt-1 text-sm text-stone-500">How much do you want to spend at most each month? Leave a box empty to skip that category.</p>
        <button
          onClick={() => setDraft(Object.fromEntries(EXPENSE_CATEGORIES.map((c) => [c, averages[c] ? String(averages[c]) : ''])))}
          className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-100"
        >
          <Wand2 className="h-4 w-4" /> Fill in from my usual spending
        </button>
        <ul className="mt-4 space-y-2">
          {EXPENSE_CATEGORIES.map((cat) => (
            <li key={cat} className="flex items-center gap-3 text-sm">
              <span className="flex-1 font-medium text-stone-700">{cat}</span>
              {averages[cat] && <span className="text-xs text-stone-400">usually ~{formatMoney(averages[cat])}</span>}
              <span className="relative">
                <span className="absolute left-2.5 top-1.5 text-stone-400">$</span>
                <input
                  type="number"
                  min={0}
                  value={draft[cat] ?? ''}
                  onChange={(e) => setDraft((d) => ({ ...d, [cat]: e.target.value }))}
                  placeholder="—"
                  className="w-24 rounded-lg border border-stone-300 py-1.5 pl-6 pr-2 text-right outline-none focus:border-emerald-500"
                />
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex justify-end gap-2">
          <button onClick={() => setEditing(false)} className="rounded-lg px-4 py-2 text-sm font-semibold text-stone-600 hover:bg-stone-100">
            Cancel
          </button>
          <button onClick={save} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700">
            Save limits
          </button>
        </div>
      </section>
    )
  }

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-bold text-stone-900">Spending limits</h3>
          <p className="text-xs text-stone-500">Your monthly cap for each category</p>
        </div>
        <button onClick={startEditing} className="rounded-lg border border-stone-200 px-3 py-1.5 text-sm font-semibold text-stone-700 hover:bg-stone-50">
          Edit limits
        </button>
      </div>

      {rows.length === 0 ? (
        <div className="mt-4 rounded-xl bg-stone-50 p-4 text-sm text-stone-600">
          You haven't set any limits yet. Limits help you notice overspending before the month ends.
          <button onClick={startEditing} className="mt-2 block font-semibold text-emerald-700 hover:underline">
            Set limits from your usual spending
          </button>
        </div>
      ) : (
        <>
          <div className={`mt-4 rounded-xl p-4 ${left >= 0 ? 'bg-emerald-50' : 'bg-rose-50'}`}>
            <p className={`text-xl font-extrabold tracking-tight ${left >= 0 ? 'text-emerald-800' : 'text-rose-700'}`}>
              {left >= 0 ? `${formatMoney(left)} left to spend` : `${formatMoney(-left)} over your limits`}
            </p>
            <p className="mt-0.5 text-sm text-stone-600">
              You've spent {formatMoney(totalSpent)} of {formatMoney(totalLimit)}.{' '}
              {overCount === 0 ? 'Every category is within its limit.' : `${overCount} of ${rows.length} categories went over.`}
            </p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white">
              <div
                className="h-full rounded-full"
                style={{ width: `${Math.min(totalSpent / totalLimit, 1) * 100}%`, background: left >= 0 ? '#10b981' : '#e11d48' }}
              />
            </div>
          </div>

          <ul className="mt-4 divide-y divide-stone-100">
            {rows.map((r) => {
              const s = STATUS[r.status]
              const sentence =
                r.status === 'over'
                  ? `${formatMoney(r.spent - r.limit)} over your ${formatMoney(r.limit)} limit`
                  : r.status === 'close'
                    ? `Only ${formatMoney(r.limit - r.spent)} left of ${formatMoney(r.limit)}`
                    : `${formatMoney(r.limit - r.spent)} left of ${formatMoney(r.limit)}`
              return (
                <li key={r.cat} className="py-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-stone-800">{r.cat}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${s.pill}`}>{s.label}</span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-xs">
                    <span className={r.status === 'over' ? 'font-medium text-rose-600' : 'text-stone-500'}>{sentence}</span>
                    <span className="text-stone-400">spent {formatMoney(r.spent)}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-stone-100">
                    <div className="h-full rounded-full" style={{ width: `${Math.min(r.pct, 1) * 100}%`, background: s.bar }} />
                  </div>
                </li>
              )
            })}
          </ul>
        </>
      )}

      {untracked.length > 0 && (
        <p className="mt-3 border-t border-stone-100 pt-3 text-xs text-stone-500">
          No limit set for {untracked.map((c) => `${c} (${formatMoney(byCategory[c])})`).join(', ')}.{' '}
          <button onClick={startEditing} className="font-semibold text-emerald-700 hover:underline">
            Add one
          </button>
        </p>
      )}
    </section>
  )
}
