# Timeline Calculator maintenance

This repository is the master source. Read current files before changes.

- Browser-only, app with bundled Leaflet. Keep all location history on-device. No analytics, remotely loaded scripts, or history uploads. Optional map tiles may load only on explicit map opening, from OpenStreetMap (live app), CARTO basemaps built from OpenStreetMap data (previews), or MapTiler satellite when a domain-restricted key is configured; retain attribution and provider policy compliance. No other map providers or provider scripts.
- Edit core.js and index.template.html. Run `node build.js` to regenerate BOTH index.html and Timeline-Calculator.html. Never edit generated HTML alone.
- Run `node --test tests/core.test.js` after calculation changes. Tests must cover actual user-visible counting rules.
- Keep GitHub Pages buildless: main branch, repository root, .nojekyll.
- Never commit Timeline exports, attendance CSV, settings with personal coordinates, credentials, or real user history.
- Offline downloads must contain clean app source only, never runtime DOM containing private location information.
- Update version in README when releasing changes and describe any compatibility limitations honestly.

