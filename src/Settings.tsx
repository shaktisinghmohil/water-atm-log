import { useState } from 'react'
import { Atm, Choice, PLACE, PLACE_LABEL, Saved, choiceFor, resolve, uniq } from './data'
import Picker, { Select } from './Picker'

const NEW = '+ Type a new one'
const DETAILS = [['households', 'Households (as on 01-01-2015)'], ['cards', 'ATM cards issued'], ['sim', 'SIM number'], ['om', 'O&M period (can be empty)']] as const
type Key = typeof DETAILS[number][0]
type Msg = { text: string; ok: boolean }

function Form({ atm, button, onSave }: { atm?: Atm; button: string; onSave: (f: Record<Key, string>) => void }) {
  const [f, setF] = useState<Record<Key, string>>(() => ({ households: String(atm?.households ?? ''), cards: String(atm?.cards ?? ''), sim: atm?.sim ?? '', om: atm?.om ?? '' }))
  return <>
    {DETAILS.map(([k, label]) => <label key={k}>{label}<input value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })} /></label>)}
    <button className="big main" onClick={() => onSave(f)}>{button}</button>
  </>
}

export default function Settings({ data, update }: { data: Saved; update: (s: Saved) => boolean }) {
  const [adding, setAdding] = useState(false)
  const [choice, setChoice] = useState<Choice>(() => choiceFor(data.atms, data.last))
  const [v, setV] = useState<string[]>([])
  const [typed, setTyped] = useState<string[]>([])
  const [msg, setMsg] = useState<Msg>({ text: '', ok: true })
  const { atm } = resolve(data.atms, choice)
  const bad = (text: string) => setMsg({ text, ok: false })
  const mode = (add: boolean) => { setAdding(add); setV([]); setTyped([]); setChoice(choiceFor(data.atms, data.last)); setMsg({ text: '', ok: true }) }

  // Choices for a new ATM: an existing place, or a typed one.
  let found = data.atms, open = true
  const levels = PLACE.map((k, n) => {
    const options = open ? uniq(found.map(a => a[k])) : []
    const enabled = open || (n > 0 && !!v[n - 1])
    const value = v[n] || ''
    if (value && value !== NEW) found = found.filter(a => a[k] === value)
    else open = false
    return { value, options: enabled ? [...options, NEW] : [] }
  })
  const ready = PLACE.every((_, n) => v[n])

  function save(f: Record<Key, string>) {
    const households = f.households.trim(), cards = f.cards.trim(), sim = f.sim.trim()
    if (!/^\d+$/.test(households) || !+households || !/^\d+$/.test(cards) || !sim) return bad('Fill in households, cards and SIM number. Households and cards must be numbers.')
    if (data.atms.some((a, i) => a.sim === sim && (adding || i !== atm))) return bad('Another ATM already has this SIM number.')
    const details = { households: +households, cards: +cards, sim, om: f.om.trim() }
    if (!adding) {
      update({ ...data, atms: data.atms.map((a, i) => i === atm ? { ...a, ...details } : a) })
      return setMsg({ text: 'Changes saved.', ok: true })
    }
    const names = PLACE.map((_, n) => (v[n] === NEW ? typed[n] || '' : v[n]).trim())
    const missing = names.findIndex(x => !x)
    if (missing >= 0) return bad(`Fill in the ${PLACE_LABEL[missing]}.`)
    const [district, block, gp, village] = names
    const atms = [...data.atms, { district, block, gp, village, ...details, ch: 0, cl: 0, rows: {} }]
    update({ ...data, atms })
    setAdding(false); setChoice(choiceFor(atms, atms.length - 1))
    setMsg({ text: 'ATM added.', ok: true })
  }

  return <section>
    <div className="row">
      <button aria-pressed={!adding} onClick={() => mode(false)}>Edit ATM</button>
      <button aria-pressed={adding} onClick={() => mode(true)}>Add ATM</button>
    </div>
    {!adding
      ? <>
          <Picker atms={data.atms} choice={choice} onChange={c => { setChoice(c); setMsg({ text: '', ok: true }) }} />
          {data.atms[atm] && <Form key={atm} atm={data.atms[atm]} button="Save changes" onSave={save} />}
        </>
      : <>
          {levels.map((l, n) => <div key={n}>
            <Select label={PLACE_LABEL[n]} value={l.value} options={l.options.map(o => [o, o])} onPick={x => setV([...v.slice(0, n), x])} />
            {l.value === NEW && <label>New {PLACE_LABEL[n]} name<input value={typed[n] || ''} onChange={e => { const t = [...typed]; t[n] = e.target.value; setTyped(t) }} /></label>}
          </div>)}
          {ready && <Form button="Add this ATM" onSave={save} />}
        </>}
    <p className={msg.ok ? 'msg ok' : 'msg'} role="status">{msg.text}</p>
  </section>
}
