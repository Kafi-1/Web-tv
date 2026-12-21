// KaFi TV — app wiring, keyboard, PWA
$('grid').addEventListener('click', e => {
  const fav = e.target.closest('[data-fav]');
  if (fav) {
    e.stopPropagation();
    toggleFavorite(fav.dataset.fav);
    return;
  }
  const card = e.target.closest('[data-id]');
  if (card) chooseChannel(card.dataset.id);
});

$('grid').addEventListener('keydown', e => {
  if (e.target.closest('button,a,input')) return;
  const card = e.target.closest('[data-id]');
  if (card && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    chooseChannel(card.dataset.id);
  }
});

$('filters').addEventListener('click', e => {
  const b = e.target.closest('[data-filter]');
  if (b) {
    state.category = b.dataset.filter;
    renderFilters();
    render();
  }
});

$('search').addEventListener('input', e => {
  state.query = e.target.value.trim();
  render();
});

$('reset').addEventListener('click', () => {
  state.query = '';
  $('search').value = '';
  state.category = 'All';
  renderFilters();
  render();
});

$('menuToggle').onclick = openDrawer;
$('closeDrawer').onclick = closeDrawer;
$('scrim').onclick = closeDrawer;
$('homeLink').onclick = e => {
  e.preventDefault();
  setView('home');
  $('homeHero').classList.remove('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });
};
document.querySelectorAll('.nav-item[data-view]').forEach(b => {
  b.onclick = () => setView(b.dataset.view);
});

$('openSettings').onclick = openSettings;
$('closeSettings').onclick = closeSettings;
$('settingsBackdrop').onclick = e => {
  if (e.target === $('settingsBackdrop')) closeSettings();
};

$('closePlayer').onclick = () => {
  stopStream();
  state.selected = null;
  $('playerSection').classList.add('hidden');
  $('homeHero').classList.remove('hidden');
  try {
    const u = new URL(location.href);
    u.searchParams.delete('c');
    history.replaceState(null, '', u.pathname + u.search + u.hash);
  } catch { /* ignore */ }
  render();
};

$('retry').onclick = () => {
  const c = state.channels.find(x => x.id === state.selected);
  if (c) {
    stopStream();
    // Prefer freshest stream URL from current playlist
    playStream(c.stream);
  }
};

$('prev').onclick = () => stepChannel(-1);
$('next').onclick = () => stepChannel(1);
$('playPause').onclick = togglePlay;
$('fullscreenBtn').onclick = toggleFullscreen;
$('pipBtn').onclick = togglePiP;
$('volumeBtn').onclick = () => quickControl('volume');
$('brightnessBtn').onclick = () => quickControl('brightness');
$('muteBtn').onclick = toggleAudioMute;

$('moreBtn').onclick = () => {
  $('moreMenu').classList.toggle('hidden');
  $('quickPanel').classList.add('hidden');
};
$('quickClose').onclick = () => $('quickPanel').classList.add('hidden');
$('quickSlider').oninput = e => applyQuick(Number(e.target.value));

$('moreMenu').addEventListener('click', e => {
  const b = e.target.closest('[data-action]');
  if (!b) return;
  const a = b.dataset.action;
  if (a === 'pip') togglePiP();
  if (a === 'fullscreen') toggleFullscreen();
  if (a === 'aspect') setAspect();
  if (a === 'reload') $('retry').click();
  if (a === 'settings') openSettings();
  $('moreMenu').classList.add('hidden');
});

$('headerSearch').onclick = () => {
  $('search').focus();
  $('searchWrap').scrollIntoView({ behavior: 'smooth', block: 'center' });
};

$('defaultVolume').oninput = e => {
  state.volume = Number(e.target.value);
  $('defaultVolumeValue').textContent = state.volume + '%';
  video.volume = state.volume / 100;
  if (readStore('kafi-tv-remember-volume', true)) writeStore('kafi-tv-volume', state.volume);
  syncMuteButton();
};

$('defaultBrightness').oninput = e => {
  state.brightness = Number(e.target.value);
  $('defaultBrightnessValue').textContent = state.brightness + '%';
  video.style.filter = 'brightness(' + state.brightness + '%)';
  writeStore('kafi-tv-brightness', state.brightness);
};

$('autoNext').checked = readStore('kafi-tv-auto-next', false);
$('rememberVolume').checked = readStore('kafi-tv-remember-volume', true);
$('autoNext').onchange = e => writeStore('kafi-tv-auto-next', e.target.checked);
$('rememberVolume').onchange = e => {
  writeStore('kafi-tv-remember-volume', e.target.checked);
  if (e.target.checked) writeStore('kafi-tv-volume', state.volume);
  else {
    state.volume = 80;
    video.volume = 0.8;
    $('defaultVolume').value = 80;
    $('defaultVolumeValue').textContent = '80%';
  }
};

video.addEventListener('playing', () => {
  clearTimeout(state.autoRetryTimer);
  state.autoRetryTimer = null;
  state.autoRetryCount = 0;
  setLoading(false);
  $('placeholder').classList.add('hidden');
  $('playPause').textContent = 'Pause';
  setStatus('Playing live stream.');
  showPlayerControls();
});

video.addEventListener('pause', () => {
  $('playPause').textContent = 'Play';
});

video.addEventListener('volumechange', syncMuteButton);

video.addEventListener('waiting', () => {
  if (state.selected) {
    setLoading(true);
    $('placeholder').classList.remove('hidden');
    $('overlayTitle').textContent = 'Buffering stream';
    $('overlayMessage').textContent = 'Please wait while playback resumes.';
    $('retry').classList.add('hidden');
  }
  setStatus('Buffering stream…');
});

video.addEventListener('ended', () => {
  if (readStore('kafi-tv-auto-next', false)) stepChannel(1);
});

video.addEventListener('error', () => {
  setLoading(false);
  if (!state.selected || Date.now() - state.lastHlsErrorAt < 5000) return;
  const err = video.error;
  const names = {
    1: 'MEDIA_ERR_ABORTED',
    2: 'MEDIA_ERR_NETWORK',
    3: 'MEDIA_ERR_DECODE',
    4: 'MEDIA_ERR_SRC_NOT_SUPPORTED'
  };
  const code = err ? names[err.code] || 'MEDIA_ERROR_' + err.code : 'UNKNOWN_MEDIA_ERROR';
  const msg =
    'Video error: ' +
    code +
    (err && err.message ? ' — ' + err.message : '') +
    '. The stream may be offline, blocked by CORS, or use an unsupported codec.';
  showOverlay('Unable to play channel', msg + ' Kafi TV will retry automatically.');
  setStatus(msg);
  const c = state.channels.find(x => x.id === state.selected);
  if (c) scheduleAutoRetry(c.stream, state.playRequest);
});

// Touch gestures on player
let touchStart = null;
const shell = $('playerShell');
let controlsHideTimer = null,
  tapTimer = null,
  lastTouchAt = 0;

function setControlsHidden(hidden) {
  shell.classList.toggle('controls-hidden', hidden);
  $('playerSection').classList.toggle('controls-hidden', hidden);
}

function scheduleControlsHide() {
  clearTimeout(controlsHideTimer);
  controlsHideTimer = setTimeout(() => setControlsHidden(true), 3200);
}

function showPlayerControls() {
  setControlsHidden(false);
  scheduleControlsHide();
}

function togglePlayerControls() {
  if (shell.classList.contains('controls-hidden')) showPlayerControls();
  else {
    clearTimeout(controlsHideTimer);
    setControlsHidden(true);
  }
}

function syncMuteButton() {
  const muted = video.muted || video.volume === 0;
  const button = $('muteBtn');
  button.textContent = muted ? 'Unmute' : 'Mute';
  button.classList.toggle('audio-muted', muted);
  button.classList.toggle('audio-on', !muted);
  button.setAttribute('aria-label', muted ? 'Unmute audio' : 'Mute audio');
}

function toggleAudioMute() {
  video.muted = !(video.muted || video.volume === 0);
  syncMuteButton();
}

function handlePlayerTap() {
  if (tapTimer) {
    clearTimeout(tapTimer);
    tapTimer = null;
    toggleAudioMute();
    return;
  }
  tapTimer = setTimeout(() => {
    tapTimer = null;
    togglePlayerControls();
  }, 260);
}

shell.addEventListener('click', e => {
  if (e.target.closest('button,input,.quick-panel,.more-menu')) {
    if (!shell.classList.contains('controls-hidden')) scheduleControlsHide();
    return;
  }
  if (e.target === video) {
    if (Date.now() - lastTouchAt < 700) return;
    handlePlayerTap();
  }
});

shell.addEventListener(
  'touchstart',
  e => {
    if (e.target.closest('button,input,.quick-panel,.more-menu')) {
      touchStart = null;
      return;
    }
    if (e.touches.length === 1) {
      const t = e.touches[0];
      const rect = shell.getBoundingClientRect();
      touchStart = {
        x: t.clientX,
        y: t.clientY,
        startedAt: Date.now(),
        tapEligible: true,
        moved: false,
        brightness: t.clientX < rect.left + rect.width / 2,
        brightnessValue: state.brightness,
        volumeValue: video.muted ? 0 : video.volume * 100
      };
    }
  },
  { passive: true }
);

shell.addEventListener(
  'touchmove',
  e => {
    if (!touchStart || e.touches.length !== 1) return;
    const t = e.touches[0];
    const delta = (touchStart.y - t.clientY) / 2;
    if (Math.abs(t.clientY - touchStart.y) > 9 || Math.abs(t.clientX - touchStart.x) > 9)
      touchStart.moved = true;
    if (Math.abs(t.clientY - touchStart.y) < 4) return;
    const value = Math.max(0, Math.min(100, Math.round((touchStart.brightness ? touchStart.brightnessValue : touchStart.volumeValue) + delta)));
    if (touchStart.brightness) {
      state.brightness = Math.max(50, Math.min(150, Math.round(touchStart.brightnessValue + delta)));
      video.style.filter = 'brightness(' + state.brightness + '%)';
      $('gestureHint').textContent = 'Bright ' + state.brightness + '%';
    } else {
      video.volume = value / 100;
      video.muted = value === 0;
      state.volume = value;
      $('gestureHint').textContent = 'Vol ' + value + '%';
    }
    $('gestureHint').classList.remove('hidden');
  },
  { passive: true }
);

shell.addEventListener(
  'touchcancel',
  () => {
    touchStart = null;
    $('gestureHint').classList.add('hidden');
  },
  { passive: true }
);

shell.addEventListener(
  'touchend',
  () => {
    if (touchStart) {
      if (touchStart.brightness) writeStore('kafi-tv-brightness', state.brightness);
      else {
        if (readStore('kafi-tv-remember-volume', true)) writeStore('kafi-tv-volume', state.volume);
        syncMuteButton();
      }
      if (touchStart.tapEligible && !touchStart.moved && Date.now() - touchStart.startedAt < 350) {
        lastTouchAt = Date.now();
        handlePlayerTap();
      }
      setTimeout(() => $('gestureHint').classList.add('hidden'), 650);
    }
    touchStart = null;
  },
  { passive: true }
);

// Keyboard shortcuts
document.addEventListener('keydown', e => {
  if (e.target.matches('input,textarea') || e.metaKey || e.ctrlKey || e.altKey) return;
  switch (e.key) {
    case ' ':
    case 'k':
      e.preventDefault();
      togglePlay();
      break;
    case 'ArrowLeft':
      e.preventDefault();
      stepChannel(-1);
      break;
    case 'ArrowRight':
      e.preventDefault();
      stepChannel(1);
      break;
    case 'm':
      toggleAudioMute();
      break;
    case 'f':
      toggleFullscreen();
      break;
    case 'Escape':
      closeDrawer();
      closeSettings();
      $('moreMenu').classList.add('hidden');
      $('quickPanel').classList.add('hidden');
      break;
    case '/':
      e.preventDefault();
      $('search').focus();
      break;
  }
});

// PWA install prompt
let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  deferredPrompt = e;
  const btn = $('installBtn');
  if (btn) {
    btn.classList.remove('hidden');
    btn.onclick = async () => {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      deferredPrompt = null;
      btn.classList.add('hidden');
    };
  }
});

// Service worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      /* offline / file:// ok to ignore */
    });
  });
}

// Init
$('defaultVolume').value = state.volume;
$('defaultVolumeValue').textContent = state.volume + '%';
$('defaultBrightness').value = state.brightness;
$('defaultBrightnessValue').textContent = state.brightness + '%';
video.volume = state.volume / 100;
syncMuteButton();
updateFavoriteCount();

loadPlaylist().then(() => {
  schedulePlaylistRefresh();
  // Deep link ?c=channelId
  try {
    const id = new URL(location.href).searchParams.get('c');
    if (id && state.channels.some(c => c.id === id)) chooseChannel(id);
  } catch { /* ignore */ }
});
