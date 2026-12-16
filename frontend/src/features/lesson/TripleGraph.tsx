import { useId, useState } from 'react'
import { Button } from '../../components/ui/button'
import { inferredTypes, placeTriples, type Triple } from './triples'

const COLUMN = 190
const ROW = 78
const BOX = { width: 150, height: 34 }

const sentence = ([s, p, o]: Triple) => `${s} ${p} ${o}`

/**
 * The statements of a text as a picture. `explain` offers what follows from them; questions leave it
 * out because it would give the answer away.
 */
export function TripleGraph({ triples, explain = false }: { triples: Triple[]; explain?: boolean }) {
  const id = useId()
  const [open, setOpen] = useState(false)
  if (triples.length < 2) return null
  const inferred = explain ? inferredTypes(triples) : []
  const showInferred = open && inferred.length > 0
  const nodes = placeTriples(triples)
  const margin = inferred.length ? 60 : 12
  const width = margin + (Math.max(...nodes.map((n) => n.column)) + 1) * COLUMN
  const height = Math.max(...nodes.map((n) => n.row)) * ROW + BOX.height + 12
  const at = (name: string) => {
    const n = nodes.find((node) => node.name === name)!
    return { x: margin + n.column * COLUMN + BOX.width / 2, y: n.row * ROW + BOX.height / 2 + 6 }
  }
  return (
    <figure className="my-4 grid justify-items-start gap-2">
      <svg
        role="img"
        aria-label={`Graph. Stated: ${triples.map(sentence).join('; ')}.${
          showInferred ? ` Inferred: ${inferred.map(sentence).join('; ')}.` : ''
        }`}
        viewBox={`0 0 ${width} ${height}`}
        className="max-w-full h-auto"
        style={{ width }}
      >
        <defs>
          {['stated', 'inferred'].map((kind) => (
            <marker key={kind} id={`${id}-${kind}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0 0 10 5 0 10z" fill={kind === 'stated' ? 'var(--color-muted)' : 'var(--color-accent)'} />
            </marker>
          ))}
        </defs>
        {triples.map((t) => {
          const from = at(t[0])
          const to = at(t[2])
          const straight = from.x === to.x
          return (
            <g key={sentence(t)}>
              <line x1={from.x} y1={from.y - BOX.height / 2} x2={to.x} y2={to.y + BOX.height / 2 + 1}
                stroke="var(--color-muted)" strokeWidth="1.5" markerEnd={`url(#${id}-stated)`} />
              <text x={(from.x + to.x) / 2 + (straight ? 8 : 10)} y={(from.y + to.y) / 2 + (straight ? 4 : -6)} fontSize="12" fill="var(--color-muted)">
                {t[1]}
              </text>
            </g>
          )
        })}
        {showInferred && inferred.map((t, i) => {
          const from = at(t[0])
          const to = at(t[2])
          const left = from.x - BOX.width / 2
          const bend = left - 22 - i * 16
          return (
            <path key={sentence(t)} d={`M${left} ${from.y} C${bend} ${from.y} ${bend} ${to.y} ${to.x - BOX.width / 2 - 1} ${to.y}`}
              fill="none" stroke="var(--color-accent)" strokeWidth="1.5" strokeDasharray="5 4" markerEnd={`url(#${id}-inferred)`} />
          )
        })}
        {nodes.map((n) => {
          const { x, y } = at(n.name)
          return (
            <g key={n.name}>
              <rect x={x - BOX.width / 2} y={y - BOX.height / 2} width={BOX.width} height={BOX.height}
                rx={n.kind === 'thing' ? BOX.height / 2 : 4}
                fill={n.kind === 'thing' ? 'var(--color-accent-tint)' : 'var(--color-card)'} stroke="var(--color-control)" />
              <text x={x} y={y + 5} textAnchor="middle" fontSize="14" fill="var(--color-fg)"
                {...(n.name.length > 17 ? { textLength: BOX.width - 14, lengthAdjust: 'spacingAndGlyphs' as const } : {})}>
                {n.name}
              </text>
            </g>
          )
        })}
      </svg>
      <figcaption className="text-sm text-muted">
        Round: one thing. Square: a class. Solid arrow: stated.{showInferred && ' Dashed arrow: inferred.'}
      </figcaption>
      {inferred.length > 0 && (
        <Button size="sm" pressed={showInferred} onClick={() => setOpen((v) => !v)}>
          {showInferred ? 'Hide what follows' : 'Show what follows'}
        </Button>
      )}
    </figure>
  )
}
