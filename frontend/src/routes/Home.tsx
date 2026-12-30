import { BrowseArea } from '../features/areas/BrowseArea'
import { NextStartCue } from '../features/session/NextStartCue'
import { Disclosure } from '../components/ui/disclosure'
import { boundedRead } from '../lib/boundedRead'
import { ResumeContext } from '../features/session/ResumeContext'
import { ReadyLaterQuestions } from '../features/assess/LaterQuestions'
import { RecentContexts } from '../features/recent/RecentContexts'
import { FocusTopics } from '../features/areas/FocusTopics'
import { HomeTopicPreparation } from '../features/areas/HomeTopicPreparation'
import { SelectedLesson } from '../features/session/SelectedLesson'
import { useAreas } from '../features/areas/api'
import { Compass, MessageCircle } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from '../components/ui/button'
import { Card, CardTitle } from '../components/ui/card'
import { StatusLine } from '../components/ui/status-line'
import { Choice } from '../components/ui/choice'
import { AdaptationCards } from '../features/adaptations/AdaptationCards'
import { PromotedReminders } from '../features/parking/ParkedList'
import { useExperiments } from '../features/experiments/api'
import { usePreferences, useSetPreference } from '../features/preferences/api'
import { useMaterial } from '../features/curriculum/api'
import { useSkills } from '../features/skills/api'
import { usePlanPreview } from '../features/plan/api'
import {
  REVIEW_BLOCK_TYPES,
  prepareResumedTutor,
  firstIndex,
  routeForPhase,
  useBlockTransition,
  useCurrentSession,
  useStartSession,
} from '../features/session/api'
import type { SessionOut } from '../lib/api'
import type { Block } from '../features/plan/api'
import { skipNote, startLabel } from '../features/plan/labels'
import { MODE_LABELS, useMode, type Mode } from '../stores/mode'

export function Home() {
  const [params] = useSearchParams()
  const selected = params.get('lesson')
  return selected ? <SelectedLesson key={selected} skillId={selected} /> : <HomeOverview />
}

