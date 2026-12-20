import { copyDictionary } from './copyDictionary.ts'
import { allTravelActions, type TravelTaskPlan, type CompanionStage } from './travelTaskTypes.ts'
import { travelActionSignature } from './travelTaskStorage.ts'
import { safeTripText } from './travelTripIdentity.ts'

const copy = copyDictionary.companion
export type { CompanionStage } from './travelTaskTypes.ts'
export type QuestionId = keyof typeof copy.scenarios
export const questionIds = Object.keys(copy.scenarios) as QuestionId[]
export const companionOverviewLabel = (onlyNext: boolean) => onlyNext ? copy.companionOverview : copy.overview

// A saved filter is valid only for this itinerary. Completion always comes from
// the same action signatures as the long checklist, never from a second counter.
export function companionProgress(plan: TravelTaskPlan, checked: Record<string, string>, filter?: string) {
  const stages: CompanionStage[] = ['all', ...plan.stages.map(stage => stage.id)]
  if (plan.generalActions.length) stages.push('general')
  const selected = stages.find(stage => stage === filter) ?? 'all'
  const membership = new Map(plan.stages.flatMap(stage => stage.actions.map(action => [action, stage.id] as const)))
  const rows = allTravelActions(plan).map(action => ({
    action,
    stage: membership.get(action) ?? 'general' as const,
    done: checked[action.id] === travelActionSignature(action, plan),
  }))
  const byStage = (stage: CompanionStage) => stage === 'all' ? rows : rows.filter(row => row.stage === stage)
  const sections = stages.map(stage => {
    const items = byStage(stage)
    const done = items.filter(row => row.done).length
    return { stage, done, total: items.length }
  })
  const scope = byStage(selected)
  return {
    selected, sections, total: rows.length, done: sections[0].done,
    next: scope.find(row => !row.done),
    completed: scope.filter(row => row.done).map(row => row.action),
  }
}

export function canResumeTrip(plan: TravelTaskPlan, lastViewed: TravelTaskPlan | null) {
  return lastViewed?.id === plan.id && plan.readiness !== 'preparation'
}

export function phaseLabel(stage: CompanionStage, mode: string) {
  return mode === 'plane' && stage === 'onboard' ? copy.inFlight : copy.phases[stage]
}

export function defaultQuestion(stage: CompanionStage, mode: string): QuestionId {
  if (stage === 'arrival') return 'transfer'
  if (stage === 'fallback') return 'meeting'
  if (stage === 'station') return 'access'
  if (stage === 'onboard') return mode === 'plane' ? 'flight' : 'notice'
  return 'help'
}

// Staff see only the chosen phrase. Endpoints are opt-in, without date,
// party, disability profile, equipment, checklist text or any previous reply.
export function companionQuestion(id: QuestionId, route: TravelTaskPlan['route'], includePlaces = false) {
  const from = safeTripText(route.from), to = safeTripText(route.to)
  const places = from && to ? from + ' → ' + to : from ? copy.from + ' ' + from : to ? copy.to + ' ' + to : ''
  const text = copy.scenarios[id].text
  return { places, text, message: includePlaces && places ? places + '\n' + text : text }
}
