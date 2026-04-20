// js/toast.js — Lightweight toast notifications
const container = document.createElement('div');
container.id = 'toast-container';
document.body.appendChild(container);

function show(msg, type = 'info', duration = 3500) {
  const icons = { success:'✅', error:'❌', info:'💬' };
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.innerHTML = `<span>${icons[type]||'📢'}</span><span>${msg}</span>`;
  container.appendChild(el);
  setTimeout(() => { el.style.opacity='0'; el.style.transition='opacity .3s'; setTimeout(()=>el.remove(), 300); }, duration);
}

export const toast = {
  success: (m) => show(m, 'success'),
  error:   (m) => show(m, 'error'),
  info:    (m) => show(m, 'info'),
};
