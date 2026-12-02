// Disproportionality: how much more often an event is reported for one product than for all the
// others in the database. For a product P and an event E, counting reports:
//
//              E      not E
//   P          a        b
//   others     c        d
//
// PRR = (a/(a+b)) / (c/(c+d)), with a chi-squared (Yates' correction). The Evans criteria (2001)
// flag a pair with a ≥ 3, PRR ≥ 2 and chi-squared ≥ 4.
// ROR = (a/b) / (c/d), with a 95% confidence interval from the standard error of ln ROR,
// sqrt(1/a + 1/b + 1/c + 1/d). A common rule flags a pair whose lower bound is above 1 with a ≥ 3.
// GVP Module IX Addendum I describes these thresholds as choices, not fixed rules: a statistical
// flag only says a pair needs a look; it is not a signal until someone validates it.
import { allCases, screenableQuarters, type Case } from './database'

export interface Window { from?: string; to: string }
export interface Row {
  pt: string; soc: string; a: number; b: number; c: number; d: number
  prr: number | null; chi2: number | null; ror: number | null; rorLow: number | null; rorHigh: number | null
  evans: boolean; rorFlag: boolean; serious: number; fatal: number; newInInterval: number
}

const inWindow = (c: Case, w: Window) => c.received <= w.to && (!w.from || c.received >= w.from)

export interface Options { seriousOnly?: boolean; excludeDuplicates?: boolean }

export function screen(productId: string, cumulative: Window, interval: Window | null, opts: Options = {}, cases: Case[] = allCases()): Row[] {
  const pool = cases.filter((c) => inWindow(c, cumulative) && (!opts.seriousOnly || c.serious) && (!opts.excludeDuplicates || !c.dupOf))
  const n = pool.length
  const byPair = new Map<string, Case[]>(), product = pool.filter((c) => c.productId === productId).length
  const byEvent = new Map<string, number>()
  for (const c of pool) {
    byEvent.set(c.pt, (byEvent.get(c.pt) ?? 0) + 1)
    if (c.productId === productId) byPair.set(c.pt, [...(byPair.get(c.pt) ?? []), c])
  }
  const rows: Row[] = []
  for (const [pt, list] of byPair) {
    const a = list.length, b = product - a, c = byEvent.get(pt)! - a, d = n - a - b - c
    const prr = a + b > 0 && c + d > 0 ? (c > 0 ? (a / (a + b)) / (c / (c + d)) : Infinity) : null
    const cells: [number, number, number][] = [[a, a + b, a + c], [b, a + b, b + d], [c, c + d, a + c], [d, c + d, b + d]]
    const chi2 = cells.every(([, r, col]) => r > 0 && col > 0) ? cells.reduce((s, [o, r, col]) => { const e = (r * col) / n; return s + Math.max(0, Math.abs(o - e) - 0.5) ** 2 / e }, 0) : null
    const ror = b > 0 && c > 0 && d > 0 ? (a / b) / (c / d) : null
    const se = ror ? Math.sqrt(1 / a + 1 / b + 1 / c + 1 / d) : null
    const rorLow = ror && se ? Math.exp(Math.log(ror) - 1.96 * se) : null
    const rorHigh = ror && se ? Math.exp(Math.log(ror) + 1.96 * se) : null
    rows.push({
      pt, soc: list[0].soc, a, b, c, d, prr, chi2, ror, rorLow, rorHigh,
      evans: a >= 3 && prr !== null && prr >= 2 && chi2 !== null && chi2 >= 4,
      rorFlag: a >= 3 && rorLow !== null && rorLow > 1,
      serious: list.filter((x) => x.serious).length, fatal: list.filter((x) => x.outcome === 'fatal').length,
      newInInterval: interval ? list.filter((x) => inWindow(x, interval)).length : 0,
    })
  }
  return rows.sort((x, y) => Number(y.evans || y.rorFlag) - Number(x.evans || x.rorFlag) || (y.rorLow ?? 0) - (x.rorLow ?? 0) || y.a - x.a)
}

/** Cumulative ROR and its lower bound at each quarter end: how a signal emerges over time. */
export function trend(productId: string, pt: string, opts: Options = {}) {
  return screenableQuarters().map((q) => {
    const row = screen(productId, { to: q.end }, null, opts).find((r) => r.pt === pt)
    return { quarter: q.id, end: q.end, a: row?.a ?? 0, ror: row?.ror ?? null, rorLow: row?.rorLow ?? null, flagged: !!row && (row.evans || row.rorFlag) }
  })
}

export const fmt = (x: number | null, dp = 2) => (x === null ? '—' : x === Infinity ? '∞' : x.toFixed(dp))
