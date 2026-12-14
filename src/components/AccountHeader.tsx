import { CalendarDays, Pencil, ReceiptText } from 'lucide-react'
import type { Account, Transaction } from '../types'
import { accountTitle, bankColor, bankInitials, maskedNumber } from '../lib/accounts'
import { monthLabel } from '../lib/stats'

interface Props {
  accounts: Account[]
  selectedId: string // account id or 'all'
  month: string
  monthTransactions: Transaction[]
  onSelect: (id: string) => void
  onEdit: (account: Account) => void
}

const fmt = (d: string) => new Date(d + 'T00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

function Badge({ bank, size = 'lg' }: { bank: string; size?: 'lg' | 'sm' }) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center font-bold text-white ${size === 'lg' ? 'h-12 w-12 rounded-xl text-sm' : 'h-7 w-7 rounded-lg text-[10px]'}`}
      style={{ background: bankColor(bank) }}
    >
      {bankInitials(bank)}
    </span>
  )
}

export default function AccountHeader({ accounts, selectedId, month, monthTransactions, onSelect, onEdit }: Props) {
  const account = accounts.find((a) => a.id === selectedId)
  const dates = monthTransactions.map((t) => t.date).sort()
  const period = dates.length ? `${fmt(dates[0])} – ${fmt(dates[dates.length - 1])}, ${month.slice(0, 4)}` : monthLabel(month, true)

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-5">
      <div className="flex flex-wrap items-center gap-4">
        {account ? (
          <>
            <Badge bank={account.bank} />
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-stone-900">
                {accountTitle(account)}
                <span className="font-mono text-base font-semibold tracking-wider text-stone-500">{maskedNumber(account.last4)}</span>
              </p>
              <p className="text-sm text-stone-500">{account.ownerName || 'Account owner not set'}</p>
            </div>
            <button onClick={() => onEdit(account)} className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-600" title="Edit account details">
              <Pencil className="h-4 w-4" />
            </button>
          </>
        ) : (
          <div>
            <p className="text-lg font-extrabold tracking-tight text-stone-900">All accounts</p>
            <p className="text-sm text-stone-500">Combined view of {accounts.length} accounts</p>
          </div>
        )}

        <div className="ml-auto flex flex-wrap gap-5 text-sm">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-stone-400" />
            <div>
              <p className="text-xs text-stone-500">Statement period</p>
              <p className="font-semibold text-stone-800">{period}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ReceiptText className="h-4 w-4 text-stone-400" />
            <div>
              <p className="text-xs text-stone-500">Transactions</p>
              <p className="font-semibold text-stone-800">{monthTransactions.length}</p>
            </div>
          </div>
        </div>
      </div>

      {accounts.length > 1 && (
        <div className="mt-4 flex flex-wrap gap-2 border-t border-stone-100 pt-4">
          <button
            onClick={() => onSelect('all')}
            className={`rounded-full px-3 py-1.5 text-sm font-semibold ${selectedId === 'all' ? 'bg-stone-900 text-white' : 'bg-stone-100 text-stone-600 hover:bg-stone-200'}`}
          >
            All accounts
          </button>
          {accounts.map((a) => (
            <button
              key={a.id}
              onClick={() => onSelect(a.id)}
              className={`flex items-center gap-2 rounded-full py-1 pl-1 pr-3 text-sm font-semibold ${selectedId === a.id ? 'bg-stone-900 text-white' : 'bg-stone-100 text-stone-600 hover:bg-stone-200'}`}
            >
              <Badge bank={a.bank} size="sm" />
              {accountTitle(a)} {a.last4 && <span className="font-mono text-xs opacity-70">{a.last4}</span>}
            </button>
          ))}
        </div>
      )}
    </section>
  )
}
