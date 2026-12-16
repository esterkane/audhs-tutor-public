export type Triple = [subject: string, predicate: string, object: string]

const TRIPLE = String.raw`\(([^\s(),?]+), ([^\s(),?]+), ([^\s(),?]+)\)`
const LIST = new RegExp(String.raw`(?:${TRIPLE})(?:(?:, and |, | and )(?:${TRIPLE}))+`)
/** Only a list that the sentence itself introduces as stated: prose also mentions derived triples. */
const INTRODUCED = /(?:\bstated|\bstates|\bhas|\bcontains)[^().]*$/i

/** The statements a text gives as a list, or an empty list when it gives none. */
export function statedTriples(text: string): Triple[] {
  const list = LIST.exec(text)
  if (!list || !INTRODUCED.test(text.slice(0, list.index))) return []
  return [...list[0].matchAll(new RegExp(TRIPLE, 'g'))].map((m) => [m[1], m[2], m[3]])
}

/** Types that follow from `type` and `subClassOf` statements but are not stated themselves. */
export function inferredTypes(triples: Triple[]): Triple[] {
  const parents = new Map<string, string[]>()
  for (const [s, p, o] of triples) if (p === 'subClassOf') parents.set(s, [...(parents.get(s) ?? []), o])
  const stated = new Set(triples.filter(([, p]) => p === 'type').map(([s, , o]) => `${s} ${o}`))
  const out: Triple[] = []
  for (const [individual, predicate, start] of triples) {
    if (predicate !== 'type') continue
    const queue = [...(parents.get(start) ?? [])]
    const seen = new Set<string>([start])
    while (queue.length) {
      const found = queue.shift()!
      if (seen.has(found)) continue
      seen.add(found)
      if (!stated.has(`${individual} ${found}`)) {
        stated.add(`${individual} ${found}`)
        out.push([individual, 'type', found])
      }
      queue.push(...(parents.get(found) ?? []))
    }
  }
  return out
}

export type Placed = { name: string; column: number; row: number; kind: 'thing' | 'class' }

/**
 * Steps from each name to the farthest end, visiting every name once. Names in a cycle share a row.
 * Tarjan's algorithm: a group is finished only after everything it points to, so those depths are known.
 */
function longestPaths(names: string[], targets: Map<string, string[]>): Map<string, number> {
  const depths = new Map<string, number>()
  const order = new Map<string, number>()
  const low = new Map<string, number>()
  const open: string[] = []
  const visit = (name: string) => {
    order.set(name, order.size)
    low.set(name, order.get(name)!)
    open.push(name)
    for (const target of targets.get(name)!) {
      if (!order.has(target)) visit(target)
      if (!depths.has(target)) low.set(name, Math.min(low.get(name)!, low.get(target)!))
    }
    if (low.get(name) !== order.get(name)) return
    const group = open.splice(open.indexOf(name))
    const beyond = group.flatMap((n) => targets.get(n)!).filter((t) => !group.includes(t))
    const depth = Math.max(0, ...beyond.map((t) => 1 + depths.get(t)!))
    for (const member of group) depths.set(member, depth)
  }
  for (const name of names) if (!order.has(name)) visit(name)
  return depths
}

/** Arrows point up: the narrow things are at the bottom and the widest class is at the top. */
export function placeTriples(triples: Triple[]): Placed[] {
  const names = [...new Set(triples.flatMap(([s, , o]) => [s, o]))]
  const targets = new Map(names.map((n) => [n, triples.filter(([s]) => s === n).map(([, , o]) => o)]))
  const classes = new Set(
    triples.flatMap(([s, p, o]) => (p === 'subClassOf' ? [s, o] : p === 'type' ? [o] : [])),
  )
  const columns = new Map<string, number>()
  const used: string[] = []
  const rows = longestPaths(names, targets)
  for (const name of [...names].sort((a, b) => rows.get(b)! - rows.get(a)!)) {
    let at: string | undefined = name
    let column = 0
    while (at && !columns.has(at)) {
      const cell = (c: number) => `${c}:${rows.get(at!)}`
      while (used.includes(cell(column))) column += 1
      columns.set(at, column)
      used.push(cell(column))
      at = targets.get(at)!.find((t) => !columns.has(t))
    }
  }
  return names.map((name) => ({
    name,
    column: columns.get(name) ?? 0,
    row: rows.get(name)!,
    kind: classes.has(name) ? 'class' : 'thing',
  }))
}
