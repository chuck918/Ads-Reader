import api from './api'

const id = (value) => encodeURIComponent(value)

export const USER_ROLES = [
  { value: 'client', label: 'Client', description: 'Sees only their own approved reports and dashboards.' },
  { value: 'manager', label: 'Manager', description: 'Manages clients and ad accounts, and reviews and sends reports.' },
  { value: 'admin', label: 'Admin', description: 'Everything, including users and platform logins.' },
]

export const roleLabel = (value) => USER_ROLES.find((r) => r.value === value)?.label ?? value

// --- Admin only ---------------------------------------------------------------

export async function listUsers() {
  const { data } = await api.get('/users')
  return data
}

export async function createUser(user) {
  const { data } = await api.post('/users', user)
  return data
}

export async function updateUser(userId, changes) {
  const { data } = await api.patch(`/users/${id(userId)}`, changes)
  return data
}

// Fields each platform needs, matching the backend's connectors.
export const CREDENTIAL_FIELDS = {
  meta: [{ key: 'access_token', label: 'System user access token (ads_read)', secret: true }],
  google_ads: [
    { key: 'developer_token', label: 'Developer token', secret: true },
    { key: 'client_id', label: 'OAuth client ID' },
    { key: 'client_secret', label: 'OAuth client secret', secret: true },
    { key: 'refresh_token', label: 'Refresh token', secret: true },
    { key: 'login_customer_id', label: 'Manager account ID (optional)', optional: true },
  ],
  tiktok: [{ key: 'access_token', label: 'Marketing API access token', secret: true }],
  linkedin: [{ key: 'access_token', label: 'Access token (r_ads_reporting)', secret: true }],
}

export async function listCredentials() {
  const { data } = await api.get('/credentials')
  return data
}

export async function createCredential({ platform, label, secrets }) {
  const { data } = await api.post('/credentials', { platform, label, secrets })
  return data
}

export async function deleteCredential(credentialId) {
  await api.delete(`/credentials/${id(credentialId)}`)
}

// --- Any signed-in user -----------------------------------------------------------

export async function changePassword(currentPassword, newPassword) {
  await api.post('/auth/change-password', { current_password: currentPassword, new_password: newPassword })
}
