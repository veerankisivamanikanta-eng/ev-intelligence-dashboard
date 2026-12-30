import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

/**
 * Exports rows as a downloadable CSV file directly in the browser (frontend-only).
 */
export function exportToCSV(filename, headers, rows) {
  const escapeCell = (val) => {
    const str = String(val ?? '')
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replaceAll('"', '""')}"`
    }
    return str
  }

  const lines = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ]
  const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.setAttribute('download', filename)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

/**
 * Generates a polished sample PDF analytics report on the client side using jsPDF.
 */
export function exportAnalyticsPDF({ periodLabel, summaryCards, tableHeaders, tableRows }) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' })
  const pageWidth = doc.internal.pageSize.getWidth()

  // Header band
  doc.setFillColor(6, 13, 31)
  doc.rect(0, 0, pageWidth, 88, 'F')
  doc.setFillColor(6, 182, 212)
  doc.rect(0, 84, pageWidth, 4, 'F')

  doc.setTextColor(241, 245, 249)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(18)
  doc.text('EV INTELLIGENCE', 40, 38)

  doc.setTextColor(148, 163, 184)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.text('AI-Powered Smart EV Battery Management & Cybersecurity Report', 40, 56)
  doc.text(`Period: ${periodLabel}  |  Generated: ${new Date().toLocaleString()}`, 40, 72)

  // Sample disclaimer box
  doc.setFillColor(240, 249, 255)
  doc.setDrawColor(14, 165, 233)
  doc.roundedRect(40, 108, pageWidth - 80, 34, 6, 6, 'FD')
  doc.setTextColor(3, 105, 161)
  doc.setFontSize(9)
  doc.setFont('helvetica', 'bold')
  doc.text('DEMONSTRATION DATA NOTICE:', 52, 129)
  doc.setFont('helvetica', 'normal')
  doc.text(
    'All figures in this report are sample frontend demonstration records, not live vehicle telemetry.',
    194,
    129
  )

  // Summary metrics grid
  doc.setTextColor(15, 23, 42)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(13)
  doc.text('Performance Summary (Sample Data)', 40, 170)

  const colWidth = (pageWidth - 80 - 24) / 3
  summaryCards.forEach((card, i) => {
    const row = Math.floor(i / 3)
    const col = i % 3
    const x = 40 + col * (colWidth + 12)
    const y = 184 + row * 64
    doc.setFillColor(248, 250, 252)
    doc.setDrawColor(226, 232, 240)
    doc.roundedRect(x, y, colWidth, 52, 5, 5, 'FD')
    doc.setTextColor(100, 116, 139)
    doc.setFontSize(8.5)
    doc.setFont('helvetica', 'normal')
    doc.text(card.label, x + 12, y + 18)
    doc.setTextColor(15, 23, 42)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(13)
    doc.text(`${card.value}`, x + 12, y + 39)
  })

  // Detailed table
  const tableStartY = 184 + Math.ceil(summaryCards.length / 3) * 64 + 26
  doc.setFontSize(13)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(15, 23, 42)
  doc.text('Period Breakdown Table', 40, tableStartY)

  autoTable(doc, {
    startY: tableStartY + 12,
    head: [tableHeaders],
    body: tableRows,
    styles: { fontSize: 9, cellPadding: 6, textColor: [30, 41, 59] },
    headStyles: { fillColor: [11, 21, 42], textColor: [241, 245, 249], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [241, 245, 249] },
    margin: { left: 40, right: 40 },
  })

  // Footer
  const pageCount = doc.internal.getNumberOfPages()
  for (let p = 1; p <= pageCount; p += 1) {
    doc.setPage(p)
    doc.setFontSize(8)
    doc.setTextColor(100, 116, 139)
    doc.text(
      `EV Intelligence — Major Project Frontend Demo  |  Page ${p} of ${pageCount}`,
      40,
      doc.internal.pageSize.getHeight() - 24
    )
  }

  doc.save(`EV-Intelligence-Sample-Report-${periodLabel.replace(/\s+/g, '-')}.pdf`)
}
