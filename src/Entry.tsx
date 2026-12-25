import { useState } from 'react'
import { Atm, Choice, Reading, Saved, choiceFor, dmy, iso, resolve } from './data'
import Picker from './Picker'

type Msg = { text: string; ok: boolean }

function Questions({ atm, onSave }: { atm: Atm; onSave: (date: string, r: Reading) => boolean }) {
  const today = iso(new Date())
  const fields = (d: string) => {
    const r = atm.rows[d]
    return { on: r ? r.on : null as boolean | null, h: r?.on ? String(r.h) : '', m: r?.on ? String(r.m) : '', l: r?.on ? String(r.l) : '' }
  }
  const note = (d: string): Msg => ({ text: atm.rows[d] ? 'Already saved for this day. You can correct it and save again.' : '', ok: true })
  const [date, setDate] = useState(today)
  const [other, setOther] = useState(false)
  const [f, setF] = useState(() => fields(today))
  const [msg, setMsg] = useState(() => note(today))
  const pickDate = (d: string) => { setDate(d); setF(fields(d)); setMsg(note(d)) }
  const bad = (text: string) => setMsg({ text, ok: false })

  function save() {
    const h = f.h.trim(), m = f.m.trim(), l = f.l.trim(), num = /^\d+$/
    if (!date || date > today) return bad('Question 1: pick today or an earlier day.')
    if (f.on === null) return bad('Question 2: tap Yes or No.')
    if (f.on) {
      if (!num.test(h) || +h > 24) return bad('Question 3: type the hours, 0 to 24.')
      if (!num.test(m) || +m > 59 || (+h === 24 && +m > 0)) return bad('Question 3: type the minutes, 0 to 59.')
      if (!num.test(l)) return bad('Question 4: type the litres as a whole number.')
    }
    const now = new Date()
    const time = `${String(now.getHours()).padStart(2, '0')}.${String(now.getMinutes()).padStart(2, '0')}`
    const ok = onSave(date, { time, on: f.on, h: f.on ? +h : 0, m: f.on ? +m : 0, l: f.on ? +l : 0 })
    setMsg({ text: ok ? 'Saved.' : 'Saved until you close the page. This browser blocked storage.', ok })
  }
  const input = (k: 'h' | 'm' | 'l', label: string) =>
    <label>{label}<input inputMode="numeric" value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })} /></label>

  return <div>
    <h3>1. Which day?</h3>
    <div className="row">
      <button aria-pressed={!other} onClick={() => { setOther(false); pickDate(today) }}>Today, {dmy(today).slice(0, 5)}</button>
      <button aria-pressed={other} onClick={() => setOther(true)}>Another day</button>
    </div>
    {other && <input type="date" aria-label="Day" max={today} value={date} onChange={e => pickDate(e.target.value)} />}
    <h3>2. Was the water ATM working?</h3>
    <div className="row">
      <button aria-pressed={f.on === true} onClick={() => setF({ ...f, on: true })}>Yes</button>
      <button aria-pressed={f.on === false} onClick={() => setF({ ...f, on: false })}>No</button>
    </div>
    {f.on && <>
      <h3>3. How long did it run?</h3><div className="row">{input('h', 'Hours')}{input('m', 'Minutes')}</div>
      <h3>4. How much water was given?</h3>{input('l', 'Litres')}
    </>}
    <button className="big main" onClick={save}>Save</button>
    <p className={msg.ok ? 'msg ok' : 'msg'} role="status">{msg.text}</p>
  </div>
}

export default function Entry({ data, update }: { data: Saved; update: (s: Saved) => boolean }) {
  const [choice, setChoice] = useState<Choice>(() => choiceFor(data.atms, data.last))
  const [changing, setChanging] = useState(!data.atms[data.last])
  const { atm } = resolve(data.atms, choice)
  const a = data.atms[atm]

  return <section>
    {a && !changing
      ? <div className="tick">
          <span><b>{a.village}, SIM {a.sim}</b><div className="note">{a.district}, {a.block}, {a.gp}</div></span>
          <button onClick={() => setChanging(true)}>Change</button>
        </div>
      : <Picker atms={data.atms} choice={choice} onChange={setChoice} />}
    {!a ? <p className="note">Choose your water ATM to continue.</p>
      : <Questions key={atm} atm={a} onSave={(date, r) => {
          setChanging(false)
          setChoice(choiceFor(data.atms, atm))
          return update({ atms: data.atms.map((x, i) => i === atm ? { ...x, rows: { ...x.rows, [date]: r } } : x), last: atm })
        }} />}
  </section>
}
