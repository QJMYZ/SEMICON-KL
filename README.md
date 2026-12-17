# SEMICON Southeast Asia 2027 event guide

A phone-friendly event guide for SEMICON Southeast Asia 2027 (25 to 27 May 2027, MITEC, Kuala Lumpur), built on the same layout as the SEMIEXPO Viet Nam 2026 app.

Pages: Home (quick access, exhibition map, partners and sponsors), Programme, Speakers, Exhibitors A to Z, Sponsors, Venue Info, My Schedule, Visitor Survey link and Exhibition Map. The interface comes in English, Bahasa Melayu and Chinese.

All content lives in a Google Sheet, so any staff member can update the programme or exhibitor list without touching code.

## How it works

- Plain HTML, CSS and JavaScript. No build step, no server, no database.
- On load, the app reads each tab of the Google Sheet as CSV and keeps a copy on the visitor's phone. If venue Wi-Fi drops, people still see the last loaded information.
- "My Schedule" bookmarks are saved on each visitor's own phone. Nothing about visitors is sent anywhere.
- Until a sheet is connected, the app shows the sample data in the `data/` folder and a yellow "Sample data" notice.

## Setup (about 15 minutes)

### 1. Create the Google Sheet

1. Open Google Drive and upload `SEMICON SEA 2027 App Content Template.xlsx`.
2. Open it and choose File > Save as Google Sheets.
3. Select all cells on every tab and choose Format > Number > Plain text. This stops Google from changing times like 09:30 or booth numbers.
4. Click Share and set General access to "Anyone with the link" as Viewer.
5. Copy the sheet ID from the address bar. It is the long code between `/d/` and `/edit`.

Use a SEMI SEA company Google account for this, so the sheet stays with the team after the internship.

### 2. Connect the app to the sheet

Open `js/config.js` and paste the ID:

```js
sheetId: '1AbCdEfGh...',
```

Nothing else needs changing.

### 3. Put it online (Vercel, free)

1. Create a GitHub repository and upload everything in this folder.
2. Go to vercel.com, choose Add New > Project, and import the repository.
3. Framework preset: Other. Leave the build command empty. Click Deploy.
4. Vercel gives you a link like `semicon-sea-2027.vercel.app`. Share it or put it on a QR code at the venue.

Any static host also works (GitHub Pages, Netlify, Replit static deploy).

### Try it on your own computer

Browsers block the data files when you double-click `index.html`, so run a small local server from this folder instead:

```
python -m http.server 8000
```

Then open http://localhost:8000.

## Updating content

Edit the Google Sheet. Changes show up the next time someone opens or refreshes the app (and every 5 minutes if the app stays open in the background).

Tab by tab:

| Tab | What it controls | Notes |
| --- | --- | --- |
| Sessions | Programme and My Schedule | `day` as YYYY-MM-DD, times in 24-hour format, `speaker_ids` separated by `;` |
| Speakers | Speakers page | `id` must match the ids used in Sessions. `order` sets the display order |
| Exhibitors | Exhibitors A to Z | Grouped by the first letter of `name`. Names starting with a number go under # |
| Sponsors | Home page logos and Sponsors page | Rows with the same tier are grouped. `order` sets the order |
| Venue | Venue Info cards | Rows with the same section heading form one card |
| Settings | Links, images, dates, venue address | `survey_url` empty shows "Coming soon" on the home page |

Columns ending in `_en`, `_ms` and `_zh` hold English, Bahasa Melayu and Chinese text. If a translation is empty, the app falls back to English. You can also add `_ms` or `_zh` to a Settings key (for example `venue_city_ms`).

Images (speaker photos, logos, banner, floor plan) must be public `https://` links, or files placed in the `assets/` folder.

## Exhibition floor plan

The home page and the Exhibition Map page show an interactive floor plan, like the SEMIEXPO Viet Nam app:
tap a booth to see the exhibitor, zoom with + and −, pinch or double-tap, drag to move around,
and Expand map for full screen. Each exhibitor in the list also has a Show on map button.

The app comes set up with SEMI's two official KL floor plans (Hall 1 – 4 · Level 1 and Hall 5 – 8 · Level 2), loaded straight from expo.semi.org, with tabs to switch between them.

- Booth positions come from the Exhibitors tab: `map_floor` (1 or 2) and `map_x`, `map_y`, `map_w`, `map_h` (in % of the floor plan picture).
- To change a floor plan picture or its name, add `map_image`, `map_label`, `map_image_2` and `map_label_2` rows to the Settings tab.
- To place a booth by hand, open `your-app-link/#/map-editor` on a computer, drag a box over the booth, press Copy, and paste into the `map_x` cell.
- Optional: the MapAreas tab adds labels such as Entrance or Registration, placed the same way (with `map_floor`).

If SEMI moves booths or adds exhibitors, the positions need refreshing from SEMI's online floor plan.

## Add to Home Screen

The app can be installed like a phone app, with its own icon, opening full screen.

- Android (Chrome): an "Install" card appears on the home page. Tapping it adds the app to the home screen.
- iPhone and iPad (Safari): the card explains how to do it: tap Share, then "Add to Home Screen".
- Visitors who tap "Not now" won't see the card again on that phone.

The icons are in `assets/` (`icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`, `favicon-32.png`) plus `favicon.ico` in the main folder. To change the icon, replace those files with new ones of the same size and name. Phones that already installed the app may keep the old icon until it is removed and added again.

`sw.js` lets the installed app open without internet. It always loads the latest version when online, so you don't need to change it when you update the app. This only works on the live https site (for example Vercel), not when opening the file directly.

## Changing the look

- Colours: the variables at the top of `css/styles.css` (`--accent` is the highlight colour).
- Interface wording and translations: `js/i18n.js`. Please have a native speaker check the BM and Chinese text before launch.
- Event days: `days` in `js/config.js`.

## Before launch checklist

- [ ] Replace the sample rows in every tab with real content
- [ ] Replace `banner_image` and `map_image` with official artwork
- [ ] Add the visitor survey link (`survey_url`)
- [ ] Confirm opening hours and registration details in the Venue tab
- [ ] Get speaker consent for photos and bios (PDPA)
- [ ] Native speaker check of BM and Chinese text
- [ ] Test on an iPhone and an Android phone, including with Wi-Fi off after the first load

## Files

```
index.html            page shell
manifest.webmanifest  name, colours and icons for Add to Home Screen
sw.js                 lets the installed app open offline
favicon.ico           browser tab icon
css/styles.css        styling
js/config.js          settings (sheet ID, days, links)
js/i18n.js            interface text in EN, BM, ZH
js/data.js            reads the Google Sheet and caches it on the phone
js/app.js             pages and navigation
data/*.csv            sample data used until a sheet is connected
assets/               banner, app icons and placeholder floor plan
```
