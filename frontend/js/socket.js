// js/socket.js — STOMP/SockJS WebSocket manager using CDN globals
import { WS_URL } from './config.js';
import { getState, setState } from './state.js';

let client = null;
let subscriptions = {};

export function connectWS(onMessage, onTyping, onStatus) {
  const { token } = getState();
  if (!token) return;

  // StompJs is loaded from CDN as global `StompJs`
  client = new StompJs.Client({
    webSocketFactory: () => new SockJS(WS_URL),
    connectHeaders: { Authorization: `Bearer ${token}` },
    reconnectDelay: 4000,
    onConnect: () => {
      console.log('[WS] Connected');
      // Subscribe to global user status
      client.subscribe('/topic/users/status', (frame) => {
        const ev = JSON.parse(frame.body);
        onStatus && onStatus(ev.username, ev.status);
      });
    },
    onDisconnect: () => console.log('[WS] Disconnected'),
    onStompError: (f) => console.error('[WS] STOMP error:', f),
  });

  client.activate();
}

export function disconnectWS() {
  if (client) { client.deactivate(); client = null; }
}

export function subscribeRoom(roomId, onMessage, onTyping, onRead) {
  if (!client || !client.connected) return;

  // Unsubscribe from old room subs
  Object.values(subscriptions).forEach(s => { try { s.unsubscribe(); } catch {} });
  subscriptions = {};

  subscriptions.msg = client.subscribe(`/topic/room/${roomId}`, (f) => {
    onMessage && onMessage(JSON.parse(f.body));
  });
  subscriptions.typing = client.subscribe(`/topic/room/${roomId}/typing`, (f) => {
    onTyping && onTyping(JSON.parse(f.body));
  });
  subscriptions.read = client.subscribe(`/topic/room/${roomId}/read`, (f) => {
    onRead && onRead(JSON.parse(f.body));
  });
}

export function sendMessage(roomId, content, type = 'TEXT', fileUrl = null, fileName = null) {
  if (!client || !client.connected) return;
  client.publish({
    destination: '/app/chat.send',
    body: JSON.stringify({ roomId, content, type, fileUrl, fileName }),
  });
}

export function sendTyping(roomId, typing) {
  if (!client || !client.connected) return;
  client.publish({
    destination: '/app/chat.typing',
    body: JSON.stringify({ roomId, typing }),
  });
}

export function sendRead(roomId, messageId) {
  if (!client || !client.connected) return;
  client.publish({
    destination: '/app/chat.read',
    body: JSON.stringify({ roomId, messageId }),
  });
}

export function isConnected() {
  return client && client.connected;
}
