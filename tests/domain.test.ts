import 'fake-indexeddb/auto'
import { describe, expect, test } from 'vitest'
import { database, LAST_DLP } from '../src/domain/database'
import { screen } from '../src/domain/stats'
import { checkSignals, newSignal, signalsFile, type Signal } from '../src/domain/signals'
import { gradeS1, gradeS2, miFacts, S1_TERMS } from '../src/domain/missions'
import { QUESTIONS } from '../src/domain/learn'
import { emptyProject, load, parseProject, save } from '../src/domain/store'

const who = { userId: 'u-test', classId: 'c1' }
const rows = screen('ostrevia', { to: LAST_DLP }, null)
const flagged = rows.filter((r) => r.evans || r.rorFlag).map((r) => r.pt)

describe('database and screening', () => {
  test('is deterministic', () => { expect(database().length).toBe(8634); expect(database().filter((c) => c.productId === 'ostrevia').length).toBe(797) })
  test('flags the planted events and not the DME or PE', () => {
    for (const pt of ['Heart muscle infarction', 'Hair loss', 'Hand eczema', 'Acne', 'Upper respiratory tract infection', 'Herpes zoster', 'Neutropenia', 'Liver enzymes raised']) expect(flagged).toContain(pt)
    expect(flagged).not.toContain('Pneumonitis'); expect(flagged).not.toContain('Pulmonary embolism')
  })
  test('MI is not flagged a year earlier', () => {
    const r = screen('ostrevia', { to: '2025-09-30' }, null).find((x) => x.pt === 'Heart muscle infarction')
    expect(!!r && (r.evans || r.rorFlag)).toBe(false)
  })
  test('PRR arithmetic', () => {
    const r = rows.find((x) => x.pt === 'Heart muscle infarction')!
    expect(r.prr).toBeCloseTo((r.a / (r.a + r.b)) / (r.c / (r.c + r.d)), 10)
  })
})

function answer(): Signal[] {
  const v = (pt: string, decision: 'validated' | 'not validated', reasons: string[]): Signal => ({ ...newSignal('ostrevia', pt, 'disproportionality', '2026-10-05', who), stage: decision, validation: { decision, reasons, date: '2026-10-06', note: 'reviewed' } })
  const s = S1_TERMS.map((pt) => {
    if (pt === 'Heart muscle infarction') return v(pt, 'validated', ['not listed', 'temporal pattern'])
    if (pt === 'Pneumonitis') return v(pt, 'validated', ['designated medical event'])
    if (pt === 'Hair loss') return v(pt, 'not validated', ['reporting artefact'])
    if (pt === 'Hand eczema') return v(pt, 'not validated', ['confounding by indication'])
    return v(pt, 'not validated', ['already known and listed, no new aspect'])
  })
  const f = miFacts()
  const mi = s.find((x) => x.pt === 'Heart muscle infarction')!
  Object.assign(mi, { stage: 'closed', closedOn: '2026-11-01', priority: { level: 'high', date: '2026-10-07', note: '' },
    assessment: { outcome: 'important potential risk', date: '2026-10-30', summary: `${f.n} cases, ${f.fatal} fatal; ${f.withConfounders} with cardiovascular risk factors. ROR lower bound above 1 since 2026-Q2.` },
    actions: ['update the RMP', 'discuss in the next PBRER', 'update the CCDS and labels'] })
  const pn = s.find((x) => x.pt === 'Pneumonitis')!
  Object.assign(pn, { priority: { level: 'high', date: '2026-10-07', note: '' }, stage: 'prioritised' })
  return s
}

describe('missions', () => {
  test('empty work fails', () => { expect(gradeS1([]).passed).toBe(false); expect(gradeS2([]).passed).toBe(false) })
  test('the answer key passes both', () => { const s = answer(); expect(gradeS1(s).percent).toBe(100); expect(gradeS2(s).percent).toBe(100) })
  test('answer key leaves no high findings', () => {
    const f = checkSignals(answer(), flagged, ['Pneumonitis'], 'ostrevia')
    expect(f.filter((x) => x.severity === 'high')).toEqual([])
  })
})

