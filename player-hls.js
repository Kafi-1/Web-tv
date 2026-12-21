// KaFi TV — HLS playback & stream lifecycle
function setStatus(text) {
  $('status').textContent = text;
}

function setLoading(loading) {
  $('loadingSpinner').classList.toggle('hidden', !loading);
  $('loadingSpinner').setAttribute('aria-hidden', loading ? 'false' : 'true');
  $('playerShell').classList.toggle('is-loading', loading);
}

function showOverlay(title, message, retry = true, loading = false) {
  setLoading(loading);
  $('overlayTitle').textContent = title;
  $('overlayMessage').textContent = message;
  $('placeholder').classList.remove('hidden');
  $('retry').classList.toggle('hidden', !retry);
}

function scheduleAutoRetry(url, request) {
  if (!url || request !== state.playRequest || !state.selected || state.autoRetryTimer) return;
  state.autoRetryCount++;
  const delay =
    state.autoRetryCount === 1
      ? 1200
      : state.autoRetryCount === 2
        ? 2200
        : state.autoRetryCount === 3
          ? 3500
          : state.autoRetryCount % 2 === 0
            ? 2500
            : 4000;
  const seconds = (delay / 1000).toFixed(delay % 1000 ? 1 : 0);
  setStatus('Connection lost. Auto retry ' + state.autoRetryCount + ' in ' + seconds + 's…');
  showOverlay(
    'Reconnecting…',
    'The stream failed. Kafi TV will automatically retry in ' + seconds + ' seconds. Attempt ' + state.autoRetryCount + '.',
    true,
    false
  );
  state.autoRetryTimer = setTimeout(() => {
    state.autoRetryTimer = null;
    if (request !== state.playRequest || !state.selected) return;
    const c = state.channels.find(x => x.id === state.selected);
    if (c) playStream(c.stream);
  }, delay);
}

function stopStream() {
  clearTimeout(state.autoRetryTimer);
  state.autoRetryTimer = null;
  state.autoRetryCount = 0;
  state.playRequest++;
  if (state.hls) {
    try {
      state.hls.destroy();
    } catch { /* ignore */ }
    state.hls = null;
  }
  video.pause();
  video.removeAttribute('src');
  video.srcObject = null;
  try {
    video.load();
  } catch { /* ignore */ }
  $('playPause').textContent = 'Play';
  state.lastHlsErrorAt = 0;
}

async function startPlayback() {
  const request = state.playRequest;
  setLoading(true);
  try {
    if (video.readyState < 2) {
      await new Promise((resolve, reject) => {
        let timer;
        const cleanup = () => {
          clearTimeout(timer);
          video.removeEventListener('canplay', ready);
          video.removeEventListener('error', fail);
        };
        const ready = () => {
          cleanup();
          resolve();
        };
        const fail = () => {
          const err = video.error;
          cleanup();
          reject(new Error(err ? 'Video media error ' + err.code : 'Media failed before playback'));
        };
        video.addEventListener('canplay', ready, { once: true });
        video.addEventListener('error', fail, { once: true });
        timer = setTimeout(() => {
          cleanup();
          reject(new Error('The stream did not become playable within 12 seconds.'));
        }, 12000);
      });
    }
    if (request !== state.playRequest) return;
    await video.play();
    if (request !== state.playRequest) return;
    $('placeholder').classList.add('hidden');
    setStatus('Playing live stream.');
  } catch (error) {
    if (request !== state.playRequest) return;
    if (error?.name === 'NotAllowedError') {
      showOverlay('Ready to play', 'Your browser blocked automatic playback. Tap the Play button once.', false, false);
      setStatus('Playback is waiting for your tap.');
    } else {
      const detail = error?.message || 'The stream did not become playable.';
      showOverlay('Stream not ready', detail + ' Kafi TV will retry automatically.', true, false);
      setStatus('Playback failed: ' + detail);
      const c = state.channels.find(x => x.id === state.selected);
      if (c) scheduleAutoRetry(c.stream, request);
    }
  }
}

