// KaFi TV — remote M3U playlist loader & channel grid
const PLAYLIST_URL = 'https://coffe.kafi-tv.xyz.ci/playlists.m3u';
const PLAYLIST_REFRESH_MS = 4 * 60 * 1000; // tokens ~5 min — refresh early

function parseAttributes(line) {
  const attrs = {};
  const re = /([\w-]+)="([^"]*)"/g;
  let match;
  while ((match = re.exec(line))) attrs[match[1].toLowerCase()] = match[2];
  return attrs;
}

function parseM3U(source, sourceUrl = PLAYLIST_URL) {
  const lines = source.replace(/^\uFEFF/, '').split(/\r?\n/);
  const list = [];
  let pending = null;
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith('#EXTINF:')) {
      const comma = line.indexOf(',');
      const meta = comma >= 0 ? line.slice(0, comma) : line;
      const display = comma >= 0 ? line.slice(comma + 1).trim() : '';
      const a = parseAttributes(meta);
      const rawId = a['tvg-id'] || a['tvg-chno'] || 'channel-' + list.length;
      pending = {
        id: safeId(rawId) || ('channel-' + list.length),
        name: a['tvg-name'] || display || 'Unknown channel',
        category: a['group-title'] || 'Uncategorised',
        logo: a['tvg-logo'] || '',
        number: a['tvg-chno'] || '',
        country: a['tvg-country'] || '',
        language: a['tvg-language'] || '',
        stream: ''
      };
      continue;
    }
    if (line.startsWith('#')) continue;
    if (pending) {
      try {
        const url = new URL(line, sourceUrl);
        if (url.protocol === 'http:' || url.protocol === 'https:') {
          pending.stream = url.href;
          list.push(pending);
        }
      } catch { /* invalid URL */ }
      pending = null;
    }
  }
  return list;
}

async function loadPlaylist(silent = false) {
  if (!silent) {
    $('count').textContent = 'Loading…';
    $('grid').innerHTML = '<div class="loading-state">Loading channel guide…</div>';
    $('empty').classList.add('hidden');
  }
  try {
    const response = await fetch(PLAYLIST_URL, {
      cache: 'no-store',
      credentials: 'omit',
      mode: 'cors'
    });
    if (!response.ok) throw new Error('Playlist request failed (' + response.status + ')');
    const text = await response.text();
    const parsed = parseM3U(text, response.url || PLAYLIST_URL);
    if (!parsed.length) throw new Error('No valid channel entries found in the remote playlist');

    const prevSelected = state.selected;
    state.channels = parsed;
    state.lastPlaylistAt = Date.now();

    // If currently playing, refresh stream URL from new playlist (fresh token)
    if (prevSelected) {
      const updated = state.channels.find(c => c.id === prevSelected);
      if (updated) {
        // Keep playing; next reconnect will use new token if needed
        // Soft-update only metadata
      } else {
        stopStream();
        state.selected = null;
        $('playerSection').classList.add('hidden');
      }
    }

    renderFilters();
    render();
    updateFavoriteCount();
    if (!silent) setStatus('Channel guide updated · ' + state.channels.length + ' channels');
  } catch (error) {
    if (!silent || !state.channels.length) {
      $('grid').innerHTML = '';
      $('count').textContent = 'Unavailable';
      $('empty').classList.remove('hidden');
      $('emptyTitle').textContent = 'Playlist could not load';
      $('emptyMessage').textContent =
        (error.message || 'Playlist request failed') +
        ' — check your connection. The guide will retry automatically.';
      $('reset').classList.add('hidden');
    }
    if (silent) setStatus('Guide refresh failed — will retry later');
  }
}

function schedulePlaylistRefresh() {
  clearInterval(state.playlistTimer);
  state.playlistTimer = setInterval(() => {
    if (document.visibilityState === 'visible') loadPlaylist(true);
  }, PLAYLIST_REFRESH_MS);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && Date.now() - state.lastPlaylistAt > PLAYLIST_REFRESH_MS * 0.8) {
      loadPlaylist(true);
    }
  });
}

