import { useEffect, useMemo, useRef, useState } from 'react'
import { allCases, dataEnd, DESIGNATED_MEDICAL_EVENTS, LAST_DLP, MEDIA_STORY, PRODUCTS, screenableQuarters, productById, type Case } from './domain/database'
import { fmt, screen, trend, type Row } from './domain/stats'
import { ACTIONS, NOT_VALIDATED_REASONS, OUTCOMES, VALIDATED_REASONS, caseSeries, checkSignals, isDME, isListed, labellingSignal, newSignal, signalsFile, type Action, type Signal } from './domain/signals'
import { LESSONS, QUESTIONS } from './domain/learn'
import { MISSIONS, grade } from './domain/missions'
import { download, emptyProject, load, parseProject, save, who, type Project } from './domain/store'
import { SMD_VERSION } from './domain/smd'
import { cn } from './lib/utils'

type Tab = 'screening' | 'cases' | 'signals' | 'learn' | 'missions'
const TABS: [Tab, string][] = [['screening', 'Screening'], ['cases', 'Case series'], ['signals', 'Signals'], ['learn', 'Learn'], ['missions', 'Missions']]
const today = () => new Date().toISOString().slice(0, 10)

const btn = 'inline-flex items-center gap-1 rounded-md border border-border bg-secondary px-3 py-1.5 text-sm hover:bg-accent disabled:opacity-50'
const btnPrimary = 'inline-flex items-center gap-1 rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50'
const panel = 'min-w-0 rounded-xl border border-border bg-card p-4'
const field = 'rounded-md border border-input bg-background px-2 py-1 text-sm'

export default function App() {
  const me = useMemo(who, [])
  const [project, setProject] = useState<Project>(() => emptyProject(me))
  const [ready, setReady] = useState(false)
  const [tab, setTab] = useState<Tab>('screening')
  const [productId, setProductId] = useState('ostrevia')
  const [dlp, setDlp] = useState(LAST_DLP)
  const [pt, setPt] = useState<string | null>('Heart muscle infarction')
  const [openSignal, setOpenSignal] = useState<string | null>(null)
  const [msg, setMsg] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => { load(me).then((p) => { setProject(p); setReady(true) }) }, [me])
  useEffect(() => { if (ready) save(project) }, [project, ready])

  const signals = project.signals
  const setSignals = (f: (s: Signal[]) => Signal[]) => setProject((p) => ({ ...p, signals: f(p.signals) }))
  const update = (id: string, f: (s: Signal) => Signal) => setSignals((ss) => ss.map((s) => (s.id === id ? f(s) : s)))

  const rows = useMemo(() => screen(productId, { to: dlp }, null), [productId, dlp])
  const flagged = rows.filter((r) => r.evans || r.rorFlag).map((r) => r.pt)
  const dmeCases = rows.filter((r) => isDME(r.pt)).map((r) => r.pt)
  const findings = useMemo(() => checkSignals(signals.filter((s) => s.productId === productId), flagged, dmeCases, productId), [signals, productId, flagged.join(), dmeCases.join()])

  function open(term: string, source: Signal['source']) {
    const existing = signals.find((s) => s.productId === productId && s.pt === term)
    if (existing) { setOpenSignal(existing.id); setTab('signals'); return }
    const s = newSignal(productId, term, source, today(), me)
    setSignals((ss) => [...ss, s]); setOpenSignal(s.id); setTab('signals')
  }

  async function importFile(f: File) {
    try { const p = parseProject(await f.text(), me); setProject(p); setMsg(`Imported ${p.signals.length} signals.`) } catch (e) { setMsg((e as Error).message) }
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-7xl flex-col gap-4 px-4 py-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Signal Detection Lab</h1>
          <p className="text-sm text-muted-foreground">Screen a practice safety database, then take signals from flag to decision. Fictional products and cases; SMD {SMD_VERSION}, not MedDRA. Data to {dataEnd()}: fixed to {LAST_DLP} (the missions use that date), then extended by itself to the end of the last full month, one seeded quarter at a time.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className={btn} onClick={() => download(`signal-lab-project-${today()}.json`, { ...project, savedUtc: new Date().toISOString() })}>Export project</button>
          <button className={btn} onClick={() => fileRef.current?.click()}>Import project</button>
          <input ref={fileRef} type="file" accept=".json,application/json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) importFile(f); e.target.value = '' }} />
        </div>
      </header>
      {msg && <div className="rounded-md border border-border bg-secondary px-3 py-2 text-sm" role="status">{msg} <button className="ml-2 underline" onClick={() => setMsg('')}>Dismiss</button></div>}
      <nav className="flex flex-wrap gap-1 border-b border-border" aria-label="Sections">
        {TABS.map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)} aria-current={tab === id ? 'page' : undefined}
            className={cn('-mb-px border-b-2 px-3 py-2 text-sm', tab === id ? 'border-primary font-medium text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground')}>
            {label}{id === 'signals' && signals.length ? ` (${signals.length})` : ''}
          </button>
        ))}
      </nav>

      <main className="min-w-0 flex-1">
        {tab === 'screening' && <Screening {...{ productId, setProductId, dlp, setDlp, rows, pt, setPt, open, setTab }} />}
        {tab === 'cases' && <Cases productId={productId} dlp={dlp} pt={pt} setPt={setPt} rows={rows} open={open} />}
        {tab === 'signals' && <Signals {...{ signals, productId, dlp, update, openSignal, setOpenSignal, findings, remove: (id: string) => setSignals((ss) => ss.filter((s) => s.id !== id)), me }} />}
        {tab === 'learn' && <Learn quiz={project.quiz} setAnswer={(q, a) => setProject((p) => ({ ...p, quiz: { ...p.quiz, [q]: a } }))} />}
        {tab === 'missions' && <Missions signals={signals} passed={project.missionsPassed} pass={(id) => setProject((p) => ({ ...p, missionsPassed: [...new Set([...p.missionsPassed, id])] }))} go={(t) => { setProductId('ostrevia'); setDlp(LAST_DLP); setTab(t) }} />}
      </main>

      <footer className="border-t border-border pt-3 text-xs text-muted-foreground">
        Training only. Every product, holder, case and number is fictional; guideline names are real. Saved in this browser only (user {me.userId}{me.classId ? `, class ${me.classId}` : ''}). Apache-2.0.
        <div className="mt-1">Built by Khan Gulrez Shagufa Fazal Ahmed</div>
      </footer>
    </div>
  )
}