describe('rules', () => {
  test('SIG-01 and SIG-02 for missing decisions', () => {
    const f = checkSignals([], flagged, ['Pneumonitis'], 'ostrevia')
    expect(f.filter((x) => x.rule === 'SIG-01').length).toBe(flagged.length); expect(f.some((x) => x.rule === 'SIG-02')).toBe(true)
  })
  test('SIG-07: "listed" for an unlisted term', () => {
    const s: Signal = { ...newSignal('ostrevia', 'Heart muscle infarction', 'disproportionality', '2026-10-05', who), stage: 'not validated', validation: { decision: 'not validated', reasons: ['already known and listed, no new aspect'], date: '2026-10-05', note: '' } }
    expect(checkSignals([s], [], [], 'ostrevia').some((x) => x.rule === 'SIG-07')).toBe(true)
  })
  test('SIG-11: important risk without RMP update', () => {
    const s: Signal = { ...newSignal('ostrevia', 'Heart muscle infarction', 'disproportionality', '2026-10-05', who), stage: 'assessed', validation: { decision: 'validated', reasons: ['not listed'], date: '2026-10-05', note: '' }, priority: { level: 'high', date: '2026-10-05', note: '' }, assessment: { outcome: 'important potential risk', date: '2026-10-06', summary: 'x' } }
    expect(checkSignals([s], [], [], 'ostrevia').some((x) => x.rule === 'SIG-11')).toBe(true)
  })
})

describe('files and storage', () => {
  test('signals file carries ids and the PBRER fields', () => {
    const f = signalsFile(answer(), 'ostrevia', LAST_DLP, who)
    expect(f.format).toBe('signal-lab/signals'); expect(f.userId).toBe('u-test'); expect(f.classId).toBe('c1')
    expect(f.signals.find((s) => s.term === 'Heart muscle infarction')?.status).toBe('closed')
  })
  test('project round trip through IndexedDB and a file', async () => {
    const p = { ...emptyProject(who), signals: answer() }
    await save(p); const back = await load(who); expect(back.signals.length).toBe(9)
    const again = parseProject(JSON.stringify(back), who); expect(again.signals[0].userId).toBe('u-test')
    expect(() => parseProject('{"format":"other"}', who)).toThrow()
  })
  test('quiz answers are in range', () => { for (const q of QUESTIONS) expect(q.answer).toBeLessThan(q.options.length) })
})

describe('automatic extension', () => {
  test('fixed cases unchanged; later ends only add', async () => {
    const { allCases, dataEnd, screenableQuarters, setToday } = await import('../src/domain/database')
    const a = allCases('2026-11-30'), b = allCases('2027-07-31')
    expect(a.filter((c) => c.received <= LAST_DLP).length).toBe(8634)
    expect(b.filter((c) => c.received <= '2026-11-30').map((c) => c.id)).toEqual(a.map((c) => c.id))
    expect(new Set(b.map((c) => c.id)).size).toBe(b.length)
    expect(dataEnd('2026-12-02')).toBe('2026-11-30')
    expect(screenableQuarters('2026-11-30').at(-1)?.id).toBe('2026-Q3')
    expect(screenableQuarters('2027-01-31').at(-1)?.id).toBe('2026-Q4')
    setToday('2027-08-10'); expect(screen('ostrevia', { to: LAST_DLP }, null).find((r) => r.pt === 'Heart muscle infarction')?.a).toBe(15); setToday(null)
  })
  test('the planner generates the same extension cases', async () => {
    const lab = await import('../src/domain/database')
    const q = lab.extensionQuarters('2027-01-15')[0]
    expect(lab.extensionQuarter('ostrevia', q)[0].id).toMatch(/^OST-2026-1\d{5}$/)
  })
})
