// Kafi TV — lightweight channel browser and HLS player.
const channels = [
  ['news-one','News One','News','N1','#27465a',''],
  ['world-news','World News','News','WN','#254b45',''],
  ['sports-live','Sports Live','Sports','SL','#493b2c',''],
  ['arena-sports','Arena Sports','Sports','AS','#3e3455',''],
  ['star-entertainment','Star Entertainment','Entertainment','SE','#533b51',''],
  ['music-box','Music Box','Entertainment','MB','#4c3d2b',''],
  ['kids-zone','Kids Zone','Kids','KZ','#38513e',''],
  ['toon-world','Toon World','Kids','TW','#3d465f',''],
  ['cinema-plus','Cinema Plus','Movies','CP','#553a39',''],
  ['movie-house','Movie House','Movies','MH','#394958',''],
  ['daily-report','Daily Report','News','DR','#4a4933',''],
  ['goal-zone','Goal Zone','Sports','GZ','#31513f','']
].map(([id,name,category,initial,color,stream])=>({id,name,category,initial,color,stream}));

const $ = id => document.getElementById(id);
const video = $('video');
const state = { category:'All', query:'', selected:null, hls:null };

function safe(value) {
  return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

function filteredChannels() {
  const query = state.query.toLowerCase();
  return channels.filter(channel =>
    (state.category === 'All' || channel.category === state.category) &&
    (!query || (channel.name + ' ' + channel.category).toLowerCase().includes(query))
  );
}

function render() {
  const items = filteredChannels();
  $('grid').innerHTML = items.map(channel => `
    <button class="card ${state.selected === channel.id ? 'selected' : ''}" type="button" data-id="${safe(channel.id)}">
      <i class="logo" style="background:linear-gradient(145deg,${channel.color},#17232b)">${safe(channel.initial)}</i>
      <span class="meta"><b>${safe(channel.name)}</b><small>${safe(channel.category)}</small></span>
      <span class="card-play">▶</span>
    </button>
  `).join('');
  $('count').textContent = items.length + (items.length === 1 ? ' channel' : ' channels');
  $('grid').classList.toggle('hidden', items.length === 0);
  $('empty').classList.toggle('hidden', items.length !== 0);
}

function stopCurrentStream() {
  if (state.hls) { state.hls.destroy(); state.hls = null; }
  video.pause();
  video.removeAttribute('src');
  video.load();
}

function playStream(url) {
  $('placeholder').classList.remove('hidden');
  $('status').textContent = 'Connecting to stream…';
  if (video.canPlayType('application/vnd.apple.mpegurl')) {
    video.src = url;
    video.play().catch(() => {});
  } else if (window.Hls && Hls.isSupported()) {
    state.hls = new Hls();
    state.hls.loadSource(url);
    state.hls.attachMedia(video);
    state.hls.on(Hls.Events.MANIFEST_PARSED, () => video.play().catch(() => {}));
    state.hls.on(Hls.Events.ERROR, (_, data) => {
      if (data.fatal) $('status').textContent = 'Stream unavailable. It may be offline or blocked by CORS.';
    });
  } else {
    $('status').textContent = 'HLS playback is not supported in this browser.';
  }
}

function chooseChannel(id) {
  const channel = channels.find(item => item.id === id);
  if (!channel) return;
  state.selected = id;
  $('playerSection').classList.remove('hidden');
  $('playingTitle').textContent = channel.name;
  $('playerName').textContent = channel.name;
  $('playerCategory').textContent = channel.category;
  $('playerLogo').textContent = channel.initial;
  stopCurrentStream();
  if (channel.stream) {
    playStream(channel.stream);
  } else {
    $('placeholder').classList.remove('hidden');
    $('status').textContent = 'Stream URL is not connected for this channel yet.';
  }
  render();
  $('playerSection').scrollIntoView({behavior:'smooth', block:'start'});
}

function setCategory(category) {
  state.category = category;
  $('listTitle').textContent = category === 'All' ? 'All Channels' : category + ' Channels';
  document.querySelectorAll('[data-filter]').forEach(button =>
    button.classList.toggle('active', button.dataset.filter === category)
  );
  render();
}

$('grid').addEventListener('click', event => {
  const card = event.target.closest('[data-id]');
  if (card) chooseChannel(card.dataset.id);
});

$('filters').addEventListener('click', event => {
  const button = event.target.closest('[data-filter]');
  if (button) setCategory(button.dataset.filter);
});

$('search').addEventListener('input', event => {
  state.query = event.target.value.trim();
  render();
});

$('reset').addEventListener('click', () => {
  state.query = '';
  $('search').value = '';
  setCategory('All');
});

function stepChannel(direction) {
  const currentIndex = channels.findIndex(channel => channel.id === state.selected);
  const nextIndex = currentIndex < 0 ? 0 : (currentIndex + direction + channels.length) % channels.length;
  chooseChannel(channels[nextIndex].id);
}
$('prev').addEventListener('click', () => stepChannel(-1));
$('next').addEventListener('click', () => stepChannel(1));

video.addEventListener('playing', () => {
  $('placeholder').classList.add('hidden');
  $('status').textContent = 'Stream is playing.';
});
video.addEventListener('waiting', () => $('status').textContent = 'Buffering stream…');
video.addEventListener('error', () => {
  if (state.selected) $('status').textContent = 'Playback error. The stream may be offline or blocked.';
});

render();
// Add real playlist entries to the channels array: each stream value must be a playable HLS URL.
