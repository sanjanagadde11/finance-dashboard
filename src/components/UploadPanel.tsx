import { useRef, useState } from 'react'
import { FileUp, Sparkles } from 'lucide-react'

interface Props {
  onFile: (file: File) => void
  onSample: () => void
  error?: string | null
}

export default function UploadPanel({ onFile, onSample, error }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  return (
    <div className="mx-auto max-w-2xl py-16">
      <h2 className="text-3xl font-extrabold tracking-tight text-stone-900">See where your money actually goes.</h2>
      <p className="mt-3 text-stone-600">
        Drop in a CSV export from your bank. Transactions are sorted into categories automatically, and nothing
        leaves your browser.
      </p>

      <div
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          const file = e.dataTransfer.files[0]
          if (file) onFile(file)
        }}
        onClick={() => inputRef.current?.click()}
        className={`mt-8 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-14 text-center transition ${
          dragging ? 'border-emerald-500 bg-emerald-50' : 'border-stone-300 bg-white hover:border-emerald-400'
        }`}
      >
        <FileUp className="h-10 w-10 text-emerald-600" />
        <p className="mt-3 font-semibold text-stone-800">Drag a CSV here, or click to choose a file</p>
        <p className="mt-1 text-sm text-stone-500">Needs a date, a description and an amount (or debit/credit) column</p>
        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) onFile(file)
            e.target.value = ''
          }}
        />
      </div>

      {error && <p className="mt-4 rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}

      <button
        onClick={onSample}
        className="mt-6 inline-flex items-center gap-2 rounded-full bg-stone-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-stone-700"
      >
        <Sparkles className="h-4 w-4" /> Try it with sample data
      </button>
    </div>
  )
}
