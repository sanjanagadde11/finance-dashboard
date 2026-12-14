[README.md](https://github.com/user-attachments/files/36341119/README.md)
# Finance Dashboard

A personal finance dashboard built with React. Upload a CSV export from your bank and it categorizes your transactions automatically. It then shows where your money goes, tracks monthly budgets and points out patterns in plain language. Everything runs in the browser, and no data ever leaves your device.

## Features

- **Account confirmation.** After each upload, a short "Confirm this account" step shows how many transactions were found and their date range. The bank, account type, last 4 digits and owner are pre-filled when the file reveals them (from the file name or summary lines above the table). Only the last 4 digits are ever stored.
- **Account header** like a banking app (e.g. *Bank of America Checking •••• 2291 · Jordan Lee*), with the statement period and transaction count, plus an account switcher with an "All accounts" view. Re-uploading a file for a known account matches it automatically.
- **CSV upload** with drag-and-drop. It detects date, description and amount columns automatically, and also handles separate debit/credit columns, `$1,234.56`, `(45.00)` negatives and several date formats.
- **Auto-categorization** into 13 categories using keyword rules.
- **Learns from corrections.** Change one Starbucks charge to "Dining" and every similar transaction follows, including ones in future uploads.
- **Summary cards** for income, spending, money left over and savings rate, each compared with the previous month.
- **Charts**: a spending-by-category donut and an income vs. spending bar chart with 6-month, 12-month, Year (with a year picker) and All-time ranges. Click a bar to jump to that month.
- **Spending limits** in plain language: a headline ("$412 left to spend"), On track / Getting close / Over labels, problem categories first, and "Fill in from my usual spending" to suggest limits from your average.
- **Insights**: plain-language observations about the month, such as your biggest expense, budget overruns, month-over-month changes and the yearly cost of subscriptions.
- **Searchable transaction table** with a category filter.
- **Duplicate detection**, so overlapping statements can be uploaded safely.
- **Saved in localStorage**, so your data is still there when you come back.

## Tech stack

React 19 · TypeScript · Vite · Tailwind CSS v4 · Recharts · PapaParse · lucide-react

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:5173. Click **Try it with sample data** to see 14 months of example data, then upload `public/BankOfAmerica_Checking_x2291_Dec2026.csv` to see account detection and the account switcher.

```bash
npm run build     # production build into dist/
npm run preview   # serve the production build
```

## Project structure

```
src/
├── App.tsx                  # State, data flow, layout
├── types.ts                 # Transaction, Budgets, Rules, MonthStats
├── lib/
│   ├── accounts.ts          # Bank/type/last-4 detection, labels, badges
│   ├── categorize.ts        # Categories, colors, keyword rules, merchant matching
│   ├── parseCsv.ts          # CSV → transactions (column detection, amount/date parsing)
│   ├── stats.ts             # Monthly totals, formatting, insights
│   ├── sampleData.ts        # Seeded demo data + default budgets
│   └── storage.ts           # localStorage helpers
└── components/
    ├── UploadPanel.tsx      # Empty state with drag-and-drop
    ├── AccountConfirm.tsx   # Confirm/edit account modal
    ├── AccountHeader.tsx    # Bank-app-style header + account switcher
    ├── SummaryCards.tsx
    ├── CategoryChart.tsx    # Donut chart
    ├── TrendChart.tsx       # Income vs spending by month
    ├── BudgetPanel.tsx
    ├── Insights.tsx
    └── TransactionTable.tsx
```

## CSV format

Any CSV with a header row works if it has:

| Needed      | Column names it recognizes                                  |
|-------------|-------------------------------------------------------------|
| Date        | date, transaction date, posted date, posting date           |
| Description | description, merchant, payee, name, memo, details           |
| Amount      | amount — **or** separate debit / credit (withdrawal / deposit) |

Negative amounts count as spending. If every amount in the file is positive, which some banks do, everything is treated as spending except rows that look like income.

## Ideas for next steps

1. **Cloud storage with login (Supabase)** so data follows you across devices; keep local mode as "guest mode".
2. **AI monthly summary.** Send the month's category totals (not the raw transactions) to an LLM API and show a short written recap. `buildInsights()` in `lib/stats.ts` is where it would plug in.
3. **Recurring charge detection.** Find merchants that appear every month with similar amounts and list them as subscriptions.
4. **Custom categories and rules editor.**
5. **Export** a monthly report as PDF or CSV.
6. **Dark mode.**
7. **Tests** for `parseCsv` and `categorize` with Vitest.
8. **Deploy** for free to Vercel or Netlify and link it from your resume.
