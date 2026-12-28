# Timeline Calculator

[Source repository](https://github.com/Yosefbogo/timeline-calculator) · [Download the single-file app](https://github.com/Yosefbogo/timeline-calculator/raw/refs/heads/main/Timeline-Calculator.html)

Version 2.9.1 — Hebrew dates first in Kolel results, Download Duch; different hours on one weekday (Kolel Friday Nigla Aleph 11–12); totals shown in hours and minutes; GPS-only days no longer flagged for review; Chanukah and Lag BaOmer flagged; holiday and fast-day flags; clearer review; one-day schedule changes for fast days and short days; faster with years of history; keyboard map selection; each time block has its own days; accessibility pass; code cleanup and bug fixes; spelled Kolel (one L) throughout; redesigned place step; Kolel preset counts breaks of up to 10 minutes as present; count short breaks as present; two-column results on computers; GPS uncertainty in feet; truer iPhone how-to video in the guide; place columns in CSV exports; full-screen how-to videos; Android and iPhone how-to videos in the guide; Kolel Menachem preset and first-visit choice; map address search; radius in feet; cleaner download names; two modes: Regular hours (CSV or a simple English PDF) and Kolel (sedarim and the Hebrew monthly form); name field above the downloads; clearer layout on phones; built-in guide, privacy and terms page; mobile-first four-step app, printable Hebrew monthly form, Hebrew months, local processing, CSV exports, optional offline app.


A standalone browser app that turns Google Timeline JSON into location hours CSV files. No AI, backend, API keys, account, npm install, or paid service required. The optional street map needs internet; calculation stays local. Choose any location, radius, timezone, weekdays, and 1–12 named time blocks. A kolel preset is included.

## Redesign preview

`/redesign/` is a test version of a new screen layout on the same calculation engine, with its own saved settings. Build it with `node redesign/build.js` (after changing shared sources too).

## Run it now

1. Unzip this folder.
2. Open `index.html` in Chrome, Edge, Firefox, or Safari. Desktop Chrome is recommended for large exports. If your browser blocks local background workers, serve the folder with `python3 -m http.server 8765` and open `http://localhost:8765`.
3. **1 File:** choose your Timeline JSON file, or tap **Try it with demo data** for fictional examples.
4. **2 Place:** tap **Choose on map** and tap your building, pick a frequent place from your file, or enter coordinates.
5. **3 Hours:** choose **Regular hours** or **Kolel** at the top, then choose your dates (a month, all dates, or custom; Kolel mode offers Hebrew months), then set your time blocks and days. Tap **Calculate hours**.
6. **4 Results:** tap any day to review or correct it, type your name, then download. Regular hours: **Download CSV** or **Download PDF** (an English timesheet). Kolel: **Download Duch** (the Hebrew monthly form as a PDF) or the CSVs.

The file is read locally. The app does not send location history anywhere. The original JSON file is unchanged. There are no analytics. Leaflet 1.9.4 is bundled with the app (BSD-2-Clause; see vendor/LEAFLET-LICENSE). Street tiles load from OpenStreetMap only after opening the map. The tile provider sees viewed map areas and IP address; Timeline history is never sent. Address search in the map sends only the typed words to OpenStreetMap's Nominatim, and only when you tap Go. Settings, including kolel coordinates, are saved in your browser when you calculate with real data. History and review edits live only in the open tab: export your results before reloading or closing it. Clear loaded history terminates the worker and removes loaded history/results from the UI. Reset saved settings removes the saved settings.

## Publish on GitHub Pages later

1. Create a repository, e.g. `kolel-hours`.
2. Upload this folder's **contents** to the repository root. `index.html` must be at the root, rather than inside a second folder. Never upload your personal Timeline JSON, settings export, or attendance CSV.
3. Open the repository's **Settings → Pages**.
4. Under Build and deployment, select **Deploy from a branch**, choose your main branch and **/(root)**, then save.
5. GitHub shows the published URL after deployment. Share that URL with friends. Each person's file is processed on their own device; each has separate settings.

Official setup reference: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

Only `index.html` is required to host the app. `Timeline-Calculator.html` is the identical standalone file with a friendly download name. The website also has a Download offline app button; it saves a clean copy of the app, excluding settings, history, results, and edits. Downloaded copies do not update themselves; download again for updates. Other files support development, tests, and licensing. No ChatGPT hosting dependency is required. The master source repository is https://github.com/Yosefbogo/timeline-calculator. Enable Pages from main / root to publish the web app. Changes committed to that publishing branch are automatically republished by GitHub.

## Kolel mode (optional)

Choosing **Kolel** in step 3 fills in these sedarim and their days, shows Hebrew dates and Hebrew months, and makes the PDF the kolel's Hebrew monthly form. Switching back to **Regular hours** restores the general blocks if the kolel sedarim were left unchanged. Saved settings from earlier versions that use the kolel sedarim open in Kolel mode.


- Chassidus: 08:00–09:00
- Nigla Aleph: 11:00–14:00
- Nigla Beis: 15:30–19:00 (as printed on the kolel's monthly form)
- Chassidus Sunday–Friday; Nigla Aleph Sunday–Thursday 11:00–14:00 and Friday 11:00–12:00; Nigla Beis Sunday–Thursday
- America/New_York timezone, including DST
- 20 meter default matching radius (the app's general default); 5 minute maximum gap for GPS interpolation; 100 meter maximum reported GPS uncertainty

The general default names are Morning, Midday, and Afternoon, each Sunday–Friday. All names, times and days are editable. Schedules must be non-overlapping and within one calendar day. This version supports 1–12 named time blocks, each counted on its own chosen weekdays. A block can have different hours on chosen weekdays (*+ Different hours on one day*). Overnight blocks are not supported. Holidays and other exceptions can be corrected during daily review.

## How counting works

1. A Timeline visit matches if its coordinates are within the chosen radius.
2. Raw timed GPS/path points can establish additional stays, including segments mislabeled as travel. Consecutive in-radius points count the time between them only if their gap is within your maximum; poor-accuracy or offsite points interrupt the chain. An isolated point earns no time. Unknown reported accuracy is accepted as an estimate.
3. Overlapping evidence is merged so a minute is counted only once. A matching Timeline visit can cover a raw GPS gap, but this is explicitly flagged for review. The app does not automatically override a visit label with every conflicting GPS point, interpolate arbitrarily long GPS gaps, or infer arrival from an isolated point.
4. Each stay is intersected with each scheduled seder. Davening/lunch outside seder windows are excluded. Separate stays remain separate; gaps between them are deducted.
5. Actual arrival/departure describe source stay boundaries. A continuous morning stay may therefore appear under both morning sedarim, matching the reference sheet.
6. Every day starts unreviewed. No evidence is marked as **no matching location evidence**, not proven absence. Daily review allows manual credited intervals and notes; it preserves original actual boundaries where available.

This is an attendance estimation tool. Being within a radius does not prove that someone was in a particular building or learning. Check uncertain days before submitting attendance.

## Exports

**Sheet CSV:** dynamic columns based on your named time blocks. With the three-block kolel preset, these match the original 14 columns: Day; each seder's credited Start/End; each seder's Actual Arrive/Leave; Notes. A split seder is represented by its first/last credited boundary with a note about gaps. Therefore subtracting its Start from End in a spreadsheet will overcount breaks.

**Detailed intervals CSV:** one row per uninterrupted credited interval, with date, seder, credited start/end, minutes, and notes. Use this file for accurate sums after breaks. Dashboard totals also deduct breaks. Missing/zero days appear in the sheet CSV; they have no credited interval rows in the detailed export. Times in CSV use the chosen timezone. Minute values retain two decimals; the dashboard rounds hours to two decimals.

CSV quotes and formula-leading cells are escaped. Names/notes from imported history are inserted as text, not HTML.

## Supported JSON layouts

- `semanticSegments`: `visit.topCandidate.placeLocation`, segment start/end, and `timelinePath` timed points
- Legacy `timelineObjects`: `placeVisit.location` with `duration` and activity `simplifiedRawPath.points`
- `locations`: timed latitudeE7/longitudeE7 points (old Takeout Records)
- `rawSignals`: positions containing LatLng/latLng and timestamps
- Top-level record arrays with supported visits or paths
- Multiple recognized arrays in one object are processed together

Coordinate readers support geo strings, latitude/longitude objects, latitudeE7/longitudeE7 and latE7/lngE7. Path times may be explicit timestamps or minute offsets from segment start. Untimed waypoints are ignored rather than assigned invented times. This is deliberately not a universal parser for every JSON file: unsupported or empty layouts produce a visible error.

The user's original export was not supplied. Compatibility is based on implemented formats and synthetic fixtures, not validation against that specific file.

## Large files and verification

JSON parsing, normalization, and calculations run in a background Web Worker so the main UI stays responsive. The full JSON is parsed in memory, not streamed. Large files require more memory than their on-disk size; on memory-constrained phones, use a computer. The normalized history stays in the worker so changing a radius or schedule does not reread the file.

Validated with 30 calculation tests, 17 end-to-end browser tests and the demo import → calculate → review workflow in Chrome. A synthetic 76.9 MiB file containing 240,000 timed points parsed and calculated in approximately 0.42 seconds on the development machine. This is not a phone benchmark or a guarantee for real exports; file layout and hardware affect time and memory.

## Develop

Requirements for development checks only: Node.js 18+.

```sh
node build.js
node --test tests/core.test.js
node --test tests/app.e2e.js   # needs Playwright + Chromium and Python 3; skipped if Playwright is missing
node tests/benchmark.js
```

Source files: `index.template.html` (markup), `app.css` (styles), `app.js` (interface and app logic), `core.js` (parsing/calculation engine), `hebrew.js` (Hebrew dates, monthly form, PDFs, file names), `map-controls.js` (map dialog and search). `media/source/` holds the iPhone how-to video's source. Run `node build.js` after changes to regenerate the standalone `index.html`, then commit the source files and both generated HTML files. `build.js` regenerates both names from the same source. The template alone is not the runnable app.

## License

MIT. You may share, modify, and publish this app. No personal location history is included.


### 1.1.1

Fixed mobile results expanding the page after calculation. Wide tables scroll horizontally inside their card; the rest of the page retains the phone width.


### 1.2.0 — map area selection

Click **Choose on map** in the hosted app. Select **Pin + circular radius**, tap a building, and change the radius using the slider or meter field. Or select **Rectangle / square**, tap two opposite corners, then drag the handles to resize. Tap **Use this area**, then **Calculate hours**. Cancel leaves your settings unchanged.

Rectangles use exact latitude/longitude bounds for visits and raw GPS; circle mode uses meter distance. Settings export/import preserves the shape. Changing coordinates manually or selecting a Timeline place switches back to circle mode. Rectangles crossing the international date line are unsupported. Radius does not affect rectangle matching.

Street-map loading is enabled on HTTP/HTTPS pages only because the public tile provider requires a web Referer. For downloaded file:// copies, select the area on the website, export settings, and import them into the offline copy; both circles and rectangles calculate offline. No bulk tile downloading, prefetch, or offline street-map caching is provided.

Edit map-controls.js for picker behavior. build.js embeds it and the vendored Leaflet code/CSS into both generated HTML files.


### 1.3.0 — easier map selection

- Shape is a one-tap Circle / Rectangle toggle. Switching shapes keeps your spot: a pin becomes a square around it, and a rectangle becomes a circle at its center.
- Circle: tap to drop or move the pin, drag the white edge dot to resize, or use the slider/meter field. The size and coordinates are shown live.
- Rectangle: tap one corner, then the opposite one (on a computer a dashed preview follows the pointer). Drag any of the four corners to resize, or the middle handle to move it. Stray taps no longer erase a finished rectangle; use **Start over**.
- **Paste coordinates or a Google Maps link** to jump there. Accepts `40.67, -73.94`, degrees/minutes/seconds, `geo:` links and full Google Maps URLs. Short `maps.app.goo.gl` share links contain no coordinates and are not supported. The text is read on your device and not sent anywhere.
- **My location** uses your device's location (with permission) to place the selection; it is not sent anywhere, though tiles for that area then load from OpenStreetMap as usual. Requires the HTTPS site.
- Larger drag handles for phones; the map fills the screen on small devices.
- Pasting coordinates or a Google Maps link into the Latitude or Longitude field fills both, which also works in the offline file:// copy where the street map is unavailable.
- Fixed: **Zoom to selection** failed for circles; **Try with demo data** produced no hours if a rectangle was saved; build.js could corrupt the app when embedded code contained `$'`-style text.


### 2.0.0 — mobile-first redesign

The former design preview B is now the app at the site root. `/preview-a/` and `/preview-b/` redirect to it.

- **Four steps on one page:** File → Place → Hours → Results. Finished steps fold into a one-line summary with a *Change* link, and a main button pinned to the bottom of the screen always does the next step.
- **Uniform icons:** emoji icons were replaced with built-in drawn icons, so buttons look the same on Android, iPhone and computers.
- **Place:** a single place card (no decorative map), your three most frequent Timeline places as tappable rows, and a full-screen map with a short bottom panel. The map opens on your most frequent place; dropping a pin zooms to street level.
- **Radius:** the default is now **20 m** (was 80 m). The map slider is logarithmic: 4 m at the left, 20 m in the middle, 100 m at the right; larger values can be typed or dragged on the map. Saved settings keep their previous radius. A small circle can miss Timeline visits that Google recorded at the place's own point a few dozen meters away; if a calculation finds nothing and a frequent place lies just outside the circle, the app says so.
- **Printable monthly form (Save as PDF):** *Print monthly form* produces the kolel's monthly report sheet (בחודש, בשבוע, then כניסה / יציאה / הסיבה for each seder, למדתי החודש, and both signature lines), pre-filled with credited arrival/departure times. One landscape Letter page per Hebrew month; breaks inside a seder are noted in הסיבה. Choose *Save as PDF* in the print window (iPhone: Share → Save to Files). Your name, form title and subtitle are saved on the device; *Use kolel preset* fills the kolel's title. Print layout can vary slightly between browsers, especially iPhone Safari.
- **Hebrew dates:** a custom Dates dropdown (All dates, Hebrew months, Custom dates) fills the date range with a Hebrew month's civil dates, and results show Hebrew dates. Uses the browser's built-in Hebrew calendar; each row is the civil (daytime) date, not sunset-based. Very old browsers without Intl Hebrew calendar support hide these features.
- **Map styles:** OpenStreetMap's standard map by default (no key). Setting a free MapTiler key, restricted to the site's address, in `MAPTILER_KEY` in `app.js` switches to MapTiler Streets and adds a Map / Satellite switch. Tile providers see viewed map areas and IP address; tiles load only after opening the map.
- **Kolel preset:** Nigla Beis corrected to 15:30–19:00 to match the printed form.
- CSV exports, settings export/import, offline download and the counting rules are unchanged.


### 2.1.0 — guide, privacy & terms

- Explanations, warnings and privacy notes that were scattered across the page now live in one **Guide, privacy & terms** sheet, opened from the footer links (Guide · Privacy · Terms), from *How do I get this file?* in step 1, and from *How hours are counted* under the results. It also works in the offline app. Direct links: `#guide`, `#privacy`, `#terms`.
- The steps keep only their headings and controls; status and map messages are shorter.
- Each of the four steps has its own subtle color (green, blue, sand, lavender) so it is clear which step you are in.
- A small **Clear** link next to Your place removes the chosen place, including from saved settings.
- The terms state that results are estimates provided without warranty (MIT License), that users are responsible for what they submit, and that the app is not affiliated with Google, any kolel, OpenStreetMap or MapTiler. They are plain-language terms, not reviewed by a lawyer.

### 2.2.0 — monthly form downloads as a PDF

- **Download monthly form (PDF)** replaces *Print monthly form*. The PDF is drawn and assembled on your device (no library, no upload) and saved straight to your downloads: one landscape Letter page per Hebrew month, named like `monthly-form-2026-11-02-to-2026-11-06.pdf`.
- Each page is a high-resolution image (about 216 dpi, lossless grayscale), so it prints sharply but its text cannot be selected or searched. Browsers without CompressionStream (older Safari before 16.4) get a high-quality JPEG page instead. A typical month is about 80–100 KB.

### 2.2.1 — design fixes

- Full times on phones, one line per block in day rows, no duplicate download button, clearer summary labels, sentence-case labels, two-letter day buttons.

### 2.3.0 — Regular hours and Kolel modes

- Step 3 starts with a choice: **Regular hours** or **Kolel**. Kolel fills in the sedarim and Friday rule and replaces the old *Use kolel preset* link.
- Regular hours: the main download is **Download CSV**; **Download PDF** makes a plain English timesheet (portrait Letter, one row per day with each block's times, hours, notes and the total), built on the device like the monthly form. Hebrew dates and Hebrew months are hidden; the dates menu lists calendar months.
- Kolel: the main download stays **Download monthly form (PDF)**, the Hebrew form.
- The name now has its own box above the download buttons instead of being hidden under *Form details*. In Kolel mode, downloading without a name asks once; tap again to leave it blank. The form title stays under *Form title*.
- Fix: when a custom date range or month was saved, saved time blocks and days were not restored on reload.
- Compatibility: like the monthly form, the English PDF is an image, so its text cannot be selected or searched.
- Monthly form: all 30 rows stay. Cells that are not counted are shaded with diagonal lines: unselected days (Shabbos), Friday's later sedarim when only the first counts, and ל in a 29-day month. A plain blank cell now only means no attendance was found. Days of the month outside the chosen dates stay blank.

### 2.9.1 — Hebrew dates first

- Kolel results: the Hebrew month leads the summary box with the English dates smaller under it, and each day shows the weekday, the Hebrew day large and the English date small.
- The Kolel download button reads *Download Duch*.
- Compatibility: display only; the PDF and CSV are unchanged.

### 2.9.0 — Different hours on one weekday

- Each time block has *+ Different hours on one day*: pick a weekday and its own hours (e.g. Fridays 11:00–12:00). Those are that weekday's usual hours, not a schedule change.
- Kolel preset corrected: on Friday, Chassidus as usual, Nigla Aleph 11:00–12:00, no Nigla Beis. Saved Kolel settings that still had the old preset (no Nigla Aleph on Friday) are updated when the app opens.
- Overlap checks now look at each weekday's real hours, so blocks that never meet on the same day no longer clash.
- Compatibility: older versions ignore the weekday hours in a settings file and would use the block's normal hours on that day.

### 2.8.3 — Hours and minutes

- The results total now reads like *15 hours 48 minutes* instead of *15.80 hours*, and each day reads like *7h 23m* instead of *7.4h*.
- Compatibility: CSV and PDF downloads still give decimal hours (15.80), which spreadsheets can add up.

### 2.8.2 — GPS-only days

- The yellow *GPS estimate* tag is now a grey *From GPS points* tag, and those days no longer count in *to review*. All results come from phone location; the tag only says the times were connected from GPS pings by the app rather than taken from a visit Google saved. Yellow now means no evidence or gaps.
- Compatibility: no change to hours, settings or exports.

### 2.8.1 — Chanukah and Lag BaOmer

- *Flag Jewish holidays and fast days* now also flags the eight days of Chanukah and Lag BaOmer. Rosh Chodesh stays unflagged (a regular kolel day).
- Compatibility: no change to settings or results; only more days get the purple tag.

### 2.8.0 — Holiday flags and clearer review

- New setting in step 3, *Flag Jewish holidays and fast days* (on with the Kolel preset, off for Regular hours). Days in your results that are Yom Tov, Chol Hamoed, a fast day (moved off Shabbos where the halacha does), Erev Rosh Hashanah, Erev Yom Kippur, Erev Sukkos, Erev Pesach, Erev Shavuos, Purim, or Yud-Tes Kislev, Yud Shvat, Gimmel Tammuz and Yud-Beis/Yud-Gimmel Tammuz get a purple tag. They are also listed in a *Jewish calendar* box above the days, each with *Change schedule*, which opens that day's schedule change ready to edit. Diaspora dates; Rosh Chodesh is not flagged (2.8.1 added Chanukah and Lag BaOmer).
- *To review* now counts only days that need a look (no location evidence, gaps, or a flagged holiday whose schedule was not changed), instead of every day. *Only show days to review* uses the same rule.
- *What do the tags mean?* under the results explains each tag. A *No seder at all this day* shortcut sets every seder off for a day.
- Compatibility: holiday dates come from the browser's Hebrew calendar; on a browser without it, nothing is flagged. *Reviewed* marks still last until the next calculation.

### 2.7.0 — One-day schedule changes

- Fast days and short days: in a day's review, *Change this day's schedule* lets you change any seder's times or mark it *No seder* for that date only (e.g. Nigla Aleph 11:00–12:30 and no Nigla Beis on a fast day). Only that day is recounted; reviews of other days are kept.
- The day is tagged *Schedule changed*, its note lists the change, cancelled sedarim are shaded on the Hebrew monthly form, and the simple PDF and CSV show the note.
- Changes are saved on the device with your settings (dates and times only, never location history), kept when you recalculate or load a newer file, and included in exported settings files. *Back to the usual schedule* removes one.
- Fixed: correcting a day's times used the old Friday setting to decide which blocks could be edited; it now follows each block's days and the day's schedule.
- Compatibility: no fast days are detected automatically; each change is entered by hand. Re-applying a change recounts that day from the file, replacing any manual correction made to that same day. Settings files with day changes open in older versions, which ignore the changes.

### 2.6.1 — Speed and map keyboard use

- Calculating many years at once is much faster: on a synthetic five-year file (111 MB, 800,000 GPS points) with a phone-speed CPU, "All dates in file" dropped from about 7.5 seconds to about 1.3 seconds. Results are identical to before (checked on the same file).
- How: date formatters are created once instead of thousands of times, each day finds its stays by binary search instead of scanning them all, and day cards off screen are not laid out until scrolled to.
- Map: keyboard users can move the map with the arrow keys and press Enter to select its centre; after closing the map, focus returns to the page. The map pop-up passes the same axe (WCAG 2.2 AA) check as the rest of the app.
- Compatibility: no change to settings, results or exports. Reading the file itself still needs enough memory for the whole JSON; very large exports (several hundred MB) may still be too much for older phones, and the app says so when it stops.

### 2.6.0 — Days per time block, accessibility

- Each time block now has its own row of days (S M T W T F S) under its times. This replaces the single Days row and the "Fridays: count the first time block only" switch. The Kolel preset sets Chassidus to Sunday–Friday and both Nigla sedarim to Sunday–Thursday; the summary reads "Sun–Fri (Fri: Chassidus only)".
- A clearer message when only an end date is entered and it falls before the file begins (or only a start date after it ends).
- Accessibility: stronger text contrast for small grey text, Hebrew text marked as Hebrew for screen readers, block controls named after their block, visible keyboard focus in the dates menu, block names and map search, errors announced immediately and messages no longer announced twice, reduced motion respected for scrolling and animations. Checked with axe (WCAG 2.2 AA) on phone and computer layouts.
- Compatibility: older saved settings and settings files (one day list plus the Friday switch) are converted automatically, including the Friday rule. Settings files saved by 2.6 use per-block days and give a different result in older versions, which ignore them.

### 2.5.4 — Cleanup and fixes

- Code: styles and app logic moved out of the page template into `app.css` and `app.js`; the unused step-by-step layout and dead code removed; end-to-end browser tests added (`tests/app.e2e.js`).
- Trying the demo no longer replaces your saved place, time zone or dates: they come back when the demo is removed or a real file is loaded.
- Removing or replacing the file while hours are calculating no longer leaves the app stuck on "Calculating…", and a result from settings changed mid-calculation is not shown.
- Kolel PDF: days outside the chosen dates are hatched like other uncounted cells, and the form stays readable with more than six blocks.
- The simple PDF's footer and the break setting's hint now say how short breaks were handled.
- Reset saved settings also removes the saved form name and the first-visit choice, as the guide says.
- "This month" in the dates menu follows your local date instead of UTC.
- Short-break allowance is capped at 60 minutes; importing the same settings file twice works; a place chosen on the map is saved right away.
- Address search keeps to at most one request per second even with quick repeated taps, and caches results per map area.
- Compatibility: saved settings and exports are unchanged. After Reset, the first-visit choice appears again.

### 2.5.3 — Kolel spelling

- "Kolel" (and Kolel Menachem) is now spelled with one L everywhere on the site, in the guide and in download names (`kolel-Cheshvan.pdf`).
- Compatibility: saved settings are unaffected; only the displayed text and new file names change.

### 2.5.2 — Place step redesign

- Step 2 shows one card for your place, with a small map picture, the name and size, and *Change on map* / *Clear* buttons. The chosen place is no longer listed a second time.
- *Or pick a place* lists Kolel Menachem and up to three frequent places from your Timeline; it hides when there is nothing else to pick.
- *Enter coordinates* is a small link that opens latitude, longitude and radius on one row.

### 2.5.1 — Kolel preset: short breaks

- Choosing Kolel (or Kolel Menachem in the first-visit pop-up) now sets *Count breaks of up to 10 minutes as present*. Switching back to Regular hours sets it to 0. Kolel settings saved before this update get 10 once; after that your own choice is kept.

### 2.5.0 — Short breaks, computer layout, feet

- New in step 3: *Count breaks of up to N minutes as present* (0 by default, up to 60). A break that long or shorter between two stays — stepping out briefly, or a short GPS gap — is credited instead of deducted, and the Kolel form no longer writes a הפסקה for it. The day's note says how many short breaks were counted. Longer breaks are still deducted. Saved with your settings.
- On a computer screen the results use two columns: the days on the left; the total, name and downloads on the right. Phones are unchanged.
- *Maximum reported GPS uncertainty* is now entered in feet (default 328 ft = 100 m). Settings still store meters, so saved and exported settings files keep working.
- Compatibility: a saved setting of 0 or an older settings file without the new option behaves as before (every break deducted).

### 2.4.5 — Truer iPhone how-to video

- The iPhone how-to video is redrawn after a real iPhone recording, in the same style as the Android one: dark-mode Google Maps → profile picture → Your timeline → ⋯ → Location & privacy settings → Export Timeline data → Save to Files → Downloads, Save → choose it in step 1 (22 s, no sound). It uses iPhone-style app icons and placeholders ("Your name", "Your town", "Contact", "Your file") instead of real names.
- The written iPhone steps in the guide now match it. Its source is `media/source/iphone-export.html`; `node media/source/render.js` re-renders it (needs Playwright, ffmpeg and the Inter font).
- Compatibility: Google Maps and iOS screens change with app and system versions, so yours may look slightly different.

### 2.4.4 — Place in CSV exports

- Both CSV exports (the daily sheet and the intervals file) now end with the place used, on every row: Area (Circle or Rectangle), Center latitude, Center longitude, Radius (ft), Radius (m), and the rectangle's North, South, East and West edges. Exports made with different circles, radii or rectangles can be compared without screenshots.
- Negative numbers such as longitudes are written as plain numbers (no leading apostrophe); other text starting with -, =, + or @ is still protected against spreadsheet formulas.
- Compatibility: the extra columns come after Notes, so anything reading the earlier columns by position still works; tools that expect exactly the old column count will see nine more.

### 2.4.3 — Full-screen how-to videos

- Tap the how-to video (or *Full screen*) to play it full screen. On Android it turns sideways to fill the screen; on iPhone it opens in the built-in video player, where you can rotate the phone. Back, or the player's close button, returns to the guide.
- Compatibility: some browsers don't allow turning the screen sideways automatically; rotate the phone by hand there.

### 2.4.2 — iPhone how-to video

- The guide now has an Android / iPhone switch above the how-to video. The iPhone video (20 s, no sound) shows Google Maps → profile picture → Your Timeline → ⋯ → Location and privacy settings → Export Timeline data → Save to Files, then choosing the file in step 1. iPhones and iPads open on the iPhone video, other devices on Android. Only the chosen video plays. Screens are illustrations, not real app screenshots; Google Maps menus can differ by app version.
- Compatibility: as before, the offline single-file copy has no videos and shows the written steps only.

### 2.4.1 — Android how-to video

- *How do I get this file?* now opens the guide on a short looping video (20 s, no sound) showing the Android steps: Settings → Location → Location services → Timeline → Export Timeline data → Continue → Save to Downloads, then choosing the file in step 1. It loads only when the guide is opened, plays only while it is open, and shows play controls instead of autoplaying when the phone asks for reduced motion. Screens are illustrations, not a real phone; menu names can differ by phone maker.
- Compatibility: the offline single-file copy does not include the video, so the guide there shows the written steps only.

### 2.4.0 — Kolel Menachem preset, map search, feet

- Fix: choosing Kolel Menachem in the first-visit pop-up (or switching mode, or tapping the preset) was not saved, so it was lost on the next visit. These choices are now saved right away (settings only, never history; not for demo data).
- The dates menu now comes after the Regular hours / Kolel choice, since that choice decides whether it lists English or Hebrew months; switching mode clears the dates so they are chosen again.
- The first-visit pop-up is centered on every screen, blurs the page behind it, and must be answered (Escape or Back brings it back).
- **First visit:** a short pop-up asks whether you're using the app for Kolel Menachem or regular hours. Kolel Menachem sets up the sedarim, the place and the Hebrew form in one tap. It appears once per device and never for people who already have saved settings.
- Phones: the step number sits beside each heading instead of in its own column with a line, and the side margins are narrower, so time blocks, day rows and buttons use the full width.
- Cleaner download names. Kolel mode: `kolel-Cheshvan.pdf`, `kolel-Cheshvan.csv`, `kolel-Cheshvan-intervals.csv` (several months: `kolel-Tishrei-Cheshvan`; more than three: `kolel-Teves-to-Kislev`). Regular hours: `hours-November-2026` for a whole month, otherwise e.g. `hours-Nov-2-6-2026` or `hours-Nov-28-to-Dec-3-2026`. Demo files end in `-demo`.
- The dates menu is now at the top of step 3 and starts empty ("Choose dates") on every visit, so dates are always picked on purpose; Calculate hours asks for them until they are. Earlier saved dates are no longer restored.
- Fix: CSV files began with an invisible marker (byte-order mark) that some apps show as "ï»¿" with stray quotes in the first cell. It is now left out unless the file contains non-English text such as Hebrew block names (where Excel needs it), and times use a plain space before AM/PM.
- **Map search:** the box at the top of the map now searches addresses with OpenStreetMap's Nominatim when you tap Go (it still accepts pasted coordinates and Google Maps links). Only the typed words, the visible map area (to favour nearby results) and, as with any website, your IP address are sent; never history, results or names. No search-as-you-type, at most one search per second, results cached for the page. Needs the website and internet, like the street map.
- Radius is shown and entered in feet (map, step 2 summary, and Enter coordinates). Saved settings still store meters, so earlier settings keep working; the GPS uncertainty limit under Advanced settings stays in meters, as Google reports it. Demo data always uses New York time, which it was recorded in.
- **Kolel Menachem preset** in step 2: a 19 m (62 ft) circle at 40.66863, -73.94208 (Kingston Ave & Union St), as placed on the map by a kolel member. Saved settings from the earlier estimated pin are moved to it. Choosing Kolel mode with no place set selects it. The street map now opens on Kolel Menachem (or, in Regular hours mode, on the most visited place in your file) instead of a zoomed-out view of Brooklyn.
- Fix: a saved rectangle (including the earlier COLO preset) disabled the radius box, so typing a radius did nothing. The radius box now always works and turns the place into a circle; the earlier COLO rectangle is converted to the Kolel Menachem circle on load; switching the map from Rectangle to Circle sizes the circle to the rectangle instead of reusing an old radius.
- Time zone now defaults to this device's time zone (Kolel mode sets America/New_York). Advanced settings is a small link with a one-line explanation instead of a full card.
- Phones: steps run edge to edge as colored bands instead of bordered cards.
