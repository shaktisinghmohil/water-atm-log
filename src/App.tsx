import { useState } from 'react'
import { Saved, load, store } from './data'
import Entry from './Entry'
import Report from './Report'
import Settings from './Settings'

const TABS = ['Daily entry', 'Report', 'Settings']

export default function App() {
  const [data, setData] = useState(load)
  const [tab, setTab] = useState(TABS[0])
  const update = (s: Saved) => { setData(s); return store(s) }
  return <main className={tab === 'Report' ? 'wide' : ''}>
    <h1>Water ATM daily log</h1>
    <nav>{TABS.map(t => <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>{t}</button>)}</nav>
    <p className="note">Demo with made-up data. Entries stay only in this browser.</p>
    {tab === TABS[0] ? <Entry data={data} update={update} /> : tab === TABS[1] ? <Report atms={data.atms} /> : <Settings data={data} update={update} />}
  </main>
}
