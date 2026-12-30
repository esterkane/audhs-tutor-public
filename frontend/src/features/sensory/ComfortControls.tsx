import { useEffect, useRef, useState } from 'react'
import { SlidersHorizontal, Square } from 'lucide-react'
import { useComfort } from './comfortStore'
import { useLocation, Link } from 'react-router-dom'
import { Button } from '../../components/ui/button'
import { Choice } from '../../components/ui/choice'
import { AudioControls } from '../audio/AudioControls'
import { STOP_LABELS, useReadingControls } from '../voice/readingOwner'
import { usePreferences, useSetPreference } from '../preferences/api'
import { useGenerationActivity } from './generationActivity'

const displayChoices = [
  { key: 'ui.font_scale', label: 'Text size', fallback: 'normal', options: [
    { value: 'normal', label: 'Standard' }, { value: 'large', label: 'Large' }, { value: 'xlarge', label: 'Larger' },
  ] },
  { key: 'ui.theme', label: 'Theme', fallback: 'system', options: [
    { value: 'system', label: 'System' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' },
  ] },
  { key: 'ui.motion', label: 'Motion', fallback: 'off', options: [
    { value: 'off', label: 'Off' }, { value: 'low', label: 'Reduced' }, { value: 'full', label: 'Full' },
  ] },
]

/** The one header control for focus mode, text size, theme, motion and sound. Stop stays outside the panel. */
export function ComfortMenu() {
  const { focus, setFocus } = useComfort()
  const reading = useReadingControls((s) => s.reading)
  const prefs = usePreferences()
  const set = useSetPreference()
  const { key: routeKey } = useLocation()
  const [open, setOpen] = useState(false)
  const [openedOn, setOpenedOn] = useState(routeKey)
  // Any navigation closes the panel for good; going back must not open it again.
  if (openedOn !== routeKey) { setOpenedOn(routeKey); setOpen(false) }
  const panel = useRef<HTMLDivElement>(null)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLSpanElement>(null)
  const focusTrigger = () => trigger.current?.querySelector('button')?.focus()
  useEffect(() => {
    if (!open) return
    panel.current?.querySelector('button')?.focus()
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])
  const values = prefs.data?.values as Record<string, unknown> | undefined
  return (
    <div
      ref={root}
      className="shell-comfort"
      onBlur={(event) => {
        if (event.relatedTarget instanceof Node && !root.current?.contains(event.relatedTarget)) setOpen(false)
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !open) return
        event.preventDefault()
        event.stopPropagation()
        setOpen(false)
        focusTrigger()
      }}
    >
      <span ref={trigger}>
        <Button variant="ghost" size="sm" aria-label="Comfort" title="Comfort" aria-expanded={open} aria-controls="comfort-panel"
          onClick={() => setOpen(!open)}>
          <SlidersHorizontal aria-hidden="true" size={16} strokeWidth={1.75} />
          <span className="shell-control-label">Comfort</span>
        </Button>
      </span>
      {reading && (
        <Button variant="secondary" size="sm" aria-label={STOP_LABELS[reading.kind ?? 'reading']} title={STOP_LABELS[reading.kind ?? 'reading']}
          onClick={() => { reading.stop(); focusTrigger() }}>
          <Square aria-hidden="true" size={16} strokeWidth={1.75} />
          <span className="shell-control-label">Stop</span>
        </Button>
      )}
      <div ref={panel} id="comfort-panel" hidden={!open} role={open ? 'dialog' : undefined} aria-label="Comfort settings" className="shell-comfort-panel">
        <Button aria-pressed={focus} onClick={() => setFocus(!focus)}>{focus ? 'Exit focus mode' : 'Focus mode'}</Button>
        {values ? displayChoices.map(({ key, label, fallback, options }) => (
          <Choice key={key} segmented label={label} options={options} value={String(values[key] ?? fallback)}
            onChange={(value) => set.mutate({ key, value })} />
        )) : prefs.isError ? (
          <div role="alert">
            <p>Could not load your display settings. They are kept.</p>
            <Button size="sm" onClick={() => void prefs.refetch()} disabled={prefs.isFetching}>Retry</Button>
          </div>
        ) : <p role="status">Loading your display settings…</p>}
        {set.isError && <p role="alert">Could not save this setting. The earlier value is kept. Choose again to retry.</p>}
        <AudioControls compact />
        <Link className="underline" to="/preferences">All settings</Link>
      </div>
    </div>
  )
}