// ---- screening -------------------------------------------------------------------------------

function Screening({ productId, setProductId, dlp, setDlp, rows, pt, setPt, open, setTab }: {
  productId: string; setProductId: (s: string) => void; dlp: string; setDlp: (s: string) => void; rows: Row[]; pt: string | null; setPt: (s: string) => void
  open: (pt: string, src: Signal['source']) => void; setTab: (t: Tab) => void
}) {
  const [onlyFlagged, setOnlyFlagged] = useState(true)
  const product = productById(productId)
  const shown = rows.filter((r) => !onlyFlagged || r.evans || r.rorFlag)
  const dme = rows.filter((r) => isDME(r.pt))
  const totalCases = useMemo(() => allCases().filter((c) => c.productId === productId && c.received <= dlp).length, [productId, dlp])
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
      <section className={panel}>
        <div className="mb-3 flex flex-wrap items-end gap-3 text-sm">
          <label className="flex flex-col gap-1">Product
            <select className={field} value={productId} onChange={(e) => setProductId(e.target.value)}>
              {PRODUCTS.map((p) => <option key={p.id} value={p.id}>{p.brand} ({p.inn})</option>)}
            </select>
          </label>
          <label className="flex flex-col gap-1">Data lock point
            <select className={field} value={dlp} onChange={(e) => setDlp(e.target.value)}>
              {screenableQuarters().map((q) => <option key={q.id} value={q.end}>{q.end} ({q.id}){q.end === LAST_DLP ? ' (missions)' : ''}</option>)}
            </select>
          </label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={onlyFlagged} onChange={(e) => setOnlyFlagged(e.target.checked)} /> Flagged only</label>
        </div>
        <p className="mb-2 text-xs text-muted-foreground">{product.area}. {totalCases} reports up to {dlp}, cumulative. Flags: Evans (a ≥ 3, PRR ≥ 2, χ² ≥ 4) or ROR lower 95% bound &gt; 1 with a ≥ 3.</p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted-foreground">
              <tr><th className="py-1 pr-2">Preferred term</th><th className="pr-2">a</th><th className="pr-2">PRR</th><th className="pr-2">χ²</th><th className="pr-2">ROR (95% CI)</th><th className="pr-2">Flag</th><th className="pr-2">Serious / fatal</th><th>Labelled</th></tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.pt} onClick={() => setPt(r.pt)} className={cn('cursor-pointer border-t border-border hover:bg-secondary', pt === r.pt && 'bg-secondary')}>
                  <td className="py-1 pr-2">{r.pt}{isDME(r.pt) && <span className="ml-1 rounded bg-lab-red-soft px-1 text-xs text-lab-red">DME</span>}<div className="text-xs text-muted-foreground">{r.soc}</div></td>
                  <td className="pr-2">{r.a}</td><td className="pr-2">{fmt(r.prr)}</td><td className="pr-2">{fmt(r.chi2, 1)}</td>
                  <td className="pr-2 whitespace-nowrap">{fmt(r.ror)} ({fmt(r.rorLow)}–{fmt(r.rorHigh)})</td>
                  <td className="pr-2 text-xs">{[r.evans && 'Evans', r.rorFlag && 'ROR'].filter(Boolean).join(', ') || '—'}</td>
                  <td className="pr-2">{r.serious} / {r.fatal}</td>
                  <td>{isListed(productId, r.pt) ? 'Listed' : <span className="text-lab-amber">Not listed</span>}</td>
                </tr>
              ))}
              {!shown.length && <tr><td colSpan={8} className="py-3 text-muted-foreground">Nothing flagged at this data lock point.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
      <aside className="flex flex-col gap-4">
        {pt && <TermCard productId={productId} pt={pt} open={open} setTab={setTab} flagged={rows.some((r) => r.pt === pt && (r.evans || r.rorFlag))} />}
        <section className={panel}>
          <h2 className="mb-1 text-sm font-semibold">Designated medical events with a case</h2>
          <p className="mb-2 text-xs text-muted-foreground">Reviewed case by case, whatever the statistics say.</p>
          {dme.length ? dme.map((r) => (
            <div key={r.pt} className="flex items-center justify-between border-t border-border py-1 text-sm">
              <button className="underline" onClick={() => setPt(r.pt)}>{r.pt}</button><span>{r.a} case{r.a === 1 ? '' : 's'}</span>
              <button className={btn} onClick={() => open(r.pt, 'designated medical event')}>Signal</button>
            </div>
          )) : <p className="text-sm text-muted-foreground">None for this product.</p>}
          <p className="mt-2 text-xs text-muted-foreground">DME list (app-made): {DESIGNATED_MEDICAL_EVENTS.join(', ')}.</p>
        </section>
      </aside>
    </div>
  )
}

