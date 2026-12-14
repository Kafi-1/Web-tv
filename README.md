# Kafi TV — Live Television

A responsive IPTV web app built with HTML, CSS and Vanilla JavaScript.

## Features
- Loads channel data dynamically from the root `playlist.m3u` file. Channel names, logos, categories, channel numbers and stream URLs are not hardcoded in JavaScript.
- Search, category filters, favourites and recently watched channels.
- Responsive home screen with a slide-out navigation menu.
- HLS.js playback with native HLS fallback.
- Custom player controls: play/pause, volume, brightness, fullscreen, Picture-in-Picture, aspect ratio and reconnect.
- Left/right touch gestures adjust video brightness/volume on supported touch devices.
- Settings for default volume, brightness and preferences.

## Update channels
Edit only `playlist.m3u` in the repository root. Add, remove or update standard M3U `#EXTINF` entries and their stream URL lines. The website fetches the playlist on page load; refresh the site after committing a playlist update.

## Files
- `index.html` — app layout, navigation, player and settings.
- `style.css` — responsive interface and player styling.
- `app.js` — M3U parser, rendering, navigation and playback controls.
- `playlist.m3u` — single source of truth for channel data.

## Playback limitations
Actual playback depends on each stream being online and allowing browser playback/CORS. PiP depends on browser/device support. Brightness changes the video image only; a normal website cannot change the phone's system brightness.

## Deploy
Enable GitHub Pages for the `main` branch and open the site over HTTPS.