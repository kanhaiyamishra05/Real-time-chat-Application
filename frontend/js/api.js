// js/api.js — Fetch-based REST API (no Axios, no Node)
import { API_URL } from './config.js';
import { getState, clearAuth } from './state.js';

async function request(method, path, body = null, isForm = false) {
  const { token } = getState();
  const headers = {};

  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (!isForm) headers['Content-Type'] = 'application/json';

  const options = { method, headers };
  if (body) options.body = isForm ? body : JSON.stringify(body);

  const res = await fetch(`${API_URL}${path}`, options);

  if (res.status === 401) {
    clearAuth();
    location.reload();
    return;
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: 'Request failed' }));
    throw new Error(err.message || 'Request failed');
  }

  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

// ── Auth ──────────────────────────────────────
export const authApi = {
  register: (data)  => request('POST', '/api/auth/register', data),
  login:    (data)  => request('POST', '/api/auth/login',    data),
};

// ── Users ─────────────────────────────────────
export const userApi = {
  getAll:    ()   => request('GET', '/api/users'),
  getMe:     ()   => request('GET', '/api/users/me'),
  getOnline: ()   => request('GET', '/api/users/online'),
  getById:   (id) => request('GET', `/api/users/${id}`),
  updateProfile: (displayName, avatarUrl) => {
    const params = new URLSearchParams();
    if (displayName) params.set('displayName', displayName);
    if (avatarUrl)   params.set('avatarUrl', avatarUrl);
    return request('PATCH', `/api/users/me?${params}`);
  },
};

// ── Chat ──────────────────────────────────────
export const chatApi = {
  getRooms:       ()             => request('GET', '/api/chat/rooms'),
  createGroup:    (data)         => request('POST', '/api/chat/rooms/group', data),
  openPrivate:    (targetId)     => request('POST', `/api/chat/rooms/private/${targetId}`),
  getMessages:    (roomId, page=0, size=50) =>
                    request('GET', `/api/chat/rooms/${roomId}/messages?page=${page}&size=${size}`),
  markRead:       (roomId, msgId) => request('POST', `/api/chat/rooms/${roomId}/read/${msgId}`),
  uploadFile:     (file) => {
    const fd = new FormData();
    fd.append('file', file);
    return request('POST', '/api/chat/upload', fd, true);
  },
};

// ── Gemini Smart Replies ───────────────────────
export async function getSmartReplies(messages, apiKey) {
  if (!apiKey) return ['👍 Got it!', 'Thanks!', 'Sure!', 'Sounds good!'];
  const last5 = messages.slice(-5).map(m => `${m.sender?.displayName||'User'}: ${m.content}`).join('\n');
  const prompt = `Based on this chat:\n${last5}\n\nGive exactly 4 short reply suggestions (each under 8 words). Return ONLY a JSON array of strings.`;
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents:[{ parts:[{ text: prompt }] }], generationConfig:{ temperature:.7, maxOutputTokens:150 } }),
      }
    );
    const data = await res.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '[]';
    const match = text.match(/\[.*?\]/s);
    return match ? JSON.parse(match[0]) : ['👍','Thanks!','Sure!','OK'];
  } catch {
    return ['👍 Got it!', 'Thanks!', 'Sounds good!', 'Will do!'];
  }
}
