// Data layer: replace load/store when a database is added.
export type Reading = { time: string; on: boolean; h: number; m: number; l: number }
export type Atm = { district: string; block: string; gp: string; village: string; households: number; cards: number; sim: string; om: string; ch: number; cl: number; rows: Record<string, Reading> }
export type Saved = { atms: Atm[]; last: number }
export type Choice = { v: string[]; atm: number }

export const PLACE = ['district', 'block', 'gp', 'village'] as const
export const PLACE_LABEL = ['District', 'Block', 'Gram Panchayat', 'Village']
const KEY = 'wateratm-v3'

export const iso = (d: Date) => new Date(+d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10)
export const dmy = (s: string) => s.split('-').reverse().join('-')
export const uniq = <T,>(a: T[]) => [...new Set(a)]
export const choiceFor = (atms: Atm[], i: number): Choice => atms[i] ? { v: PLACE.map(k => atms[i][k]), atm: i } : { v: [], atm: -1 }

/** Fills in single options and works out which ATM the choices point to. */
export function resolve(atms: Atm[], c: Choice) {
  let found = atms.map((_, i) => i), open = true
  const levels = PLACE.map((k, n) => {
    const options = open ? uniq(found.map(i => atms[i][k])) : []
    const value = options.includes(c.v[n]) ? c.v[n] : options.length === 1 ? options[0] : ''
    if (value) found = found.filter(i => atms[i][k] === value); else open = false
    return { options, value }
  })
  const atm = !open ? -1 : found.length === 1 ? found[0] : found.includes(c.atm) ? c.atm : -1
  return { levels, atm, many: open && found.length > 1 ? found : [] }
}

function seed(): Atm[] {
  const places: [string, string, string, string, number][] = [
    ['Sikar', 'Dhod', 'Mordunga', 'Sujanpura demo', 1], ['Sikar', 'Dhod', 'Mordunga', 'Rampura demo', 2],
    ['Sikar', 'Piprali', 'Demo Panchayat A', 'Gopalpura demo', 3], ['Sikar', 'Piprali', 'Demo Panchayat A', 'Kishanpura demo', 1],
    ['Jaipur demo', 'Block East', 'Demo Panchayat B', 'Shyampura demo', 2], ['Jaipur demo', 'Block West', 'Demo Panchayat C', 'Govindpura demo', 1],
    ['Jhunjhunu demo', 'Block North', 'Demo Panchayat D', 'Madhopur demo', 2]]
  const out: Atm[] = []
  let n = 0
  for (const [district, block, gp, village, count] of places) for (let i = 0; i < count; i++) {
    n++
    const rows: Atm['rows'] = {}
    for (let k = 1; k <= 60; k++) {
      const d = new Date(); d.setDate(d.getDate() - k)
      const x = k * 37 + n * 53, on = x % 19 > 0
      rows[iso(d)] = { time: '20.' + String(x % 60).padStart(2, '0'), on, h: on ? 5 + x % 3 : 0, m: on ? x % 60 : 0, l: on ? 2500 + x * 13 % 800 : 0 }
    }
    out.push({ district, block, gp, village, households: 301, cards: 110, sim: String(900000000 + n), om: '', ch: 1000, cl: 500000, rows })
  }
  return out
}
export function load(): Saved {
  try { const s = localStorage.getItem(KEY); if (s) return JSON.parse(s) } catch { /* storage blocked */ }
  return { atms: seed(), last: -1 }
}
export function store(s: Saved) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); return true } catch { return false }
}
