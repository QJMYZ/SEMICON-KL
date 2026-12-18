/*
  SEMICON Southeast Asia 2027 event guide: settings.

  This is the only file you need to change when setting up the app.
  Everything else (sessions, speakers, exhibitors, sponsors, venue info,
  survey link, map image) is edited in the Google Sheet.
*/
window.APP_CONFIG = {
  eventName: 'SEMICON Southeast Asia 2027',
  shortName: 'SEMICON SEA 2027',

  // Paste the Google Sheet ID here. It is the long code in the sheet's URL:
  // https://docs.google.com/spreadsheets/d/THIS_PART_IS_THE_ID/edit
  // Leave it empty to show the sample data in the /data folder.
  sheetId: '1SNDHr0GrJwYkcq0JSeLhYLMJco_UjG1i',

  // Tab names in the Google Sheet. Change these only if you rename the tabs.
  tabs: {
    sessions: 'Sessions',
    speakers: 'Speakers',
    exhibitors: 'Exhibitors',
    sponsors: 'Sponsors',
    venue: 'Venue',
    settings: 'Settings',
    mapareas: 'MapAreas'
  },

  // Tabs the app can do without. If one is missing from the sheet, no error is shown.
  optionalTabs: ['mapareas'],

  // Optional: a full CSV link for a tab (from File > Share > Publish to web).
  // Only needed if you want to use "Publish to web" links instead of sheetId.
  csvOverrides: {
    // sessions: 'https://docs.google.com/spreadsheets/d/e/.../pub?gid=0&single=true&output=csv'
  },

  // Event days. The programme and speaker tabs are built from this list.
  days: [
    { date: '2027-05-25', n: 1 },
    { date: '2027-05-26', n: 2 },
    { date: '2027-05-27', n: 3 }
  ],

  // Fallback values. Any key in the Settings tab of the sheet overrides these.
  // Add _ms or _zh to a key in the sheet for a translated version
  // (for example venue_city_ms).
  defaults: {
    banner_image: 'assets/banner.png',
    // Floor plans are kept in the assets folder, because SEMI's server blocks phones
    // from loading its pictures inside other websites. map_fallback is tried if a file is missing.
    map_image: 'assets/Map670Event189.gif',
    map_fallback: 'https://expo.semi.org/southeastasia2027/images/booth/Map670Event189.gif',
    map_label: 'Hall 1 – 4 · Level 1',
    map_image_2: 'assets/Map671Event189.gif',
    map_fallback_2: 'https://expo.semi.org/southeastasia2027/images/booth/Map671Event189.gif',
    map_label_2: 'Hall 5 – 8 · Level 2',
    // Official interactive floor plan. Leave empty to show map_image instead.
    live_map_url: 'https://expo.semi.org/southeastasia2027/Public/EventMap.aspx?ID=33543&ShAvailable=1',
    survey_url: '',
    register_url: 'https://www.semiconsea.org/',
    venue_name: 'Malaysia International Trade and Exhibition Centre (MITEC)',
    venue_city: 'Kuala Lumpur, Malaysia',
    venue_address: 'Kompleks MITEC, No. 8, Jalan Dutamas 2, 50480 Kuala Lumpur',
    venue_map_link: 'https://www.google.com/maps/search/?api=1&query=3.17933,101.66757',
    event_dates: '25–27 May 2027',
    event_dates_ms: '25–27 Mei 2027',
    event_dates_zh: '2027年5月25日至27日'
  },

  // Footer: "Organized by" logo and social buttons.
  organiserLogo: 'assets/semi-logo-white.png',
  organiserUrl: 'https://www.semi.org/sea',
  social: [
    { label: 'LinkedIn', icon: 'linkedin', url: 'https://www.linkedin.com/company/sea-semi/' },
    { label: 'Facebook', icon: 'facebook', url: 'https://www.facebook.com/SEMISEA/' },
    { label: 'Instagram', icon: 'instagram', url: 'https://www.instagram.com/semi_southeastasia/' }
  ],

  languages: [
    { code: 'en', label: 'English' },
    { code: 'ms', label: 'Bahasa Melayu' },
    { code: 'zh', label: '中文' }
  ],

  // How long (minutes) before the app re-checks the sheet when someone
  // comes back to the page.
  refreshMinutes: 5
};
