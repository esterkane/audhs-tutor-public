export type PercentTable = { columns: string[]; rows: { name: string; values: number[] }[] }

const cells = (line: string) => line.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim())

/** The first table of a text whose numbers are all percentages, or null. Nothing is estimated. */
export function percentTable(text: string): PercentTable | null {
  const lines = text.split('\n')
  for (let i = 0; i + 2 < lines.length; i += 1) {
    if (!lines[i].includes('|') || !/^\s*\|?[\s:|-]*-[\s:|-]*$/.test(lines[i + 1]) || !lines[i + 1].includes('|')) continue
    const [, ...columns] = cells(lines[i])
    const rows: PercentTable['rows'] = []
    for (let j = i + 2; j < lines.length && lines[j].includes('|'); j += 1) {
      const [name, ...values] = cells(lines[j])
      if (values.length !== columns.length || !values.every((v) => /^\d{1,3}(\.\d+)?%$/.test(v))) return null
      rows.push({ name, values: values.map((v) => parseFloat(v)) })
    }
    if (!rows.length || rows.some((r) => r.values.some((v) => v > 100))) return null
    return { columns, rows }
  }
  return null
}
