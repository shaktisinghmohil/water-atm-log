import { Atm, Choice, PLACE_LABEL, resolve } from './data'

export function Select({ label, value, options, onPick }: { label: string; value: string; options: string[][]; onPick: (v: string) => void }) {
  return <label>{label}<select value={value} disabled={!options.length} onChange={e => onPick(e.target.value)}>
    <option value="">Choose…</option>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
}

export default function Picker({ atms, choice, onChange }: { atms: Atm[]; choice: Choice; onChange: (c: Choice) => void }) {
  const { levels, atm, many } = resolve(atms, choice)
  return <>
    {levels.map((l, n) => <Select key={n} label={PLACE_LABEL[n]} value={l.value} options={l.options.map(o => [o, o])}
      onPick={v => onChange({ v: [...levels.slice(0, n).map(x => x.value), v], atm: -1 })} />)}
    {many.length > 0 && <Select label="Water ATM" value={atm < 0 ? '' : String(atm)}
      options={many.map((i, n) => [String(i), `ATM ${n + 1} (SIM ${atms[i].sim})`])}
      onPick={v => onChange({ v: levels.map(x => x.value), atm: v ? +v : -1 })} />}
  </>
}
