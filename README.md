# Kafi TV — Live Television

A lightweight IPTV web interface built with HTML, CSS and Vanilla JavaScript.

## Features
- Loads the 13 channels from the supplied `Playlist.m3u` data.
- Displays channel name, category and logo URL from the playlist.
- Search and category filters.
- Responsive channel guide and on-demand player panel.
- HLS.js playback with native HLS fallback.
- Logo fallback initials and clearer playback/network error messages.

## Files
- `index.html` — page structure and video player.
- `style.css` — responsive interface.
- `app.js` — playlist data, channel rendering and playback logic.

## Playback note
Actual playback depends on the stream provider being online and allowing cross-origin (CORS) requests from this website. A website-side change cannot bypass restrictions imposed by the stream provider.

## Deploy
Enable GitHub Pages for the `main` branch and open the published site over HTTPS.
