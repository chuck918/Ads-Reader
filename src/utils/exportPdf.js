// Captures a DOM element and saves it as an A4 PDF, splitting it across pages
// when it is taller than one page. The libraries load only when exporting.
export async function exportElementToPdf(element, fileName) {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import('html2canvas'),
    import('jspdf'),
  ])

  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    logging: false,
    // The page's own background, so light text stays readable in dark mode.
    backgroundColor: pageBackground(),
  })

  const pdf = new jsPDF('p', 'mm', 'a4')
  const pageWidth = pdf.internal.pageSize.getWidth()
  const pageHeight = pdf.internal.pageSize.getHeight()
  const imgHeight = (canvas.height * pageWidth) / canvas.width
  const imgData = canvas.toDataURL('image/png')

  // Each page shows the next pageHeight-tall slice of the same image.
  // The alias makes jsPDF embed the image once instead of once per page.
  let offset = 0
  pdf.addImage(imgData, 'PNG', 0, 0, pageWidth, imgHeight, 'dashboard')
  offset += pageHeight
  // 1mm tolerance so rounding never produces an empty trailing page.
  while (offset < imgHeight - 1) {
    pdf.addPage()
    pdf.addImage(imgData, 'PNG', 0, -offset, pageWidth, imgHeight, 'dashboard')
    offset += pageHeight
  }

  pdf.save(fileName.endsWith('.pdf') ? fileName : `${fileName}.pdf`)
}

function pageBackground() {
  // --canvas holds an RGB triplet such as "247 246 242" (see index.css).
  const triplet = getComputedStyle(document.documentElement).getPropertyValue('--canvas').trim()
  return triplet ? `rgb(${triplet.split(/\s+/).join(', ')})` : '#ffffff'
}
