// Signal management in the steps of GVP Module IX: detection, validation, analysis and
// prioritisation, assessment, recommendation and action, then closure. A signal is a record of a
// decision at each step, with its date and reasons, so the rules below can check it.
//
// EU context (December 2026): Implementing Regulation (EU) 2025/1466 amended Implementing
// Regulation (EU) No 520/2012. Every marketing authorisation holder now monitors EudraVigilance
// data alongside its own sources, the EudraVigilance signal detection pilot has ended, and MAHs
// are no longer expected to send validated signals on the standalone signal notification form:
// signals run through the MAH's own process (GVP IX.B) and reach regulators through the PSUR, the
// RMP or a variation. A GVP IX update was scheduled for 2026.
import type { Case } from './database'
import { DESIGNATED_MEDICAL_EVENTS, productById } from './database'

export type Stage = 'detected' | 'validated' | 'not validated' | 'prioritised' | 'assessed' | 'closed'
export type NotValidatedReason = 'already known and listed, no new aspect' | 'reporting artefact' | 'confounding by indication' | 'insufficient evidence for now'
export type ValidatedReason = 'not listed' | 'more severe or more frequent than listed' | 'designated medical event' | 'positive dechallenge or rechallenge' | 'temporal pattern' | 'biological plausibility'
export type Priority = 'high' | 'medium' | 'low'
export type Outcome = 'refuted' | 'important identified risk' | 'important potential risk' | 'identified risk, not important' | 'more data needed'
export type Action = 'update the CCDS and labels' | 'update the RMP' | 'discuss in the next PBRER' | 'additional monitoring' | 'post-authorisation safety study' | 'no action'

export const NOT_VALIDATED_REASONS: NotValidatedReason[] = ['already known and listed, no new aspect', 'reporting artefact', 'confounding by indication', 'insufficient evidence for now']
export const VALIDATED_REASONS: ValidatedReason[] = ['not listed', 'more severe or more frequent than listed', 'designated medical event', 'positive dechallenge or rechallenge', 'temporal pattern', 'biological plausibility']
export const OUTCOMES: Outcome[] = ['refuted', 'important identified risk', 'important potential risk', 'identified risk, not important', 'more data needed']
export const ACTIONS: Action[] = ['update the CCDS and labels', 'update the RMP', 'discuss in the next PBRER', 'additional monitoring', 'post-authorisation safety study', 'no action']

export interface Signal {
  id: string
  productId: string
  pt: string
  source: 'disproportionality' | 'designated medical event' | 'case review' | 'literature'
  detectedOn: string
  stage: Stage
  validation?: { decision: 'validated' | 'not validated'; reasons: string[]; date: string; note: string }
  priority?: { level: Priority; date: string; note: string }
  assessment?: { outcome: Outcome; date: string; summary: string }
  actions: Action[]
  closedOn?: string
  userId: string
  classId: string | null
}

/** The CCDS 3.0 core safety information of Ostrevia, as preferred terms (Labelling Workbench). */
export const LISTED: Record<string, string[]> = {
  ostrevia: ['Acne', 'Upper respiratory tract infection', 'Head pain', 'Nausea', 'Herpes zoster', 'Pneumonia', 'Cellulitis', 'Pulmonary embolism', 'Neutropenia', 'Anaemia', 'Liver enzymes raised'],
}
export const isListed = (productId: string, pt: string) => (LISTED[productId] ?? []).includes(pt)
export const isDME = (pt: string) => DESIGNATED_MEDICAL_EVENTS.includes(pt)

export function newSignal(productId: string, pt: string, source: Signal['source'], date: string, who: { userId: string; classId: string | null }): Signal {
  return { id: `SIG-${productId.slice(0, 3).toUpperCase()}-${pt.replace(/[^A-Za-z]/g, '').slice(0, 10).toUpperCase()}-${date.replace(/-/g, '')}`, productId, pt, source, detectedOn: date, stage: 'detected', actions: [], ...who }
}

export interface Finding { rule: string; severity: 'high' | 'medium' | 'low'; signal?: string; message: string }

