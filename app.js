// Kafi TV — channel metadata and stream URLs copied from Playlist.m3u.
const channels = [
  {id:'ananda-tv',name:'Ananda TV',category:'Entertainment',logo:'https://i.imgur.com/jkbo7Qe.png',stream:'https://iptv-nexus-xtream.bulutworks.workers.dev/play/402.m3u8'},
  {id:'boishakhi-tv',name:'Boishakhi TV',category:'General',logo:'https://i.imgur.com/gxL05Y4.png',stream:'https://iptv-nexus-xtream.bulutworks.workers.dev/play/406.m3u8'},
  {id:'channel-s',name:'Channel S',category:'Culture',logo:'https://www.channels.com.bd/storage/project_files/logo/2024-05-14a_n17156821814310.png',stream:'https://iptv-nexus-xtream.bulutworks.workers.dev/play/407.m3u8'},
  {id:'ekushey-tv',name:'Ekushey TV',category:'News',logo:'https://i.imgur.com/lRpkGHj.png',stream:'https://iptv-nexus-xtream.bulutworks.workers.dev/play/411.m3u8'},
  {id:'gazi-tv',name:'Gazi TV',category:'General',logo:'https://i.imgur.com/2Lzhiq6.png',stream:'https://iptv-nexus-xtream.bulutworks.workers.dev/play/412.m3u8'},
  {id:'madani-channel-bangla',name:'Madani Channel Bangla',category:'Religious',logo:'https://i.imgur.com/vIJTVia.png',stream:'https://iptv-nexus-xtream.bulutworks.workers.dev/play/415.m3u8'},
  {id:'matribhumi-tv',name:'Matribhumi TV',category:'Other',logo:'https://www.jagobd.com/wp-content/uploads/2024/10/matribhumi.jpg',stream:'https://iptv-nexus-xtream.bulutworks.workers.dev/play/416.m3u8'},
  {id:'movie-bangla',name:'Movie Bangla',category:'Movies',logo:'https://www.jagobd.com/wp-content/uploads/2016/02/moviebangla.jpg?x50681',stream:'https://iptv-nexus-xtream.bulutworks.workers.dev/play/417.m3u8'},
  {id:'my-tv',name:'My TV',category:'General',logo:'https://i.imgur.com/475qK5T.png',stream:'https://iptv-nexus-xtream.bulutworks.workers.dev/play/418.m3u8'},
  {id:'rajdhani-tv',name:'Rajdhani TV',category:'General',logo:'https://i.imgur.com/MBm2gPz.jpeg',stream:'https://iptv-nexus-xtream.bulutworks.workers.dev/play/423.m3u8'},
  {id:'t-sports',name:'T Sports',category:'Sports',logo:'https://i.imgur.com/2JzlorD.png',stream:'https://iptv-nexus-xtream.bulutworks.workers.dev/play/427.m3u8'},
  {id:'vokta-tv',name:'Vokta TV',category:'General',logo:'https://i.imgur.com/szAGBCU.png',stream:'https://iptv-nexus-xtream.bulutworks.workers.dev/play/428.m3u8'},
  {id:'m3u-world-4k',name:'M3U World 4K',category:'Documentary',logo:'https://i.imgur.com/9V6lrgV.png',stream:'https://iptv-nexus-xtream.bulutworks.workers.dev/play/10657.m3u8'}
];

