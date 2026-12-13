import { useCallback, useRef, useState } from 'react'
import { exportElementToPdf } from '../utils/exportPdf'

// Attach `ref` to the element to capture, then call exportPdf(fileName).
export default function usePdfExport() {
  const ref = useRef(null)
  const [exporting, setExporting] = useState(false)
  const [error, setError] = useState(null)

  const exportPdf = useCallback(async (fileName) => {
    if (!ref.current) return
    setExporting(true)
    setError(null)
    try {
      await exportElementToPdf(ref.current, fileName)
    } catch {
      setError('The PDF could not be created. Please try again.')
    } finally {
      setExporting(false)
    }
  }, [])

  return { ref, exporting, error, exportPdf }
}
