// js/app.js — Application router / entry point
import { getState, applyTheme } from './state.js';
import { renderAuthPage } from './auth.js';
import { renderChatPage } from './chat.js';

// Apply saved theme immediately
const savedTheme = localStorage.getItem('theme') || 'dark';
applyTheme(savedTheme);

// Router: decide which page to show
function route() {
  const { token } = getState();
  if (token) {
    renderChatPage();
  } else {
    renderAuthPage(() => route()); // on login success re-route
  }
}

// Boot
route();
