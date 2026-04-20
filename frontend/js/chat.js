// js/chat.js — Full chat SPA (sidebar + main) in Vanilla JS
import { chatApi, userApi, getSmartReplies } from './api.js';
import { getState, setState, clearAuth, applyTheme } from './state.js';
import { connectWS, subscribeRoom, sendMessage, sendTyping, sendRead, disconnectWS } from './socket.js';
import { toast } from './toast.js';
import { EMOJIS, GEMINI_KEY } from './config.js';

// ── Typing debounce ────────────────────────────────────────
let typingTimer = null;
let emojiOpen   = false;

// ── Bootstrap ─────────────────────────────────────────────
export async function renderChatPage() {
  document.getElementById('app').innerHTML = chatLayoutHTML();
  attachSidebarEvents();

  // Load data
  await Promise.all([loadRooms(), loadUsers()]);

  // Connect WebSocket
  connectWS(
    null,
    null,
    (username, status) => updateUserStatus(username, status)
  );
}

// ══════════════════════════════════════════════════════════
// HTML Templates
// ══════════════════════════════════════════════════════════

function chatLayoutHTML() {
  const { user, theme } = getState();
  return `
<div class="chat-layout">
  <!-- Sidebar -->
  <aside class="sidebar" id="sidebar">
    <!-- Header -->
    <div class="sb-header">
      <div class="sb-logo">
        <div class="sb-logo-icon">💬</div>
        <h2>NexChat</h2>
      </div>
      <div class="sb-header-actions">
        <button class="btn-icon" id="btn-theme" title="Toggle theme">${theme==='dark'?'☀️':'🌙'}</button>
        <button class="btn-icon" id="btn-new-group" title="New group chat">➕</button>
      </div>
    </div>

    <!-- Tabs -->
    <div class="sb-tabs">
      <button class="sb-tab active" data-tab="chats" id="tab-chats">💬 Chats</button>
      <button class="sb-tab" data-tab="users" id="tab-users">👥 Users</button>
    </div>

    <!-- Search -->
    <div class="sb-search">
      <span class="sb-search-icon">🔍</span>
      <input class="input" id="sb-search" placeholder="Search…" />
    </div>

    <!-- List -->
    <div class="sb-list" id="sb-list">
      <div class="loader-wrap"><div class="loader"></div></div>
    </div>

    <!-- Footer -->
    <div class="sb-footer">
      <img src="${user?.avatarUrl || avatarUrl(user?.username)}" alt="${user?.displayName}" style="width:38px;height:38px;border-radius:50%;object-fit:cover;" />
      <div class="sf-user">
        <div class="sf-name">${user?.displayName || user?.username}</div>
        <div class="sf-status">Online</div>
      </div>
      <button class="btn-icon" id="btn-logout" title="Logout" style="font-size:1.1rem;">🚪</button>
    </div>
  </aside>

  <!-- Main -->
  <main class="chat-main" id="chat-main">
    <div class="empty-state">
      <div class="empty-icon">💬</div>
      <h3>Select a conversation</h3>
      <p>Choose a chat or tap a user to start messaging</p>
    </div>
  </main>
</div>

<!-- Create Group Modal (hidden) -->
<div class="modal-overlay hidden" id="group-modal">
  <div class="modal" onclick="event.stopPropagation()">
    <h3 class="modal-title">🏠 Create Group Chat</h3>
    <div class="form-group">
      <label class="form-label">Group Name *</label>
      <input class="input" id="gm-name" placeholder="e.g. Team Alpha" />
    </div>
    <div class="form-group">
      <label class="form-label">Description</label>
      <input class="input" id="gm-desc" placeholder="Optional description" />
    </div>
    <div class="form-group">
      <label class="form-label">Add Members</label>
      <div id="gm-members" style="max-height:160px;overflow-y:auto;display:flex;flex-direction:column;gap:4px;"></div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-ghost flex-1" id="gm-cancel">Cancel</button>
      <button class="btn btn-primary flex-1" id="gm-create">Create Group</button>
    </div>
  </div>
</div>
`;
}

function avatarUrl(seed) {
  return `https://api.dicebear.com/7.x/avataaars/svg?seed=${seed||'user'}`;
}

// ══════════════════════════════════════════════════════════
// Sidebar
// ══════════════════════════════════════════════════════════

let currentTab = 'chats';
let searchQuery = '';

