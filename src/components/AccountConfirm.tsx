import { useState } from 'react'
import { ShieldCheck, Sparkles, X } from 'lucide-react'
import type { Account, AccountType } from '../types'
import type { DetectedAccount } from '../lib/accounts'
import { ACCOUNT_TYPES, BANKS, accountTitle, bankColor, bankInitials, maskedNumber } from '../lib/accounts'

export interface UploadSummary {
  fileName: string
  count: number
  from: string
  to: string
}

interface Props {
  mode: 'new' | 'edit'
  initial: Partial<Account>
  detected?: DetectedAccount
  existing?: Account[]
  summary?: UploadSummary
  onConfirm: (account: Account) => void
  onCancel: () => void
  onDelete?: () => void
}

const fmtDate = (d: string) =>
  new Date(d + 'T00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

export default function AccountConfirm({ mode, initial, detected = {}, existing = [], summary, onConfirm, onCancel, onDelete }: Props) {
  // If the detected last 4 matches an account we already know, suggest adding to it.
  const match = existing.find((a) => detected.last4 && a.last4 === detected.last4 && (!detected.bank || a.bank === detected.bank))
  const [target, setTarget] = useState<string>(match?.id ?? 'new')
  const [bank, setBank] = useState(initial.bank ?? '')
  const [type, setType] = useState<AccountType>(initial.type ?? 'checking')
  const [ownerName, setOwnerName] = useState(initial.ownerName ?? '')
  const [last4, setLast4] = useState(initial.last4 ?? '')
  const [confirmDelete, setConfirmDelete] = useState(false)

  const isNew = target === 'new'
  const valid = !isNew || (bank.trim().length > 0 && (last4 === '' || last4.length === 4))

  const submit = () => {
    if (!valid) return
    if (!isNew) {
      const acc = existing.find((a) => a.id === target)
      if (acc) onConfirm(acc)
      return
    }
    onConfirm({
      id: initial.id ?? `acc-${Date.now().toString(36)}`,
      bank: bank.trim(),
      type,
      ownerName: ownerName.trim(),
      last4,
    })
  }

  const Detected = ({ field }: { field: keyof DetectedAccount }) =>
    mode === 'new' && detected[field] && detected[field] === initial[field] ? (
      <span className="ml-1.5 inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
        <Sparkles className="h-2.5 w-2.5" /> found in file
      </span>
    ) : null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 p-4" onClick={onCancel}>
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between border-b border-stone-100 px-6 py-5">
          <div>
            <h2 className="text-lg font-extrabold text-stone-900">{mode === 'new' ? 'Confirm this account' : 'Edit account details'}</h2>
            {summary && (
              <p className="mt-1 text-sm text-stone-500">
                Found <span className="font-semibold text-stone-800">{summary.count} transactions</span> from{' '}
                {fmtDate(summary.from)} to {fmtDate(summary.to)} in <span className="font-medium">{summary.fileName}</span>
              </p>
            )}
          </div>
          <button onClick={onCancel} className="rounded-lg p-1 text-stone-400 hover:bg-stone-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 px-6 py-5">
          {mode === 'new' && existing.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-semibold text-stone-700">Which account is this?</p>
              {existing.map((a) => (
                <label key={a.id} className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 ${target === a.id ? 'border-emerald-500 bg-emerald-50/50' : 'border-stone-200'}`}>
                  <input type="radio" checked={target === a.id} onChange={() => setTarget(a.id)} className="accent-emerald-600" />
                  <span className="text-sm">
                    <span className="font-semibold">{accountTitle(a)}</span> <span className="text-stone-500">{maskedNumber(a.last4)}</span>
                    {a.id === match?.id && <span className="ml-2 text-xs font-semibold text-emerald-700">Matches this file</span>}
                  </span>
                </label>
              ))}
              <label className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 ${isNew ? 'border-emerald-500 bg-emerald-50/50' : 'border-stone-200'}`}>
                <input type="radio" checked={isNew} onChange={() => setTarget('new')} className="accent-emerald-600" />
                <span className="text-sm font-semibold">A new account</span>
              </label>
            </div>
          )}

          {isNew && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <label className="col-span-2 block">
                  <span className="text-sm font-semibold text-stone-700">Bank <Detected field="bank" /></span>
                  <input
                    list="bank-list"
                    value={bank}
                    onChange={(e) => setBank(e.target.value)}
                    placeholder="e.g. Bank of America"
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                  />
                  <datalist id="bank-list">
                    {BANKS.map((b) => (
                      <option key={b} value={b} />
                    ))}
                  </datalist>
                </label>
                <label className="block">
                  <span className="text-sm font-semibold text-stone-700">Account type <Detected field="type" /></span>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as AccountType)}
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                  >
                    {ACCOUNT_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="text-sm font-semibold text-stone-700">Last 4 digits <Detected field="last4" /></span>
                  <input
                    value={last4}
                    inputMode="numeric"
                    maxLength={4}
                    onChange={(e) => setLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="1234"
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm tracking-widest outline-none focus:border-emerald-500"
                  />
                </label>
                <label className="col-span-2 block">
                  <span className="text-sm font-semibold text-stone-700">Account owner <Detected field="ownerName" /></span>
                  <input
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="Name on the account"
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                  />
                </label>
              </div>

              <p className="flex items-start gap-2 rounded-lg bg-stone-50 px-3 py-2 text-xs text-stone-500">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                Only the last 4 digits are saved, the same way your bank's app shows them. Never enter your full account number.
              </p>

              {bank && (
                <div className="flex items-center gap-3 rounded-xl border border-stone-200 px-4 py-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg text-xs font-bold text-white" style={{ background: bankColor(bank) }}>
                    {bankInitials(bank)}
                  </span>
                  <div className="text-sm">
                    <p className="font-semibold text-stone-900">
                      {accountTitle({ bank, type })} <span className="font-normal text-stone-500">{maskedNumber(last4)}</span>
                    </p>
                    <p className="text-stone-500">{ownerName || 'Owner not set'}</p>
                  </div>
                  <span className="ml-auto text-xs text-stone-400">Preview</span>
                </div>
              )}
            </>
          )}
        </div>

        <div className="flex items-center gap-2 border-t border-stone-100 px-6 py-4">
          {onDelete &&
            (confirmDelete ? (
              <button onClick={onDelete} className="rounded-lg bg-rose-600 px-3 py-2 text-sm font-semibold text-white hover:bg-rose-700">
                Yes, remove it and its transactions
              </button>
            ) : (
              <button onClick={() => setConfirmDelete(true)} className="rounded-lg px-3 py-2 text-sm font-semibold text-rose-600 hover:bg-rose-50">
                Remove account
              </button>
            ))}
          <div className="ml-auto flex gap-2">
            <button onClick={onCancel} className="rounded-lg px-4 py-2 text-sm font-semibold text-stone-600 hover:bg-stone-100">
              {mode === 'new' ? 'Cancel upload' : 'Cancel'}
            </button>
            <button
              onClick={submit}
              disabled={!valid}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {mode === 'new' ? 'Looks right, continue' : 'Save'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