function TermCard({ productId, pt, open, setTab, flagged }: { productId: string; pt: string; open: (pt: string, s: Signal['source']) => void; setTab: (t: Tab) => void; flagged: boolean }) {
  const t = useMemo(() => trend(productId, pt), [productId, pt])
  return (
    <section className={panel}>
      <h2 className="text-sm font-semibold">{pt}</h2>
      <p className="mb-2 text-xs text-muted-foreground">Cumulative ROR lower bound by quarter (line at 1), reports as bars.</p>
      <TrendChart data={t} />
      <div className="mt-3 flex flex-wrap gap-2">
        <button className={btnPrimary} onClick={() => open(pt, isDME(pt) && !flagged ? 'designated medical event' : 'disproportionality')}>Open a signal</button>
        <button className={btn} onClick={() => setTab('cases')}>Case series</button>
      </div>
    </section>
  )
}

function TrendChart({ data }: { data: ReturnType<typeof trend> }) {
  const W = 300, H = 140, pad = 24
  const maxA = Math.max(1, ...data.map((d) => d.a))
  const maxL = Math.max(2, ...data.map((d) => d.rorLow ?? 0))
  const x = (i: number) => pad + (i * (W - pad - 6)) / Math.max(1, data.length - 1)
  const yL = (v: number) => H - pad - (v / maxL) * (H - pad - 8)
  const pts = data.map((d, i) => (d.rorLow === null ? null : `${x(i)},${yL(d.rorLow)}`)).filter(Boolean).join(' ')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Trend of reports and ROR lower bound by quarter">
      {data.map((d, i) => { const h = (d.a / maxA) * (H - pad - 8); return <rect key={d.quarter} x={x(i) - 5} y={H - pad - h} width={10} height={h} className="fill-lab-line" ><title>{`${d.quarter}: ${d.a} reports`}</title></rect> })}
      <line x1={pad} x2={W - 6} y1={yL(1)} y2={yL(1)} className="stroke-lab-amber" strokeDasharray="3 3" />
      <polyline points={pts} fill="none" className="stroke-lab-fda" strokeWidth={2} />
      {data.map((d, i) => d.rorLow !== null && <circle key={d.quarter} cx={x(i)} cy={yL(d.rorLow)} r={3} className={d.flagged ? 'fill-lab-red' : 'fill-lab-fda'}><title>{`${d.quarter}: lower bound ${fmt(d.rorLow)}${d.flagged ? ' (flagged)' : ''}`}</title></circle>)}
      <text x={pad} y={H - 6} className="fill-lab-text-muted text-[9px]">{data[0]?.quarter}</text>
      <text x={W - 6} y={H - 6} textAnchor="end" className="fill-lab-text-muted text-[9px]">{data[data.length - 1]?.quarter}</text>
      <text x={pad - 4} y={yL(1) + 3} textAnchor="end" className="fill-lab-amber text-[9px]">1</text>
    </svg>
  )
}

