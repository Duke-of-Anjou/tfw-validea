const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3004/api';

export const getToken = () => localStorage.getItem('validea-token');
export const setToken = (t) => (t ? localStorage.setItem('validea-token', t) : localStorage.removeItem('validea-token'));

// Every request carries "Authorization: Bearer <token>" once you're logged in
async function request(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (getToken()) headers.Authorization = `Bearer ${getToken()}`;
  const res = await fetch(API_URL + path, { method, headers, body: body && JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && getToken()) {
    setToken(null);
    window.dispatchEvent(new Event('validea-logout'));
  }
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export const api = {
  signup: (form) => request('/auth/signup', { method: 'POST', body: form }),
  login: (form) => request('/auth/login', { method: 'POST', body: form }),
  me: () => request('/auth/me'),
  ideas: (params) => request('/ideas?' + new URLSearchParams(params)),
  idea: (id) => request(`/ideas/${id}`),
  create: (idea) => request('/ideas', { method: 'POST', body: idea }),
  update: (id, idea) => request(`/ideas/${id}`, { method: 'PUT', body: idea }),
  remove: (id) => request(`/ideas/${id}`, { method: 'DELETE' }),
  vote: (id, value) => request(`/ideas/${id}/vote`, { method: 'POST', body: { value } }),
  insights: (id) => request(`/ideas/${id}/insights`),
  dashboard: () => request('/ideas/dashboard/me'),
};