function attachSidebarEvents() {
  // Tabs
  document.getElementById('tab-chats').addEventListener('click', () => switchTab('chats'));
  document.getElementById('tab-users').addEventListener('click', () => switchTab('users'));

  // Search
  document.getElementById('sb-search').addEventListener('input', (e) => {
    searchQuery = e.target.value.toLowerCase();
    renderList();
  });

  // Theme toggle
  document.getElementById('btn-theme').addEventListener('click', () => {
    const { theme } = getState();
    const next = theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    document.getElementById('btn-theme').textContent = next === 'dark' ? '☀️' : '🌙';
  });

  // Logout
  document.getElementById('btn-logout').addEventListener('click', () => {
    disconnectWS();
    clearAuth();
    location.reload();
  });

  // New group button
  document.getElementById('btn-new-group').addEventListener('click', openGroupModal);

  // Group modal events
  document.getElementById('group-modal').addEventListener('click', (e) => {
    if (e.target.id === 'group-modal') closeGroupModal();
  });
  document.getElementById('gm-cancel').addEventListener('click', closeGroupModal);
  document.getElementById('gm-create').addEventListener('click', createGroup);

  // Mobile sidebar overlay close
  document.addEventListener('click', (e) => {
    if (window.innerWidth <= 768) {
      const sb = document.getElementById('sidebar');
      if (sb && !sb.contains(e.target) && !e.target.closest('#btn-mob-menu')) {
        sb.classList.remove('open');
      }
    }
  });
}

function switchTab(tab) {
  currentTab = tab;
  searchQuery = '';
  document.getElementById('sb-search').value = '';
  document.getElementById('tab-chats').classList.toggle('active', tab==='chats');
  document.getElementById('tab-users').classList.toggle('active', tab==='users');
  renderList();
}

function renderList() {
  const { rooms, users } = getState();
  const list = document.getElementById('sb-list');
  if (!list) return;

  if (currentTab === 'chats') {
    const filtered = rooms.filter(r => r.name?.toLowerCase().includes(searchQuery));
    list.innerHTML = filtered.length
      ? `<div class="sb-section">Recent</div>` + filtered.map(roomItemHTML).join('')
      : `<div style="padding:24px 16px;text-align:center;color:var(--text-3);font-size:.84rem;">No conversations yet.<br>Click a user to start chatting!</div>`;
  } else {
    const { user: me } = getState();
    const filtered = users.filter(u =>
      u.id !== me?.id &&
      ((u.displayName || u.username).toLowerCase().includes(searchQuery))
    );
    const online  = filtered.filter(u => u.status === 'ONLINE');
    const offline = filtered.filter(u => u.status !== 'ONLINE');
    list.innerHTML =
      (online.length  ? `<div class="sb-section">🟢 Online — ${online.length}</div>` + online.map(userItemHTML).join('') : '') +
      (offline.length ? `<div class="sb-section">⚫ Offline</div>` + offline.map(userItemHTML).join('') : '') +
      (!filtered.length ? `<div style="padding:20px;text-align:center;color:var(--text-3);font-size:.84rem;">No users found</div>` : '');
  }

  attachListEvents();
}

function roomItemHTML(room) {
  const { activeRoom } = getState();
  const last = room.lastMessage;
  const lastText = last
    ? (last.type==='TEXT' ? last.content : last.type==='IMAGE' ? '📷 Image' : '📎 File')
    : 'No messages yet';
  const lastTime = last ? fmtTime(last.createdAt) : '';
  const isGroup = room.type === 'GROUP';
  const img = room.avatarUrl || `https://api.dicebear.com/7.x/shapes/svg?seed=${room.id}`;

  return `
<div class="sb-item${activeRoom?.id===room.id?' active':''}" data-room-id="${room.id}">
  <div class="sb-avatar">
    <img src="${img}" alt="${room.name}" onerror="this.src='${img}'" />
    ${isGroup?`<div style="position:absolute;bottom:-2px;right:-2px;width:16px;height:16px;background:var(--accent);border-radius:50%;font-size:.55rem;display:flex;align-items:center;justify-content:center;color:#fff;border:2px solid var(--bg-secondary)">G</div>`:''}
  </div>
  <div class="sb-info">
    <div class="sb-name">${esc(room.name)}</div>
    <div class="sb-sub">${esc(lastText)}</div>
  </div>
  ${lastTime?`<div class="sb-meta"><span class="sb-time">${lastTime}</span></div>`:''}
</div>`;
}

