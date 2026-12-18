const BASE_URL = process.env.API_URL || 'http://localhost:4000/api';

let refreshInFlight: Promise<boolean> | null = null;

/**
 * Exchanges the httpOnly refresh-token cookie for new tokens.
 * Concurrent 401s share one refresh request.
 */
async function refreshSession(): Promise<boolean> {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      try {
        const res = await fetch(`${BASE_URL}/auth/refresh`, { method: 'POST', credentials: 'include' });
        if (!res.ok) return false;
        const payload = await res.json();
        if (payload.tokens?.accessToken) sessionStorage.setItem('hrms.accessToken', payload.tokens.accessToken);
        if (payload.tokens?.idToken) sessionStorage.setItem('hrms.idToken', payload.tokens.idToken);
        if (payload.user) sessionStorage.setItem('hrms.user', JSON.stringify(payload.user));
        return true;
      } catch {
        return false;
      } finally {
        setTimeout(() => { refreshInFlight = null; }, 0);
      }
    })();
  }
  return refreshInFlight;
}

async function send(path: string, options: RequestInit) {
  const accessToken = sessionStorage.getItem('hrms.accessToken');
  const headers = {
    'Content-Type': 'application/json',
    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    ...(options.headers || {}),
  } as any;

  return fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });
}

export async function apiRequest(path: string, options: RequestInit = {}) {
  let response = await send(path, options);

  // Access token expired: refresh once and retry; if that fails, end the session.
  if (response.status === 401 && !path.startsWith('/auth/')) {
    if (await refreshSession()) {
      response = await send(path, options);
    }
    if (response.status === 401) {
      window.dispatchEvent(new CustomEvent('hrms:auth-logout')); // session ended: back to login
    }
  }

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    const message = Array.isArray(err.message)
      ? err.message.join('; ')
      : (err.message || 'Request failed');
    throw new Error(message);
  }

  return response.json();
}

/**
 * For the signed-in person's own dashboard. A super admin gets the data of the employee record linked to their
 * account, never of all companies; for employees it is the same as apiRequest.
 */
export const ownRequest = (path: string, options?: RequestInit) => apiRequest(`${path}?self=1`, options);
