# Timeline Calculator maintenance

This repository is the master source. Read current files before changes.

- Browser-only, app with bundled Leaflet. Keep all location history on-device. No analytics, remotely loaded scripts, or history uploads. Optional map tiles may load only on explicit map opening, from OpenStreetMap, or from MapTiler (streets and satellite) only when a domain-restricted key is configured; retain attribution and provider policy compliance. Address search may use OpenStreetMap Nominatim only inside the open map, only when the user submits a search (no search-as-you-type), at most one request per second, with results cached and Nominatim/OpenStreetMap attribution shown; send only the typed query and current map view, never history, results, names or settings. No other map providers or provider scripts.
- Edit the sources: index.template.html (markup), app.css (styles), app.js (UI and app logic), core.js (calculation engine), hebrew.js (Hebrew dates, form and PDFs), map-controls.js (map dialog). Run `node build.js` to regenerate BOTH index.html and Timeline-Calculator.html. Never edit generated HTML alone.
- Run `node --test tests/core.test.js` after calculation changes. Tests must cover actual user-visible counting rules.
- Run `node --test tests/app.e2e.js` (after building) after UI changes; it needs Playwright with Chromium.
- Keep GitHub Pages buildless: main branch, repository root, .nojekyll.
- Never commit Timeline exports, attendance CSV, settings with personal coordinates, credentials, or real user history.
- Offline downloads must contain clean app source only, never runtime DOM containing private location information.
- Update version in README when releasing changes and describe any compatibility limitations honestly.