function userItemHTML(u) {
  const online = u.status === 'ONLINE';
  return `
<div class="sb-item" data-user-id="${u.id}">
  <div class="sb-avatar">
    <img src="${u.avatarUrl||avatarUrl(u.username)}" alt="${u.displayName||u.username}" />
    <div class="dot ${online?'dot-online':'dot-offline'}"></div>
  </div>
  <div class="sb-info">
    <div class="sb-name">${esc(u.displayName||u.username)}</div>
    <div class="sb-sub">@${esc(u.username)}</div>
  </div>
  <span style="font-size:.7rem;color:${online?'var(--success)':'var(--text-3)'};">${online?'Online':'Offline'}</span>
</div>`;
}

function attachListEvents() {
  document.querySelectorAll('[data-room-id]').forEach(el => {
    el.addEventListener('click', () => {
      const id = Number(el.dataset.roomId);
      const { rooms } = getState();
      const room = rooms.find(r => r.id === id);
      if (room) selectRoom(room);
    });
  });

  document.querySelectorAll('[data-user-id]').forEach(el => {
    el.addEventListener('click', async () => {
      const id = Number(el.dataset.userId);
      await openPrivateChat(id);
    });
  });
}

// ══════════════════════════════════════════════════════════
// Data loaders
// ══════════════════════════════════════════════════════════

async function loadRooms() {
  try {
    const rooms = await chatApi.getRooms();
    setState({ rooms });
    renderList();
  } catch (e) { toast.error('Failed to load chats'); }
}

async function loadUsers() {
  try {
    const users = await userApi.getAll();
    setState({ users });
    if (currentTab === 'users') renderList();
  } catch {}
}

async function openPrivateChat(targetId) {
  try {
    const room = await chatApi.openPrivate(targetId);
    const { rooms } = getState();
    if (!rooms.find(r => r.id === room.id)) {
      setState({ rooms: [room, ...rooms] });
    }
    switchTab('chats');
    selectRoom(room);
  } catch (e) { toast.error('Could not open chat'); }
}

// ══════════════════════════════════════════════════════════
// Room selection + chat window
// ══════════════════════════════════════════════════════════

async function selectRoom(room) {
  setState({ activeRoom: room, messages: [] });
  renderList(); // Highlight active
  renderChatWindow(room, []);

  // Load messages
  try {
    const msgs = await chatApi.getMessages(room.id);
    setState({ messages: msgs });
    renderMessages(msgs);
    scrollToBottom();
  } catch { toast.error('Failed to load messages'); }

  // Subscribe WebSocket
  subscribeRoom(
    room.id,
    (msg) => onNewMessage(msg),
    (ev)  => onTyping(ev),
    ()    => {}
  );

  // Close mobile sidebar
  document.getElementById('sidebar')?.classList.remove('open');

  // Load smart replies after delay
  loadSmartReplies();
}

function renderChatWindow(room, _msgs) {
  const { user: me } = getState();
  const other = room.type === 'PRIVATE'
    ? room.members?.find(m => m.username !== me?.username)
    : null;

  const title = other?.displayName || room.name;
  const img   = other?.avatarUrl || `https://api.dicebear.com/7.x/${room.type==='GROUP'?'shapes':'avataaars'}/svg?seed=${room.id}`;
  const status = room.type === 'GROUP'
    ? `${room.members?.length||0} members`
    : other?.status === 'ONLINE' ? '● Online' : '○ Offline';
  const statusCls = other?.status === 'ONLINE' ? 'online' : '';

  document.getElementById('chat-main').innerHTML = `
    <!-- Header -->
    <div class="chat-header">
      <div class="ch-info">
        <button class="btn-icon mob-menu" id="btn-mob-menu">☰</button>
        <img src="${img}" alt="${esc(title)}" onerror="this.src='${img}'" />
        <div>
          <div class="ch-name">${esc(title)}</div>
          <div class="ch-status ${statusCls}" id="ch-status">${status}</div>
        </div>
      </div>
      <div class="ch-actions">
        <button class="btn-icon" title="Search">🔍</button>
        <button class="btn-icon" title="Call">📹</button>
      </div>
    </div>

    <!-- Messages -->
    <div class="chat-messages" id="msg-area">
      <div class="loader-wrap"><div class="loader"></div></div>
    </div>

    <!-- Typing bar -->
    <div class="typing-bar" id="typing-bar"></div>

    <!-- Input -->
    <div class="msg-input-area" id="input-area">
      <!-- Smart replies -->
      <div class="smart-replies" id="smart-replies"></div>

      <!-- Input row -->
      <div class="input-row">
        <textarea class="msg-textarea" id="msg-input" rows="1" placeholder="Type a message… (Enter to send)"></textarea>
        <div class="input-actions">
          <!-- Emoji -->
          <button class="btn-icon" id="btn-emoji" title="Emoji">😊</button>
          <!-- File attach -->
          <label class="btn-icon" title="Attach file" style="cursor:pointer;">
            📎 <input type="file" id="file-input" style="display:none;" />
          </label>
          <!-- Send -->
          <button class="send-btn" id="btn-send" disabled>➤</button>
        </div>
      </div>

      <!-- Emoji panel -->
      <div class="emoji-panel hidden" id="emoji-panel">
        <div class="emoji-grid" id="emoji-grid"></div>
      </div>
    </div>
  `;

  attachChatEvents(room.id);
  buildEmojiGrid();
}