function categories() {
  return ['All', ...new Set(state.channels.map(c => c.category))];
}

function renderFilters() {
  const cats = state.view === 'favorites' || state.view === 'recent' ? ['All'] : categories();
  $('filters').innerHTML = cats
    .map(
      c =>
        '<button type="button" data-filter="' +
        escapeHTML(c) +
        '" class="' +
        (state.category === c ? 'active' : '') +
        '" aria-pressed="' +
        (state.category === c) +
        '">' +
        escapeHTML(c) +
        '</button>'
    )
    .join('');
}

function sourceChannels() {
  if (state.view === 'favorites') return state.channels.filter(c => state.favorites.includes(c.id));
  if (state.view === 'recent')
    return state.recent.map(id => state.channels.find(c => c.id === id)).filter(Boolean);
  return state.channels;
}

function filteredChannels() {
  const query = state.query.toLowerCase();
  return sourceChannels().filter(
    c =>
      (state.category === 'All' || c.category === state.category) &&
      (!query || (c.name + ' ' + c.category + ' ' + c.number).toLowerCase().includes(query))
  );
}

function logoHTML(channel, cls = 'channel-logo') {
  if (channel.logo) {
    return (
      '<img class="' +
      cls +
      '" src="' +
      escapeHTML(channel.logo) +
      '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" data-fallback="' +
      escapeHTML(initials(channel.name)) +
      '">'
    );
  }
  return '<span class="' + cls + ' logo-fallback">' + escapeHTML(initials(channel.name)) + '</span>';
}

function bindLogos() {
  document.querySelectorAll('img[data-fallback]').forEach(img => {
    if (img.dataset.bound) return;
    img.dataset.bound = '1';
    img.addEventListener(
      'error',
      () => {
        const span = document.createElement('span');
        span.className = 'logo-fallback';
        span.textContent = img.dataset.fallback;
        img.replaceWith(span);
      },
      { once: true }
    );
  });
}

function render() {
  const items = filteredChannels();
  $('grid').innerHTML = items
    .map(c => {
      const fav = state.favorites.includes(c.id);
      return (
        '<div class="channel-card ' +
        (state.selected === c.id ? 'selected' : '') +
        '" role="button" tabindex="0" data-id="' +
        escapeHTML(c.id) +
        '" aria-label="Play ' +
        escapeHTML(c.name) +
        '">' +
        '<span class="channel-logo-wrap">' +
        logoHTML(c) +
        '</span>' +
        '<span class="channel-copy"><strong>' +
        escapeHTML(c.name) +
        '</strong><small>' +
        escapeHTML(c.category) +
        (c.number ? ' · ' + escapeHTML(c.number) : '') +
        '</small></span>' +
        '<span class="card-side">' +
        '<button class="favorite-btn ' +
        (fav ? 'is-fav' : '') +
        '" data-fav="' +
        escapeHTML(c.id) +
        '" aria-label="' +
        (fav ? 'Remove from favorites' : 'Add to favorites') +
        '" aria-pressed="' +
        fav +
        '">' +
        (fav ? 'ON' : '+') +
        '</button>' +
        '</span></div>'
      );
    })
    .join('');
  bindLogos();
  $('count').textContent = items.length + ' / ' + state.channels.length;
  $('grid').classList.toggle('hidden', !items.length);
  $('empty').classList.toggle('hidden', !!items.length);
  $('emptyTitle').textContent =
    state.view === 'favorites'
      ? 'No favourite channels'
      : state.view === 'recent'
        ? 'Nothing watched yet'
        : 'No channels found';
  $('emptyMessage').textContent =
    state.view === 'favorites'
      ? 'Tap + on a channel to save it.'
      : state.view === 'recent'
        ? 'Your recently played channels will appear here.'
        : 'Try another channel name or category.';
  $('reset').classList.remove('hidden');
}
