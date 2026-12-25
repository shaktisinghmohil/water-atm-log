// Data layer: replace load/save when a database is added.
export type Reading = { time: string; status: string; hrs: string; lit: number; ch: number; cl: number }
export type Atm = { district: string; block: string; gp: string; village: string; households: number; cards: number; sim: string; om: string; rows: Record<string, Reading> }
export const PLACE = ['district', 'block', 'gp', 'village'] as const
export const LABEL = { district: 'District', block: 'Block / Panchayat Samiti', gp: 'Gram Panchayat', village: 'Village / habitation' }

const KEY = 'wateratm-v1'
function demo(n: number, v: string): Atm {
  const rows: Atm['rows'] = {}
  let ch = 1000, cl = 500000
  for (let d = 11; d <= 24; d++) {
    const lit = 2600 + (d * 137 * n) % 700, m = String((d * 17) % 60).padStart(2, '0')
    ch += 6; cl += lit
    rows[`2026-12-${d}`] = { time: `20.${m}`, status: 'Operational', hrs: `6.${m}`, lit, ch, cl }
  }
  return { district: 'Sikar', block: `Demo Block ${v}`, gp: `Demo Panchayat ${v}`, village: `Demo Village ${v}`, households: 301, cards: 110, sim: `900000000${n}`, om: '', rows }
}
export function load(): Atm[] {
  try { const s = localStorage.getItem(KEY); if (s) return JSON.parse(s) } catch { /* storage blocked */ }
  return [demo(1, 'A'), demo(2, 'B'), demo(3, 'B')]
}
export function save(atms: Atm[]) {
  try { localStorage.setItem(KEY, JSON.stringify(atms)); return true } catch { return false }
}
export const dmy = (s: string) => s.split('-').reverse().join('-')
export const pct = (a: number, b: number) => (b > 0 ? ((a / b) * 100).toFixed(2) : '')