function renderMessages(msgs) {
  const area = document.getElementById('msg-area');
  if (!area) return;
  const { user: me } = getState();

  if (!msgs.length) {
    area.innerHTML = `
      <div class="empty-state" style="flex:1;">
        <div class="empty-icon">👋</div>
        <h3>Start the conversation</h3>
        <p>Send the first message!</p>
      </div>`;
    return;
  }

  let html = '';
  let lastDate = null;

  msgs.forEach(msg => {
    const msgDate = msg.createdAt ? new Date(msg.createdAt) : null;
    if (msgDate) {
      const ds = msgDate.toDateString();
      if (ds !== lastDate) {
        lastDate = ds;
        html += `<div class="date-sep"><span>${fmtDateSep(msgDate)}</span></div>`;
      }
    }
    html += msgHTML(msg, me);
  });

  area.innerHTML = html;
}

function msgHTML(msg, me) {
  const isMine = msg.sender?.username === me?.username;
  const { activeRoom } = getState();
  const isGroup = activeRoom?.type === 'GROUP';
  const time = msg.createdAt ? fmt(new Date(msg.createdAt), 'HH:mm') : '';
  const isRead = msg.readByIds?.length > 1;

  let content = '';
  if (msg.type === 'TEXT') {
    content = `<span>${esc(msg.content)}</span>`;
  } else if (msg.type === 'IMAGE' && msg.fileUrl) {
    content = `<img class="msg-image" src="${msg.fileUrl}" alt="image" onclick="window.open('${msg.fileUrl}','_blank')" />`;
  } else if (msg.type === 'FILE' && msg.fileUrl) {
    content = `<div class="msg-file"><span style="font-size:1.2rem;">📎</span><div><div class="msg-file-name">${esc(msg.fileName||'File')}</div><a href="${msg.fileUrl}" download>Download</a></div></div>`;
  } else if (msg.type === 'SYSTEM') {
    return `<div style="text-align:center;color:var(--text-3);font-size:.8rem;padding:4px 0;"><em>${esc(msg.content)}</em></div>`;
  }

  const meta = `
    <div class="msg-meta">
      <span class="msg-time">${time}</span>
      ${isMine ? `<span class="read-tick">${isRead?'✓✓':'✓'}</span>` : ''}
    </div>`;

  const avatar = (!isMine && isGroup)
    ? `<div class="msg-avatar"><img src="${msg.sender?.avatarUrl||avatarUrl(msg.sender?.username)}" alt="${msg.sender?.displayName||''}" /></div>`
    : '';
  const senderName = (!isMine && isGroup)
    ? `<div class="msg-sender">${esc(msg.sender?.displayName || msg.sender?.username || '')}</div>`
    : '';

  return `
<div class="msg-row ${isMine?'sent':'received'}">
  ${avatar}
  <div class="msg-col">
    ${senderName}
    <div class="bubble ${isMine?'sent':'recv'}">${content}${meta}</div>
  </div>
</div>`;
}

// ══════════════════════════════════════════════════════════
// Input events
// ══════════════════════════════════════════════════════════

