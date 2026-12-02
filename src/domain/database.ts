// The practice spontaneous reporting database: nine fictional marketed products and about 7,000
// fictional case reports from 2023 to September 2026, generated from a fixed seed so every count,
// statistic and mission answer stays the same. Each report carries one event, coded with the Study
// Medical Dictionary (SMD 1.1, app-made, not MedDRA). Ostrevia (lumiravostat) carries planted
// patterns for the missions: a true signal, a designated medical event, a reporting artefact and
// known risks. Nothing here is real.
import { codeTerm } from './smd'

export interface Product { id: string; brand: string; inn: string; holder: string; launched: string; area: string; boosts: Record<string, number>; base: number; growth: number }

export const PRODUCTS: Product[] = [
  { id: 'ostrevia', brand: 'Ostrevia', inn: 'lumiravostat', holder: 'Halcyon Ridge Pharmaceuticals', launched: '2023-03-14', area: 'Oral JAK-pathway inhibitor for chronic hand eczema', base: 18, growth: 4.6,
    boosts: { 'Upper respiratory tract infection': 6, 'Head pain': 2, Nausea: 3, Acne: 5, 'Herpes zoster': 4, 'Liver enzymes raised': 2, 'Pulmonary embolism': 0.9, Neutropenia: 1.5, Pneumonia: 1.2, Cellulitis: 0.8, 'Hand eczema': 2 } },
  { id: 'orvessa', brand: 'Orvessa', inn: 'norvalestrel', holder: 'Larchmont Health', launched: '2019-05-02', area: 'Combined oral contraceptive', base: 70, growth: 0,
    boosts: { 'Pulmonary embolism': 3, 'Migraine attack': 3, Nausea: 2, 'Head pain': 2, 'Raised blood pressure': 1 } },
  { id: 'tavrelan', brand: 'Tavrelan', inn: 'tavoxaban', holder: 'Northgate Therapeutics', launched: '2018-09-20', area: 'Oral anticoagulant', base: 80, growth: 0,
    boosts: { 'Upper gut haemorrhage': 6, Nosebleed: 5, Anaemia: 3, Thrombocytopenia: 0.8 } },
  { id: 'stellacor', brand: 'Stellacor', inn: 'stelvastatin', holder: 'Larchmont Health', launched: '2017-02-14', area: 'Lipid-lowering', base: 75, growth: 0,
    boosts: { 'Muscle pain': 6, 'Liver enzymes raised': 2, 'Type 2 diabetes': 1.2, Weakness: 1 } },
  { id: 'kelanor', brand: 'Kelanor', inn: 'kelaprofen', holder: 'Bramwell Pharma', launched: '2016-06-01', area: 'Non-steroidal anti-inflammatory', base: 85, growth: 0,
    boosts: { 'Upper gut haemorrhage': 3, 'Abdominal pain': 3, 'Raised blood pressure': 2, 'Acute kidney injury': 1.2, 'Heart muscle infarction': 0.6, 'Acid reflux disease': 2 } },
  { id: 'dermelle', brand: 'Dermelle', inn: 'dermacortolone', holder: 'Bramwell Pharma', launched: '2020-03-10', area: 'Topical corticosteroid', base: 45, growth: 0,
    boosts: { 'Application site irritation': 8, Itching: 3, Rash: 2, 'Dry skin': 2, 'Hand eczema': 1 } },
  { id: 'pulmaren', brand: 'Pulmaren', inn: 'pulmafluside', holder: 'Northgate Therapeutics', launched: '2019-11-11', area: 'Inhaled corticosteroid', base: 55, growth: 0,
    boosts: { Hoarseness: 5, 'Oral thrush': 5, Cough: 2, Pneumonia: 2, Asthma: 1 } },
  { id: 'nerelith', brand: 'Nerelith', inn: 'nerelimide', holder: 'Corvane Metabolics', launched: '2021-04-08', area: 'Antiepileptic', base: 60, growth: 0,
    boosts: { 'Light-headedness': 4, Rash: 2, Fatigue: 2, 'Low mood': 2, 'Hair loss': 1.2, 'Spinning vertigo': 1 } },
  { id: 'vireplex', brand: 'Vireplex', inn: 'virecitabine', holder: 'Larchmont Health', launched: '2022-01-17', area: 'Oral antiviral', base: 50, growth: 0,
    boosts: { Nausea: 3, 'Head pain': 2, Diarrhoea: 3, 'QT prolongation': 0.8, 'Liver enzymes raised': 1 } },
]
export const productById = (id: string) => PRODUCTS.find((p) => p.id === id)!

