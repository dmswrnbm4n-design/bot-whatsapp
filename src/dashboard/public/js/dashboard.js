// Dashboard JavaScript - Real-time monitoring for WhatsApp Bot

const socket = io();
let messageCount = 0;

// DOM Elements
const statusBadge = document.getElementById('statusBadge');
const statusDot = document.getElementById('statusDot');
const statusText = document.getElementById('statusText');
const qrSection = document.getElementById('qrSection');
const qrImage = document.getElementById('qrImage');
const statMessages = document.getElementById('statMessages');
const statUsers = document.getElementById('statUsers');
const statReminders = document.getElementById('statReminders');
const statUptime = document.getElementById('statUptime');
const messagesList = document.getElementById('messagesList');
const usersList = document.getElementById('usersList');
const logsContainer = document.getElementById('logsContainer');
const msgLimit = document.getElementById('msgLimit');
const refreshBtn = document.getElementById('refreshBtn');
const clearLogs = document.getElementById('clearLogs');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  loadStats();
  loadMessages();
  loadUsers();
  startUptimeCounter();
});

// Socket event handlers
socket.on('botStatus', (state) => {
  updateStatusUI(state);
});

socket.on('newMessage', (message) => {
  prependMessage(message);
  addLog(`📨 Nouveau message de ${message.sender_name || message.sender_id}: ${message.content?.slice(0, 50)}...`);
});

// Status UI
function updateStatusUI(state) {
  const { status, qrCodeUrl } = state;

  statusBadge.className = 'px-3 py-1 rounded-full text-sm font-medium';
  statusDot.className = 'w-2 h-2 rounded-full';

  switch (status) {
    case 'connected':
      statusBadge.classList.add('bg-green-500/20', 'text-green-400');
      statusDot.classList.add('bg-green-400');
      statusText.textContent = 'Connecté';
      qrSection.classList.add('hidden');
      break;
    case 'qr':
      statusBadge.classList.add('bg-yellow-500/20', 'text-yellow-400');
      statusDot.classList.add('bg-yellow-400');
      statusText.textContent = 'QR Code requis';
      if (qrCodeUrl) {
        qrImage.src = qrCodeUrl;
        qrSection.classList.remove('hidden');
      }
      break;
    default:
      statusBadge.classList.add('bg-slate-700', 'text-slate-400');
      statusDot.classList.add('bg-slate-500');
      statusText.textContent = 'Déconnecté';
      qrSection.classList.add('hidden');
  }
}

// Stats
async function loadStats() {
  try {
    const res = await fetch('/api/stats');
    const data = await res.json();

    statMessages.textContent = data.totalMessages.toLocaleString();
    statUsers.textContent = data.totalUsers.toLocaleString();
    statReminders.textContent = data.activeReminders.toLocaleString();

    const h = Math.floor(data.uptime / 3600).toString().padStart(2, '0');
    const m = Math.floor((data.uptime % 3600) / 60).toString().padStart(2, '0');
    const s = (data.uptime % 60).toString().padStart(2, '0');
    statUptime.textContent = `${h}:${m}:${s}`;
  } catch (err) {
    console.error('Failed to load stats:', err);
  }
}

// Messages
async function loadMessages() {
  try {
    const limit = msgLimit.value;
    const res = await fetch(`/api/messages?limit=${limit}`);
    const messages = await res.json();

    if (messages.length === 0) {
      messagesList.innerHTML = `
        <div class="text-center text-slate-500 py-12">
          <svg class="w-12 h-12 mx-auto mb-3 text-slate-700" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"/></svg>
          <p>Aucun message pour l'instant</p>
        </div>
      `;
      return;
    }

    messagesList.innerHTML = messages.map(formatMessage).join('');
  } catch (err) {
    console.error('Failed to load messages:', err);
  }
}

function prependMessage(message) {
  const emptyState = messagesList.querySelector('.text-center');
  if (emptyState) emptyState.remove();

  const div = document.createElement('div');
  div.innerHTML = formatMessage(message);
  messagesList.insertBefore(div.firstElementChild, messagesList.firstChild);

  while (messagesList.children.length > 100) {
    messagesList.lastChild.remove();
  }
}

