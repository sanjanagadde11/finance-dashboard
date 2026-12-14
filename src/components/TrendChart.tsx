import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { Transaction } from '../types'
import { availableMonths, formatMoney, monthLabel, monthStats } from '../lib/stats'

interface Props {
  transactions: Transaction[]
  selected: string
  onSelect: (month: string) => void
}

type Range = '6m' | '12m' | 'year' | 'all'
const RANGES: { value: Range; label: string }[] = [
  { value: '6m', label: '6 months' },
  { value: '12m', label: '12 months' },
  { value: 'year', label: 'Year' },
  { value: 'all', label: 'All time' },
]

export default function TrendChart({ transactions, selected, onSelect }: Props) {
  const [range, setRange] = useState<Range>('6m')
  const months = availableMonths(transactions)
  const years = [...new Set(months.map((m) => m.slice(0, 4)))]
  const selectedYear = selected.slice(0, 4)
  const idx = Math.max(months.indexOf(selected), 0)

  // 6/12 months are a window ending at the month you're viewing, so you can scroll back in time.
  const visible =
    range === 'all'
      ? months
      : range === 'year'
        ? months.filter((m) => m.startsWith(selectedYear))
        : months.slice(Math.max(0, idx - (range === '6m' ? 5 : 11)), idx + 1)

  const data = visible.map((m) => {
    const s = monthStats(transactions, m)
    return { key: m, month: visible.length > 8 ? monthLabel(m).replace(' 20', " '") : monthLabel(m), Income: Math.round(s.income), Spending: Math.round(s.spending) }
  })

  const totals = data.reduce((acc, d) => ({ income: acc.income + d.Income, spending: acc.spending + d.Spending }), { income: 0, spending: 0 })
  const caption =
    visible.length > 0 ? `${monthLabel(visible[0])} – ${monthLabel(visible[visible.length - 1])} · ${visible.length} month${visible.length > 1 ? 's' : ''}` : 'No data'

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-bold text-stone-900">Income vs spending</h3>
          <p className="text-xs text-stone-500">{caption} · click a bar to open that month</p>
        </div>
        <div className="flex items-center gap-2">
          {range === 'year' && years.length > 1 && (
            <select
              value={selectedYear}
              onChange={(e) => {
                const inYear = months.filter((m) => m.startsWith(e.target.value))
                onSelect(inYear[inYear.length - 1])
              }}
              className="rounded-lg border border-stone-200 px-2 py-1 text-sm font-semibold"
            >
              {years.map((y) => (
                <option key={y}>{y}</option>
              ))}
            </select>
          )}
          <div className="flex rounded-lg bg-stone-100 p-0.5">
            {RANGES.map((r) => (
              <button
                key={r.value}
                onClick={() => setRange(r.value)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold ${range === r.value ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-500 hover:text-stone-700'}`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-3 h-60">
        <ResponsiveContainer>
          <BarChart
            data={data}
            barGap={3}
            onClick={(state) => {
              const i = state?.activeTooltipIndex
              if (i !== undefined && i !== null && data[Number(i)]) onSelect(data[Number(i)].key)
            }}
          >
            <CartesianGrid vertical={false} stroke="#e7e5e4" />
            <XAxis
              dataKey="month"
              tickLine={false}
              axisLine={false}
              interval={0}
              tick={({ x, y, payload, index }) => (
                <text
                  x={x}
                  y={Number(y) + 12}
                  textAnchor="middle"
                  fontSize={data.length > 12 ? 10 : 12}
                  fontWeight={data[index]?.key === selected ? 700 : 400}
                  fill={data[index]?.key === selected ? '#1c1917' : '#78716c'}
                >
                  {payload.value}
                </text>
              )}
            />
            <YAxis tickLine={false} axisLine={false} width={56} tickFormatter={(v) => formatMoney(Number(v))} tick={{ fontSize: 12, fill: '#78716c' }} />
            <Tooltip formatter={(v) => formatMoney(Number(v))} cursor={{ fill: '#f5f5f4' }} />
            <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="Income" fill="#10b981" radius={[5, 5, 0, 0]} maxBarSize={32} cursor="pointer" />
            <Bar dataKey="Spending" fill="#f43f5e" radius={[5, 5, 0, 0]} maxBarSize={32} cursor="pointer" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {data.length > 1 && (
        <p className="mt-2 text-xs text-stone-500">
          Over this period you earned <span className="font-semibold text-stone-700">{formatMoney(totals.income)}</span>, spent{' '}
          <span className="font-semibold text-stone-700">{formatMoney(totals.spending)}</span>, and kept{' '}
          <span className={`font-semibold ${totals.income - totals.spending >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
            {formatMoney(totals.income - totals.spending)}
          </span>
          .
        </p>
      )}
    </section>
  )
}