function HomeOverview() {
  const { mode, energy, socratic, setMode, setEnergy, setSocratic, setSession, sessionId } = useMode()
  const start = useStartSession()
  const nav = useNavigate()
  const [offer, setOffer] = useState<SessionOut | null>(null)
  const transition = useBlockTransition(offer?.id ?? sessionId)
  const current = useCurrentSession()
  const [quickReviewBusy, setQuickReviewBusy] = useState(false)
  const [quickReviewError, setQuickReviewError] = useState('')
  const quickReviewPending = useRef(false)
  const quickReviewRead = useRef<AbortController | null>(null)
  const homeActive = useRef(false)
  useEffect(() => {
    homeActive.current = true
    return () => {
      homeActive.current = false
      quickReviewRead.current?.abort()
    }
  }, [])

  async function quickReview() {
    if (
      quickReviewPending.current ||
      start.isPending ||
      prefs.isPending ||
      prefs.isError ||
      setPref.isPending ||
      skills.isFetching ||
      skills.isError
    )
      return
    // Browser history changes before React necessarily unmounts the previous route.
    // A late completion must not override a newer navigation (including away and back).
    const entryKey = window.history.state?.key
    const entryUrl = window.location.href
    let historyMoved = false
    const onHistoryMove = () => {
      historyMoved = true
    }
    window.addEventListener('popstate', onHistoryMove)
    const stillHere = () =>
      !historyMoved &&
      homeActive.current &&
      window.history.state?.key === entryKey &&
      window.location.href === entryUrl
    quickReviewPending.current = true
    setQuickReviewBusy(true)
    setQuickReviewError('')
    try {
      const controller = new AbortController()
      quickReviewRead.current = controller
      const fresh = await boundedRead<SessionOut | null>(
        '/api/sessions/current',
        controller.signal,
        'Saved session',
      )
      if (!stillHere()) return
      const saved = fresh ?? (await start.mutateAsync({ mode, energy, socratic }))
      if (!stillHere()) return
      setSession(saved.id, saved.state?.skill_id ?? null)
      nav('/review')
    } catch (error) {
      if (homeActive.current)
        setQuickReviewError(error instanceof Error ? error.message : 'Please try again.')
    } finally {
      window.removeEventListener('popstate', onHistoryMove)
      quickReviewRead.current = null
      quickReviewPending.current = false
      if (homeActive.current) setQuickReviewBusy(false)
    }
  }

  const resumable = !current.isError && current.data?.id
  const prefs = usePreferences()
  const setPref = useSetPreference()
  const material = useMaterial()
  const skills = useSkills()
  const preview = usePlanPreview(mode, energy)
  const experiments = useExperiments()
  const goal = String((prefs.data?.values as Record<string, unknown> | undefined)?.['goal.course'] ?? '')
  const areas = useAreas()
  const areaGoal = String(prefs.data?.values?.['goal.area'] ?? '')
  const publishedCourses = (material.data?.courses ?? []).filter((c) => c.published_skills > 0)
  const defaultMode = (prefs.data?.values as Record<string, unknown> | undefined)?.['session.default_mode']
  const preselected = useRef(false)
  // Preferences (incl. accepted adaptation cards) preselect the mode once per visit; the learner
  // still chooses. Zustand is an external store, so syncing it from an effect is the intended way.
  useEffect(() => {
    if (sessionId || preselected.current || typeof defaultMode !== 'string') return
    preselected.current = true
    if (defaultMode !== useMode.getState().mode) useMode.getState().setMode(defaultMode as Mode)
  }, [defaultMode, sessionId])
  const runningExperiment = (experiments.data?.experiments ?? []).find((e) => e.status === 'running')

  async function begin(skill_id?: string) {
    if (quickReviewPending.current || current.isPending || current.isError) return
    if (current.data) {
      const target = skill_id ?? nextSkill?.id
      if (target) nav(`/?lesson=${encodeURIComponent(target)}`)
      return
    }
    const s = await start.mutateAsync({ mode, energy, socratic, skill_id })
    setSession(s.id, s.state?.skill_id ?? s.next_skill?.id ?? null)
    // Offer, never auto-route: the learner picks which comes first. Without due items the plan
    // starts at its first block on the session screen (StartCard).
    if (s.due_reviews > 0) setOffer(s)
    else nav('/session')
  }

  /** Plan semantics: "review first" starts the first review block; "new material first" starts
   *  the first non-review block (a movement primer counts as preparation for new material).
   *  Blocks before the chosen one are not started; they show as passed over in the plan strip. */
  async function chooseFirst(which: 'review' | 'learn') {
    if (!offer || transition.pending) return
    const plan = (offer.plan ?? []) as Array<{ type: string }>
    const index =
      which === 'review'
        ? firstIndex(plan, (t) => REVIEW_BLOCK_TYPES.includes(t))
        : firstIndex(plan, (t) => !REVIEW_BLOCK_TYPES.includes(t))
    if (index == null) {
      nav(which === 'review' ? '/review' : '/session') // off-plan review or the start card
      return
    }
    const state = await transition.start(index)
    nav(routeForPhase(state))
  }

  if (offer) {
    const lowEnergy = offer.mode === 'low_capacity' || offer.energy <= 2
    const capped = Math.min(offer.review_cap, offer.due_reviews)
    const plan = (offer.plan ?? []) as Block[]
    const reviewIx = firstIndex(plan, (t) => REVIEW_BLOCK_TYPES.includes(t))
    const learnIx = firstIndex(plan, (t) => !REVIEW_BLOCK_TYPES.includes(t))
    return (
      <Card>
        <CardTitle>Which first?</CardTitle>
        <p className="text-sm text-muted mb-3">
          {lowEnergy
            ? `Low energy: the shortest useful path is a capped review (${capped} of ${offer.due_reviews} due), then recap.`
            : `${offer.due_reviews} items are due; the planner suggests review before new material.`}
        </p>
        <div className="flex gap-2 flex-wrap">
          <Button
            variant={lowEnergy ? 'primary' : 'secondary'}
            onClick={() => void chooseFirst('review')}
            disabled={transition.pending}
          >
            Review ({capped} of {offer.due_reviews} due){reviewIx != null ? skipNote(plan, reviewIx) : ''}
          </Button>
          <Button
            variant={lowEnergy ? 'secondary' : 'primary'}
            onClick={() => void chooseFirst('learn')}
            disabled={transition.pending}
          >
            {learnIx != null
              ? startLabel(plan, learnIx, (offer.active_skill ?? offer.next_skill)?.title)
              : `New material: ${(offer.active_skill ?? offer.next_skill)?.title ?? 'next skill'}`}
          </Button>
        </div>
        {transition.error && (
          <p role="alert" className="text-warn mt-2">
            {transition.error.message}
          </p>
        )}
      </Card>
    )
  }

  // "Next up" is always a skill title: from the running session, else the map's next node.
  // A block *reason* ("worked example first") is scaffolding, never shown as a title.
  const mapNext = skills.data?.skills.find((n) => n.id === skills.data?.next_skill_id) ?? null
  const selectionPending = prefs.isPending || setPref.isPending || skills.isFetching
  const selectionFailed = prefs.isError || skills.isError
  const selectedArea = areas.data?.areas.find((area) => area.id === areaGoal)
  // Only when the learner has focus topics: an earlier goal can point at an area that is no longer listed.
  const unlistedGoal =
    Boolean(areaGoal) && !selectedArea && Boolean(areas.data?.areas.some((area) => area.focus))
  const nextSkill = selectionPending || selectionFailed || unlistedGoal ? null : mapNext
  const topicLabel = areaGoal ? (selectedArea?.title ?? 'Your selected area') : goal || 'Whole skill map'
  async function returnToAllTopics() {
    // The area goes last: if a save fails, the choice stays on screen and can be retried.
    if (goal) await setPref.mutateAsync({ key: 'goal.course', value: '' })
    await setPref.mutateAsync({ key: 'goal.area', value: '' })
  }
  const blockedSelection = Boolean(selectedArea && selectedArea.active_lessons > 0)
  // Vocabulary decks are skills too, but a session cannot teach them.
  const noLessons = skills.data?.skills?.every((skill) => skill.teachable === false) ?? false
  const waitingDraft = areas.data?.areas?.flatMap((area) => area.lesson_draft_ids ?? [])[0]
  // With no lesson anywhere, a remembered topic cannot help; the next step is a first lesson.
  const reviewFirst = noLessons && (waitingDraft ? !selectedArea : !areaGoal && !goal && areas.isSuccess)
  const emptySelection =
    !selectionPending && !selectionFailed && !nextSkill && (Boolean(areaGoal || goal) || noLessons)
  const scaffold = preview.data?.blocks.find((b) => b.type === 'new_material')?.reason
  const planMinutes = preview.data?.total_min
  const planBlocks = preview.data?.blocks?.length
  // Maintenance and some low-capacity plans hold no new lesson; the card must not promise one.
  const reviewPlan =
    Boolean(nextSkill && preview.data?.blocks) && !preview.data?.blocks.some((b) => b.type === 'new_material')
  const maintenance = prefs.data?.values?.['planner.maintenance'] === true
  const savedSession = resumable ? current.data : null
  const savedMinutes = (savedSession?.plan ?? []).reduce((sum, block) => {
    const minutes = Number(block.planned_min)
    return Number.isFinite(minutes) ? sum + minutes : sum
  }, 0)
  const due = savedSession?.due_reviews
  const dueText =
    typeof due === 'number' && Number.isInteger(due) && due > 0
      ? ` ${due >= 100 ? 'At least ' : ''}${due} ${due === 1 ? 'review is' : 'reviews are'} due.`
      : ''

  const capacityControls = (
    <fieldset id="home-capacity" disabled={quickReviewBusy} className="grid min-w-0 gap-4">
      <legend className="sr-only">Capacity and energy</legend>
      <Choice<Mode>
        segmented
        stackOnNarrow
        label="Capacity today"
        options={(Object.keys(MODE_LABELS) as Mode[]).map((m) => ({
          value: m,
          label: MODE_LABELS[m].title,
          hint: MODE_LABELS[m].hint,
        }))}
        value={mode}
        onChange={(value) => {
          // A late saved default must not replace the learner's choice for this visit.
          preselected.current = true
          setMode(value)
        }}
      />
      <div className="max-w-80">
        <Choice<number>
          segmented
          label="Energy now"
          options={[1, 2, 3, 4, 5].map((n) => ({ value: n, label: String(n) }))}
          value={energy}
          onChange={setEnergy}
          columns={5}
        />
      </div>
    </fieldset>
  )

  const newSessionCard = (
    <Card lift aria-label="New session" role="group" className="grid gap-4 sm:p-6">
      <CardTitle className="mb-0">Start with one useful step</CardTitle>
      <div>
        <p className="font-semibold">
          {selectionPending
            ? 'Checking your lesson selection…'
            : selectionFailed
              ? 'Lesson selection unavailable'
              : reviewPlan
                ? 'Review and recap'
                : (nextSkill?.title ??
                  (reviewFirst
                    ? waitingDraft
                      ? 'Your first lesson is ready to review'
                      : 'No lesson yet'
                    : 'Choose an available lesson'))}
        </p>
        {reviewPlan ? (
          maintenance ? null : (
            <p className="text-sm text-muted">
              This plan has no new lesson today: earlier material first, then a short recap.
            </p>
          )
        ) : (
          nextSkill && (
            <p className="text-sm text-muted">
              Recommended because it is the next lesson{' '}
              {areaGoal || goal ? `on the way to ${topicLabel}` : 'on your skill map'} and{' '}
              {nextSkill.prerequisites?.length ? 'its prerequisites are met' : 'needs no earlier lesson'}.
            </p>
          )
        )}
        {maintenance && (
          <p role="status" className="text-sm">
            Maintenance planning is on: new sessions use brief recall and recap. Saved sessions keep their
            existing plan.{' '}
            <Link className="underline" to="/preferences">
              Change maintenance planning in Settings
            </Link>
          </p>
        )}
        {emptySelection && (
          <p role="status" className="text-sm text-muted">
            {unlistedGoal && !reviewFirst ? (
              'Your earlier session topic is no longer in your list. Use all your topics to start any lesson that is ready. Nothing is deleted.'
            ) : (
              <>
                {blockedSelection
                  ? `No lesson in ${topicLabel} is available to start. Review active lessons and prerequisites.`
                  : reviewFirst
                    ? waitingDraft
                      ? 'A lesson is waiting for your review. Activate it to start learning.'
                      : 'No lesson is active yet. Write your first lesson, or ask the tutor a question.'
                    : selectedArea?.active_lessons === 0
                      ? `${topicLabel} has no activated lessons yet. Review a draft and activate its lessons to start a session.`
                      : `No lesson is available in ${topicLabel}. Review its lessons and drafts to choose the next step.`}
                {!reviewFirst && (areaGoal || goal) && ' Your topic will not be replaced by another one.'}
              </>
            )}
          </p>
        )}
      </div>
      {selectionFailed && (
        <StatusLine
          tone="danger"
          action={
            <Button
              size="sm"
              onClick={() => {
                void skills.refetch()
                void prefs.refetch()
              }}
            >
              Retry lesson selection
            </Button>
          }
        >
          Could not load your lesson selection. Your selected topic is unchanged.
        </StatusLine>
      )}
      {!emptySelection && capacityControls}
      <div className="flex flex-wrap items-center gap-4">
        {emptySelection && unlistedGoal && !reviewFirst ? (
          <Button
            variant={resumable ? 'secondary' : 'primary'}
            size="lg"
            disabled={setPref.isPending}
            onClick={() => void returnToAllTopics().catch(() => {})}
          >
            Use all my topics
          </Button>
        ) : emptySelection && areaGoal && !blockedSelection && !reviewFirst ? (
          <HomeTopicPreparation areaId={areaGoal} secondary={Boolean(resumable)} />
        ) : emptySelection ? (
          <Button asChild variant={resumable ? 'secondary' : 'primary'} size="lg">
            <Link
              to={
                blockedSelection
                  ? '/map'
                  : reviewFirst && waitingDraft
                    ? `/curriculum?draft=${encodeURIComponent(waitingDraft)}`
                    : areaGoal
                      ? `/areas?area=${encodeURIComponent(areaGoal)}`
                      : '/curriculum'
              }
            >
              {blockedSelection
                ? 'Review active lessons'
                : reviewFirst
                  ? waitingDraft
                    ? 'Review your lesson'
                    : 'Write a lesson'
                  : 'Review and activate a lesson'}
            </Link>
          </Button>
        ) : (
          <>
            <Button
              variant={resumable ? 'secondary' : 'primary'}
              size="lg"
              className="max-sm:w-full"
              onClick={() => void begin()}
              disabled={
                (Boolean(resumable) && !nextSkill) ||
                current.isPending ||
                current.isError ||
                prefs.isPending ||
                prefs.isError ||
                skills.isError ||
                start.isPending ||
                quickReviewBusy ||
                setPref.isPending ||
                selectionPending ||
                Boolean((areaGoal || goal) && !nextSkill)
              }
            >
              {start.isPending ? 'Starting…' : resumable ? 'Choose whether to switch' : 'Start'}
            </Button>
            <p className="min-w-0 flex-1 basis-48 text-sm text-muted">
              {planMinutes && planBlocks ? `About ${planMinutes} min in ${planBlocks} blocks. ` : ''}
              You can pause at any point.{socratic ? ' The tutor asks Socratic questions.' : ''}
            </p>
          </>
        )}
      </div>
      {start.isError && (
        <StatusLine tone="danger">Could not start: {(start.error as Error).message}</StatusLine>
      )}
    </Card>
  )

  const askAndProjects = (
    <div className="flex flex-wrap items-center gap-2">
      <Button asChild variant="ghost">
        <Link to="/ask">
          <MessageCircle size={16} strokeWidth={1.75} aria-hidden="true" />
          Ask a question
        </Link>
      </Button>
      <Button asChild variant="ghost">
        <Link to="/projects">
          <Compass size={16} strokeWidth={1.75} aria-hidden="true" />
          Open a project
        </Link>
      </Button>
    </div>
  )

  function openNewSession() {
    const more = document.getElementById('home-more') as HTMLDetailsElement | null
    if (!more) return
    more.open = true
    const target =
      more.querySelector<HTMLElement>('#home-capacity [aria-pressed="true"]') ?? more.querySelector('summary')
    target?.focus()
  }

  return (
    <div className="grid grid-cols-1 min-w-0 gap-6">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
        <h1 className="text-page-title font-semibold">Home</h1>
        {!savedSession && askAndProjects}
      </div>
      {current.isError ? (
        <StatusLine
          tone="danger"
          action={
            <Button size="sm" onClick={() => void current.refetch()}>
              Retry session check
            </Button>
          }
        >
          Could not check your saved session. Your work has not been replaced.
        </StatusLine>
      ) : current.isPending ? (
        <StatusLine>Checking your saved session…</StatusLine>
      ) : savedSession ? (
        <Card lift aria-label="Saved session" role="group" className="grid gap-3 sm:p-6">
          <CardTitle className="mb-0">Continue where you left off</CardTitle>
          <div>
            <p id="saved-session-topic" className="font-semibold">
              {savedSession.active_skill && savedSession.active_skill.id === savedSession.state?.skill_id
                ? savedSession.active_skill.title
                : 'Your saved session'}
            </p>
            <ResumeContext session={savedSession} />
          </div>
          <p id="saved-session-next">
            Continue returns to {returnPlace(savedSession)} and keeps your saved place.{dueText}
          </p>
          <div>
            <Button
              variant="primary"
              size="lg"
              className="max-sm:w-full"
              aria-describedby="saved-session-topic saved-session-next"
              onClick={() => {
                prepareResumedTutor(savedSession.id)
                setSession(
                  savedSession.id,
                  savedSession.state?.skill_id ?? savedSession.next_skill?.id ?? null,
                )
                nav(routeForPhase(savedSession.state))
              }}
            >
              Continue
            </Button>
          </div>
        </Card>
      ) : (
        newSessionCard
      )}
      {savedSession && (
        <div className="flex flex-wrap items-center gap-1 text-sm text-muted">
          <p>
            Today: {MODE_LABELS[savedSession.mode as Mode]?.title ?? MODE_LABELS[mode].title} · energy{' '}
            {savedSession.energy ?? energy}
            {savedMinutes > 0 ? ` · full plan about ${savedMinutes} min` : ''}
          </p>
          <Button variant="ghost" size="sm" aria-label="Change for a new session" onClick={openNewSession}>
            Change
          </Button>
        </div>
      )}
      <Disclosure id="home-more" label={savedSession ? 'Start something else' : 'Choose another topic'}>
        <div className="grid min-w-0 grid-cols-1 gap-4 pt-1">
          {savedSession && (
            <>
              <p className="text-sm text-muted">
                Opening this changes nothing. You decide about your current session in the next step.
              </p>
              {newSessionCard}
            </>
          )}
          <section aria-label="Other ways to learn" className="grid gap-2">
            <div className="flex flex-wrap gap-2">
              <Button
                aria-describedby="review-only-note"
                onClick={() => void quickReview()}
                disabled={
                  quickReviewBusy ||
                  start.isPending ||
                  current.isPending ||
                  prefs.isPending ||
                  prefs.isError ||
                  setPref.isPending ||
                  skills.isFetching ||
                  skills.isError
                }
              >
                {quickReviewBusy ? 'Opening review…' : 'Review only'}
              </Button>
              <Button asChild>
                <Link to="/map">Whole skill map</Link>
              </Button>
              <Button asChild>
                <Link to="/explore">Explore</Link>
              </Button>
            </div>
            {emptySelection && !savedSession && capacityControls}
            <p id="review-only-note" className="text-sm text-muted">
              {savedSession
                ? 'Review only shows due cards and keeps your saved session in place.'
                : 'Review only shows due cards. It starts a session with your capacity and energy from this page.'}
            </p>
            {quickReviewError && (
              <StatusLine tone="danger">
                Could not open the review: {quickReviewError} Your saved session has not been ended. Try
                Review only again.
              </StatusLine>
            )}
          </section>
          {savedSession && askAndProjects}
          <FocusTopics />
          {!maintenance && <ReadyLaterQuestions />}
          <AdaptationCards collapsed />
          <Disclosure label="Saved material · clear / ask me later">
            <p className="text-sm text-muted">
              Your labels are reminders, separate from assessed mastery and scheduled reviews.
            </p>
            {Object.entries(
              (prefs.data?.values?.['learning.material_marks'] ?? {}) as Record<string, string>,
            ).map(([id, status]) => (
              <p key={id} className="mt-2">
                {status === 'later' ? 'Ask me later' : 'Clear'}:{' '}
                {skills.data?.skills.find((s) => s.id === id)?.title ?? id}{' '}
                <Button
                  size="sm"
                  disabled={start.isPending || quickReviewBusy}
                  onClick={() => void begin(id)}
                >
                  Revisit this lesson
                </Button>
              </p>
            ))}
          </Disclosure>
          <Disclosure label="Change new-session topic">
            <p className="text-sm text-muted mt-2">
              Changing this selection affects the next session you start. Resuming keeps your saved topic and
              place.
            </p>
            <label className="block min-w-0 text-sm font-medium mt-2">
              Knowledge area
              <select
                className="block w-full min-w-0 max-w-full border border-line rounded-md px-2 py-1 mt-1"
                value={areaGoal}
                disabled={
                  quickReviewBusy ||
                  setPref.isPending ||
                  skills.isFetching ||
                  areas.isPending ||
                  prefs.isPending
                }
                onChange={(e) => setPref.mutate({ key: 'goal.area', value: e.target.value })}
              >
                <option value="">Whole map or course goal below</option>
                {areaGoal && !selectedArea && (
                  <option value={areaGoal}>Your selected area (details unavailable)</option>
                )}
                {(areas.data?.areas ?? []).map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.title}
                    {a.active_lessons > 0
                      ? ` · ${a.active_lessons} activated lessons`
                      : a.active_lessons === 0
                        ? ' · needs preparation (no activated lessons)'
                        : ' · lesson count unavailable'}
                  </option>
                ))}
              </select>
            </label>
            {areas.isError && (
              <p role="alert">
                Could not load topic names. Your saved selection is unchanged.{' '}
                <Button onClick={() => void areas.refetch()}>Retry topics</Button>
              </p>
            )}
            <p className="text-sm text-muted my-2">
              An area goal takes precedence over the course goal below and uses activated lessons across
              sources. If it has no active lessons yet, review and activate a draft before starting.{' '}
              <Link to="/areas">Review learning areas</Link>
            </p>
            {!areaGoal && (
              <div className="flex flex-wrap gap-2 items-end">
                <label className="min-w-0 max-w-full text-sm font-medium">
                  Goal
                  <select
                    className="block w-full min-w-0 max-w-full border border-line rounded-md px-2 py-1 mt-1"
                    value={goal}
                    disabled={
                      quickReviewBusy ||
                      Boolean(areaGoal) ||
                      setPref.isPending ||
                      skills.isFetching ||
                      prefs.isPending
                    }
                    onChange={(e) => setPref.mutate({ key: 'goal.course', value: e.target.value })}
                  >
                    <option value="">Whole skill map</option>
                    {publishedCourses.map((c) => (
                      <option key={c.course} value={c.course}>
                        {c.course} ({c.published_skills} skills)
                      </option>
                    ))}
                  </select>
                </label>
                <span className="text-sm text-muted">
                  {publishedCourses.length === 0
                    ? 'No published course lessons yet — publish a draft under Lessons to learn toward a course.'
                    : goal
                      ? `Next skills come from "${goal}" first (its unlocked, unmastered skills in prerequisite order).`
                      : 'The next skill is the first unlocked, unmastered node on the whole map.'}
                </span>
              </div>
            )}
            {setPref.isError && (
              <p role="alert" className="text-sm text-warn mt-2">
                The goal was not saved: {(setPref.error as Error).message}
              </p>
            )}
            {nextSkill && (
              <p className="text-sm mt-2">
                Next up: <span className="font-medium">{nextSkill.title}</span>
                {' — prerequisites met'}
                {scaffold ? ` · ${scaffold}` : ''}
              </p>
            )}
          </Disclosure>
          <Disclosure
            label={`More options · questioning style: ${socratic ? 'Socratic (chosen for this session)' : 'Explicit (default)'}`}
          >
            <div className="mt-2">
              <p className="text-sm text-muted mb-3" role="status">
                {preview.data
                  ? `Planned: ${preview.data.blocks
                      .map(
                        (b) =>
                          `${b.type.replace('_', ' ')} ${b.planned_min} min${b.optional ? ' (optional)' : ''}`,
                      )
                      .join(' → ')} · about ${preview.data.total_min} min in total.`
                  : 'Planning…'}
              </p>
              {typeof defaultMode === 'string' && defaultMode === mode && !sessionId && (
                <p className="text-sm text-muted mb-3">
                  Capacity is preselected from your default (Settings). Change it freely.
                </p>
              )}
              <fieldset disabled={quickReviewBusy} className="min-w-0">
                <Choice<'explicit' | 'socratic'>
                  stackOnNarrow
                  label="Questioning style for this session"
                  options={[
                    {
                      value: 'explicit',
                      label: 'Explicit (default)',
                      hint: 'Direct explanations in short steps.',
                    },
                    {
                      value: 'socratic',
                      label: 'Socratic',
                      hint: 'One narrowing question per turn.',
                    },
                  ]}
                  value={socratic ? 'socratic' : 'explicit'}
                  onChange={(v) => setSocratic(v === 'socratic')}
                  columns={2}
                />
              </fieldset>
              {runningExperiment && (
                <p className="text-sm text-muted mt-1" role="status">
                  An experiment is running ("{runningExperiment.name}"):{' '}
                  {runningExperiment.unit_type === 'node'
                    ? "on assigned skills the experiment's arm replaces this choice"
                    : 'this session may be assigned an arm that replaces this choice (the session screen says which)'}
                  . Stop it under Experiments to get full control back.
                </p>
              )}
            </div>
          </Disclosure>
          <BrowseArea />
          <RecentContexts />
          <p className="text-sm">
            <Link className="underline" to="/curriculum">
              Create knowledge material
            </Link>
          </p>
        </div>
      </Disclosure>
      {/* Shown only after the learner chose "Show on Home" or saved a cue for Home. */}
      <NextStartCue />
      <PromotedReminders />
    </div>
  )
}

/** What Continue opens, in words that match the page it leads to. */
function returnPlace(session: SessionOut) {
  const state = session.state
  if (state?.plan_complete) return 'your session recap'
  if (state?.block_status !== 'running') return 'your saved plan, where you choose the next block,'
  switch (state.phase) {
    case 'teach':
      return 'the explanation'
    case 'assess':
      return 'your question'
    case 'review':
      return 'your review'
    case 'recap':
      return 'your session recap'
    default:
      return 'your current learning step'
  }
}
