import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { copyText, phoneLink, readText, stopReading } from '../../app/accessibility'
import { getTravelMeta } from '../../app/catalog'
import { copyDictionary as c } from '../../app/copyDictionary'
import { publicSourceDate } from '../../app/sourceDate'
import { companionOverviewLabel, companionQuestion, defaultQuestion, phaseLabel, questionIds, type CompanionStage, type QuestionId,
  type companionProgress } from '../../app/travelCompanion'
import { safeOfficialTravelUrl } from '../../app/travelPlanSources'
import type { TravelPlanAction, TravelTaskPlan } from '../../app/travelTaskTypes'
import { uiCopy } from '../../app/uiCopy'
import { Icon } from '../../components/Icons'
import { Modal, PrimaryButton } from '../../components/UI'
import './travel-companion.css'

const t = c.companion
type Progress = ReturnType<typeof companionProgress>

export function ResumeTrip({ progress, onOpen }: { progress: Progress; onOpen: () => void }) {
  return <button type="button" className="trip-resume" onClick={onOpen}>
    <Icon name="steps" /><strong>{t.resume}</strong>
    <span>{t.progress} {progress.done}/{progress.total}</span><Icon name="chevron" size={20} />
  </button>
}

function Listen({ text, label }: { text: string; label: string }) {
  const [playing, setPlaying] = useState(false)
  const [failed, setFailed] = useState(false)
  useEffect(() => () => stopReading(), [])
  return <>
    <button type="button" className="trip-tool" onClick={async () => {
      if (playing) { stopReading(); return }
      setFailed(false)
      setPlaying(true)
      const result = await readText(text)
      setPlaying(false)
      setFailed(result === false)
    }}><Icon name="volume" size={18} />{playing ? t.stop : label}</button>
    {failed && <p role="status">{t.noVoice}</p>}
  </>
}

// The question key resets playback and copy feedback without discarding typing.
function QuestionActions({ question }: { question: string }) {
  const [status, setStatus] = useState<'idle' | 'ok' | 'fail'>('idle')
  const request = useRef(0)
  useEffect(() => () => { request.current++ }, [])
  const onCopy = async () => {
    const id = ++request.current
    setStatus('idle')
    const ok = await copyText(question)
    if (id === request.current) setStatus(ok ? 'ok' : 'fail')
  }
  return <>
    <div className="trip-tools">
      <Listen label={t.readQuestion} text={question} />
      <button type="button" className="trip-tool" onClick={onCopy}><Icon name="copy" size={18} />{t.copy}</button>
    </div>
    {status !== 'idle' && <p role="status">{status === 'ok' ? c.c8ad55b21ac030ec5 : t.copyFailure}</p>}
    {status === 'fail' && <textarea aria-label={t.copy} readOnly value={question}
      onFocus={event => event.currentTarget.select()} onClick={event => event.currentTarget.select()} />}
  </>
}

// This part has no access to a profile, the checklist or a storage callback.
// Unmount it on every change of question so the next person sees a blank slate.
function StaffReply({ question, topic, onPresent }: { question: string; topic: QuestionId; onPresent: (reply: string) => void }) {
  const [draft, setDraft] = useState('')
  const input = useRef<HTMLTextAreaElement>(null)
  return <>
    <p className="trip-big-text" aria-live="polite">{question}</p>
    <QuestionActions key={question} question={question} />
    <section className="trip-exchange">
      <h3>{t.prompt}</h3>
      <div className="trip-choices">
        {[...t.choices[topic], t.checkFirst].map(choice =>
          <button key={choice} type="button" onClick={() => onPresent(choice)}>{choice}</button>)}
      </div>
      <label>{t.type}
        <textarea ref={input} rows={2} autoComplete="off" spellCheck={false} value={draft} maxLength={160}
          onChange={event => setDraft(event.target.value)} />
      </label>
      <div className="trip-tools">
        <PrimaryButton onClick={() => onPresent(draft.trim())} disabled={!draft.trim()}>{t.reply}</PrimaryButton>
        {draft && <button type="button" className="trip-tool" onClick={() => { setDraft(''); input.current?.focus() }}>{t.clearDraft}</button>}
      </div>
    </section>
  </>
}

