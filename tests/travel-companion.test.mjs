import test from 'node:test'
import assert from 'node:assert/strict'
import { buildTravelTaskPlan } from '../src/app/travelPlan.ts'
import { allTravelActions } from '../src/app/travelTaskTypes.ts'
import { parseTravelTask, exportTravelTask, travelActionSignature } from '../src/app/travelTaskStorage.ts'
import { companionOverviewLabel, companionProgress, canResumeTrip, companionQuestion, defaultQuestion, questionIds } from '../src/app/travelCompanion.ts'

const context = { carrier: 'unspecified', from: '上海虹桥', to: '杭州东', journeyDate: '2027-01-11' }
const input = { mode: 'rail', context, devices: [], specs: {}, now: Date.parse('2026-12-19T10:00:00Z') }
const plan = buildTravelTaskPlan(input)
const station = plan.stages.find(stage => stage.id === 'station').actions
const check = actions => Object.fromEntries(actions.map(a => [a.id, travelActionSignature(a, plan)]))

test('单步阅读开启时不把单步清单标成整份清单', () => {
  assert.equal(companionOverviewLabel(false), '查看整份清单')
  assert.equal(companionOverviewLabel(true), '回到清单')
})

test('companion advances only on a matching checklist signature and can reopen a step', () => {
  const empty = companionProgress(plan, {})
  assert.equal(empty.done, 0)
  assert.equal(empty.total, allTravelActions(plan).length)
  assert.ok(empty.next)
  const [first, second] = station
  const r = companionProgress(plan, check([first]), 'station')
  assert.equal(r.selected, 'station')
  assert.equal(r.next.action, second)
  assert.deepEqual(r.completed, [first])
  assert.equal(r.done, 1)
  for (const checked of [{}, { [first.id]: 'outdated' }]) {
    assert.equal(companionProgress(plan, checked, 'station').next.action, first)
  }
})

test('stage completion differs from finishing the whole journey', () => {
  const r = companionProgress(plan, check(station), 'station')
  assert.equal(r.next, undefined)
  assert.ok(r.done < r.total)
  const all = companionProgress(plan, check(allTravelActions(plan)), 'invalid')
  assert.equal(all.selected, 'all')
  assert.equal(all.next, undefined)
  assert.equal(all.done, all.total)
})

test('resume requires a viewed matching itinerary with endpoints', () => {
  const prep = buildTravelTaskPlan({ ...input, context: { carrier: 'unspecified' } })
  const changed = buildTravelTaskPlan({ ...input, context: { ...context, to: '南京南' } })
  assert.equal(canResumeTrip(prep, prep), false)
  assert.equal(canResumeTrip(plan, null), false)
  assert.equal(canResumeTrip(changed, plan), false)
  assert.equal(canResumeTrip(plan, structuredClone(plan)), true)
  assert.equal(companionProgress(prep, {}, 'general').next?.action, prep.generalActions[0])
})

test('only valid companion stages are restored and never exported', () => {
  const data = { ...input, version: 1, specEvidenceVersion: 1, selected: [], customModes: [], customDevices: [],
    plan, checked: {}, savedAt: plan.generatedAt, inputKey: 'test', companionStage: 'station' }
  const restored = parseTravelTask(JSON.stringify(data))
  assert.equal(restored.companionStage, 'station')
  assert.notEqual(parseTravelTask(JSON.stringify({ ...data, companionStage: 'invalid' })).companionStage, 'invalid')
  assert.ok(!('companionStage' in exportTravelTask(restored)))
})

test('every communication card hides trip details until places are explicitly selected', () => {
  assert.ok(questionIds.length >= 9)
  assert.equal(defaultQuestion('onboard', 'plane'), 'flight')
  assert.equal(defaultQuestion('arrival', 'rail'), 'transfer')
  for (const id of questionIds) {
    const text = companionQuestion(id, context).message
    assert.ok(text.trim())
    assert.doesNotMatch(text, /上海虹桥|杭州东|2027-01-11/)
    assert.equal(companionQuestion(id, context, true).message, '上海虹桥 → 杭州东\n' + text)
    assert.equal(companionQuestion(id, {}, true).message, text)
  }
})
