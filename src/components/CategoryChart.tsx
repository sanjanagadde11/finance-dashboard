import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { categoryColor } from '../lib/categorize'
import { formatMoney } from '../lib/stats'

interface Props {
  byCategory: Record<string, number>
  total: number
}

export default function CategoryChart({ byCategory, total }: Props) {
  const data = Object.entries(byCategory)
    .map(([name, value]) => ({ name, value: Math.round(value * 100) / 100 }))
    .sort((a, b) => b.value - a.value)

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-5">
      <h3 className="font-bold text-stone-900">Spending by category</h3>
      {data.length === 0 ? (
        <p className="mt-6 text-sm text-stone-500">No spending this month.</p>
      ) : (
        <div className="mt-2 grid items-center gap-4 sm:grid-cols-2">
          <div className="relative h-60">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={data} dataKey="value" nameKey="name" innerRadius={62} outerRadius={95} paddingAngle={2} stroke="none">
                  {data.map((d) => (
                    <Cell key={d.name} fill={categoryColor(d.name)} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => formatMoney(Number(v), true)} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xs text-stone-500">Total</span>
              <span className="text-lg font-extrabold text-stone-900">{formatMoney(total)}</span>
            </div>
          </div>
          <ul className="space-y-2">
            {data.map((d) => (
              <li key={d.name} className="flex items-center gap-2 text-sm">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: categoryColor(d.name) }} />
                <span className="flex-1 text-stone-700">{d.name}</span>
                <span className="font-semibold text-stone-900">{formatMoney(d.value)}</span>
                <span className="w-10 text-right text-xs text-stone-400">{Math.round((d.value / total) * 100)}%</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
