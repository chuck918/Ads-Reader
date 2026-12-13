import api from './api'

const id = (value) => encodeURIComponent(value)

export const REPORT_FORMATS = [
  { value: 'pdf', label: 'PDF' },
  { value: 'pptx', label: 'PowerPoint' },
  { value: 'xlsx', label: 'Excel' },
]

export const STATUS_LABELS = { draft: 'Draft', approved: 'Approved', sent: 'Sent' }
// How urgent each rule check is.
export const SEVERITY = {
  action: { label: 'Needs action', tone: 'red' },
  watch: { label: 'Watch', tone: 'amber' },
  positive: { label: 'Going well', tone: 'green' },
}
// Who wrote the current summary.
export const SOURCE_LABELS = { ai: 'AI draft', rules: 'Rule-based draft', edited: 'Edited by staff' }

// Writing the summary with AI and rendering files can take a while.
const SLOW = 3 * 60 * 1000

export async function listReports({ clientId, status } = {}) {
  const { data } = await api.get('/reports', {
    params: { ...(clientId && { client_id: clientId }), ...(status && { status }) },
  })
  return data
}

export async function getReport(reportId) {
  const { data } = await api.get(`/reports/${id(reportId)}`)
  return data
}

// period: 'YYYY-MM'. Creates the month's draft, or refreshes it if it is still a draft.
export async function generateReport(clientId, period) {
  const { data } = await api.post(`/clients/${id(clientId)}/reports`, { period }, { timeout: SLOW })
  return data
}

export async function regenerateReport(reportId) {
  const { data } = await api.post(`/reports/${id(reportId)}/regenerate`, null, { timeout: SLOW })
  return data
}

export async function updateNarrative(reportId, narrative) {
  const { data } = await api.put(`/reports/${id(reportId)}/narrative`, narrative)
  return data
}

export async function approveReport(reportId) {
  const { data } = await api.post(`/reports/${id(reportId)}/approve`)
  return data
}

export async function reopenReport(reportId) {
  const { data } = await api.post(`/reports/${id(reportId)}/reopen`)
  return data
}

export async function shareReport(reportId, days) {
  const { data } = await api.post(`/reports/${id(reportId)}/share`, { days })
  return data
}

export async function unshareReport(reportId) {
  const { data } = await api.delete(`/reports/${id(reportId)}/share`)
  return data
}

// to: list of emails, or empty to use the client's contact email.
export async function sendReport(reportId, { to, message } = {}) {
  const { data } = await api.post(
    `/reports/${id(reportId)}/send`,
    { ...(to?.length && { to }), ...(message && { message }) },
    { timeout: SLOW },
  )
  return data
}

export async function getSharedReport(token) {
  const { data } = await api.get(`/public/reports/${id(token)}`)
  return data
}

function fileNameFrom(disposition, fallback) {
  const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition ?? '')
  return match ? decodeURIComponent(match[1]) : fallback
}

function saveBlob(blob, fileName) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

async function download(path, fallbackName) {
  let response
  try {
    response = await api.get(path, { responseType: 'blob', timeout: SLOW })
  } catch (error) {
    // Error bodies arrive as a Blob too; turn them back into JSON so the message can be shown.
    if (error.response?.data instanceof Blob) {
      try {
        error.response.data = JSON.parse(await error.response.data.text())
      } catch {
        // Not JSON; keep the generic message.
      }
    }
    throw error
  }
  saveBlob(response.data, fileNameFrom(response.headers['content-disposition'], fallbackName))
}

export function downloadReport(reportId, format) {
  return download(`/reports/${id(reportId)}/download/${format}`, `report.${format}`)
}

export function downloadSharedReport(token, format) {
  return download(`/public/reports/${id(token)}/download/${format}`, `report.${format}`)
}
