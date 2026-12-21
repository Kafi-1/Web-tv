# KaFi TV — Live Television

A premium, mobile-first IPTV web app built with HTML, CSS and Vanilla JavaScript. Hosted as a static site (GitHub Pages friendly) with PWA support.

## Features

- Loads channel data dynamically from `https://coffe.kafi-tv.xyz.ci/playlists.m3u`
- **Auto-refreshes the playlist every 4 minutes** so short-lived stream tokens stay fresh
- Search, category filters, favourites and recently watched channels
- Responsive cinematic dark UI with slide-out navigation
- HLS.js playback with native HLS fallback (Safari / iOS)
- Custom player: play/pause, volume, brightness, fullscreen, PiP, aspect ratio, reconnect
- Left/right touch gestures for brightness / volume
- Keyboard shortcuts: Space/K play, ← → channels, M mute, F fullscreen, / search
- **PWA**: installable, offline app shell, theme-color, manifest
- Security: CSP meta, HTML escaping, no credentials on media fetches, frame-ancestors none
- Deep links: `?c=channelId` opens a channel

## Update channels

The site fetches the remote playlist on load and every ~4 minutes while the tab is visible. Update the playlist at the configured URL to change channels. Its server must allow CORS.

## Files

| File | Role |
|------|------|
| `index.html` | Layout, player, settings, CSP |
| `style.css` | Dark cinematic theme & responsive layout |
| `core.js` | State & helpers |
| `playlist.js` | M3U fetch, parse, grid render, auto-refresh |
| `player-hls.js` | HLS / native playback |
| `channels.js` | Select, favorites, views |
| `player-controls.js` | Drawer, settings, gestures |
| `app.js` | Events, keyboard, PWA install |
| `manifest.webmanifest` | PWA manifest |
| `sw.js` | Service worker (app shell only — never caches live streams) |
| `icons/icon.svg` | App icon |

## Playback limitations

Actual playback depends on each stream being online and allowing browser playback / CORS. Tokens are managed by the remote playlist service. PiP and orientation lock depend on the browser/device.

## Deploy

1. Push to GitHub
2. Enable **GitHub Pages** for the `main` branch (or `/docs`)
3. Optional: set custom domain in `CNAME` (currently `live.kafi-tv.xyz.ci`)
4. Open the site over **HTTPS**

## Local test

Serve over HTTP(S), not `file://` (service worker and CORS need a real origin):

```bash
npx serve .
# or: python -m http.server 8080
```
