import { Lightbulb } from 'lucide-react'

export default function Insights({ items }: { items: string[] }) {
  return (
    <section className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5">
      <h3 className="flex items-center gap-2 font-bold text-emerald-900">
        <Lightbulb className="h-4 w-4" /> This month at a glance
      </h3>
      <ul className="mt-3 space-y-2">
        {items.map((text, i) => (
          <li key={i} className="flex gap-2 text-sm leading-relaxed text-emerald-950">
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
            {text}
          </li>
        ))}
      </ul>
    </section>
  )
}