/**
 * The rules. `flagged` = pairs the screening flagged at the data lock point; `dmeCases` = PTs on
 * the DME list with at least one case. Dates are compared as yyyy-mm-dd.
 */
export function checkSignals(signals: Signal[], flagged: string[], dmeCases: string[], productId: string): Finding[] {
  const out: Finding[] = []
  const has = (pt: string) => signals.some((s) => s.productId === productId && s.pt === pt)
  for (const pt of flagged) if (!has(pt)) out.push({ rule: 'SIG-01', severity: 'high', message: `${pt} is flagged by the screening but has no signal record or decision.` })
  for (const pt of dmeCases) if (!has(pt)) out.push({ rule: 'SIG-02', severity: 'high', message: `${pt} is a designated medical event with a case: it needs a case review and a decision, whatever the statistics say.` })
  for (const s of signals) {
    if (s.stage === 'detected') out.push({ rule: 'SIG-03', severity: 'medium', signal: s.id, message: `${s.pt}: detected on ${s.detectedOn} but not yet validated or rejected.` })
    if (s.validation) {
      if (!s.validation.reasons.length) out.push({ rule: 'SIG-04', severity: 'high', signal: s.id, message: `${s.pt}: the validation decision has no reason.` })
      if (s.validation.date < s.detectedOn) out.push({ rule: 'SIG-05', severity: 'high', signal: s.id, message: `${s.pt}: validated before it was detected.` })
      if (s.validation.decision === 'not validated' && isDME(s.pt) && !s.validation.note.trim()) out.push({ rule: 'SIG-06', severity: 'high', signal: s.id, message: `${s.pt}: a designated medical event closed without validation needs a written case review.` })
      if (s.validation.decision === 'not validated' && s.validation.reasons.includes('already known and listed, no new aspect') && !isListed(s.productId, s.pt)) out.push({ rule: 'SIG-07', severity: 'high', signal: s.id, message: `${s.pt} is not in the CCDS core safety information, so "already known and listed" does not hold.` })
    }
    if (s.validation?.decision === 'validated') {
      if (!s.priority) out.push({ rule: 'SIG-08', severity: 'medium', signal: s.id, message: `${s.pt}: a validated signal needs a priority.` })
      if (s.priority && s.priority.level !== 'high' && isDME(s.pt)) out.push({ rule: 'SIG-09', severity: 'medium', signal: s.id, message: `${s.pt}: a designated medical event is normally high priority.` })
      if (s.stage === 'closed' && !s.assessment) out.push({ rule: 'SIG-10', severity: 'high', signal: s.id, message: `${s.pt}: closed without an assessment outcome.` })
    }
    if (s.assessment) {
      const risk = s.assessment.outcome === 'important identified risk' || s.assessment.outcome === 'important potential risk'
      if (risk && !s.actions.includes('update the RMP')) out.push({ rule: 'SIG-11', severity: 'high', signal: s.id, message: `${s.pt}: a new important risk goes into the RMP.` })
      if (s.assessment.outcome === 'important identified risk' && !s.actions.includes('update the CCDS and labels')) out.push({ rule: 'SIG-12', severity: 'high', signal: s.id, message: `${s.pt}: an important identified risk needs a CCDS and label update.` })
      if (s.assessment.outcome !== 'refuted' && !s.actions.includes('discuss in the next PBRER')) out.push({ rule: 'SIG-13', severity: 'medium', signal: s.id, message: `${s.pt}: every signal evaluated in the interval is presented in the next PBRER (E2C(R2) sections 15 and 16).` })
      if (!s.assessment.summary.trim()) out.push({ rule: 'SIG-14', severity: 'medium', signal: s.id, message: `${s.pt}: the assessment has no summary of the evidence.` })
    }
  }
  return out
}

// ---- case series ---------------------------------------------------------------------------

export interface Series {
  n: number; serious: number; fatal: number; hcp: number; literature: number; complete: number
  medianTto: number | null; ttoKnown: number; dechallengePositive: number; rechallengePositive: number
  withConfounders: number; duplicates: number; medianAge: number | null; byCountry: Record<string, number>; byQuarter: Record<string, number>
  possibleDuplicates: [string, string][]
}

