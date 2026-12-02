// Saved work lives in IndexedDB in the browser. Nothing leaves the device unless the user exports
// a file. Every saved object carries userId and classId.
import type { Signal } from './signals'

export interface Who { userId: string; classId: string | null }
export interface Project { format: 'signal-lab/project'; schema: 1; savedUtc: string; userId: string; classId: string | null; signals: Signal[]; quiz: Record<string, number>; missionsPassed: string[] }

const DB = 'signal-detection-lab', STORE = 'kv', KEY = 'project'

export function who(): Who {
  let userId = ''
  try { userId = localStorage.getItem('sdl-user') ?? '' } catch { /* private mode */ }
  if (!userId) {
    userId = `u-${Math.random().toString(36).slice(2, 10)}`
    try { localStorage.setItem('sdl-user', userId) } catch { /* private mode */ }
  }
  let classId: string | null = null
  try { classId = new URLSearchParams(location.search).get('class') } catch { /* no location */ }
  return { userId, classId }
}

export const emptyProject = (w: Who): Project => ({ format: 'signal-lab/project', schema: 1, savedUtc: new Date().toISOString(), ...w, signals: [], quiz: {}, missionsPassed: [] })

function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1)
    r.onupgradeneeded = () => r.result.createObjectStore(STORE)
    r.onsuccess = () => res(r.result)
    r.onerror = () => rej(r.error)
  })
}

export async function load(w: Who): Promise<Project> {
  try {
    const db = await open()
    const v = await new Promise<Project | undefined>((res, rej) => { const r = db.transaction(STORE).objectStore(STORE).get(KEY); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error) })
    return v ? { ...emptyProject(w), ...v } : emptyProject(w)
  } catch { return emptyProject(w) }
}

export async function save(p: Project): Promise<void> {
  try {
    const db = await open()
    await new Promise<void>((res, rej) => { const t = db.transaction(STORE, 'readwrite'); t.objectStore(STORE).put({ ...p, savedUtc: new Date().toISOString() }, KEY); t.oncomplete = () => res(); t.onerror = () => rej(t.error) })
  } catch { /* storage blocked: the session still works in memory */ }
}

/** Reads an exported project file; throws with a plain message when it is not one. */
export function parseProject(text: string, w: Who): Project {
  let j: unknown
  try { j = JSON.parse(text) } catch { throw new Error('This file is not JSON.') }
  const p = j as Partial<Project>
  if (p?.format !== 'signal-lab/project' || !Array.isArray(p.signals)) throw new Error('This is not a Signal Detection Lab project file.')
  const signals = p.signals.filter((s) => s && typeof s.id === 'string' && typeof s.pt === 'string' && typeof s.productId === 'string').map((s) => ({ ...s, actions: Array.isArray(s.actions) ? s.actions : [], userId: s.userId ?? w.userId, classId: s.classId ?? w.classId }))
  return { ...emptyProject(w), quiz: p.quiz ?? {}, missionsPassed: p.missionsPassed ?? [], signals, userId: p.userId ?? w.userId, classId: p.classId ?? w.classId }
}

export function download(name: string, data: unknown) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: name })
  a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000)
}
