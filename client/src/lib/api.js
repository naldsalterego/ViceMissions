// Every call goes to the Netlify function at /api. The login token lives in this phone's localStorage.
export const getToken = () => localStorage.getItem('vc_token');
export const setToken = t => t ? localStorage.setItem('vc_token', t) : localStorage.removeItem('vc_token');
export async function api(path, { method = 'GET', body } = {}) {
  const token = getToken();
  const res = await fetch('/api' + path, { method, cache: 'no-store', headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) }, body: body && JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && token) { setToken(null); location.reload(); }
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}
