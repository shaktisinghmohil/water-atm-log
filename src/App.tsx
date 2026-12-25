import { useState } from 'react'
import { Atm, LABEL, PLACE, Reading, dmy, load, pct, save } from './data'
import { downloadPdf } from './pdf'
import Entry from './Entry'

const today = () => { const n = new Date(); return new Date(+n - n.getTimezoneOffset() * 6e4).toISOString().slice(0, 10) }
const DETAILS = { ...LABEL, households: 'Total households (as on 01-01-2015)', cards: 'ATM cards issued', sim: 'SIM number', om: 'O&M period' }

function Pick({ label, value, options, onPick }: { label: string; value: string; options: string[][]; onPick: (v: string) => void }) {
  return <label>{label}<select value={value} disabled={!options.length} onChange={e => onPick(e.target.value)}>
    <option value="">Choose…</option>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
}
function Details({ atm, onSave, onAdd }: { atm: Atm; onSave: (a: Atm) => void; onAdd: () => void }) {
  const [f, setF] = useState(atm)
  return <section><div className="grid">{(Object.keys(DETAILS) as (keyof typeof DETAILS)[]).map(k =>
    <label key={k}>{DETAILS[k]}<input value={f[k]} onChange={e => setF({ ...f, [k]: k === 'households' || k === 'cards' ? +e.target.value || 0 : e.target.value })} /></label>)}</div>
    <button className="main" onClick={() => onSave(f)}>Save details</button> <button onClick={onAdd}>Add another ATM</button></section>
}

export default function App() {
  const [atms, setAtms] = useState(load)
  const [sel, setSel] = useState<Record<string, string>>({})
  const [picked, setPicked] = useState(-1)
  const [tab, setTab] = useState('Daily entry')
  const [date, setDate] = useState(today)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  let found = atms.map((_, i) => i), open = true
  const levels = PLACE.map((k, n) => {
    const options = open ? [...new Set(found.map(i => atms[i][k]))] : []
    const value = options.includes(sel[k]) ? sel[k] : options.length === 1 ? options[0] : ''
    if (value) found = found.filter(i => atms[i][k] === value); else open = false
    return { k, value, options, n }
  })
  const cur = !open ? -1 : found.length === 1 ? found[0] : found.includes(picked) ? picked : -1
  const atm = atms[cur]
  const choose = (n: number, v: string) => {
    setSel(Object.fromEntries(levels.slice(0, n + 1).map(l => [l.k, l.n === n ? v : l.value])))
    setPicked(-1)
  }
  const place = (a: Atm) => Object.fromEntries(PLACE.map(k => [k, a[k]]))
  const update = (next: Atm[]) => { setAtms(next); return save(next) }
  const saveReading = (r: Reading) =>
    update(atms.map((a, i) => i === cur ? { ...a, rows: { ...a.rows, [date]: r } } : a))
      ? 'Entry saved.' : 'Entry kept until you close the page; this browser blocked saving.'
  const dates = atm ? Object.keys(atm.rows).sort().filter(d => (!from || d >= from) && (!to || d <= to)) : []

  return (<>
    <header>
      <h1>Water ATM daily log</h1>
      <p className="note">Demo with made-up data. Entries stay only in this browser. Don't use it for real records yet.</p>
      <div className="grid">
        {levels.map(l => <Pick key={l.k} label={LABEL[l.k]} value={l.value} options={l.options.map(o => [o, o])} onPick={v => choose(l.n, v)} />)}
        {open && found.length > 1 && <Pick label="Water ATM" value={cur < 0 ? '' : String(cur)} options={found.map((i, n) => [String(i), `ATM ${n + 1} (SIM ${atms[i].sim})`])} onPick={v => setPicked(v ? +v : -1)} />}
      </div>
      <nav>{['Daily entry', 'Report and PDF', 'ATM details'].map(t => <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>{t}</button>)}</nav>
    </header>
    <main>
      {!atm ? <p>Choose the location above to continue.</p>
        : tab === 'Daily entry' ? <Entry key={`${cur}-${date}`} atm={atm} date={date} setDate={setDate} onSave={saveReading} />
        : tab === 'ATM details' ? <Details key={cur} atm={atm}
            onSave={f => { update(atms.map((a, i) => i === cur ? f : a)); setSel(place(f)); setPicked(cur) }}
            onAdd={() => { update([...atms, { ...atm, sim: '', rows: {} }]); setSel(place(atm)); setPicked(atms.length) }} />
        : <section>
            <div className="grid">
              <label>From<input type="date" value={from} onChange={e => setFrom(e.target.value)} /></label>
              <label>To<input type="date" value={to} onChange={e => setTo(e.target.value)} /></label>
            </div>
            <button className="main" disabled={!dates.length} onClick={() => downloadPdf(atm, dates)}>Download PDF</button>
            <p className="note">{dates.length ? `${dates.length} entries` : 'No entries in this date range.'}</p>
            <div className="scroll"><table>
              <thead><tr>{['Date', 'Time', 'Status', 'Hours', 'Total hours', 'Litres', 'Total litres', 'Volume %', ''].map(h => <th key={h}>{h}</th>)}</tr></thead>
              <tbody>{dates.map(d => { const r = atm.rows[d]; return <tr key={d}>
                {[dmy(d), r.time, r.status, r.hrs, r.ch, r.lit, r.cl, pct(r.lit, atm.households * 15)].map((c, i) => <td key={i}>{c}</td>)}
                <td><button onClick={() => { setDate(d); setTab('Daily entry') }}>Edit</button></td></tr> })}</tbody>
            </table></div>
          </section>}
    </main>
  </>)
}
