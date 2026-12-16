import type { PercentTable } from './percentTable'

/** The table above it as bars on one scale from 0 to 100%. One block for each column, so rows compare directly. */
export function PercentBars({ table }: { table: PercentTable }) {
  return (
    <figure className="my-4 max-w-2xl">
      <div role="img" aria-label="Bar chart with the same numbers as the table." className="grid gap-5 sm:grid-cols-2">
        {table.columns.map((column, c) => (
          <div key={column}>
            <p className="text-sm font-medium mb-2">{column}</p>
            {table.rows.map((row) => (
              <div key={row.name} className="mb-2">
                <p className="text-sm text-muted">{row.name}</p>
                <div className="flex items-center gap-2">
                  <div className="h-4 flex-1 bg-sunken">
                    <div className="h-4 rounded-r bg-accent" style={{ width: `${row.values[c]}%` }} />
                  </div>
                  <span className="w-10 text-right text-sm tabular-nums">{row.values[c]}%</span>
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
      <figcaption className="text-sm text-muted">Same numbers as the table. Every bar runs from 0 to 100%.</figcaption>
    </figure>
  )
}
