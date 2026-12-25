import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { Atm, dmy, pct } from './data'

export function downloadPdf(a: Atm, dates: string[]) {
  const doc = new jsPDF({ orientation: 'landscape', format: 'a4' })
  autoTable(doc, {
    margin: 6, theme: 'grid',
    styles: { fontSize: 6, cellPadding: 1, halign: 'center', valign: 'middle', textColor: 0, lineColor: 0, lineWidth: 0.1 },
    headStyles: { fillColor: 255, fontStyle: 'bold' },
    head: [['S.No', 'District', 'Block / Panchayat Samity', 'Gram Panchayat', 'Name of Village / habitation', 'Total number of households (as on 01-01-2015)', 'Nos. of ATM Card issued', 'SIM Number', 'O&M period', 'Status as on Date', 'Status as on Time', 'Status (operational / Non-operational)', 'Operational Hrs in a day', 'Operational Hrs as on date', 'Cumulative volume dispensed (LIT in a day)', 'Cumulative volume (LIT as on date)', '% Penetration ATM card based', '% Penetration Volume based']],
    body: dates.map((d, i) => {
      const r = a.rows[d]
      return [i + 1, a.district, a.block, a.gp, a.village, a.households, a.cards, a.sim, a.om, dmy(d), r.time, r.status, r.hrs, r.ch, r.lit, r.cl, pct(a.cards, a.households), pct(r.lit, a.households * 15)]
    }),
  })
  doc.save(`${a.village.replace(/\W+/g, '_')}_report.pdf`)
}
