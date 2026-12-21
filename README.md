# Kafi TV — Live Television

A responsive IPTV web app built with HTML, CSS and Vanilla JavaScript.

## Features
- Loads channel data dynamically from `https://coffee.kafi-tv.xyz.ci/playlists.m3u`. Channel names, logos, categories, channel numbers and stream URLs are not hardcoded in JavaScript.
- Search, category filters, favourites and recently watched channels.
- Responsive home screen with a slide-out navigation menu.
- HLS.js playback with native HLS fallback.
- Custom player controls: play/pause, volume, brightness, fullscreen, Picture-in-Picture, aspect ratio and reconnect.
- Left/right touch gestures adjust video brightness/volume on supported touch devices.
- Settings for default volume, brightness and preferences.

## Update channels
The website fetches the remote playlist on page load. Update the playlist at the configured URL to change channels. Its server must allow cross-origin (CORS) requests from the website; relative stream URLs are resolved against the remote playlist URL.

## Files
- `index.html` — app layout, navigation, player and settings.
- `style.css` — responsive interface and player styling.
- `app.js` — navigation and playback controls.
- `playlist.js` — remote playlist URL, M3U parsing and channel rendering.

## Playback limitations
Actual playback depends on each stream being online and allowing browser playback/CORS. PiP depends on browser/device support. Brightness changes the video image only; a normal website cannot change the phone's system brightness.

## Deploy
Enable GitHub Pages for the `main` branch and open the site over HTTPS.