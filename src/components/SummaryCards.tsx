import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import type { MonthStats } from '../types'
import { formatMoney } from '../lib/stats'

interface Props {
  current: MonthStats
  previous: MonthStats | null
}

function Delta({ now, before, goodWhenUp }: { now: number; before?: number; goodWhenUp: boolean }) {
  if (before === undefined || before === 0) return <span className="text-xs text-stone-400">No previous month</span>
  const pct = ((now - before) / Math.abs(before)) * 100
  const up = pct >= 0
  const good = up === goodWhenUp
  const Icon = up ? ArrowUpRight : ArrowDownRight
  return (
    <span className={`inline-flex items-center gap-0.5 text-xs font-semibold ${good ? 'text-emerald-600' : 'text-rose-600'}`}>
      <Icon className="h-3.5 w-3.5" />
      {Math.abs(pct).toFixed(0)}% vs last month
    </span>
  )
}

export default function SummaryCards({ current, previous }: Props) {
  const cards = [
    { label: 'Income', value: formatMoney(current.income), delta: <Delta now={current.income} before={previous?.income} goodWhenUp /> },
    { label: 'Spending', value: formatMoney(current.spending), delta: <Delta now={current.spending} before={previous?.spending} goodWhenUp={false} /> },
    {
      label: 'Left over',
      value: formatMoney(current.net),
      tone: current.net >= 0 ? 'text-emerald-700' : 'text-rose-700',
      delta: <Delta now={current.net} before={previous?.net} goodWhenUp />,
    },
    {
      label: 'Savings rate',
      value: `${Math.round(current.savingsRate * 100)}%`,
      delta: <span className="text-xs text-stone-500">Share of income you kept</span>,
    },
  ]

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {cards.map((c) => (
        <div key={c.label} className="rounded-2xl border border-stone-200 bg-white p-5">
          <p className="text-sm font-medium text-stone-500">{c.label}</p>
          <p className={`mt-1 text-2xl font-extrabold tracking-tight ${c.tone ?? 'text-stone-900'}`}>{c.value}</p>
          <div className="mt-2">{c.delta}</div>
        </div>
      ))}
    </div>
  )
}