function Conversation({ plan, phase, onBack }: { plan: TravelTaskPlan; phase: CompanionStage; onBack: () => void }) {
  const [topic, setTopic] = useState<QuestionId>(() => defaultQuestion(phase, plan.mode))
  const [includePlaces, setIncludePlaces] = useState(false)
  const [reply, setReply] = useState('')
  const select = useRef<HTMLSelectElement>(null)
  const answer = useRef<HTMLHeadingElement>(null)
  useLayoutEffect(() => {
    const target = reply ? answer.current : select.current
    target?.focus({ preventScroll: true })
    target?.closest('[role="dialog"]')?.scrollTo(0, 0)
  }, [reply])
  const { message, places } = companionQuestion(topic, plan.route, includePlaces)
  return <div className="trip-companion">
    {reply ? <section className="trip-exchange">
      <h3 ref={answer} tabIndex={-1}>{t.answer} · {t.scenarios[topic].label}</h3>
      <p className="trip-big-text trip-answer" role="status">{reply}</p>
      <div className="trip-tools">
        <Listen label={t.readAnswer} text={reply} />
        <button type="button" className="trip-tool" onClick={() => { setReply(''); setIncludePlaces(false) }}>
          <Icon name="trash" size={18} />{t.clear}
        </button>
      </div>
      <p className="trip-caption">{t.local}</p>
    </section> : <>
    <label className="trip-select">{t.choose}
      <select ref={select} value={topic} onChange={event => {
        setTopic(event.target.value as QuestionId)
        setIncludePlaces(false)
      }}>
        {questionIds.map(id => <option key={id} value={id}>{t.scenarios[id].label}</option>)}
      </select>
    </label>
    {places && <label className="trip-places"><input type="checkbox" checked={includePlaces}
      onChange={event => setIncludePlaces(event.target.checked)} />{t.showRoute}</label>}
    <StaffReply key={topic} topic={topic} question={message} onPresent={setReply} />
    </>}
    <p className="trip-caption">{t.temporary}</p>
    <PrimaryButton icon="back" variant="ghost" onClick={onBack}>{t.back}</PrimaryButton>
  </div>
}

function StepDetails({ action, plan }: { action: TravelPlanAction; plan: TravelTaskPlan }) {
  const evidence = action.evidence
  const expired = evidence.status === 'historical' || (evidence.expiresAt &&
    Date.parse(evidence.expiresAt) < Math.max(Date.now(), Date.parse(plan.route.date) || 0))
  const status = expired ? c.cb14e9a4cc9172010 : evidence.status !== 'current' ? c.cccf9206892f889b7 : ''
  const url = safeOfficialTravelUrl(evidence.officialUrl)
  const contact = action.verification ?? plan.contacts[0]
  const phone = phoneLink(contact?.phone ?? '')
  const date = evidence.level === 'inference' ? publicSourceDate(evidence.updatedAt) :
    evidence.updatedAt?.replace(/\d{4}-\d{2}-\d{2}/g, publicSourceDate)
  return <>
    {status && <p className="trip-caution">{status}</p>}
    <p>{action.detail}</p>
    <div className="trip-tools">
      <Listen label={t.readStep} text={[action.title, status, action.detail, c.c6be02385a9e3757f].filter(Boolean).join('。')} />
      {phone && <a className="trip-tool" href={phone} aria-label={t.phone + ('contact' in contact ? contact.contact : contact.name) + contact.phone}>
        {t.phone} {contact.phone}
      </a>}
    </div>
    <details className="trip-reference">
      <summary>{t.openSource}</summary>
      <p>{uiCopy.evidence[evidence.level]} {date}</p>
      {action.verification && <p>{action.verification.contact} · {action.verification.question}</p>}
      {url && <a href={url} target="_blank" rel="noopener noreferrer">{evidence.officialLabel || c.cb269e548f439c520}</a>}
    </details>
  </>
}

function Incident({ phone }: { phone?: string }) {
  const d = c.decision
  const [selected, setSelected] = useState(0)
  const [,action,question] = d.events[selected]
  const link = phoneLink(phone ?? '')
  return <details className="trip-history">
    <summary>{d.urgent}</summary>
    <label className="trip-select">{d.stages}
      <select value={selected} onChange={e => setSelected(Number(e.target.value))}>
        {d.events.map(([name],i) => <option key={name} value={i}>{name}</option>)}
      </select>
    </label>
    <p role="status">{action}</p>
    <p className="trip-big-text">{question}</p>
    <QuestionActions key={question} question={question}/>
    {link && <a href={link}>{d.call}</a>}
  </details>
}