function attachChatEvents(roomId) {
  const input   = document.getElementById('msg-input');
  const sendBtn = document.getElementById('btn-send');
  const fileInp = document.getElementById('file-input');

  // Send button enabled when text present
  input.addEventListener('input', () => {
    autoResize(input);
    sendBtn.disabled = !input.value.trim();
    // Typing indicator
    sendTyping(roomId, true);
    clearTimeout(typingTimer);
    typingTimer = setTimeout(() => sendTyping(roomId, false), 2000);
  });

  // Enter to send (Shift+Enter = newline)
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); doSend(roomId); }
  });

  sendBtn.addEventListener('click', () => doSend(roomId));

  // Emoji
  document.getElementById('btn-emoji').addEventListener('click', (e) => {
    e.stopPropagation();
    const panel = document.getElementById('emoji-panel');
    emojiOpen = !emojiOpen;
    panel.classList.toggle('hidden', !emojiOpen);
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('#emoji-panel') && !e.target.closest('#btn-emoji')) {
      emojiOpen = false;
      document.getElementById('emoji-panel')?.classList.add('hidden');
    }
  });

  // File upload
  fileInp.addEventListener('change', async () => {
    if (!fileInp.files.length) return;
    const file = fileInp.files[0];
    try {
      toast.info('Uploading…');
      const res = await chatApi.uploadFile(file);
      const isImage = file.type.startsWith('image/');
      sendMessage(roomId, file.name, isImage ? 'IMAGE' : 'FILE', res.fileUrl, res.fileName);
      toast.success('File shared!');
    } catch { toast.error('Upload failed'); }
    fileInp.value = '';
  });

  // Mobile sidebar
  document.getElementById('btn-mob-menu')?.addEventListener('click', () => {
    document.getElementById('sidebar')?.classList.toggle('open');
  });

  // Drag & drop on input area
  const inputArea = document.getElementById('input-area');
  inputArea.addEventListener('dragover', (e) => { e.preventDefault(); inputArea.style.border='2px dashed var(--accent)'; });
  inputArea.addEventListener('dragleave', () => { inputArea.style.border=''; });
  inputArea.addEventListener('drop', async (e) => {
    e.preventDefault(); inputArea.style.border='';
    const file = e.dataTransfer.files[0];
    if (!file) return;
    try {
      toast.info('Uploading…');
      const res = await chatApi.uploadFile(file);
      const isImage = file.type.startsWith('image/');
      sendMessage(roomId, file.name, isImage ? 'IMAGE' : 'FILE', res.fileUrl, res.fileName);
      toast.success('File shared!');
    } catch { toast.error('Upload failed'); }
  });
}

function doSend(roomId) {
  const input = document.getElementById('msg-input');
  const text  = input?.value.trim();
  if (!text) return;
  sendMessage(roomId, text, 'TEXT');
  input.value = '';
  autoResize(input);
  document.getElementById('btn-send').disabled = true;
  sendTyping(roomId, false);
  document.getElementById('smart-replies').innerHTML = '';
  loadSmartReplies();
}

function buildEmojiGrid() {
  const grid = document.getElementById('emoji-grid');
  if (!grid) return;
  grid.innerHTML = EMOJIS.map(e =>
    `<button class="emoji-btn" data-emoji="${e}">${e}</button>`
  ).join('');
  grid.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-emoji]');
    if (!btn) return;
    const input = document.getElementById('msg-input');
    if (input) {
      input.value += btn.dataset.emoji;
      input.focus();
      autoResize(input);
      document.getElementById('btn-send').disabled = !input.value.trim();
    }
  });
}

// ══════════════════════════════════════════════════════════
// WebSocket callbacks
// ══════════════════════════════════════════════════════════

function onNewMessage(msg) {
  const { messages, activeRoom } = getState();
  if (messages.find(m => m.id === msg.id)) return;

  const newMsgs = [...messages, msg];
  setState({ messages: newMsgs });

  // Append single message
  const area = document.getElementById('msg-area');
  const { user: me } = getState();
  if (area) {
    const emptyState = area.querySelector('.empty-state');
    if (emptyState) area.innerHTML = '';
    area.insertAdjacentHTML('beforeend', msgHTML(msg, me));
    scrollToBottom();
  }

  // Update room last message
  const { rooms } = getState();
  setState({ rooms: rooms.map(r => r.id===msg.roomId ? {...r, lastMessage:msg} : r) });
  renderList();

  // Mark as read if this room is active
  if (activeRoom?.id === msg.roomId && msg.sender?.username !== me?.username) {
    sendRead(msg.roomId, msg.id);
  }
}