// Background reporting: how often each event is reported for any product.
const COMMON: Record<string, number> = {
  'Head pain': 3, Nausea: 3, Fatigue: 3, Diarrhoea: 2, Rash: 2, Itching: 2, 'Light-headedness': 2, 'Joint pain': 1.5, 'Back pain': 1, Vomiting: 1.5,
  'Abdominal pain': 1, Sleeplessness: 1, Cough: 1, Breathlessness: 1, Fever: 1, Weakness: 1, 'Upper respiratory tract infection': 1, Anxiety: 0.5, Fall: 0.5,
  'Missed dose': 0.5, 'Extra dose taken': 0.3, 'Muscle pain': 1, 'Raised blood pressure': 0.5, 'Heart muscle infarction': 0.2, 'Pulmonary embolism': 0.15,
  Pneumonitis: 0.03, 'Hair loss': 0.3, 'Herpes zoster': 0.2, Neutropenia: 0.2, 'Liver enzymes raised': 0.5, Urticaria: 0.6, Constipation: 0.8, 'Chest pain': 0.5,
  'Swelling of the legs': 0.5, Tingling: 0.5, Acne: 0.2, Pneumonia: 0.3, Cellulitis: 0.2, 'Atrial fibrillation event': 0.2, 'Brain infarction': 0.15,
}

/** Events that are serious in most reports (a rough share), and those that are often fatal. */
const SERIOUS_SHARE: Record<string, number> = {
  'Heart muscle infarction': 0.95, 'Pulmonary embolism': 0.95, Pneumonitis: 1, Pneumonia: 0.8, 'Brain infarction': 0.95, 'Upper gut haemorrhage': 0.85,
  'Acute kidney injury': 0.8, 'Febrile neutropenia': 0.9, Angioedema: 0.6, 'Atrial fibrillation event': 0.5, 'QT prolongation': 0.4, Neutropenia: 0.35,
  'Herpes zoster': 0.25, Cellulitis: 0.4, Anaemia: 0.3, Thrombocytopenia: 0.4, 'Liver enzymes raised': 0.15, Fainting: 0.3, 'Chest pain': 0.2,
}
const FATAL_SHARE: Record<string, number> = { 'Heart muscle infarction': 0.12, 'Pulmonary embolism': 0.08, 'Brain infarction': 0.1, 'Upper gut haemorrhage': 0.05, Pneumonia: 0.05 }

/** Important medical events that are reviewed case by case, whatever the statistics say (app-made list, modelled on EMA's DME list). */
export const DESIGNATED_MEDICAL_EVENTS = ['Pneumonitis', 'Angioedema', 'Febrile neutropenia', 'Acute kidney injury', 'Brain infarction', 'Upper gut haemorrhage']

export type Country = 'US' | 'EU' | 'IN' | 'Other'
export type Outcome = 'recovered' | 'recovering' | 'not recovered' | 'fatal' | 'unknown'
export type Challenge = 'positive' | 'negative' | 'unknown' | 'not applicable'

export interface Case {
  id: string
  productId: string
  pt: string
  soc: string
  received: string
  onset: string | null
  country: Country
  reporter: 'healthcare professional' | 'consumer'
  source: 'spontaneous' | 'literature' | 'solicited'
  serious: boolean
  outcome: Outcome
  age: number | null
  sex: 'female' | 'male' | 'unknown'
  /** Days from first dose to onset, when known. */
  tto: number | null
  dechallenge: Challenge
  rechallenge: Challenge
  /** Risk factors or another suspect that could explain the event. */
  confounders: string[]
  complete: boolean
  /** Planted duplicate: the case this one repeats. */
  dupOf: string | null
}

