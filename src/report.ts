import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { Atm, PLACE, dmy } from './data'

export const HEAD = ['S.NO', 'District', 'Block/Panchayat Samity', 'Gram Panchayat', 'Name of Village/ habitation', 'Total number of households (as on 01-01-2015)', 'Nos. of ATM Card issued', 'SIM Number', 'O&M period', 'Status as on Date', 'Status as on Time', 'Status (operational / Non-operational)', 'Operational Hrs in a day', 'Operational Hrs as on date', 'Cumulative volume dispensed (LIT in a day)', 'Cumulative volume (LIT as on date)']
export const RIGHT = [4, 5, 6, 9, 11, 12, 13, 14, 15, 16]
export type Block = { no: number; rows: (string | number)[][] }

// Half-year periods start on 21 May and 21 November (to be confirmed).
const period = (d: string) => {
  const y = +d.slice(0, 4), md = d.slice(5)
  return md >= '05-21' && md <= '11-20' ? `${y}A` : md >= '11-21' ? `${y}B` : `${y - 1}B`
}
const pct = (a: number, b: number) => (b > 0 ? ((a / b) * 100).toFixed(2) : '')

/** One block per ATM and period. Totals add up every saved day. */
export function blocks(atms: Atm[], from: string, to: string) {
  const out: Block[] = []
  if (!from || !to || from > to) return out
  const sorted = [...atms].sort((a, b) => {
    for (const k of PLACE) { const c = a[k].localeCompare(b[k]); if (c) return c }
    return a.sim.localeCompare(b.sim)
  })
  for (const a of sorted) {
    let mins = a.ch * 60, cl = a.cl, no = 0, key = ''
    let block: Block = { no: 0, rows: [] }
    for (const d of Object.keys(a.rows).sort()) {
      const r = a.rows[d]
      mins += r.h * 60 + r.m; cl += r.l
      if (d < from || d > to) continue
      if (period(d) !== key) { key = period(d); block = { no: ++no, rows: [] }; out.push(block) }
      block.rows.push([a.district, a.block, a.gp, a.village, a.households, a.cards, a.sim, a.om, dmy(d), r.time, r.on ? 'Operational' : 'Non-operational', `${r.h}.${String(r.m).padStart(2, '0')}`, Math.floor(mins / 60), r.l, cl, pct(a.cards, a.households), pct(r.l, a.households * 15)])
    }
  }
  return out
}

export function downloadPdf(bs: Block[], name: string) {
  const body: (string | number)[][] = []
  const meta: ({ g: number; no: string; first: boolean; end: boolean } | null)[] = []
  bs.forEach((b, g) => {
    if (g) { body.push(Array(18).fill('')); meta.push(null) }
    b.rows.forEach((r, i) => { body.push(['', ...r]); meta.push({ g, no: String(b.no), first: i === 0, end: i === b.rows.length - 1 }) })
  })
  const doc = new jsPDF({ orientation: 'landscape', format: 'letter', unit: 'mm' })
  const col: Record<number, { halign: 'right' | 'center'; cellWidth?: number }> = { 0: { halign: 'center', cellWidth: 7 } }
  RIGHT.forEach(c => { col[c + 1] = { halign: 'right' } })
  let seen = ''
  autoTable(doc, {
    margin: 6, theme: 'grid', columnStyles: col,
    styles: { fontSize: 5.5, cellPadding: 0.7, textColor: 0, lineColor: 0, lineWidth: 0.1, valign: 'middle' },
    headStyles: { fillColor: [217, 225, 242], halign: 'center', fontStyle: 'bold', lineWidth: 0.1 },
    head: [[...HEAD.map(content => ({ content, rowSpan: 2 })), '% Penetration', '% Penetration'], ['ATM card based', 'Volume based']],
    body,
    didParseCell: d => {
      const m = d.section === 'body' && d.column.index === 0 && meta[d.row.index]
      if (m) d.cell.styles.lineWidth = { left: 0.1, right: 0.1, top: m.first ? 0.1 : 0, bottom: m.end ? 0.1 : 0 }
    },
    // Print S.NO at the start of each block, and again on a new page.
    willDrawCell: d => {
      const m = d.section === 'body' && d.column.index === 0 && meta[d.row.index]
      if (!m) return
      const k = `${m.g}-${doc.getNumberOfPages()}`
      d.cell.text = k === seen ? [] : [m.no]
      seen = k
    },
  })
  doc.save(name)
}
