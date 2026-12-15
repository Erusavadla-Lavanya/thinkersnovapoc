// Calls the HRMS backend, which reads and writes the PostgreSQL database.
// Inside the host app this uses the same signed-in session (sessionStorage token).
const BASE_URL = process.env.API_URL || 'http://localhost:4000/api';

export async function apiGet<T>(path: string): Promise<T> {
  const token = sessionStorage.getItem('hrms.accessToken');
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    credentials: 'include',
  });
  if (res.status === 401) throw new Error('Please sign in to the HRMS app to see this data.');
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(Array.isArray(err.message) ? err.message.join('; ') : err.message || 'Request failed');
  }
  return res.json();
}
