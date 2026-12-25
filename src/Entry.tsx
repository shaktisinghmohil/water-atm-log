import { useState } from 'react'
import { Atm, Reading, dmy } from './data'

type Form = Record<keyof Reading, string>
const blank: Form = { time: '', status: 'Operational', hrs: '', lit: '', ch: '', cl: '' }
const hm = /^\d{1,2}\.[0-5]\d$/
const mins = (v: string) => { const [h, m] = v.split('.'); return +h * 60 + +m }

export default function Entry({ atm, date, setDate, onSave }: { atm: Atm; date: string; setDate: (d: string) => void; onSave: (r: Reading) => string }) {
  const prevDate = Object.keys(atm.rows).filter(d => d < date).sort().pop()
  const prev = prevDate ? atm.rows[prevDate] : undefined
  const old = atm.rows[date]
  const [f, setF] = useState<Form>(() => old
    ? (Object.fromEntries(Object.entries(old).map(([k, v]) => [k, String(v)])) as Form)
    : { ...blank, ch: prev ? String(prev.ch) : '', cl: prev ? String(prev.cl) : '' })
  const [msg, setMsg] = useState(old ? 'An entry exists for this date. Saving will update it.' : '')

  function change(k: keyof Form, v: string) {
    const next = { ...f, [k]: v }
    if (!old && prev && (k === 'hrs' || k === 'lit')) {
      next.ch = String(prev.ch + (hm.test(next.hrs) ? Math.round(mins(next.hrs) / 60) : 0))
      next.cl = String(prev.cl + (+next.lit || 0))
    }
    setF(next)
  }
  function submit() {
    if (!date || Object.values(f).some(v => v.trim() === '')) return setMsg('Fill in every field before saving.')
    if (!hm.test(f.time) || mins(f.time) > 1439 || !hm.test(f.hrs) || mins(f.hrs) > 1440) return setMsg('Write time and hours like 6.05, with minutes from 00 to 59.')
    if ([f.lit, f.ch, f.cl].some(v => +v < 0)) return setMsg('Numbers cannot be negative.')
    let text = onSave({ time: f.time, status: f.status, hrs: f.hrs, lit: +f.lit, ch: +f.ch, cl: +f.cl })
    if (prev && prevDate) {
      const nextDay = (Date.parse(date) - Date.parse(prevDate)) / 864e5 === 1
      if (+f.cl < prev.cl || +f.ch < prev.ch) text += ` Check the totals: they are lower than on ${dmy(prevDate)}.`
      else if (nextDay && +f.cl - prev.cl !== +f.lit) text += ` Check total litres: it doesn't match the previous total plus today's litres.`
    }
    setMsg(text)
  }
  const input = (k: keyof Form, label: string, type = 'text') => (
    <label>{label}<input type={type} min={0} value={f[k]} onChange={e => change(k, e.target.value)} /></label>)

  return (<section>
    <div id="msg" role="status">{msg}</div>
    <div className="grid">
      <label>Date<input type="date" value={date} onChange={e => setDate(e.target.value)} /></label>
      {input('time', 'Status time (HH.MM)')}
      <label>Status<select value={f.status} onChange={e => change('status', e.target.value)}><option>Operational</option><option>Non-operational</option></select></label>
      {input('hrs', 'Hours run that day (H.MM)')}
      {input('lit', 'Litres dispensed that day', 'number')}
      {input('ch', 'Total hours as on date', 'number')}
      {input('cl', 'Total litres as on date', 'number')}
    </div>
    <button className="main" onClick={submit}>Save entry</button>
  </section>)
}
