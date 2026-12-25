import { Fragment, useState } from 'react'
import { Atm, PLACE, iso, uniq } from './data'
import { HEAD, RIGHT, blocks, downloadPdf } from './report'

type TreeProps = { atms: Atm[]; ids: number[]; n: number; path: string; ticked: Set<number>; opened: Set<string>; onTick: (ids: number[], on: boolean) => void; onOpen: (key: string) => void }

function Tree(props: TreeProps) {
  const { atms, ids, n, path, ticked, opened, onTick, onOpen } = props
  return <>{uniq(ids.map(i => atms[i][PLACE[n]])).map(name => {
    const sub = ids.filter(i => atms[i][PLACE[n]] === name), key = `${path}/${name}`, on = sub.filter(i => ticked.has(i)).length
    return <Fragment key={key}>
      <div className="tick">
        <input type="checkbox" aria-label={name} checked={on === sub.length} ref={el => { if (el) el.indeterminate = on > 0 && on < sub.length }} onChange={e => onTick(sub, e.target.checked)} />
        <span>{name}</span>
        {n < 3 && <button onClick={() => onOpen(key)}>{opened.has(key) ? 'Close' : 'Open'}</button>}
      </div>
      {n < 3 && opened.has(key) && <div className="kids"><Tree {...props} ids={sub} n={n + 1} path={key} /></div>}
    </Fragment>
  })}</>
}

export default function Report({ atms }: { atms: Atm[] }) {
  const now = new Date(), y = now.getFullYear(), mo = now.getMonth()
  const [all, setAll] = useState(true)
  const [ticked, setTicked] = useState(new Set<number>())
  const [opened, setOpened] = useState(new Set<string>())
  const [range, setRange] = useState(0)
  const [custom, setCustom] = useState({ from: '', to: '' })
  const [shown, setShown] = useState(100)
  const [msg, setMsg] = useState('')
  const [from, to] = range === 0 ? [iso(new Date(y, mo, 1)), iso(now)] : range === 1 ? [iso(new Date(y, mo - 1, 1)), iso(new Date(y, mo, 0))] : [custom.from, custom.to]
  const bs = blocks(all ? atms : atms.filter((_, i) => ticked.has(i)), from, to)
  const count = bs.reduce((s, b) => s + b.rows.length, 0)
  const reset = () => { setShown(100); setMsg('') }

  let left = shown
  const visible = bs.map(b => { const rows = b.rows.slice(0, Math.max(left, 0)); left -= rows.length; return { no: b.no, rows } }).filter(b => b.rows.length)

  function pdf() {
    if (!count) return setMsg('Nothing to download. Check the places and dates.')
    downloadPdf(bs, `water-atm-report-${from}-to-${to}.pdf`)
  }

  return <section>
    <h3>1. Which places?</h3>
    <div className="row">
      <button aria-pressed={all} onClick={() => { setAll(true); reset() }}>All places</button>
      <button aria-pressed={!all} onClick={() => { setAll(false); reset() }}>Choose places</button>
    </div>
    {!all && <Tree atms={atms} ids={atms.map((_, i) => i)} n={0} path="" ticked={ticked} opened={opened}
      onTick={(ids, on) => { const s = new Set(ticked); ids.forEach(i => on ? s.add(i) : s.delete(i)); setTicked(s); reset() }}
      onOpen={k => { const s = new Set(opened); if (!s.delete(k)) s.add(k); setOpened(s) }} />}
    <h3>2. Which dates?</h3>
    <div className="row">{['This month', 'Last month', 'Other dates'].map((t, i) => <button key={t} aria-pressed={range === i} onClick={() => { setRange(i); reset() }}>{t}</button>)}</div>
    {range === 2 && <div className="row">{(['from', 'to'] as const).map(k => <label key={k}>{k === 'from' ? 'From' : 'To'}<input type="date" value={custom[k]} onChange={e => { setCustom({ ...custom, [k]: e.target.value }); reset() }} /></label>)}</div>}
    <p role="status">{count ? `${count} records` : 'No records. Check the places and dates.'}</p>
    <button className="big main" onClick={pdf}>Download PDF</button>
    <p className="msg" role="status">{msg}</p>
    {count > 0 && <div className="paper"><table>
      <thead>
        <tr>{HEAD.map(h => <th key={h} rowSpan={2}>{h.split(' ').map((w, i) => <Fragment key={i}>{i > 0 && <br />}{w}</Fragment>)}</th>)}<th>% Penetration</th><th>% Penetration</th></tr>
        <tr><th>ATM card based</th><th>Volume based</th></tr>
      </thead>
      <tbody>{visible.map((b, g) => <Fragment key={g}>
        {g > 0 && <tr><td colSpan={18}>&nbsp;</td></tr>}
        {b.rows.map((r, i) => <tr key={i}>{i === 0 && <td rowSpan={b.rows.length}>{b.no}</td>}{r.map((x, c) => <td key={c} className={RIGHT.includes(c) ? 'n' : undefined}>{x}</td>)}</tr>)}
      </Fragment>)}</tbody>
    </table></div>}
    {count > shown && <button className="big" onClick={() => setShown(shown + 100)}>Show more</button>}
  </section>
}