function onTyping(ev) {
  const { user: me, activeRoom } = getState();
  if (ev.username === me?.username) return;
  if (ev.roomId !== activeRoom?.id) return;

  const bar = document.getElementById('typing-bar');
  if (!bar) return;

  if (ev.typing) {
    bar.innerHTML = `
      <div class="typing-indicator">
        <div class="typing-dots">
          <div class="typing-dot"></div>
          <div class="typing-dot"></div>
          <div class="typing-dot"></div>
        </div>
        <span>${esc(ev.username)} is typing…</span>
      </div>`;
  } else {
    bar.innerHTML = '';
  }
}

function updateUserStatus(username, status) {
  const { users } = getState();
  setState({ users: users.map(u => u.username===username ? {...u, status} : u) });
  if (currentTab === 'users') renderList();
}

// ══════════════════════════════════════════════════════════
// Group Modal
// ══════════════════════════════════════════════════════════

function openGroupModal() {
  const { users, user: me } = getState();
  const others = users.filter(u => u.id !== me?.id);
  document.getElementById('gm-members').innerHTML = others.map(u => `
    <label class="member-check">
      <input type="checkbox" value="${u.id}" />
      <img src="${u.avatarUrl||avatarUrl(u.username)}" alt="${u.displayName||u.username}" />
      <span>${esc(u.displayName||u.username)}</span>
    </label>`).join('');
  document.getElementById('group-modal').classList.remove('hidden');
}

function closeGroupModal() {
  document.getElementById('group-modal').classList.add('hidden');
  document.getElementById('gm-name').value = '';
  document.getElementById('gm-desc').value = '';
}

async function createGroup() {
  const name = document.getElementById('gm-name').value.trim();
  if (!name) { toast.error('Group name is required'); return; }

  const checked = [...document.querySelectorAll('#gm-members input:checked')].map(i => Number(i.value));
  const description = document.getElementById('gm-desc').value.trim();

  try {
    const room = await chatApi.createGroup({ name, description, memberIds: checked });
    const { rooms } = getState();
    setState({ rooms: [room, ...rooms] });
    closeGroupModal();
    toast.success(`Group "${name}" created!`);
    switchTab('chats');
    selectRoom(room);
  } catch (e) { toast.error(e.message || 'Failed to create group'); }
}

// ══════════════════════════════════════════════════════════
// Smart Replies
// ══════════════════════════════════════════════════════════

let srTimer = null;

function loadSmartReplies() {
  clearTimeout(srTimer);
  srTimer = setTimeout(async () => {
    const { messages } = getState();
    if (!messages.length) return;
    const replies = await getSmartReplies(messages, GEMINI_KEY);
    const el = document.getElementById('smart-replies');
    if (!el) return;
    el.innerHTML = replies.map(r =>
      `<button class="sr-chip" data-reply="${esc(r)}">${esc(r)}</button>`
    ).join('');
    el.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-reply]');
      if (!btn) return;
      const { activeRoom } = getState();
      if (activeRoom) {
        sendMessage(activeRoom.id, btn.dataset.reply, 'TEXT');
        el.innerHTML = '';
        loadSmartReplies();
      }
    });
  }, 1200);
}

// ══════════════════════════════════════════════════════════
// Helpers
// ══════════════════════════════════════════════════════════

function scrollToBottom() {
  const area = document.getElementById('msg-area');
  if (area) area.scrollTop = area.scrollHeight;
}

function autoResize(el) {
  el.style.height = 'auto';
  el.style.height = Math.min(el.scrollHeight, 120) + 'px';
}

function esc(str) {
  if (!str) return '';
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function fmtTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return fmt(d,'HH:mm');
  const yesterday = new Date(); yesterday.setDate(yesterday.getDate()-1);
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return fmt(d,'dd/MM');
}

function fmtDateSep(d) {
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return 'Today';
  const yesterday = new Date(); yesterday.setDate(yesterday.getDate()-1);
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString('en-US', { month:'long', day:'numeric', year:'numeric' });
}

function fmt(d, pattern) {
  const pad = (n) => String(n).padStart(2,'0');
  return pattern
    .replace('HH', pad(d.getHours()))
    .replace('mm', pad(d.getMinutes()))
    .replace('dd', pad(d.getDate()))
    .replace('MM', pad(d.getMonth()+1))
    .replace('yyyy', d.getFullYear());
}
