// js/auth.js — Auth page render + logic
import { authApi } from './api.js';
import { saveAuth } from './state.js';
import { toast } from './toast.js';

export function renderAuthPage(onSuccess) {
  document.getElementById('app').innerHTML = `
    <div class="auth-page">
      <div class="auth-blobs">
        <div class="auth-blob auth-blob-1"></div>
        <div class="auth-blob auth-blob-2"></div>
        <div class="auth-blob auth-blob-3"></div>
      </div>

      <div class="auth-wrap">
        <div class="auth-brand">
          <div class="auth-brand-icon">💬</div>
          <h1>NexChat</h1>
          <p>Real-time messaging, reimagined</p>
        </div>

        <div class="auth-card glass" id="auth-card">
          ${loginFormHTML()}
        </div>

        <p class="auth-footer">Built with ❤️ using Spring Boot &amp; Vanilla JS</p>
      </div>
    </div>
  `;

  attachAuthEvents(onSuccess);
}

/* ---- Forms ---- */

function loginFormHTML() {
  return `
    <h2 class="auth-form-title">Welcome back</h2>
    <p class="auth-form-sub">Login to continue chatting</p>

    <div class="form-group">
      <label class="form-label">Username or Email</label>
      <input class="input" id="auth-identity" type="text" placeholder="john_doe or john@example.com" autocomplete="username" />
    </div>
    <div class="form-group">
      <label class="form-label">Password</label>
      <input class="input" id="auth-password" type="password" placeholder="••••••••" autocomplete="current-password" />
    </div>

    <button class="btn btn-primary w-full" id="auth-submit" style="margin-top:4px;">Sign In</button>
    <p class="auth-switch">Don't have an account? <button class="auth-link" id="switch-form">Sign up</button></p>
  `;
}

function registerFormHTML() {
  return `
    <h2 class="auth-form-title">Create account</h2>
    <p class="auth-form-sub">Join NexChat and start messaging</p>

    <div class="form-group">
      <label class="form-label">Display Name</label>
      <input class="input" id="reg-name" type="text" placeholder="John Doe" />
    </div>
    <div class="form-group">
      <label class="form-label">Username</label>
      <input class="input" id="reg-username" type="text" placeholder="john_doe" autocomplete="username" />
    </div>
    <div class="form-group">
      <label class="form-label">Email</label>
      <input class="input" id="reg-email" type="email" placeholder="john@example.com" autocomplete="email" />
    </div>
    <div class="form-group">
      <label class="form-label">Password</label>
      <input class="input" id="reg-password" type="password" placeholder="Min 6 characters" autocomplete="new-password" />
    </div>

    <button class="btn btn-primary w-full" id="auth-submit" style="margin-top:4px;">Create Account</button>
    <p class="auth-switch">Already have an account? <button class="auth-link" id="switch-form">Sign in</button></p>
  `;
}

/* ---- Event wiring ---- */

let isLogin = true;

function attachAuthEvents(onSuccess) {
  // Switch form
  document.getElementById('auth-card').addEventListener('click', async (e) => {
    const target = e.target;

    if (target.id === 'switch-form') {
      isLogin = !isLogin;
      document.getElementById('auth-card').innerHTML = isLogin ? loginFormHTML() : registerFormHTML();
      return;
    }

    if (target.id === 'auth-submit') {
      target.disabled = true;
      target.textContent = 'Please wait…';

      try {
        if (isLogin) {
          await handleLogin(onSuccess);
        } else {
          await handleRegister(onSuccess);
        }
      } catch (err) {
        toast.error(err.message || 'Something went wrong');
        target.disabled = false;
        target.textContent = isLogin ? 'Sign In' : 'Create Account';
      }
    }
  });

  // Enter key submits
  document.getElementById('auth-card').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const btn = document.getElementById('auth-submit');
      if (btn && !btn.disabled) btn.click();
    }
  });
}

async function handleLogin(onSuccess) {
  const usernameOrEmail = document.getElementById('auth-identity')?.value.trim();
  const password        = document.getElementById('auth-password')?.value;

  if (!usernameOrEmail || !password) throw new Error('Please fill in all fields');

  const data = await authApi.login({ usernameOrEmail, password });
  saveAuth(data.token, data.user);
  toast.success(`Welcome back, ${data.user.displayName}! 👋`);
  onSuccess();
}

async function handleRegister(onSuccess) {
  const displayName = document.getElementById('reg-name')?.value.trim();
  const username    = document.getElementById('reg-username')?.value.trim();
  const email       = document.getElementById('reg-email')?.value.trim();
  const password    = document.getElementById('reg-password')?.value;

  if (!username || !email || !password) throw new Error('Please fill in required fields');
  if (password.length < 6) throw new Error('Password must be at least 6 characters');

  const data = await authApi.register({ username, email, password, displayName });
  saveAuth(data.token, data.user);
  toast.success('Account created! Welcome to NexChat 🎉');
  onSuccess();
}