export function BreakReminder() {
  const { pathname } = useLocation()
  const prefs = usePreferences()
  const minutes = Number(prefs.data?.values?.['ui.break_reminder'] ?? 25)
  const generating = useGenerationActivity(s => s.count > 0)
  const [due, setDue] = useState(false)
  const [intervalMinutes, setIntervalMinutes] = useState(minutes)
  if (intervalMinutes !== minutes) { setIntervalMinutes(minutes); setDue(false) }
  const [editing, setEditing] = useState(false)
  const elapsed = useRef(0)
  const lastActivity = useRef(0)
  const previousTick = useRef(0)
  useEffect(() => { elapsed.current = 0 }, [minutes])
  const learning = /^\/(session|ask|curriculum|programs|playground|review|practice|learn)(\/|$)/.test(pathname)
  useEffect(() => {
    function activity() { lastActivity.current = Date.now() }
    function focus() {
      const el = document.activeElement
      setEditing(el instanceof Element && !!el.closest('textarea, input:not([type=button]):not([type=submit]), [contenteditable=true], .cm-editor'))
    }
    activity()
    previousTick.current = Date.now()
    window.addEventListener('pointerdown', activity)
    window.addEventListener('keydown', activity)
    document.addEventListener('focusin', focus)
    const blur = () => queueMicrotask(focus)
    document.addEventListener('focusout', blur)
    const timer = setInterval(() => {
      const now = Date.now()
      const delta = Math.min(1000, Math.max(0, now - previousTick.current))
      previousTick.current = now
      if (!learning || minutes === 0 || document.hidden || now - lastActivity.current > 60_000) return
      elapsed.current += delta
      if (elapsed.current >= minutes * 60_000) setDue(true)
    }, 1000)
    return () => {
      clearInterval(timer)
      window.removeEventListener('pointerdown', activity)
      window.removeEventListener('keydown', activity)
      document.removeEventListener('focusin', focus)
      document.removeEventListener('focusout', blur)
    }
  }, [learning, minutes])
  function dismiss() { elapsed.current = 0; setDue(false) }
  if (!learning || minutes === 0 || !due || generating || editing) return null
  return <aside aria-label="Gentle break reminder" className="rounded border border-line bg-card p-3 mb-4">
    <p role="status">You’ve been learning for a while. A short break is available whenever you’re ready.</p>
    <div className="flex flex-wrap gap-2 mt-2">
      <Button variant="secondary" onClick={dismiss}>Keep learning</Button>
      <Link to="/together" onClick={dismiss} className="underline">Open the quiet break space</Link>
    </div>
    <p className="text-sm text-muted">Your session stays open. Change or turn off reminders in Settings.</p>
  </aside>
}

/** An optional first-visit hint, never a gate before learning. */
export function ComfortWelcome() {
  const [show, setShow] = useState(() => {
    try { return localStorage.getItem('audhs-comfort-welcome') !== 'seen' }
    catch { return false }
  })
  function dismiss() {
    setShow(false)
    try { localStorage.setItem('audhs-comfort-welcome', 'seen') } catch { /* Reading stays available. */ }
  }
  if (!show) return null
  return <aside aria-label="Reading comfort" className="rounded border border-line p-3 mb-4">
    <p>Make this space comfortable: adjust motion and text size in Settings. Decorative effects are off.</p>
    <div className="flex flex-wrap gap-3 items-center"><Link to="/preferences" onClick={dismiss} className="underline">Adjust reading comfort</Link><Button variant="ghost" onClick={dismiss}>Skip comfort setup</Button></div>
  </aside>
}