// mulberry32: a small fixed-seed generator, so the database is the same on every machine.
export function rng(seed: number) {
  let a = seed >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

export const QUARTERS: { id: string; start: string; end: string }[] = (() => {
  const out = []
  for (let y = 2023; y <= 2026; y++) for (let q = 1; q <= 4; q++) {
    const sm = (q - 1) * 3 + 1, em = sm + 2
    const end = new Date(Date.UTC(y, em, 0)).toISOString().slice(0, 10)
    if (end > '2026-09-30') break
    out.push({ id: `${y}-Q${q}`, start: `${y}-${String(sm).padStart(2, '0')}-01`, end })
  }
  return out
})()
export const LAST_DLP = '2026-09-30'

const addDays = (d: string, n: number) => { const x = new Date(`${d}T00:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10) }
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5)

function pick<T>(r: () => number, items: [T, number][]): T {
  const total = items.reduce((s, [, w]) => s + w, 0)
  let x = r() * total
  for (const [v, w] of items) { x -= w; if (x <= 0) return v }
  return items[items.length - 1][0]
}

function countryFor(p: Product, date: string, r: () => number): Country {
  if (p.id === 'ostrevia') {
    const opts: [Country, number][] = [['US', 5]]
    if (date >= '2023-06-20') opts.push(['EU', 4])
    if (date >= '2024-01-18') opts.push(['IN', 2])
    opts.push(['Other', 0.5])
    return pick(r, opts)
  }
  return pick(r, [['US', 4], ['EU', 4], ['IN', 1.5], ['Other', 1]])
}

function makeCase(p: Product, pt: string, received: string, r: () => number, n: number, over: Partial<Case> = {}): Case {
  const serious = r() < (SERIOUS_SHARE[pt] ?? 0.08)
  const fatal = serious && r() < (FATAL_SHARE[pt] ?? 0.01)
  const age = r() < 0.15 ? null : Math.round(25 + r() * 50)
  const tto = r() < 0.3 ? null : Math.round(5 + r() * 300)
  const onsetDays = tto === null ? null : Math.min(Math.round(r() * 40), 60)
  return {
    id: `${p.id.slice(0, 3).toUpperCase()}-${received.slice(0, 4)}-${String(n).padStart(5, '0')}`,
    productId: p.id, pt, soc: codeTerm(pt)?.soc ?? 'Unclassified', received,
    onset: onsetDays === null ? null : addDays(received, -onsetDays - 3),
    country: countryFor(p, received, r),
    reporter: r() < 0.62 ? 'healthcare professional' : 'consumer',
    source: r() < 0.06 ? 'literature' : r() < 0.06 ? 'solicited' : 'spontaneous',
    serious, outcome: fatal ? 'fatal' : pick<Outcome>(r, [['recovered', 4], ['recovering', 2], ['not recovered', 1], ['unknown', 2]]),
    age, sex: pick(r, [['female', 5], ['male', 4], ['unknown', 1]]),
    tto, dechallenge: pick<Challenge>(r, [['positive', 2], ['negative', 1], ['unknown', 4], ['not applicable', 1]]), rechallenge: r() < 0.04 ? 'positive' : 'unknown',
    confounders: r() < 0.3 ? ['another suspect medicine'] : [], complete: age !== null && tto !== null, dupOf: null,
    ...over,
  }
}

// The planted Ostrevia patterns (dates, counts and details are fixed).
const MI_DATES = ['2025-10-14', '2025-11-20', '2025-12-09', '2026-01-22', '2026-02-11', '2026-03-05', '2026-04-02', '2026-04-29', '2026-05-21', '2026-06-18', '2026-07-08', '2026-08-05', '2026-08-27', '2026-09-16']
const HAIR_START = '2026-05-08', HAIR_END = '2026-06-30'
export const MEDIA_STORY = { date: '2026-05-06', text: 'A widely shared video by a patient influencer (fictional) says Ostrevia made her hair fall out.' }

let cache: Case[] | null = null
export function database(): Case[] {
  if (cache) return cache
  const r = rng(20261202)
  const cases: Case[] = []
  let n = 0
  for (const p of PRODUCTS) {
    const weights: [string, number][] = Object.entries({ ...COMMON }).map(([k, v]) => [k, v + (p.boosts[k] ?? 0)])
    for (const [k, v] of Object.entries(p.boosts)) if (!(k in COMMON)) weights.push([k, v])
    QUARTERS.forEach((q, qi) => {
      if (q.end < p.launched) return
      const since = QUARTERS.findIndex((x) => x.end >= p.launched)
      const count = Math.round(p.base + p.growth * (qi - since) + (r() - 0.5) * 6)
      const span = daysBetween(q.start < p.launched ? p.launched : q.start, q.end)
      for (let i = 0; i < count; i++) {
        const received = addDays(q.start < p.launched ? p.launched : q.start, Math.floor(r() * (span + 1)))
        cases.push(makeCase(p, pick(r, weights), received, r, ++n))
      }
    })
  }
  const o = productById('ostrevia')
  // 1. A true signal: myocardial infarction from late 2025, older patients, mostly reported by doctors.
  MI_DATES.forEach((d, i) => cases.push(makeCase(o, 'Heart muscle infarction', d, r, ++n, {
    serious: true, outcome: i === 4 || i === 11 ? 'fatal' : 'recovering', reporter: i % 5 === 3 ? 'consumer' : 'healthcare professional', source: 'spontaneous',
    age: 56 + ((i * 7) % 19), sex: i % 3 === 0 ? 'female' : 'male', tto: 70 + ((i * 37) % 300), dechallenge: 'not applicable', rechallenge: 'unknown',
    confounders: i % 3 === 1 ? [] : ['hypertension', 'smoking', 'type 2 diabetes', 'raised cholesterol'].slice(0, 1 + (i % 2)), complete: true,
  })))
  // 2. A designated medical event: two serious pneumonitis cases, one fatal, one with a positive dechallenge.
  cases.push(makeCase(o, 'Pneumonitis', '2026-03-18', r, ++n, { serious: true, outcome: 'recovered', reporter: 'healthcare professional', source: 'spontaneous', age: 63, sex: 'male', tto: 95, dechallenge: 'positive', rechallenge: 'unknown', confounders: [], complete: true, country: 'EU' }))
  cases.push(makeCase(o, 'Pneumonitis', '2026-08-04', r, ++n, { serious: true, outcome: 'fatal', reporter: 'healthcare professional', source: 'literature', age: 71, sex: 'female', tto: 140, dechallenge: 'not applicable', rechallenge: 'unknown', confounders: [], complete: true, country: 'US' }))
  // 3. A reporting artefact: hair loss reported by consumers after a viral video, with duplicates and missing details.
  const hair: Case[] = []
  for (let i = 0; i < 34; i++) {
    const d = addDays(HAIR_START, Math.floor((i * 53) / 34) % (daysBetween(HAIR_START, HAIR_END) + 1))
    const dup = i >= 25 ? hair[i - 25] : null
    const c = makeCase(o, 'Hair loss', d, r, ++n, {
      serious: false, outcome: 'unknown', reporter: 'consumer', source: 'spontaneous', age: dup ? dup.age : i % 4 === 0 ? 34 + i : null, sex: dup ? dup.sex : 'female',
      tto: null, dechallenge: 'unknown', rechallenge: 'unknown', confounders: [], complete: false, dupOf: dup ? dup.id : null, country: 'US',
    })
    hair.push(c); cases.push(c)
  }
  cases.sort((a, b) => a.received.localeCompare(b.received) || a.id.localeCompare(b.id))
  cache = cases
  return cases
}

export function quarterOf(date: string) { return QUARTERS.find((q) => date >= q.start && date <= q.end)?.id ?? null }

// ---- automatic extension ------------------------------------------------------------------------
// The fixed database above ends on 30 September 2026 and never changes, so every count, statistic
// and answer key up to that date stays the same. After it, each new quarter is generated from its
// own seed (product + quarter), so a quarter's cases are the same on every machine and on every day,
// and adding a quarter never changes an earlier one. Case numbers start at 100000 so they never
// clash with the fixed cases. Ostrevia's myocardial infarction signal keeps running at about three
// serious cases a quarter.
const seedOf = (s: string) => { let x = 2166136261; for (const c of s) { x ^= c.charCodeAt(0); x = Math.imul(x, 16777619) } return x >>> 0 }
const quarterEnd = (start: string) => { const [y, m] = start.split('-').map(Number); return new Date(Date.UTC(y, m + 2, 0)).toISOString().slice(0, 10) }

/** Generated quarters after the fixed database, up to the quarter that holds `until` (at most 40 quarters). */
export function extensionQuarters(until: string): { id: string; start: string; end: string; index: number }[] {
  const out: { id: string; start: string; end: string; index: number }[] = []
  let start = addDays(LAST_DLP, 1), index = QUARTERS.length
  while (start <= until && out.length < 40) {
    const end = quarterEnd(start), [y, m] = start.split('-').map(Number)
    out.push({ id: `${y}-Q${(m + 2) / 3}`, start, end, index })
    start = addDays(end, 1); index++
  }
  return out
}

const extCache = new Map<string, Case[]>()
/** The generated cases of one product in one extension quarter (whole quarter; callers cut at their data end). */
export function extensionQuarter(productId: string, q: { id: string; start: string; end: string; index: number }): Case[] {
  const key = `${productId}|${q.id}`
  const hit = extCache.get(key); if (hit) return hit
  const p = productById(productId), r = rng(seedOf(key))
  const weights: [string, number][] = Object.entries({ ...COMMON }).map(([k, v]) => [k, v + (p.boosts[k] ?? 0)])
  for (const [k, v] of Object.entries(p.boosts)) if (!(k in COMMON)) weights.push([k, v])
  const since = QUARTERS.findIndex((x) => x.end >= p.launched)
  const count = Math.max(0, Math.round(p.base + p.growth * (q.index - since) + (r() - 0.5) * 6))
  const span = daysBetween(q.start, q.end), base = 100000 + q.index * 1000
  const out: Case[] = []
  for (let i = 0; i < count; i++) out.push(makeCase(p, pick(r, weights), addDays(q.start, Math.floor(r() * (span + 1))), r, base + i))
  if (productId === 'ostrevia') for (let i = 0; i < 3; i++) {
    const d = addDays(q.start, 12 + i * 29)
    out.push(makeCase(p, 'Heart muscle infarction', d, r, base + 900 + i, {
      serious: true, outcome: i === 2 && q.index % 2 === 0 ? 'fatal' : 'recovering', reporter: 'healthcare professional', source: 'spontaneous',
      age: 58 + ((q.index * 5 + i * 7) % 17), sex: i % 2 ? 'female' : 'male', tto: 90 + ((q.index * 31 + i * 43) % 280), dechallenge: 'not applicable', rechallenge: 'unknown',
      confounders: i === 1 ? [] : ['hypertension'], complete: true,
    }))
  }
  out.sort((a, b) => a.received.localeCompare(b.received) || a.id.localeCompare(b.id))
  extCache.set(key, out)
  return out
}

/** Every case of the fixed database plus the generated quarters, received up to `until`. */
export function casesUntil(until: string, productIds?: string[]): Case[] {
  const fixed = database().filter((c) => c.received <= until && (!productIds || productIds.includes(c.productId)))
  const ids = productIds ?? PRODUCTS.map((p) => p.id)
  const ext = extensionQuarters(until).flatMap((q) => ids.flatMap((id) => extensionQuarter(id, q))).filter((c) => c.received <= until)
  return [...fixed, ...ext]
}

// ---- the moving data end ------------------------------------------------------------------------
const LIMIT = '2035-12-31'
let clock: string | null = null
/** For tests and demonstrations: pretend today is another date (null = the real date). */
export function setToday(d: string | null) { clock = d }
/** The database holds cases up to the last day of the previous month, worked out each time the app opens; never before the fixed end. */
export function dataEnd(now = clock ?? new Date().toISOString().slice(0, 10)): string {
  const [y, m] = now.split('-').map(Number)
  const end = new Date(Date.UTC(y, m - 1, 0)).toISOString().slice(0, 10)
  return end < LAST_DLP ? LAST_DLP : end > LIMIT ? LIMIT : end
}
/** Every case up to the data end: the fixed database plus the generated quarters. */
export const allCases = (end = dataEnd()) => casesUntil(end)
/** Quarters that can be screened: the fixed ones plus every generated quarter that has ended by the data end. */
export const screenableQuarters = (end = dataEnd()) => [...QUARTERS, ...extensionQuarters(end).filter((q) => q.end <= end).map(({ id, start, end: e }) => ({ id, start, end: e }))]