interface Props {
  phone?: string
  plan: TravelTaskPlan
  progress: Progress
  onStage: (stage: CompanionStage) => void
  onToggle: (action: TravelPlanAction) => void
  onClose: () => void
  onOverview: () => void
  onlyNext: boolean
  online: boolean
  saveFailed: boolean
}

export function TravelCompanion({ plan, progress, onStage, onToggle, onClose, onOverview, onlyNext, online, saveFailed, phone }: Props) {
  const [talking, setTalking] = useState(false)
  const [lastId, setLastId] = useState<string>()
  const { selected, sections, next, completed, done, total } = progress
  const last = completed.find(action => action.id === lastId)
  const heading = useRef<HTMLHeadingElement>(null)
  const talk = useRef<HTMLButtonElement>(null)
  const focus = useRef<'step' | 'talk' | null>(null)
  useLayoutEffect(() => {
    if (focus.current === 'step') heading.current?.focus()
    if (focus.current === 'talk') talk.current?.focus()
    focus.current = null
  }, [talking, done, selected])
  const toggle = (action: TravelPlanAction, undo = false) => {
    focus.current = 'step'
    setLastId(undo ? undefined : action.id)
    onToggle(action)
  }
  const stage = next?.stage ?? selected
  const current = sections.find(section => section.stage === selected)!
  const name = [getTravelMeta(plan.mode).label, [plan.route.from, plan.route.to].filter(Boolean).join(' → '),
    plan.route.date].filter(Boolean).join(' · ')
  return <Modal title={talking ? t.talk : t.title} fullScreen onClose={onClose}>
    {talking ? <Conversation plan={plan} phase={stage} onBack={() => { focus.current = 'talk'; setTalking(false) }} />
      : <div className="trip-companion">
        <div className="trip-progress">
          <strong>{name}</strong>
          <div className="trip-tally" role="status">{t.progress} {done}/{total}
            {plan.completion.locked > 0 && <span>{t.locked} {plan.completion.locked} {t.lockedEnd}</span>}
          </div>
          <progress value={done} max={total || 1} aria-label={t.progress} />
        </div>
        <label className="trip-select">{t.phase}
          <select value={selected} onChange={event => { setLastId(undefined); onStage(event.target.value as CompanionStage) }}>
            {sections.map(section => <option key={section.stage} value={section.stage}>
              {phaseLabel(section.stage, plan.mode)} · {section.total ? section.done + '/' + section.total : t.noItems}
            </option>)}
          </select>
        </label>
        <button ref={talk} type="button" className="trip-talk" onClick={() => setTalking(true)}>
          <Icon name="message" />{t.talk}<span>{t.show}</span><Icon name="chevron" size={18} />
        </button>
        <Incident phone={phone}/>
        {!online && <p className="trip-caption">{t.noNetwork}</p>}
        {saveFailed && <p role="alert">{c.ca70f56ef9cf83fe3}</p>}
        <section className="trip-step">
          {next && <p className="trip-step-label">{t.step} · {phaseLabel(stage, plan.mode)}</p>}
          <h3 ref={heading} tabIndex={-1}>{next?.action.title ??
            (!total ? t.noTasks : !current.total ? t.empty : done === total ? t.allDone : t.done)}</h3>
          {next ? <>
            <StepDetails key={next.action.id} action={next.action} plan={plan} />
            <PrimaryButton icon="check" onClick={() => toggle(next.action)}>{t.complete}</PrimaryButton>
          </> : <>
            {!current.total && <p>{plan.stages.find(item => item.id === selected)?.emptyReason}</p>}
            {done < total && <PrimaryButton onClick={() => { focus.current = 'step'; onStage('all') }}>{t.continue}</PrimaryButton>}
          </>}
          {last && <button type="button" className="trip-undo" onClick={() => toggle(last, true)}>{t.undo} · {last.title}</button>}
        </section>
        {completed.length > 0 && <details className="trip-history">
          <summary>{t.review} ({completed.length})</summary>
          {completed.map(action => <div key={action.id}>
            <span>{action.title}</span>
            <button type="button" aria-label={t.reopen + ' · ' + action.title} onClick={() => toggle(action, true)}>{t.reopen}</button>
          </div>)}
        </details>}
        <PrimaryButton variant="ghost" icon="list" onClick={onOverview}>{companionOverviewLabel(onlyNext)}</PrimaryButton>
        <p className="trip-caption">{c.c6be02385a9e3757f}</p>
      </div>}
  </Modal>
}