const $ = id => document.getElementById(id);
const video = $('video');
const state = {category:'All',query:'',selected:null,hls:null};
const initials = name => name.split(/\\s+/).slice(0,2).map(part => part[0] || '').join('').toUpperCase();

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
}
function logoMarkup(channel, className) {
  const fallback = initials(channel.name);
  return `<span class="${className} logo-fallback">${escapeHTML(fallback)}</span>`;
}
function attachLogoFallback(img) {
  img.addEventListener('error', () => {
    const fallback = document.createElement('span');
    fallback.className = 'logo-fallback';
    fallback.textContent = img.dataset.fallback || 'TV';
    img.replaceWith(fallback);
  }, {once:true});
}
function categories() {
  return ['All',...new Set(channels.map(channel => channel.category))];
}
function renderFilters() {
  $('filters').innerHTML = categories().map(category =>
    `<button type="button" data-filter="${escapeHTML(category)}" class="${state.category === category ? 'active' : ''}">${escapeHTML(category)}</button>`
  ).join('');
}
function filteredChannels() {
  const query = state.query.toLowerCase();
  return channels.filter(channel =>
    (state.category === 'All' || channel.category === state.category) &&
    (!query || (channel.name+' '+channel.category).toLowerCase().includes(query))
  );
}
function render() {
  const items = filteredChannels();
  $('grid').innerHTML = items.map(channel => `
    <button class="channel-card ${state.selected === channel.id ? 'selected' : ''}" type="button" data-id="${channel.id}" aria-label="Play ${escapeHTML(channel.name)}">
      <span class="channel-logo-wrap">
        <img class="channel-logo" src="${escapeHTML(channel.logo)}" alt="${escapeHTML(channel.name)} logo" loading="lazy" decoding="async" referrerpolicy="no-referrer" data-fallback="${escapeHTML(initials(channel.name))}">
      </span>
      <span class="channel-copy"><strong>${escapeHTML(channel.name)}</strong><small>${escapeHTML(channel.category)}</small></span>
      <span class="card-play" aria-hidden="true">▶</span>
    </button>`
  ).join('');
  document.querySelectorAll('.channel-logo').forEach(attachLogoFallback);
  $('count').textContent = items.length + (items.length === 1 ? ' channel' : ' channels');
  $('grid').classList.toggle('hidden',items.length === 0);
  $('empty').classList.toggle('hidden',items.length !== 0);
}
function setStatus(message) {
  $('status').textContent = message;
}
function showOverlay(title,message,showRetry=true) {
  $('overlayTitle').textContent = title;
  $('overlayMessage').textContent = message;
  $('placeholder').classList.remove('hidden');
  $('retry').classList.toggle('hidden',!showRetry);
}
function stopStream() {
  if (state.hls) { state.hls.destroy(); state.hls = null; }
  video.pause();
  video.removeAttribute('src');
  video.load();
}
async function requestPlay() {
  try {
    await video.play();
    setStatus('Playing live stream.');
  } catch (error) {
    setStatus('Stream loaded. Press the video play button to start.');
    showOverlay('Ready to play','Tap the play button in the video controls.',false);
  }
}
function playStream(url) {
  showOverlay('Connecting to stream','Loading the channel stream. Please wait.');
  setStatus('Connecting to stream…');
  if (video.canPlayType('application/vnd.apple.mpegurl')) {
    video.src = url;
    video.load();
    requestPlay();
    return;
  }
  if (!window.Hls || !Hls.isSupported()) {
    setStatus('This browser does not support HLS playback.');
    showOverlay('Playback not supported','Try opening this website in an updated Chrome browser.',false);
    return;
  }
  const hls = new Hls({enableWorker:true,lowLatencyMode:false,backBufferLength:30});
  state.hls = hls;
  hls.on(Hls.Events.MEDIA_ATTACHED,() => hls.loadSource(url));
  hls.on(Hls.Events.MANIFEST_PARSED,() => {
    setStatus('Stream loaded. Starting playback…');
    requestPlay();
  });
  hls.on(Hls.Events.ERROR,(_,data) => {
    if (!data.fatal) return;
    if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
      setStatus('Network/CORS error while loading stream. The stream server may block this website.');
      showOverlay('Stream connection failed','Network or CORS restriction from the stream server.',true);
    } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
      setStatus('Media decoding error. Trying recovery…');
      showOverlay('Recovering stream','The video format caused a decoding error.',false);
      hls.recoverMediaError();
    } else {
      setStatus('Stream unavailable. Check whether the playlist source is online.');
      showOverlay('Stream unavailable','The server did not provide a playable stream.',true);
      hls.destroy();
      state.hls = null;
    }
  });
  hls.attachMedia(video);
}
function chooseChannel(id) {
  const channel = channels.find(item => item.id === id);
  if (!channel) return;
  state.selected = id;
  $('playerSection').classList.remove('hidden');
  $('playingTitle').textContent = channel.name;
  $('playingCategory').textContent = channel.category;
  $('playerLogo').innerHTML = `<img src="${escapeHTML(channel.logo)}" alt="" referrerpolicy="no-referrer" data-fallback="${escapeHTML(initials(channel.name))}">`;
  const playerImg = $('playerLogo').querySelector('img');
  attachLogoFallback(playerImg);
  stopStream();
  playStream(channel.stream);
  render();
  $('playerSection').scrollIntoView({behavior:'smooth',block:'start'});
}
function setCategory(category) {
  state.category = category;
  renderFilters();
  render();
}
$('grid').addEventListener('click',event => {
  const card = event.target.closest('[data-id]');
  if (card) chooseChannel(card.dataset.id);
});
$('filters').addEventListener('click',event => {
  const button = event.target.closest('[data-filter]');
  if (button) setCategory(button.dataset.filter);
});
$('search').addEventListener('input',event => {
  state.query = event.target.value.trim();
  render();
});
$('reset').addEventListener('click',() => {
  state.query = '';
  $('search').value = '';
  setCategory('All');
});
$('closePlayer').addEventListener('click',() => {
  stopStream();
  state.selected = null;
  $('playerSection').classList.add('hidden');
  render();
});
$('retry').addEventListener('click',() => {
  const channel = channels.find(item => item.id === state.selected);
  if (!channel) return;
  stopStream();
  playStream(channel.stream);
});
function stepChannel(direction) {
  const current = channels.findIndex(channel => channel.id === state.selected);
  const next = current < 0 ? 0 : (current + direction + channels.length) % channels.length;
  chooseChannel(channels[next].id);
}
$('prev').addEventListener('click',() => stepChannel(-1));
$('next').addEventListener('click',() => stepChannel(1));
video.addEventListener('playing',() => {
  $('placeholder').classList.add('hidden');
  setStatus('Playing live stream.');
});
video.addEventListener('waiting',() => setStatus('Buffering stream…'));
video.addEventListener('error',() => {
  if (!state.selected) return;
  const code = video.error ? video.error.code : 0;
  const messages = {
    1:'Playback was interrupted.',
    2:'Network error while downloading the stream. Check stream server/CORS.',
    3:'The stream was received but could not be decoded.',
    4:'This stream format or URL is not supported by the browser.'
  };
  const message = messages[code] || 'Playback failed. The stream may be offline or blocked.';
  setStatus(message);
  showOverlay('Unable to play channel',message,true);
});
renderFilters();
render();
