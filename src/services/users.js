import api from './api'

// Roles accepted by POST /admin/create-user.
export const USER_ROLES = [
  { value: 'client', label: 'Client' },
  { value: 'admin', label: 'Admin' },
]

// Admin only. Returns the backend's response body.
export async function createUser({ name, email, password, role }) {
  const { data } = await api.post('/admin/create-user', { name, email, password, role })
  return data
}