function formatMessage(m) {
  const time = new Date(m.timestamp).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const direction = m.direction === 'INBOUND' ? '📥' : '📤';
  const dirClass = m.direction === 'INBOUND' ? 'text-green-400' : 'text-blue-400';
  const mediaBadge = m.media_type && m.media_type !== 'conversation'
    ? `<span class="px-2 py-0.5 bg-slate-700 rounded text-xs text-slate-300">${m.media_type}</span>`
    : '';

  return `
    <div class="bg-slate-900/50 border border-slate-700 rounded-lg p-3 hover:border-slate-600 transition-colors">
      <div class="flex items-center gap-3 mb-2">
        <span class="${dirClass} font-mono text-sm">${direction}</span>
        <span class="font-medium text-white">${escapeHtml(m.sender_name || m.sender_id?.split('@')[0] || 'Inconnu')}</span>
        <span class="px-2 py-0.5 bg-slate-800 rounded text-xs text-slate-400 font-mono">${time}</span>
        ${mediaBadge}
      </div>
      <div class="text-slate-300 text-sm whitespace-pre-wrap break-words">${escapeHtml(m.content || '[Média]')}</div>
      <div class="text-xs text-slate-500 mt-1 font-mono">${m.chat_id}</div>
    </div>
  `;
}

// Users
async function loadUsers() {
  try {
    const res = await fetch('/api/users');
    const users = await res.json();

    if (users.length === 0) {
      usersList.innerHTML = `
        <div class="text-center text-slate-500 py-12">
          <svg class="w-12 h-12 mx-auto mb-3 text-slate-700" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"/></svg>
          <p>Aucun utilisateur</p>
        </div>
      `;
      return;
    }

    usersList.innerHTML = users.map(u => `
      <div class="bg-slate-900/50 border border-slate-700 rounded-lg p-3 flex items-center justify-between">
        <div class="flex items-center gap-3">
          <div class="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-white font-medium text-sm">
            ${(u.name || u.phone || '?')[0].toUpperCase()}
          </div>
          <div>
            <p class="text-white font-medium text-sm">${escapeHtml(u.name || 'Sans nom')}</p>
            <p class="text-slate-400 text-xs font-mono">${escapeHtml(u.phone || u.id)}</p>
          </div>
        </div>
        <div class="flex items-center gap-2">
          ${u.is_admin ? '<span class="px-2 py-0.5 bg-purple-500/20 text-purple-400 rounded text-xs">Admin</span>' : ''}
          ${u.is_banned ? '<span class="px-2 py-0.5 bg-red-500/20 text-red-400 rounded text-xs">Banni</span>' : ''}
          ${u.is_muted ? '<span class="px-2 py-0.5 bg-yellow-500/20 text-yellow-400 rounded text-xs">Muet</span>' : ''}
        </div>
      </div>
    `).join('');
  } catch (err) {
    console.error('Failed to load users:', err);
  }
}

// Logs
function addLog(message) {
  const emptyState = logsContainer.querySelector('.text-slate-500');
  if (emptyState) emptyState.remove();

  const time = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const div = document.createElement('div');
  div.className = 'border-l-2 border-slate-600 pl-2';
  div.innerHTML = `<span class="text-slate-500 font-mono">[${time}]</span> <span class="text-slate-300">${escapeHtml(message)}</span>`;
  logsContainer.insertBefore(div, logsContainer.firstChild);

  while (logsContainer.children.length > 200) {
    logsContainer.lastChild.remove();
  }
}

// Uptime counter
function startUptimeCounter() {
  setInterval(() => {
    const text = statUptime.textContent;
    const [h, m, s] = text.split(':').map(Number);
    let total = h * 3600 + m * 60 + s + 1;
    const nh = Math.floor(total / 3600).toString().padStart(2, '0');
    const nm = Math.floor((total % 3600) / 60).toString().padStart(2, '0');
    const ns = (total % 60).toString().padStart(2, '0');
    statUptime.textContent = `${nh}:${nm}:${ns}`;
  }, 1000);
}

// Event listeners
msgLimit.addEventListener('change', loadMessages);
refreshBtn.addEventListener('click', () => {
  loadStats();
  loadMessages();
  loadUsers();
  addLog('🔄 Actualisation manuelle');
});
clearLogs.addEventListener('click', () => {
  logsContainer.innerHTML = '<div class="text-slate-500">Logs effacés...</div>';
});

// Utility
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

socket.emit('requestStatus');