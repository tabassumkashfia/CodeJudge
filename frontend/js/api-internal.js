/* =========================================================
   API-INTERNAL.JS — exposes raw apiFetch for admin use
   ========================================================= */
const API_BASE = 'http://localhost:5245/api';

export async function apiFetch(endpoint, options = {}) {
  const token = localStorage.getItem('token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };
  const response = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
  const contentType = response.headers.get('content-type');
  const data = contentType?.includes('application/json')
    ? await response.json()
    : await response.text();
  if (!response.ok) {
    const msg = typeof data === 'string' ? data : data?.message || `Error ${response.status}`;
    throw new Error(msg);
  }
  return data;
}