// js/state.js — Lightweight reactive state store
const state = {
  token: localStorage.getItem('token') || null,
  user:  JSON.parse(localStorage.getItem('user') || 'null'),
  theme: localStorage.getItem('theme') || 'dark',
  rooms: [],
  activeRoom: null,
  messages: [],
  users: [],
  typingMap: {}, // roomId -> Set of usernames
};

const listeners = [];

export function getState() { return state; }

export function setState(patch) {
  Object.assign(state, patch);
  listeners.forEach(fn => fn(state));
}

export function subscribe(fn) {
  listeners.push(fn);
  return () => { const i = listeners.indexOf(fn); if (i>-1) listeners.splice(i,1); };
}

// Auth helpers
export function saveAuth(token, user) {
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify(user));
  setState({ token, user });
}

export function clearAuth() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  setState({ token: null, user: null, rooms: [], activeRoom: null, messages: [], users: [] });
}

export function applyTheme(theme) {
  localStorage.setItem('theme', theme);
  document.documentElement.setAttribute('data-theme', theme);
  setState({ theme });
}