// ---- case series ------------------------------------------------------------------------------

function Cases({ productId, dlp, pt, setPt, rows, open }: { productId: string; dlp: string; pt: string | null; setPt: (s: string) => void; rows: Row[]; open: (pt: string, s: Signal['source']) => void }) {
  const cases = useMemo(() => (pt ? allCases().filter((c) => c.productId === productId && c.pt === pt && c.received <= dlp) : []), [productId, pt, dlp])
  const s = useMemo(() => caseSeries(cases), [cases])
  const dupIds = new Set(s.possibleDuplicates.flat())
  const stat = (label: string, v: string | number) => <div className="rounded-md bg-secondary px-3 py-2"><div className="text-xs text-muted-foreground">{label}</div><div className="font-semibold">{v}</div></div>
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3 text-sm">
        <label className="flex flex-col gap-1">Event ({productById(productId).brand}, to {dlp})
          <select className={field} value={pt ?? ''} onChange={(e) => setPt(e.target.value)}>
            {!pt && <option value="">Choose…</option>}
            {rows.map((r) => <option key={r.pt} value={r.pt}>{r.pt} ({r.a})</option>)}
          </select>
        </label>
        {pt && <button className={btn} onClick={() => open(pt, isDME(pt) ? 'designated medical event' : 'case review')}>Open a signal</button>}
      </div>
      {pt && <>
        <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4 lg:grid-cols-6">
          {stat('Cases', s.n)}{stat('Serious', s.serious)}{stat('Fatal', s.fatal)}{stat('From HCPs', s.hcp)}
          {stat('Complete reports', `${s.complete} of ${s.n}`)}{stat('Median age', s.medianAge ?? '—')}
          {stat('Median time to onset (days)', s.medianTto === null ? '—' : `${s.medianTto} (n=${s.ttoKnown})`)}{stat('Positive dechallenge', s.dechallengePositive)}
          {stat('Positive rechallenge', s.rechallengePositive)}{stat('With confounders', s.withConfounders)}{stat('Literature', s.literature)}{stat('Possible duplicate pairs', s.possibleDuplicates.length)}
        </div>
        {pt === 'Hair loss' && productId === 'ostrevia' && <p className="rounded-md border border-lab-amber bg-lab-amber-soft px-3 py-2 text-sm">Media: {MEDIA_STORY.date}. {MEDIA_STORY.text}</p>}
        <div className="text-xs text-muted-foreground">By quarter received: {Object.entries(s.byQuarter).sort().map(([q, n]) => `${q} ${n}`).join(' · ')}</div>
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-sm">
            <thead className="bg-secondary text-left text-xs text-muted-foreground"><tr>{['Case', 'Received', 'Country', 'Reporter', 'Source', 'Age/sex', 'TTO (d)', 'Outcome', 'Dechallenge', 'Confounders', 'Complete'].map((h) => <th key={h} className="px-2 py-1">{h}</th>)}</tr></thead>
            <tbody>
              {cases.slice(0, 300).map((c: Case) => (
                <tr key={c.id} className={cn('border-t border-border', dupIds.has(c.id) && 'bg-lab-amber-soft')}>
                  <td className="px-2 py-1 font-mono text-xs">{c.id}</td><td className="px-2">{c.received}</td><td className="px-2">{c.country}</td>
                  <td className="px-2">{c.reporter === 'healthcare professional' ? 'HCP' : 'Consumer'}</td><td className="px-2">{c.source}</td>
                  <td className="px-2">{c.age ?? '?'}/{c.sex[0].toUpperCase()}</td><td className="px-2">{c.tto ?? '—'}</td>
                  <td className={cn('px-2', c.outcome === 'fatal' && 'text-lab-red')}>{c.outcome}{c.serious ? ' · serious' : ''}</td>
                  <td className="px-2">{c.dechallenge}</td><td className="px-2 text-xs">{c.confounders.join(', ') || '—'}</td><td className="px-2">{c.complete ? 'Yes' : 'No'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {cases.length > 300 && <p className="p-2 text-xs text-muted-foreground">Showing the first 300 of {cases.length}.</p>}
        </div>
        <p className="text-xs text-muted-foreground">Shaded rows are possible duplicates: same age, sex and country, received within 14 days of each other.</p>
      </>}
    </div>
  )
}

// ---- signals ----------------------------------------------------------------------------------

function Signals({ signals, productId, dlp, update, openSignal, setOpenSignal, findings, remove, me }: {
  signals: Signal[]; productId: string; dlp: string; update: (id: string, f: (s: Signal) => Signal) => void; openSignal: string | null; setOpenSignal: (id: string | null) => void
  findings: ReturnType<typeof checkSignals>; remove: (id: string) => void; me: { userId: string; classId: string | null }
}) {
  const list = signals.filter((s) => s.productId === productId)
  const s = list.find((x) => x.id === openSignal) ?? list[0]
  const product = productById(productId)
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
      <aside className="flex flex-col gap-3">
        <section className={panel}>
          <h2 className="mb-2 text-sm font-semibold">{product.brand} signals</h2>
          {list.length ? list.map((x) => (
            <button key={x.id} onClick={() => setOpenSignal(x.id)} className={cn('flex w-full justify-between rounded-md px-2 py-1 text-left text-sm hover:bg-secondary', s?.id === x.id && 'bg-secondary')}>
              <span>{x.pt}</span><span className="text-xs text-muted-foreground">{x.stage}</span>
            </button>
          )) : <p className="text-sm text-muted-foreground">No signals yet. Open one from the Screening tab.</p>}
        </section>
        <section className={panel}>
          <h2 className="mb-2 text-sm font-semibold">Checks ({findings.length})</h2>
          {findings.length ? <ul className="flex flex-col gap-1 text-xs">{findings.map((f, i) => (
            <li key={i} className={cn('rounded px-2 py-1', f.severity === 'high' ? 'bg-lab-red-soft' : 'bg-lab-amber-soft')}><b>{f.rule}</b> {f.message}</li>
          ))}</ul> : <p className="text-sm text-muted-foreground">No problems found.</p>}
        </section>
        <section className={panel}>
          <h2 className="mb-2 text-sm font-semibold">Hand-offs</h2>
          <button className={btn} disabled={!list.length} onClick={() => download(`signals-${productId}-${dlp}.json`, signalsFile(signals, productId, dlp, me))}>Signals file (PBRER 15–16)</button>
          <p className="mt-1 text-xs text-muted-foreground">For the Aggregate Report Planner. Format signal-lab/signals.</p>
        </section>
      </aside>
      {s ? <SignalEditor key={s.id} s={s} update={update} remove={remove} /> : <div />}
    </div>
  )
}

function SignalEditor({ s, update, remove }: { s: Signal; update: (id: string, f: (s: Signal) => Signal) => void; remove: (id: string) => void }) {
  const set = (f: (s: Signal) => Signal) => update(s.id, f)
  const v = s.validation
  const reasons = v?.decision === 'not validated' ? NOT_VALIDATED_REASONS : VALIDATED_REASONS
  const [wording, setWording] = useState(`Cases of ${s.pt.toLowerCase()}, some fatal, have been reported in patients treated with ${productById(s.productId).inn}. Consider the benefits and risks before starting treatment in patients with risk factors.`)
  const decide = (decision: 'validated' | 'not validated') => set((x) => ({ ...x, stage: decision, validation: { decision, reasons: [], date: x.validation?.date ?? today(), note: x.validation?.note ?? '' }, ...(decision === 'not validated' ? { priority: undefined, assessment: undefined, actions: [] } : {}) }))
  const toggleReason = (r: string) => set((x) => ({ ...x, validation: { ...x.validation!, reasons: x.validation!.reasons.includes(r) ? x.validation!.reasons.filter((y) => y !== r) : [...x.validation!.reasons, r] } }))
  const toggleAction = (a: Action) => set((x) => ({ ...x, actions: x.actions.includes(a) ? x.actions.filter((y) => y !== a) : [...x.actions, a] }))
  const listed = isListed(s.productId, s.pt)
  return (
    <section className={cn(panel, 'flex flex-col gap-4')}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold">{s.pt}</h2>
          <p className="text-xs text-muted-foreground">{s.id} · {s.source} · detected {s.detectedOn} · {listed ? 'listed in the CCDS' : 'not listed in the CCDS'}{isDME(s.pt) ? ' · designated medical event' : ''}</p>
        </div>
        <button className={btn} onClick={() => remove(s.id)}>Delete</button>
      </div>

      <Step n={1} title="Validation">
        <div className="flex gap-2">
          <button className={cn(btn, v?.decision === 'validated' && 'border-primary')} onClick={() => decide('validated')}>Validate</button>
          <button className={cn(btn, v?.decision === 'not validated' && 'border-primary')} onClick={() => decide('not validated')}>Do not validate</button>
        </div>
        {v && <>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">{reasons.map((r) => <label key={r} className="flex items-center gap-1"><input type="checkbox" checked={v.reasons.includes(r)} onChange={() => toggleReason(r)} />{r}</label>)}</div>
          <div className="flex flex-wrap gap-2 text-sm">
            <label className="flex items-center gap-1">Date <input type="date" className={field} value={v.date} onChange={(e) => set((x) => ({ ...x, validation: { ...x.validation!, date: e.target.value } }))} /></label>
          </div>
          <textarea className={cn(field, 'min-h-16')} placeholder="Note: what you looked at and why (needed when a designated medical event is not validated)" value={v.note} onChange={(e) => set((x) => ({ ...x, validation: { ...x.validation!, note: e.target.value } }))} />
        </>}
      </Step>

      {v?.decision === 'validated' && <>
        <Step n={2} title="Priority">
          <div className="flex gap-2">{(['high', 'medium', 'low'] as const).map((l) => <button key={l} className={cn(btn, s.priority?.level === l && 'border-primary')} onClick={() => set((x) => ({ ...x, stage: x.stage === 'validated' ? 'prioritised' : x.stage, priority: { level: l, date: today(), note: x.priority?.note ?? '' } }))}>{l}</button>)}</div>
        </Step>
        <Step n={3} title="Assessment">
          <select className={field} value={s.assessment?.outcome ?? ''} onChange={(e) => set((x) => ({ ...x, stage: x.stage === 'closed' ? 'closed' : 'assessed', assessment: { outcome: e.target.value as never, date: today(), summary: x.assessment?.summary ?? '' } }))}>
            <option value="" disabled>Outcome…</option>{OUTCOMES.map((o) => <option key={o}>{o}</option>)}
          </select>
          {s.assessment && <textarea className={cn(field, 'min-h-28')} placeholder="Summary of the evidence: number of cases, serious and fatal cases, time to onset, dechallenge, confounders, disproportionality, mechanism." value={s.assessment.summary} onChange={(e) => set((x) => ({ ...x, assessment: { ...x.assessment!, summary: e.target.value } }))} />}
        </Step>
        <Step n={4} title="Actions and closure">
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">{ACTIONS.map((a) => <label key={a} className="flex items-center gap-1"><input type="checkbox" checked={s.actions.includes(a)} onChange={() => toggleAction(a)} />{a}</label>)}</div>
          <div className="flex flex-wrap items-center gap-2">
            {s.stage === 'closed'
              ? <><span className="text-sm">Closed {s.closedOn}</span><button className={btn} onClick={() => set((x) => ({ ...x, stage: x.assessment ? 'assessed' : 'prioritised', closedOn: undefined }))}>Reopen</button></>
              : <button className={btnPrimary} onClick={() => set((x) => ({ ...x, stage: 'closed', closedOn: today() }))}>Close the signal</button>}
          </div>
          {s.actions.includes('update the CCDS and labels') && <div className="flex flex-col gap-2">
            <label className="text-sm">Proposed wording for the Labelling Workbench
              <textarea className={cn(field, 'mt-1 min-h-16 w-full')} value={wording} onChange={(e) => setWording(e.target.value)} /></label>
            <button className={btn} onClick={() => download(`labelling-signal-${s.id}.json`, labellingSignal(s, wording, ['US', 'EU', 'IN']))}>Labelling signal file</button>
          </div>}
        </Step>
      </>}
    </section>
  )
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return <div className="flex flex-col gap-2 border-t border-border pt-3"><h3 className="text-sm font-semibold"><span className="mr-2 text-muted-foreground">{n}</span>{title}</h3>{children}</div>
}

// ---- learn ------------------------------------------------------------------------------------

function Learn({ quiz, setAnswer }: { quiz: Record<string, number>; setAnswer: (q: string, a: number) => void }) {
  const [lesson, setLesson] = useState(LESSONS[0].id)
  const L = LESSONS.find((l) => l.id === lesson)!
  const qs = QUESTIONS.filter((q) => q.lesson === lesson)
  const right = QUESTIONS.filter((q) => quiz[q.id] === q.answer).length
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[240px_minmax(0,1fr)]">
      <aside className={panel}>
        {LESSONS.map((l) => <button key={l.id} onClick={() => setLesson(l.id)} className={cn('block w-full rounded-md px-2 py-1 text-left text-sm hover:bg-secondary', l.id === lesson && 'bg-secondary')}>{l.title}<div className="text-xs text-muted-foreground">{l.minutes} min</div></button>)}
        <p className="mt-3 text-xs text-muted-foreground">Quiz: {right} of {QUESTIONS.length} right.</p>
      </aside>
      <article className={cn(panel, 'prose prose-invert max-w-none prose-sm')}>
        <h2>{L.title}</h2>
        {L.sections.map((s) => <section key={s.heading}><h3>{s.heading}</h3>{s.paras.map((p, i) => <p key={i}>{p}</p>)}</section>)}
        <h3>Check yourself</h3>
        {qs.map((q) => {
          const a = quiz[q.id]
          return (
            <div key={q.id} className="not-prose mb-4">
              <p className="mb-1 text-sm font-medium">{q.q}</p>
              <div className="flex flex-col gap-1">{q.options.map((o, i) => (
                <button key={i} onClick={() => setAnswer(q.id, i)} className={cn('rounded-md border border-border px-2 py-1 text-left text-sm hover:bg-secondary', a === i && (i === q.answer ? 'border-lab-cdsco bg-lab-cdsco-soft' : 'border-lab-red bg-lab-red-soft'))}>{o}</button>
              ))}</div>
              {a !== undefined && <p className="mt-1 text-xs text-muted-foreground">{a === q.answer ? 'Right. ' : 'Not quite. '}{q.why}</p>}
            </div>
          )
        })}
      </article>
    </div>
  )
}

// ---- missions ---------------------------------------------------------------------------------

function Missions({ signals, passed, pass, go }: { signals: Signal[]; passed: string[]; pass: (id: string) => void; go: (t: Tab) => void }) {
  const [shown, setShown] = useState<string | null>(null)
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {MISSIONS.map((m) => {
        const r = shown === m.id ? grade(m.id, signals) : null
        return (
          <section key={m.id} className={cn(panel, 'flex flex-col gap-3')}>
            <div className="flex items-start justify-between gap-2"><h2 className="font-semibold">{m.id}. {m.title}</h2>{passed.includes(m.id) && <span className="rounded bg-lab-cdsco-soft px-2 text-xs text-lab-cdsco">Passed</span>}</div>
            <p className="text-sm">{m.brief}</p>
            <ol className="list-decimal pl-5 text-sm text-muted-foreground">{m.steps.map((s) => <li key={s}>{s}</li>)}</ol>
            <div className="flex gap-2">
              <button className={btn} onClick={() => go('screening')}>Go to screening</button>
              <button className={btnPrimary} onClick={() => { setShown(m.id); const g = grade(m.id, signals); if (g.passed) pass(m.id) }}>Check my work</button>
            </div>
            {r && <div>
              <p className={cn('text-sm font-semibold', r.passed ? 'text-lab-cdsco' : 'text-lab-amber')}>{r.percent}% ({r.score} of {r.max}). {r.passed ? 'Passed.' : `Pass mark ${m.pass}%.`}</p>
              <ul className="mt-1 flex flex-col gap-0.5 text-xs">{r.checks.map((c) => <li key={c.label} className={c.ok ? 'text-lab-cdsco' : 'text-muted-foreground'}>{c.ok ? '✓' : '○'} {c.label}</li>)}</ul>
            </div>}
          </section>
        )
      })}
    </div>
  )
}
