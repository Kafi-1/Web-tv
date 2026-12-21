// KaFi TV — drawer, settings, gestures, player chrome
function openDrawer() {
  $('drawer').classList.add('open');
  $('scrim').classList.remove('hidden');
  $('menuToggle').setAttribute('aria-expanded', 'true');
  document.body.style.overflow = 'hidden';
}

function closeDrawer() {
  $('drawer').classList.remove('open');
  $('scrim').classList.add('hidden');
  $('menuToggle').setAttribute('aria-expanded', 'false');
  document.body.style.overflow = '';
}

function openSettings() {
  $('settingsBackdrop').classList.remove('hidden');
  closeDrawer();
}

function closeSettings() {
  $('settingsBackdrop').classList.add('hidden');
}

function quickControl(kind) {
  const isVolume = kind === 'volume';
  $('quickTitle').textContent = isVolume ? 'Volume' : 'Brightness';
  $('quickSlider').min = isVolume ? '0' : '50';
  $('quickSlider').max = isVolume ? '100' : '150';
  $('quickSlider').value = isVolume
    ? video.muted
      ? 0
      : Math.round(video.volume * 100)
    : state.brightness;
  $('quickValue').textContent = $('quickSlider').value + '%';
  $('quickPanel').classList.remove('hidden');
  $('moreMenu').classList.add('hidden');
  $('quickPanel').dataset.kind = kind;
}

function applyQuick(value) {
  const kind = $('quickPanel').dataset.kind;
  if (kind === 'volume') {
    video.volume = value / 100;
    video.muted = value === 0;
    $('muteBtn').textContent = value === 0 ? 'Unmute' : 'Mute';
    state.volume = value;
    if (readStore('kafi-tv-remember-volume', true)) writeStore('kafi-tv-volume', value);
    $('defaultVolume').value = value;
    $('defaultVolumeValue').textContent = value + '%';
  } else {
    state.brightness = value;
    video.style.filter = 'brightness(' + value + '%)';
    writeStore('kafi-tv-brightness', value);
    $('defaultBrightness').value = value;
    $('defaultBrightnessValue').textContent = value + '%';
  }
  $('quickValue').textContent = value + '%';
}

async function togglePiP() {
  try {
    if (document.pictureInPictureElement) await document.exitPictureInPicture();
    else if (document.pictureInPictureEnabled && video.requestPictureInPicture)
      await video.requestPictureInPicture();
    else setStatus('Picture-in-Picture is not supported by this browser/device.');
  } catch (e) {
    setStatus('Could not start Picture-in-Picture: ' + e.message);
  }
}

async function toggleFullscreen() {
  const target = $('playerShell');
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
      return;
    }
    if (target.requestFullscreen) {
      await target.requestFullscreen();
      if (screen.orientation && screen.orientation.lock) {
        try {
          await screen.orientation.lock('landscape');
        } catch {
          /* device dependent */
        }
      }
    } else if (video.webkitEnterFullscreen) {
      video.webkitEnterFullscreen();
    }
  } catch {
    setStatus('Fullscreen is not available in this browser.');
  }
}

document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement && screen.orientation && screen.orientation.unlock) {
    try {
      screen.orientation.unlock();
    } catch {
      /* ignore */
    }
  }
});

function togglePlay() {
  if (!state.selected) return;
  if (video.paused) {
    if (video.readyState === 0 && state.hls) {
      state.hls.startLoad();
      setStatus('Reconnecting stream…');
    }
    startPlayback();
  } else video.pause();
}

function setAspect() {
  state.aspect = state.aspect === 'contain' ? 'cover' : state.aspect === 'cover' ? 'fill' : 'contain';
  video.style.objectFit = state.aspect;
  const btn = $('moreMenu').querySelector('[data-action="aspect"]');
  if (btn)
    btn.querySelector('span').textContent =
      'Aspect ratio: ' + state.aspect[0].toUpperCase() + state.aspect.slice(1);
}

function stepChannel(direction) {
  const list = filteredChannels().length ? filteredChannels() : state.channels;
  if (!list.length) return;
  const idx = list.findIndex(c => c.id === state.selected);
  const next = (idx + direction + list.length) % list.length;
  chooseChannel(list[next].id);
}
