// KaFi TV — core state & helpers
const $ = id => document.getElementById(id);
const video = $('video');

const state = {
  channels: [],
  category: 'All',
  query: '',
  selected: null,
  hls: null,
  view: 'home',
  favorites: readStore('kafi-tv-favorites', []),
  recent: readStore('kafi-tv-recent', []),
  volume: clamp(Number(readStore('kafi-tv-volume', 80)), 0, 100),
  brightness: clamp(Number(readStore('kafi-tv-brightness', 100)), 50, 150),
  aspect: 'contain',
  lastHlsErrorAt: 0,
  playRequest: 0,
  autoRetryTimer: null,
  autoRetryCount: 0,
  playlistTimer: null,
  lastPlaylistAt: 0
};

function readStore(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : JSON.parse(value);
  } catch {
    return fallback;
  }
}

function writeStore(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch { /* quota / private mode */ }
}

function clamp(value, min, max) {
  return Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : min;
}

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));
}

function initials(name) {
  return String(name || 'TV')
    .split(/\s+/)
    .slice(0, 2)
    .map(x => x[0] || '')
    .join('')
    .toUpperCase() || 'TV';
}

function safeId(id) {
  return String(id || '').replace(/[^\w\-.:]/g, '').slice(0, 80);
}