function playStream(url) {
  if (!url) {
    showOverlay('No stream URL', 'This channel has no playable address.', true, false);
    return;
  }
  clearTimeout(state.autoRetryTimer);
  state.autoRetryTimer = null;
  const request = ++state.playRequest;
  state.lastHlsErrorAt = 0;
  showOverlay('Connecting to stream', 'Loading channel stream…', true, true);
  setStatus('Connecting…');
  video.style.filter = 'brightness(' + state.brightness + '%)';
  video.volume = state.volume / 100;
  video.muted = state.volume === 0;

  // Safari / iOS native HLS
  if (video.canPlayType('application/vnd.apple.mpegurl')) {
    video.src = url;
    video.load();
    startPlayback();
    return;
  }

  if (!window.Hls) {
    showOverlay(
      'HLS.js failed to load',
      'The HLS playback library could not be downloaded. Check your internet connection.',
      false,
      false
    );
    setStatus('HLS.js library unavailable.');
    return;
  }

  if (!Hls.isSupported()) {
    showOverlay(
      'HLS playback unsupported',
      'This browser does not support Media Source Extensions required for this stream.',
      false,
      false
    );
    setStatus('Browser HLS/MSE support unavailable.');
    return;
  }

  if (state.hls) {
    try {
      state.hls.destroy();
    } catch { /* ignore */ }
    state.hls = null;
  }

  const hls = new Hls({
    enableWorker: true,
    lowLatencyMode: false,
    backBufferLength: 30,
    maxBufferLength: 40,
    manifestLoadingMaxRetry: 3,
    manifestLoadingRetryDelay: 1000,
    manifestLoadingMaxRetryTimeout: 8000,
    levelLoadingMaxRetry: 4,
    levelLoadingRetryDelay: 1000,
    fragLoadingMaxRetry: 4,
    fragLoadingRetryDelay: 1000,
    startFragPrefetch: true,
    xhrSetup: function (xhr) {
      // Do not set credentials — public streams
      xhr.withCredentials = false;
    }
  });
  state.hls = hls;

  hls.on(Hls.Events.MEDIA_ATTACHED, () => {
    if (request === state.playRequest && state.hls === hls) hls.loadSource(url);
  });

  hls.on(Hls.Events.MANIFEST_PARSED, () => {
    if (request !== state.playRequest || state.hls !== hls) return;
    setStatus('Stream loaded. Starting playback…');
    startPlayback();
  });

  hls.on(Hls.Events.ERROR, (_, d) => {
    if (request !== state.playRequest || state.hls !== hls) return;
    if (!d.fatal) {
      if (
        d.details === 'manifestLoadError' ||
        d.details === 'manifestLoadTimeOut' ||
        d.details === 'fragLoadError' ||
        d.details === 'fragLoadTimeOut'
      ) {
        const response = d.response || {};
        const code = response.code || response.status || '';
        setStatus('HLS ' + d.details + (code ? ' · HTTP ' + code : ''));
      }
      return;
    }

    state.lastHlsErrorAt = Date.now();
    const response = d.response || {};
    const code = response.code || response.status || '';
    const detail = d.details || d.type || 'fatal';
    let msg = 'Stream error: ' + detail + (code ? ' (HTTP ' + code + ')' : '');

    if (d.type === Hls.ErrorTypes.NETWORK_ERROR) {
      msg += '. Network or CORS issue — token may have expired.';
      try {
        hls.startLoad();
      } catch { /* ignore */ }
      scheduleAutoRetry(url, request);
    } else if (d.type === Hls.ErrorTypes.MEDIA_ERROR) {
      msg += '. Trying media recovery…';
      try {
        hls.recoverMediaError();
      } catch {
        scheduleAutoRetry(url, request);
      }
    } else {
      try {
        hls.destroy();
      } catch { /* ignore */ }
      state.hls = null;
      scheduleAutoRetry(url, request);
    }

    showOverlay('Unable to play channel', msg + ' Kafi TV will retry automatically.', true, false);
    setStatus(msg);
  });

  hls.attachMedia(video);
}
