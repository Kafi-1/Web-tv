// KaFi TV — channel selection, favorites, views
function chooseChannel(id) {
  const c = state.channels.find(x => x.id === id);
  if (!c) return;

  $('homeHero').classList.add('hidden');
  state.selected = id;
  state.recent = [id, ...state.recent.filter(x => x !== id)].slice(0, 20);
  writeStore('kafi-tv-recent', state.recent);

  $('playerSection').classList.remove('hidden');
  $('playingTitle').textContent = c.name;
  $('playingCategory').textContent = c.category + (c.number ? ' · CH ' + c.number : '');
  $('controlTitle').textContent = c.name;
  $('controlCategory').textContent = c.category;
  $('playerLogo').innerHTML = logoHTML(c, '');
  $('playerLogo').classList.toggle('logo-fallback', !c.logo);
  bindLogos();

  // Deep-link friendly URL without full navigation
  try {
    const u = new URL(location.href);
    u.searchParams.set('c', id);
    history.replaceState(null, '', u.pathname + u.search + u.hash);
  } catch { /* ignore */ }

  stopStream();
  playStream(c.stream);
  showPlayerControls();
  render();
  $('playerSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function updateFavoriteCount() {
  $('favoriteCount').textContent = state.favorites.length;
}

function toggleFavorite(id) {
  state.favorites = state.favorites.includes(id)
    ? state.favorites.filter(x => x !== id)
    : [...state.favorites, id];
  writeStore('kafi-tv-favorites', state.favorites);
  updateFavoriteCount();
  render();
}

function setView(view) {
  state.view = view;
  state.category = 'All';
  $('listTitle').textContent =
    view === 'favorites' ? 'Favorite Channels' : view === 'recent' ? 'Recently Watched' : 'Live Channels';
  $('listEyebrow').textContent =
    view === 'favorites' ? 'YOUR COLLECTION' : view === 'recent' ? 'KEEP WATCHING' : 'BROWSE CHANNELS';
  $('listSubtitle').textContent =
    view === 'favorites'
      ? 'Your saved channels in one place.'
      : view === 'recent'
        ? 'Jump back into a channel.'
        : 'Find something good to watch.';
  document.querySelectorAll('.nav-item[data-view]').forEach(b =>
    b.classList.toggle('active', b.dataset.view === view)
  );
  renderFilters();
  render();
  closeDrawer();
}
