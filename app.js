// Kafi TV — channels loaded from the supplied Playlist.m3u data.
const channels = [
  {id:'ananda-tv',name:'Ananda TV',category:'Entertainment',logo:'https://i.imgur.com/jkbo7Qe.png',stream:'https://iptv-nexus-xtream.bulutworks.workers.dev/play/402.m3u8'},
  {id:'boishakhi-tv',name:'Boishakhi TV',category:'General',logo:'https://i.imgur.com/gxL05Y4.png',stream:'https://iptv-nexus-xtream.bulutworks.workers.dev/play/406.m3u8'},
  {id:'channel-s',name:'Channel S',category:'Culture',logo:'https://www.channels.com.bd/storage/project_files/logo/2024-05-14a_n17156821814310.png',stream:'https://iptv-nexus-xtream.bulutworks.workers.dev/play/407.m3u8'},
  {id:'ekushey-tv',name:'Ekushey TV',category:'News',logo:'https://i.imgur.com/lRpkGHj.png',stream:'https://iptv-nexus-xtream.bulutworks.dev/play/411.m3u8'},
  {id:'gazi-tv',name:'Gazi TV',category:'General',logo:'https://i.imgur.com/2Lzhiq6.png',stream:'https://iptv-nexus-xtream.bulutworks.dev/play/412.m3u8'},
  {id:'madani-channel-bangla',name:'Madani Channel Bangla',category:'Religious',logo:'https://i.imgur.com/vIJTVia.png',stream:'https://iptv-nexus-xtream.bulutworks.dev/play/415.m3u8'},
  {id:'matribhumi-tv',name:'Matribhumi TV',category:'Other',logo:'https://www.jagobd.com/wp-content/uploads/2024/10/matribhumi.jpg',stream:'https://iptv-nexus-xtream.bulutworks.dev/play/416.m3u8'},
  {id:'movie-bangla',name:'Movie Bangla',category:'Movies',logo:'https://www.jagobd.com/wp-content/uploads/2016/02/moviebangla.jpg?x50681',stream:'https://iptv-nexus-xtream.bulutworks.dev/play/417.m3u8'},
  {id:'my-tv',name:'My TV',category:'General',logo:'https://i.imgur.com/475qK5T.png',stream:'https://iptv-nexus-xtream.bulutworks.dev/play/418.m3u8'},
  {id:'rajdhani-tv',name:'Rajdhani TV',category:'General',logo:'https://i.imgur.com/MBm2gPz.jpeg',stream:'https://iptv-nexus-xtream.bulutworks.dev/play/423.m3u8'},
  {id:'t-sports',name:'T Sports',category:'Sports',logo:'https://i.imgur.com/2JzlorD.png',stream:'https://iptv-nexus-xtream.bulutworks.dev/play/427.m3u8'},
  {id:'vokta-tv',name:'Vokta TV',category:'General',logo:'https://i.imgur.com/szAGBCU.png',stream:'https://iptv-nexus-xtream.bulutworks.dev/play/428.m3u8'},
  {id:'m3u-world-4k',name:'M3U World 4K',category:'Documentary',logo:'https://i.imgur.com/9V6lrgV.png',stream:'https://iptv-nexus-xtream.bulutworks.dev/play/10657.m3u8'}
];

const $ = id => document.getElementById(id);
const video = $('video');
const state = { category:'All', query:'', selected:null, hls:null };

function safe(value) {
  return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

function renderFilters() {
  const categories = ['All', ...new Set(channels.map(channel => channel.category))];
  $('filters').innerHTML = categories.map(category =>
    `<button type="button" data-filter="${safe(category)}" class="${state.category === category ? 'active' : ''}">${safe(category)}</button>`
  ).join('');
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
      <i class="logo"><img src="${safe(channel.logo)}" alt="" loading="lazy" onerror="this.style.display='none';this.parentElement.textContent='${safe(channel.name.slice(0,2).toUpperCase())}'"></i>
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
  $('playerLogo').innerHTML = `<img src="${safe(channel.logo)}" alt="" onerror="this.remove();document.getElementById('playerLogo').textContent='K'">`;
  stopCurrentStream();
  playStream(channel.stream);
  render();
  $('playerSection').scrollIntoView({behavior:'smooth', block:'start'});
}

function setCategory(category) {
  state.category = category;
  $('listTitle').textContent = category === 'All' ? 'All Channels' : category + ' Channels';
  renderFilters();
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

renderFilters();
render();
