import api from './api'

const id = (value) => encodeURIComponent(value)

export const PLATFORMS = [
  { value: 'meta', label: 'Meta (Facebook & Instagram)' },
  { value: 'google_ads', label: 'Google Ads' },
  { value: 'tiktok', label: 'TikTok' },
  { value: 'linkedin', label: 'LinkedIn' },
]

export const platformLabel = (value) => PLATFORMS.find((p) => p.value === value)?.label ?? value

export async function listClients() {
  const { data } = await api.get('/clients')
  return data
}

export async function createClient(client) {
  const { data } = await api.post('/clients', client)
  return data
}

export async function updateClient(clientId, changes) {
  const { data } = await api.patch(`/clients/${id(clientId)}`, changes)
  return data
}

export async function listAdAccounts(clientId) {
  const { data } = await api.get(`/clients/${id(clientId)}/ad-accounts`)
  return data
}

export async function createAdAccount(clientId, account) {
  const { data } = await api.post(`/clients/${id(clientId)}/ad-accounts`, account)
  return data
}

export async function updateAdAccount(accountId, changes) {
  const { data } = await api.patch(`/ad-accounts/${id(accountId)}`, changes)
  return data
}

export async function deleteAdAccount(accountId) {
  await api.delete(`/ad-accounts/${id(accountId)}`)
}

// Pulling from the platforms can take a while.
const SYNC_TIMEOUT = 5 * 60 * 1000

export async function syncAdAccount(accountId, window) {
  const { data } = await api.post(`/ad-accounts/${id(accountId)}/sync`, window ?? null, { timeout: SYNC_TIMEOUT })
  return data
}

export async function syncClient(clientId, window) {
  const { data } = await api.post(`/clients/${id(clientId)}/sync`, window ?? null, { timeout: SYNC_TIMEOUT })
  return data
}

// Totals, daily rows, platforms and campaigns for a date range ('YYYY-MM-DD').
// platform: one of PLATFORMS' values, or null for all platforms.
export async function getClientMetrics(clientId, { since, until, platform }) {
  const { data } = await api.get(`/clients/${id(clientId)}/metrics`, {
    params: { start: since, end: until, ...(platform && { platform }) },
  })
  return data
}

// Staff only: every active client's results for a date range, plus sync problems and drafts.
export async function getPortfolio({ since, until }) {
  const { data } = await api.get('/portfolio', { params: { start: since, end: until } })
  return data
}

// Staff only: anonymous quartiles across opted-in clients. start/end: 'YYYY-MM'.
export async function getBenchmarks({ start, end, industry, platform }) {
  const { data } = await api.get('/benchmarks', {
    params: { start, ...(end && { end }), ...(industry && { industry }), ...(platform && { platform }) },
  })
  return data
}
