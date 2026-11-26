# Flood & Water Guide – Eastern Ethiopia

A mobile app (installable, offline-capable web app) for people who can't use the full
[Eastern Ethiopia Flood Hazard Explorer](https://east-ethiopia-flood-dashboard.netlify.app/).
It is built by the ESA–Future Earth project at Haramaya University (grant ESA-545-2025-03).

**Open it:** https://dodokal.github.io/flood-guide-app/

- **My area**: pick a woreda or use GPS. You get the flood-risk level, heavy-rain numbers from the nearest station, projected wet-season rain, groundwater and farming, and what to do.
- **Maps**: flood risk today, future rain, and the four groundwater and urban-agriculture layers.
- **Report a flood**: date, GPS, flood type, depth, duration, impacts, photos and reporter. Reports are saved on the phone and shared by WhatsApp, Telegram or email, as a message or as a CSV table plus photos.
- **Languages**: English, Afaan Oromoo, Amharic and Somali. The non-English languages are drafts under review, in `i18n.js`.
- **Offline**: works without internet after the first visit.

## Install on a phone
- **Android (Chrome)**: menu ⋮ → **Install app**. To make an APK or Play Store package, enter the link above at https://www.pwabuilder.com → Package for stores → Android.
- **iPhone (Safari)**: Share → **Add to Home Screen**.

## Data
The files in `data/` are a copy of the dashboard's data. Keep them in step with the dashboard:
`woredas.json`, `woreda_stats.json`, `raster_bounds.json`, `recommendations.json`, and nine map layers (`current.png`, `rain_ssp*_20*.png`, `gw_*.png`).
Sources: Yasin et al. (2026) *Scientific Reports* (doi:10.1038/s41598-026-75406-2) and the project's papers on flood susceptibility, extreme rainfall and groundwater for urban agriculture.

## Updating
1. Edit the files, or replace those in `data/`.
2. Raise `SHELL` in `sw.js` (`fwg-shell-v1` → `fwg-shell-v2`) and `VERSION` in `app.js`.
3. Commit. GitHub Pages republishes within a minute, and installed apps update on their next online visit.

Privacy: [privacy.html](privacy.html). The app stores reports only on the phone and sends nothing unless the user taps Share.
