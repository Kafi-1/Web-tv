# Kafi TV — IPTV Frontend v1

Responsive IPTV website frontend built with plain HTML, CSS and Vanilla JavaScript.

## Files
- index.html — app layout and login modal
- style.css — responsive dark interface
- app.js — channel UI, search, categories, favorites, demo account and HLS player integration

## Features
- Responsive desktop and mobile layout
- Channel search, category filters and sorting
- Favorites saved in browser localStorage
- Demo login, signup and logout interface
- HLS.js integration point (native HLS where supported)

## Run
Open index.html in a browser or enable GitHub Pages for this repository.

## Important
The included channels are placeholders and have no stream URLs. The login is frontend-only demo behavior; it is not secure authentication and must not be used to protect private content. No real passwords are stored.

## Next step
Connect an authorized M3U or JSON playlist by mapping channel name, group/category and stream URL into the channel data array in app.js.
