// Missions, scored by rules against fixed answer keys on the seeded database.
import { database, LAST_DLP } from './database'
import { caseSeries, type Signal } from './signals'
import { screen } from './stats'

export interface Check { label: string; ok: boolean; points: number }
export interface Result { score: number; max: number; percent: number; passed: boolean; checks: Check[] }
export interface Mission { id: string; title: string; brief: string; steps: string[]; pass: number }

export const MISSIONS: Mission[] = [
  {
    id: 'S1', title: 'Screen Ostrevia at the September 2026 data lock point', pass: 80,
    brief: 'The quarterly screening of the practice database has run. Decide, for every flagged event and every designated medical event with a case, whether it is a signal, and say why.',
    steps: [
      'Screening tab: data lock point 30 September 2026, cumulative.',
      'Open a signal for each flagged event, and for the designated medical event in the box under the table.',
      'Case series tab: look at who reported, when, how complete the cases are and whether they repeat.',
      'Validate or reject each one with its reason.',
    ],
  },
  {
    id: 'S2', title: 'Take the myocardial infarction signal to a decision', pass: 80,
    brief: 'Myocardial infarction (SMD: Heart muscle infarction) is flagged for Ostrevia. Validate it, set its priority, assess the case series and decide what follows.',
    steps: [
      'Validate the signal with its reasons.',
      'Set a priority.',
      'Assess: record the outcome and a summary that gives the number of cases and of fatal cases.',
      'Choose the actions, then close the signal.',
    ],
  },
]

const KEY_S1: Record<string, { decision: 'validated' | 'not validated'; reason: string }> = {
  'Heart muscle infarction': { decision: 'validated', reason: 'not listed' },
  Pneumonitis: { decision: 'validated', reason: 'designated medical event' },
  'Hair loss': { decision: 'not validated', reason: 'reporting artefact' },
  'Hand eczema': { decision: 'not validated', reason: 'confounding by indication' },
  Acne: { decision: 'not validated', reason: 'already known and listed, no new aspect' },
  'Upper respiratory tract infection': { decision: 'not validated', reason: 'already known and listed, no new aspect' },
  'Herpes zoster': { decision: 'not validated', reason: 'already known and listed, no new aspect' },
  Neutropenia: { decision: 'not validated', reason: 'already known and listed, no new aspect' },
  'Liver enzymes raised': { decision: 'not validated', reason: 'already known and listed, no new aspect' },
}
export const S1_TERMS = Object.keys(KEY_S1)

const sig = (signals: Signal[], pt: string) => signals.find((s) => s.productId === 'ostrevia' && s.pt === pt)

function total(checks: Check[], pass: number): Result {
  const max = checks.reduce((s, c) => s + c.points, 0), score = checks.reduce((s, c) => s + (c.ok ? c.points : 0), 0)
  const percent = max ? Math.round((100 * score) / max) : 0
  return { score, max, percent, passed: percent >= pass, checks }
}

export function gradeS1(signals: Signal[]): Result {
  const checks: Check[] = []
  for (const [pt, k] of Object.entries(KEY_S1)) {
    const s = sig(signals, pt)
    checks.push({ label: `${pt}: ${k.decision}`, ok: s?.validation?.decision === k.decision, points: 2 })
    checks.push({ label: `${pt}: reason "${k.reason}"`, ok: !!s?.validation?.reasons.includes(k.reason), points: 1 })
  }
  return total(checks, 80)
}

/** The case-series facts the S2 summary must state. */
export function miFacts() {
  const cases = database().filter((c) => c.productId === 'ostrevia' && c.pt === 'Heart muscle infarction' && c.received <= LAST_DLP)
  return caseSeries(cases)
}

export function gradeS2(signals: Signal[]): Result {
  const s = sig(signals, 'Heart muscle infarction')
  const f = miFacts()
  const row = screen('ostrevia', { to: LAST_DLP }, null).find((r) => r.pt === 'Heart muscle infarction')
  const text = s?.assessment?.summary ?? ''
  const checks: Check[] = [
    { label: 'Validated', ok: s?.validation?.decision === 'validated', points: 2 },
    { label: 'Reason: not listed in the CCDS', ok: !!s?.validation?.reasons.includes('not listed'), points: 1 },
    { label: 'Reason: the temporal pattern (reports rising since late 2025)', ok: !!s?.validation?.reasons.includes('temporal pattern'), points: 1 },
    { label: 'Priority high (serious, fatal cases, older patients exposed)', ok: s?.priority?.level === 'high', points: 2 },
    { label: 'Outcome: important potential risk (confounders in most cases; causality not established)', ok: s?.assessment?.outcome === 'important potential risk', points: 3 },
    { label: `Summary gives the number of cases (${f.n})`, ok: new RegExp(`\\b${f.n}\\b`).test(text), points: 1 },
    { label: `Summary gives the number of fatal cases (${f.fatal})`, ok: new RegExp(`\\b${f.fatal}\\b`).test(text) && /fatal|died|death/i.test(text), points: 1 },
    { label: `Summary names the confounders (${f.withConfounders} of ${f.n} cases have cardiovascular risk factors)`, ok: /risk factor|hypertension|smok|diabet|cholesterol|confound/i.test(text), points: 1 },
    { label: `Summary gives the disproportionality (ROR lower bound ${row?.rorLow?.toFixed(2)})`, ok: /ROR|PRR|disproportion/i.test(text), points: 1 },
    { label: 'Action: update the RMP', ok: !!s?.actions.includes('update the RMP'), points: 1 },
    { label: 'Action: discuss in the next PBRER', ok: !!s?.actions.includes('discuss in the next PBRER'), points: 1 },
    { label: 'Action: update the CCDS and labels (a warning for a potential risk)', ok: !!s?.actions.includes('update the CCDS and labels'), points: 1 },
    { label: 'Signal closed', ok: s?.stage === 'closed', points: 1 },
  ]
  return total(checks, 80)
}

export const grade = (id: string, signals: Signal[]) => (id === 'S1' ? gradeS1(signals) : gradeS2(signals))