const median = (xs: number[]) => { if (!xs.length) return null; const s = [...xs].sort((a, b) => a - b); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2 }

/** Case-series summary, with possible duplicates found the way a reviewer would: same age, sex, country and event within 14 days. */
export function caseSeries(cases: Case[]): Series {
  const by = (f: (c: Case) => string) => cases.reduce<Record<string, number>>((m, c) => { const k = f(c); m[k] = (m[k] ?? 0) + 1; return m }, {})
  const dups: [string, string][] = []
  cases.forEach((c, i) => cases.slice(i + 1).forEach((d) => {
    if (c.age !== null && c.age === d.age && c.sex === d.sex && c.country === d.country && Math.abs(Date.parse(c.received) - Date.parse(d.received)) <= 14 * 864e5) dups.push([c.id, d.id])
  }))
  return {
    n: cases.length,
    serious: cases.filter((c) => c.serious).length,
    fatal: cases.filter((c) => c.outcome === 'fatal').length,
    hcp: cases.filter((c) => c.reporter === 'healthcare professional').length,
    literature: cases.filter((c) => c.source === 'literature').length,
    complete: cases.filter((c) => c.complete).length,
    medianTto: median(cases.flatMap((c) => (c.tto === null ? [] : [c.tto]))),
    ttoKnown: cases.filter((c) => c.tto !== null).length,
    dechallengePositive: cases.filter((c) => c.dechallenge === 'positive').length,
    rechallengePositive: cases.filter((c) => c.rechallenge === 'positive').length,
    withConfounders: cases.filter((c) => c.confounders.length > 0).length,
    duplicates: cases.filter((c) => c.dupOf).length,
    medianAge: median(cases.flatMap((c) => (c.age === null ? [] : [c.age]))),
    byCountry: by((c) => c.country),
    byQuarter: by((c) => `${c.received.slice(0, 4)}-Q${Math.floor((Number(c.received.slice(5, 7)) - 1) / 3) + 1}`),
    possibleDuplicates: dups,
  }
}

// ---- exports ------------------------------------------------------------------------------

export const SIGNALS_FORMAT = 'signal-lab/signals'

/** For the Aggregate Report Planner: PBRER sections 15 and 16, DSUR section 8. */
export function signalsFile(signals: Signal[], productId: string, dlp: string, who: { userId: string; classId: string | null }) {
  const p = productById(productId)
  return {
    format: SIGNALS_FORMAT, schema: 1, exportedUtc: new Date().toISOString(), ...who,
    app: { name: 'Signal Detection Lab', author: 'Khan Gulrez Shagufa Fazal Ahmed' },
    notice: 'Training only. Fictional products, cases and signals; terms from the app-made Study Medical Dictionary, not MedDRA.',
    product: { id: p.id, brand: p.brand, inn: p.inn, holder: p.holder },
    dataLockPoint: dlp,
    dictionary: 'SMD 1.1',
    signals: signals.filter((s) => s.productId === productId).map((s) => ({
      id: s.id, term: s.pt, source: s.source, detectedOn: s.detectedOn,
      status: s.stage === 'closed' ? 'closed' : s.validation?.decision === 'not validated' ? 'not validated' : s.validation ? 'ongoing' : 'new',
      validation: s.validation ?? null, priority: s.priority?.level ?? null, outcome: s.assessment?.outcome ?? null,
      evaluation: s.assessment?.summary ?? '', actions: s.actions, closedOn: s.closedOn ?? null,
    })),
  }
}

/** For the Labelling Workbench (Changes, "Fill from a signal file"): format pv-app/labelling-signal. */
export function labellingSignal(s: Signal, wording: string, markets: string[]) {
  const p = productById(s.productId)
  return {
    kind: 'pv-app/labelling-signal', schema: 1,
    app: { name: 'Signal Detection Lab', author: 'Khan Gulrez Shagufa Fazal Ahmed' },
    notice: 'Training only. Fictional products and cases.',
    product: { inn: p.inn },
    signal: { title: s.pt, kind: 'warning', validatedOn: s.validation?.date ?? s.detectedOn, proposedWording: wording, evidence: s.assessment?.summary ?? '', markets },
  }
}
