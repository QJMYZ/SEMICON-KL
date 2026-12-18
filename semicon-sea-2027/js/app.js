/*
  SEMICON Southeast Asia 2027 event guide: pages and navigation.
  Routes use the # part of the URL so the app works on any static host.
*/
(function () {
  var cfg = window.APP_CONFIG;
  var I18N = window.I18N;
  var LOCALES = { en: 'en-GB', ms: 'ms-MY', zh: 'zh-CN' };
  var LANG_KEY = 'ssea27:lang';
  var BM_KEY = 'ssea27:bookmarks';

  var state = {
    data: null,
    lang: readStore(LANG_KEY) || guessLang(),
    bookmarks: parseJSON(readStore(BM_KEY)) || [],
    installEvent: null
  };
  var INSTALL_KEY = 'ssea27:install-dismissed';

  var appEl = document.getElementById('app');
  var navEl = document.getElementById('bottom-nav');
  var noticeEl = document.getElementById('notice');
  var sheetEl = document.getElementById('sheet');
  var backdropEl = document.getElementById('sheet-backdrop');

  /* ---------- helpers ---------- */

  function readStore(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function writeStore(k, v) { try { window.localStorage.setItem(k, v); } catch (e) { /* ignore */ } }
  function parseJSON(s) { try { return s ? JSON.parse(s) : null; } catch (e) { return null; } }

  function guessLang() {
    var l = (navigator.language || 'en').toLowerCase();
    if (l.indexOf('zh') === 0) return 'zh';
    if (l.indexOf('ms') === 0) return 'ms';
    return 'en';
  }

  function t(key) {
    var dict = I18N[state.lang] || I18N.en;
    var v = dict[key] !== undefined ? dict[key] : I18N.en[key];
    if (typeof v === 'function') return v.apply(null, Array.prototype.slice.call(arguments, 1));
    return v === undefined ? key : v;
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  // Only allow http(s) links and relative paths from the sheet.
  function safeUrl(u) {
    u = String(u || '').trim();
    if (!u) return '';
    if (/^https?:\/\//i.test(u)) return u;
    if (/^[a-z0-9_\-./]+$/i.test(u) && u.indexOf('..') === -1) return u;
    return '';
  }

  // Text in the current language, falling back to English.
  // Works for columns named title_en / title_ms / title_zh or plain title.
  function L(row, field) {
    if (!row) return '';
    return row[field + '_' + state.lang] || row[field + '_en'] || row[field] || '';
  }

  // Paragraph text from the sheet: keep line breaks, escape everything else.
  function para(s) {
    return esc(s).split(/\n{2,}/).map(function (p) {
      return '<p>' + p.replace(/\n/g, '<br>') + '</p>';
    }).join('');
  }

  function setting(key) {
    var rows = (state.data && state.data.settings) || [];
    var map = {};
    rows.forEach(function (r) {
      // The sample floor plan from the template, and links straight to SEMI's floor plan
      // pictures (which phones cannot load because of SEMI's bot protection), are ignored,
      // so the copies in the assets folder set in config.js are used.
      var v = r.value || '';
      if (r.key && !/map-placeholder/i.test(v) && !/expo\.semi\.org\/.*\/images\/booth\//i.test(v)) map[r.key.trim()] = v;
    });
    var langKey = key + '_' + state.lang;
    return map[langKey] || (state.lang !== 'en' && cfg.defaults[langKey]) || map[key] || cfg.defaults[key] || '';
  }

  function splitIds(s) {
    return String(s || '').split(/[;,]/).map(function (x) { return x.trim(); }).filter(Boolean);
  }

  function formatDay(date, opts) {
    try {
      var d = new Date(date + 'T00:00:00');
      return new Intl.DateTimeFormat(LOCALES[state.lang] || 'en-GB', opts || { day: 'numeric', month: 'short' }).format(d);
    } catch (e) { return date; }
  }

  function dayInfo(date) {
    for (var i = 0; i < cfg.days.length; i++) if (cfg.days[i].date === date) return cfg.days[i];
    return null;
  }

  function defaultDay() {
    var today = new Date();
    var iso = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');
    return dayInfo(iso) ? iso : cfg.days[0].date;
  }

  function initials(name) {
    return String(name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(function (w) { return w[0]; }).join('').toUpperCase();
  }

  function sessions() {
    return ((state.data && state.data.sessions) || []).slice().sort(function (a, b) {
      return (a.day + a.start).localeCompare(b.day + b.start);
    });
  }
  function speakers() { return (state.data && state.data.speakers) || []; }
  function speakerById(id) { return speakers().filter(function (s) { return s.id === id; })[0]; }
  function sessionById(id) { return sessions().filter(function (s) { return s.id === id; })[0]; }
  function isSaved(id) { return state.bookmarks.indexOf(id) !== -1; }

  /* ---------- icons ---------- */

  var ICON_PATHS = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
    programme: '<rect x="3" y="4.5" width="18" height="16" rx="2"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/><path d="M7 13.5h4M7 17h7"/>',
    speakers: '<rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3.5M8.5 21.5h7"/>',
    exhibitors: '<path d="M3 9.5 4.5 4h15L21 9.5"/><path d="M3 9.5h18v1a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0z"/><path d="M5 13v8h14v-8M10 21v-5h4v5"/>',
    sponsors: '<circle cx="12" cy="9" r="6"/><path d="m8.5 13.8-1.5 7.7 5-3 5 3-1.5-7.7"/>',
    venue: '<path d="M12 21.5s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="9.5" r="2.5"/>',
    schedule: '<path d="M6 3h12v18l-6-4.5L6 21z"/>',
    survey: '<rect x="5" y="3.5" width="14" height="18" rx="2"/><path d="M9 3.5V2h6v1.5M8.5 10h7M8.5 14h7M8.5 18h4"/>',
    map: '<path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20z"/><path d="M9 4v13.5M15 6.5V20"/>',
    language: '<circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5c2.6 2.8 4 6 4 9.5s-1.4 6.7-4 9.5c-2.6-2.8-4-6-4-9.5s1.4-6.7 4-9.5z"/>',
    back: '<path d="M15 5 8 12l7 7"/>',
    external: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>'
  };

  function icon(name, cls) {
    return '<svg class="icon ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + (ICON_PATHS[name] || '') + '</svg>';
  }

  function bookmarkButton(id, withLabel) {
    var on = isSaved(id);
    var label = on ? t('saved') : t('save');
    return '<button type="button" class="bm' + (on ? ' on' : '') + (withLabel ? ' bm-wide' : '') + '" data-bookmark="' + esc(id) + '" aria-pressed="' + on + '" aria-label="' + esc(label) + '" title="' + esc(label) + '">' +
      '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="' + (on ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M6 3h12v18l-6-4.5L6 21z"/></svg>' +
      (withLabel ? '<span>' + esc(label) + '</span>' : '') + '</button>';
  }

  function backLink(href) {
    return '<a class="back" data-back href="' + href + '">' + icon('back') + '<span>' + esc(t('back')) + '</span></a>';
  }

  /* ---------- shared pieces ---------- */

  function dayTabs(base, current, withAll) {
    var html = '<div class="tabs" role="tablist">';
    if (withAll) {
      var first = cfg.days[0].date, last = cfg.days[cfg.days.length - 1].date;
      html += tab(base + '?day=all', current === 'all', t('all'), formatDay(first, { day: 'numeric' }) + '–' + formatDay(last));
    }
    cfg.days.forEach(function (d) {
      html += tab(base + '?day=' + d.date, current === d.date, t('day', d.n), formatDay(d.date));
    });
    return html + '</div>';

    function tab(href, active, label, sub) {
      return '<a role="tab" data-replace aria-selected="' + active + '" class="tab' + (active ? ' active' : '') + '" href="' + href + '"><strong>' + esc(label) + '</strong><span>' + esc(sub) + '</span></a>';
    }
  }

  function speakerNames(session) {
    return splitIds(session.speaker_ids).map(function (id) {
      var s = speakerById(id);
      return s ? s.name : '';
    }).filter(Boolean).join(', ');
  }

  function sessionRow(s, showDay) {
    var names = speakerNames(s);
    var meta = [s.room, L(s, 'track')].filter(Boolean).join(' · ');
    var time = esc(s.start) + (s.end ? '<span>' + esc(s.end) + '</span>' : '');
    var dayLabel = '';
    if (showDay) {
      var d = dayInfo(s.day);
      dayLabel = '<div class="row-day">' + esc(d ? t('day', d.n) : '') + ' · ' + esc(formatDay(s.day)) + '</div>';
    }
    return '<li class="session-row">' +
      '<a class="session-link" href="#/session/' + encodeURIComponent(s.id) + '">' +
        '<div class="time">' + time + '</div>' +
        '<div class="session-body">' + dayLabel +
          '<div class="session-title">' + esc(L(s, 'title')) + '</div>' +
          (meta ? '<div class="session-meta">' + esc(meta) + '</div>' : '') +
          (names ? '<div class="session-speakers">' + esc(names) + '</div>' : '') +
        '</div>' +
      '</a>' + bookmarkButton(s.id) + '</li>';
  }

  function avatar(person, cls) {
    var photo = safeUrl(person.photo_url || person.logo_url);
    if (photo) return '<img class="' + cls + '" src="' + esc(photo) + '" alt="" loading="lazy">';
    return '<div class="' + cls + ' initials" aria-hidden="true">' + esc(initials(person.name)) + '</div>';
  }

  function emptyState(text, extra) {
    return '<div class="empty">' + '<p>' + esc(text) + '</p>' + (extra || '') + '</div>';
  }

  // Each logo is a button that opens a detail card (see openSponsorSheet).
  function sponsorLogo(sp) {
    var logo = safeUrl(sp.logo_url);
    var inner = logo ? '<img src="' + esc(logo) + '" alt="" loading="lazy">' : '<span>' + esc(sp.name) + '</span>';
    return '<button type="button" class="logo-tile" data-sponsor="' + sp._idx + '" aria-label="' + esc(sp.name) + '">' + inner + '</button>';
  }

  function sortedSponsors() {
    return ((state.data && state.data.sponsors) || []).slice().sort(function (a, b) {
      return (parseFloat(a.order) || 999) - (parseFloat(b.order) || 999);
    }).map(function (sp, i) { sp._idx = i; return sp; });
  }

  function sponsorGroups() {
    var list = sortedSponsors();
    var groups = [];
    var byTier = {};
    list.forEach(function (sp) {
      var tier = L(sp, 'tier') || t('sponsors');
      if (!byTier[tier]) { byTier[tier] = []; groups.push({ tier: tier, items: byTier[tier] }); }
      byTier[tier].push(sp);
    });
    return groups;
  }

  /* ---------- add to home screen ---------- */

  function isStandalone() {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  }

  function isIOS() {
    var ua = navigator.userAgent || '';
    return /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }

  // Android/Chrome: real "Install" button. iPhone/iPad: short instructions,
  // because Safari has no install button of its own.
  function installBanner() {
    if (isStandalone() || readStore(INSTALL_KEY)) return '';
    var body;
    if (state.installEvent) {
      body = '<p>' + esc(t('installText')) + '</p><div class="install-actions"><button type="button" class="btn" data-install>' + esc(t('installBtn')) + '</button>' +
        '<button type="button" class="link-btn" data-install-dismiss>' + esc(t('notNow')) + '</button></div>';
    } else if (isIOS()) {
      body = '<p>' + esc(t('iosInstall')) + '</p><div class="install-actions"><button type="button" class="link-btn" data-install-dismiss>' + esc(t('notNow')) + '</button></div>';
    } else {
      return '';
    }
    return '<div class="install-card"><img src="assets/icon-192.png" alt="" width="52" height="52"><div><strong>' + esc(t('installTitle')) + '</strong>' + body + '</div></div>';
  }

  /* ---------- pages ---------- */

  function pageHome() {
    // The built-in survey is used once it is connected to a responses sheet, or when
    // no outside survey link (survey_url) is set. Otherwise the tile opens survey_url.
    var surveyUrl = safeUrl(setting('survey_url'));
    var surveyOut = surveyUrl && !surveyEndpoint();
    var tiles = [
      { href: '#/programme', icon: 'programme', label: t('programme') },
      { href: '#/speakers', icon: 'speakers', label: t('speakers') },
      { href: '#/exhibitors', icon: 'exhibitors', label: t('exhibitors') },
      { href: '#/sponsors', icon: 'sponsors', label: t('sponsors') },
      { href: '#/venue', icon: 'venue', label: t('venue') },
      { href: '#/my-schedule', icon: 'schedule', label: t('mySchedule') },
      { href: surveyOut ? surveyUrl : '#/survey', icon: 'survey', label: t('survey'), external: !!surveyOut },
      { href: '#/map', icon: 'map', label: t('map') }
    ];

    var tileHtml = tiles.map(function (x) {
      if (x.disabled) {
        return '<div class="tile disabled" aria-disabled="true">' + icon(x.icon) + '<span>' + esc(x.label) + '</span><small>' + esc(t('comingSoon')) + '</small></div>';
      }
      return '<a class="tile" href="' + esc(x.href) + '"' + (x.external ? ' target="_blank" rel="noopener"' : '') + '>' + icon(x.icon) + '<span>' + esc(x.label) + '</span></a>';
    }).join('');

    var register = safeUrl(setting('register_url'));
    var banner = safeUrl(setting('banner_image'));
    var mapImg = safeUrl(setting('map_image'));
    var liveMap = safeUrl(setting('live_map_url'));

    var sponsorHtml = sponsorGroups().map(function (g) {
      return '<h3 class="tier">' + esc(g.tier) + '</h3><div class="logo-grid">' + g.items.map(sponsorLogo).join('') + '</div>';
    }).join('') || emptyState(t('noSponsors'));

    return '' +
      (banner ? '<div class="hero"><img src="' + esc(banner) + '" alt="' + esc(cfg.eventName + ', ' + setting('event_dates') + ', ' + setting('venue_city')) + '"></div>' : '') +
      '<div class="hero-meta"><h1' + (banner ? ' class="sr-only"' : '') + '>' + esc(cfg.eventName) + '</h1><p>' + esc(setting('event_dates')) + ' · ' + esc(setting('venue_city')) + '</p>' +
      (register ? '<a class="btn" href="' + esc(register) + '" target="_blank" rel="noopener">' + esc(t('registerInterest')) + icon('external') + '</a>' : '') + '</div>' +
      installBanner() +
      '<section><h2>' + esc(t('quickAccess')) + '</h2><div class="tile-grid">' + tileHtml + '</div></section>' +
      '<section><h2>' + esc(t('map')) + '</h2>' + mapSection(false) + '</section>' +
      '<section><h2>' + esc(t('partners')) + '</h2>' + sponsorHtml + '</section>' +
      footer();
  }

  var BRAND_ICONS = {
    linkedin: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><circle cx="5" cy="5" r="2.2"/><rect x="3" y="9" width="4.2" height="12" rx="0.6"/><path d="M10 9h4v1.8c.7-1.2 2.1-2.1 4-2.1 3.4 0 4 2.3 4 5.2V21h-4.2v-6.2c0-1.5-.1-3.2-2-3.2-1.9 0-2.2 1.5-2.2 3.1V21H10z"/></svg>',
    facebook: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M13.5 22v-8.2h2.8l.4-3.3h-3.2V8.4c0-.9.3-1.6 1.6-1.6h1.7V3.9c-.3 0-1.3-.1-2.5-.1-2.5 0-4.1 1.5-4.1 4.3v2.4H7.4v3.3h2.8V22z"/></svg>',
    instagram: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none"/></svg>'
  };

  function footer() {
    var logo = safeUrl(cfg.organiserLogo);
    var orgUrl = safeUrl(cfg.organiserUrl);
    var logoImg = logo ? '<img class="org-logo" src="' + esc(logo) + '" alt="SEMI">' : '';
    return '<footer class="site-footer">' +
      (logoImg ? '<p class="org-label">' + esc(t('organizedBy')) + '</p>' +
        (orgUrl ? '<a href="' + esc(orgUrl) + '" target="_blank" rel="noopener" class="org-link">' + logoImg + '</a>' : logoImg) : '') +
      '<p class="follow-label">' + esc(t('followUs')) + '</p><div class="social">' +
      cfg.social.map(function (s) {
        return '<a class="social-btn" href="' + esc(safeUrl(s.url)) + '" target="_blank" rel="noopener">' + (BRAND_ICONS[s.icon] || '') + '<span>' + esc(s.label) + '</span></a>';
      }).join('') + '</div>' +
      (isStandalone() ? '' : '<button type="button" class="a2hs-link" data-a2hs><svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M11 18.5h2"/></svg><span>' + esc(t('addToHome')) + '</span></button>') +
      '</footer>';
  }

  // "Add to Home Screen" pop-up: iPhone and Android tabs with the steps.
  // It opens on the tab for the visitor's own phone. On Android Chrome,
  // where the browser offers it, there is also a one-tap Install button.
  function openA2hs(opener) {
    var start = isIOS() ? 'ios' : 'android';
    function tab(key, label) {
      var on = key === start;
      return '<button type="button" role="tab" class="a2hs-tab' + (on ? ' on' : '') + '" data-a2hs-tab="' + key + '" aria-selected="' + on + '">' + label + '</button>';
    }
    function steps(key) {
      return '<ol class="a2hs-steps">' + [1, 2, 3].map(function (n) {
        return '<li>' + esc(t(key + 'Step' + n)) + '</li>';
      }).join('') + '</ol>';
    }
    var installBtn = state.installEvent
      ? '<button type="button" class="btn btn-block a2hs-install" data-install-now>' + esc(t('installBtn')) + '</button>' : '';
    showSheet(t('addToHome'),
      '<div class="sheet-handle" aria-hidden="true"></div>' +
      '<button type="button" class="sheet-x" data-close aria-label="' + esc(t('close')) + '"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button>' +
      '<div class="a2hs-sheet">' +
        '<h2>' + esc(t('addToHome')) + '</h2>' +
        '<div class="a2hs-tabs" role="tablist">' + tab('ios', 'iPhone') + tab('android', 'Android') + '</div>' +
        '<div class="a2hs-panel" data-a2hs-panel="ios"' + (start === 'ios' ? '' : ' hidden') + '>' + steps('ios') + '</div>' +
        '<div class="a2hs-panel" data-a2hs-panel="android"' + (start === 'android' ? '' : ' hidden') + '>' + steps('android') + installBtn + '</div>' +
        '<p class="a2hs-note">' + esc(t('a2hsNote')) + '</p>' +
      '</div>',
      opener, 'sponsor-sheet');
    var on = sheetEl.querySelector('.a2hs-tab.on');
    if (on) on.focus();
  }

  function pageProgramme(q) {
    var day = dayInfo(q.day) ? q.day : defaultDay();
    var list = sessions().filter(function (s) { return s.day === day; });
    return '<h1 class="page-title">' + esc(t('programme')) + '</h1>' +
      dayTabs('#/programme', day, false) +
      (list.length ? '<ul class="session-list">' + list.map(function (s) { return sessionRow(s); }).join('') + '</ul>' : emptyState(t('noSessions')));
  }

  function pageSession(id) {
    var s = sessionById(id);
    if (!s) return pageNotFound();
    var d = dayInfo(s.day);
    var spk = splitIds(s.speaker_ids).map(speakerById).filter(Boolean);
    return backLink('#/programme?day=' + encodeURIComponent(s.day)) +
      '<article class="detail">' +
        (L(s, 'track') ? '<span class="chip">' + esc(L(s, 'track')) + '</span>' : '') +
        '<h1>' + esc(L(s, 'title')) + '</h1>' +
        '<ul class="facts">' +
          '<li>' + icon('programme') + esc((d ? t('day', d.n) + ' · ' : '') + formatDay(s.day, { weekday: 'long', day: 'numeric', month: 'long' })) + '</li>' +
          '<li>' + icon('clock') + esc(s.start + (s.end ? ' – ' + s.end : '')) + '</li>' +
          (s.room ? '<li>' + icon('venue') + esc(s.room) + '</li>' : '') +
        '</ul>' +
        bookmarkButton(s.id, true) +
        (L(s, 'description') ? '<div class="prose">' + para(L(s, 'description')) + '</div>' : '') +
        (spk.length ? '<h2>' + esc(t('speakers')) + '</h2><ul class="people-list">' + spk.map(function (p) {
          return '<li><a href="#/speaker/' + encodeURIComponent(p.id) + '">' + avatar(p, 'avatar sm') +
            '<div><strong>' + esc(p.name) + '</strong><span>' + esc([L(p, 'job_title'), p.company].filter(Boolean).join(', ')) + '</span></div></a></li>';
        }).join('') + '</ul>' : '') +
      '</article>';
  }

  function pageSpeakers(q) {
    var day = q.day && (q.day === 'all' || dayInfo(q.day)) ? q.day : 'all';
    var list = speakers();
    if (day !== 'all') {
      var ids = {};
      sessions().forEach(function (s) { if (s.day === day) splitIds(s.speaker_ids).forEach(function (id) { ids[id] = true; }); });
      list = list.filter(function (p) { return ids[p.id]; });
    }
    list = list.slice().sort(function (a, b) {
      return (parseFloat(a.order) || 999) - (parseFloat(b.order) || 999) || a.name.localeCompare(b.name);
    });
    return '<h1 class="page-title">' + esc(t('speakers')) + '</h1>' +
      dayTabs('#/speakers', day, true) +
      (list.length ? '<div class="speaker-grid">' + list.map(function (p) {
        return '<a class="speaker-card" href="#/speaker/' + encodeURIComponent(p.id) + '">' + avatar(p, 'avatar') +
          '<strong>' + esc(p.name) + '</strong><span>' + esc(L(p, 'job_title')) + '</span><span class="muted">' + esc(p.company) + '</span></a>';
      }).join('') + '</div>' : emptyState(t('noSpeakers')));
  }

  function pageSpeaker(id) {
    var p = speakerById(id);
    if (!p) return pageNotFound();
    var mine = sessions().filter(function (s) { return splitIds(s.speaker_ids).indexOf(p.id) !== -1; });
    return backLink('#/speakers') +
      '<article class="detail speaker-detail">' + avatar(p, 'avatar lg') +
        '<h1>' + esc(p.name) + '</h1>' +
        '<p class="subtitle">' + esc([L(p, 'job_title'), p.company].filter(Boolean).join(', ')) + '</p>' +
        (L(p, 'bio') ? '<div class="prose">' + para(L(p, 'bio')) + '</div>' : '') +
        (mine.length ? '<h2>' + esc(t('sessions')) + '</h2><ul class="session-list">' + mine.map(function (s) { return sessionRow(s, true); }).join('') + '</ul>' : '') +
      '</article>';
  }

  function letterOf(name) {
    var c = String(name || '').trim().charAt(0).toUpperCase();
    return /[A-Z]/.test(c) ? c : '#';
  }

  function pageExhibitors(q) {
    var all = exhibitorRows().slice().sort(function (a, b) { return a.name.localeCompare(b.name); });
    var canMap = mapFloors().length > 0;
    var letters = ['#'].concat('ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''));
    var present = {};
    all.forEach(function (e) { present[letterOf(e.name)] = true; });
    var current = q.letter && (q.letter === 'all' || letters.indexOf(q.letter) !== -1) ? q.letter : 'all';
    var list = current === 'all' ? all : all.filter(function (e) { return letterOf(e.name) === current; });

    var bar = '<div class="az" aria-label="' + esc(t('browseAZ')) + '">' +
      '<a data-replace class="az-all' + (current === 'all' ? ' active' : '') + '" href="#/exhibitors?letter=all">' + esc(t('all')) + '</a>' +
      letters.map(function (l) {
        var cls = 'az-l' + (current === l ? ' active' : '') + (present[l] ? '' : ' none');
        return present[l]
          ? '<a data-replace class="' + cls + '" href="#/exhibitors?letter=' + encodeURIComponent(l) + '">' + l + '</a>'
          : '<span class="' + cls + '" aria-disabled="true">' + l + '</span>';
      }).join('') + '</div>';

    var items = list.map(function (e) {
      var site = safeUrl(e.website);
      var meta = [e.booth ? t('booth') + ' ' + e.booth : '', e.country, L(e, 'category')].filter(Boolean).join(' · ');
      return '<li><details class="exhibitor"><summary>' + avatar(e, 'logo-sm') +
        '<div class="ex-main"><strong>' + esc(e.name) + '</strong>' + (meta ? '<span>' + esc(meta) + '</span>' : '') + '</div></summary>' +
        '<div class="ex-more">' + (L(e, 'description') ? para(L(e, 'description')) : '') +
        '<div class="ex-actions">' +
          (canMap && hasCoords(e) ? '<button type="button" class="link" data-show-booth="' + esc(e._bid) + '">' + icon('map') + esc(t('showOnMap')) + '</button>' : '') +
          (site ? '<a class="link" href="' + esc(site) + '" target="_blank" rel="noopener">' + esc(t('website')) + icon('external') + '</a>' : '') +
        '</div></div></details></li>';
    }).join('');

    return '<h1 class="page-title">' + esc(t('exhibitors')) + '</h1>' +
      '<p class="section-label">' + esc(t('browseAZ')) + '</p>' + bar +
      (list.length ? '<ul class="exhibitor-list">' + items + '</ul>' : emptyState(t('noExhibitors')));
  }

  function pageSponsors() {
    var groups = sponsorGroups();
    return '<h1 class="page-title">' + esc(t('sponsors')) + '</h1>' +
      (groups.length ? groups.map(function (g) {
        return '<section><h2 class="tier">' + esc(g.tier) + '</h2><div class="logo-grid">' + g.items.map(sponsorLogo).join('') + '</div></section>';
      }).join('') : emptyState(t('noSponsors')));
  }

  function pageVenue() {
    var rows = (state.data && state.data.venue) || [];
    var sections = [];
    var bySec = {};
    rows.forEach(function (r) {
      var key = r.section_en || r.section || '';
      if (!bySec[key]) { bySec[key] = { title: L(r, 'section'), items: [] }; sections.push(bySec[key]); }
      if (L(r, 'item')) bySec[key].items.push(L(r, 'item'));
    });
    var mapLink = safeUrl(setting('venue_map_link'));
    return '<h1 class="page-title">' + esc(t('venue')) + '</h1>' +
      '<div class="card venue-card"><h2>' + esc(setting('venue_name')) + '</h2><p>' + esc(setting('venue_city')) + '</p></div>' +
      '<div class="card"><h3>' + esc(t('eventDates')) + '</h3><p>' + esc(setting('event_dates')) + '</p></div>' +
      '<div class="card"><h3>' + esc(t('address')) + '</h3><p>' + esc(setting('venue_address')) + '</p>' +
        (mapLink ? '<a class="link" href="' + esc(mapLink) + '" target="_blank" rel="noopener">' + esc(t('openInMaps')) + icon('external') + '</a>' : '') + '</div>' +
      sections.map(function (s) {
        return '<div class="card"><h3>' + esc(s.title) + '</h3><ul class="plain">' + s.items.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul></div>';
      }).join('');
  }

  function pageMySchedule() {
    var saved = sessions().filter(function (s) { return isSaved(s.id); });
    if (!saved.length) {
      return '<h1 class="page-title">' + esc(t('mySchedule')) + '</h1>' +
        '<div class="empty big">' + icon('schedule', 'empty-icon') + '<h2>' + esc(t('noSaved')) + '</h2><p>' + esc(t('noSavedHint')) + '</p>' +
        '<a class="btn" href="#/programme">' + esc(t('browseProgramme')) + '</a></div>';
    }
    return '<h1 class="page-title">' + esc(t('mySchedule')) + '</h1>' +
      cfg.days.map(function (d) {
        var list = saved.filter(function (s) { return s.day === d.date; });
        if (!list.length) return '';
        return '<section><h2>' + esc(t('day', d.n)) + ' · ' + esc(formatDay(d.date, { weekday: 'short', day: 'numeric', month: 'short' })) + '</h2>' +
          '<ul class="session-list">' + list.map(function (s) { return sessionRow(s); }).join('') + '</ul></section>';
      }).join('');
  }

  // The official interactive floor plan, shown inside the app, with a button
  // to open it on its own (easier to zoom, and a fallback if the site
  // ever stops allowing it to be shown inside other pages).
  function isPhone() {
    return !!(window.matchMedia && window.matchMedia('(max-width: 760px), (pointer: coarse)').matches);
  }

  // Phones: a card that opens SEMI's live floor plan full screen. Phone
  // browsers block the cookies SEMI's map needs when it sits inside another
  // site, so an embedded box would stay blank. Computers: the embedded map.
  function liveMapEmbed(url, cls) {
    var openBtn = '<a class="btn' + (isPhone() ? ' btn-block' : '') + '" href="' + esc(url) + '" target="_blank" rel="noopener">' + icon('map') + esc(t('openFullMap')) + '</a>';
    if (isPhone()) {
      var img = safeUrl(setting('map_image'));
      var preview = img && img.indexOf('map-placeholder') === -1
        ? '<img src="' + esc(img) + '" alt="' + esc(t('map')) + '" loading="lazy">'
        : '<div class="map-card-art" aria-hidden="true">' + icon('map') + '</div>';
      return '<a class="map-open-card" href="' + esc(url) + '" target="_blank" rel="noopener">' +
          '<div class="map-open-preview">' + preview + '</div>' +
          '<div class="map-open-text"><strong>' + esc(t('liveMapTitle')) + '</strong><span>' + esc(t('liveMapPhone')) + '</span></div>' +
        '</a>' +
        '<div class="map-actions">' + openBtn + '</div>';
    }
    return '<div class="' + cls + '"><iframe src="' + esc(url) + '" title="' + esc(t('map')) + '" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe></div>' +
      '<div class="map-actions">' + openBtn + '</div>' +
      '<p class="muted center small">' + esc(t('liveMapHint')) + '</p>';
  }

  function pageMap() {
    return backLink('#/') + '<h1 class="page-title">' + esc(t('map')) + '</h1>' + mapSection(true);
  }

  /* ---------- exhibition floor plan ---------- */

  function num(v) { var n = parseFloat(String(v == null ? '' : v).replace('%', '')); return isFinite(n) ? n : NaN; }
  function hasCoords(r) {
    return isFinite(num(r.map_x)) && isFinite(num(r.map_y)) && num(r.map_w) > 0 && num(r.map_h) > 0;
  }

  // Exhibitors with a stable id each, so a booth on the map and a row in the list match up.
  function exhibitorRows() {
    return ((state.data && state.data.exhibitors) || []).map(function (e, i) { e._bid = 'b' + i; return e; });
  }

  // Floor plans: map_image (+ map_label) for the first floor, map_image_2 (+ map_label_2) and so on for more.
  function mapFloors() {
    var out = [];
    for (var n = 1; n <= 4; n++) {
      var sfx = n === 1 ? '' : '_' + n;
      var img = safeUrl(setting('map_image' + sfx));
      if (img) out.push({ n: n, image: img, fallback: safeUrl(setting('map_fallback' + sfx)), label: setting('map_label' + sfx) || (t('map') + ' ' + n) });
    }
    return out;
  }
  function floorOf(r) { var f = parseInt(r.map_floor, 10); return f > 0 ? f : 1; }
  function currentFloor() {
    var fl = mapFloors();
    if (!fl.length) return null;
    return fl.filter(function (f) { return f.n === state.mapFloor; })[0] || fl[0];
  }

  function mapBooths(floorN) {
    return exhibitorRows().filter(function (e) { return hasCoords(e) && floorOf(e) === floorN; }).map(function (e) {
      return { id: e._bid, x: num(e.map_x), y: num(e.map_y), w: num(e.map_w), h: num(e.map_h),
        label: e.booth || '', title: (e.booth ? t('booth') + ' ' + e.booth + ', ' : '') + e.name };
    });
  }

  function mapAreas(floorN) {
    return ((state.data && state.data.mapareas) || []).filter(function (a) { return hasCoords(a) && floorOf(a) === floorN; }).map(function (a) {
      return { x: num(a.map_x), y: num(a.map_y), w: num(a.map_w), h: num(a.map_h), label: L(a, 'label') };
    });
  }

  function floorTabs(cur) {
    var fl = mapFloors();
    if (fl.length < 2) return '';
    return '<div class="fm-floors" role="tablist">' + fl.map(function (f) {
      var on = f.n === cur.n;
      return '<button type="button" role="tab" aria-selected="' + on + '" class="fm-floor' + (on ? ' on' : '') + '" data-fm-floor="' + f.n + '">' + esc(f.label) + '</button>';
    }).join('') + '</div>';
  }

  // The floor plan block used on the home page and on the Exhibition Map page.
  function mapSection(tall) {
    var cur = currentFloor();
    var live = safeUrl(setting('live_map_url'));
    if (!cur) return live ? liveMapEmbed(live, tall ? 'live-map tall' : 'live-map') : emptyState(t('comingSoon'));
    var anyBooths = exhibitorRows().some(hasCoords);
    return '<div class="fm-block">' + floorTabs(cur) + '<div class="fm-host' + (tall ? ' fm-host-tall' : '') + '" data-fm-host></div></div>' +
      '<p class="muted small fm-hint">' + esc(anyBooths ? t('tapBooth') : t('pinchToZoom')) + '</p>' +
      (live ? '<a class="link fm-live" href="' + esc(live) + '" target="_blank" rel="noopener">' + icon('external') + esc(t('semiLiveMap')) + '</a>' : '');
  }

  function mapLabels() {
    return { map: t('map'), zoomIn: t('zoomIn'), zoomOut: t('zoomOut'), reset: t('resetView'), expand: t('expandMap'),
      loading: t('loading'), error: t('mapError') };
  }

  /* ---------- visitor survey ---------- */

  // The Apps Script web app address that saves responses (Settings tab: survey_endpoint).
  function surveyEndpoint() {
    var u = setting('survey_endpoint') || (cfg.survey && cfg.survey.endpoint) || '';
    return /^https:\/\/script\.google(usercontent)?\.com\//.test(u) ? u : '';
  }

  var scriptLoads = {};
  function loadScript(src, done) {
    if (scriptLoads[src] === true) { done(); return; }
    if (scriptLoads[src]) { scriptLoads[src].push(done); return; }
    scriptLoads[src] = [done];
    var s = document.createElement('script');
    s.src = src;
    s.onload = function () { var cbs = scriptLoads[src]; scriptLoads[src] = true; cbs.forEach(function (f) { f(); }); };
    s.onerror = function () { delete scriptLoads[src]; };
    document.head.appendChild(s);
  }
  function ensureSurvey(done) {
    if (window.SurveyForm && window.SURVEY) { done(); return; }
    loadScript('js/survey-questions.js?v=20261218f', function () {
      loadScript('js/survey.js?v=20261218f', function () { if (window.SurveyForm && window.SURVEY) done(); });
    });
  }

  function pageSurvey() {
    return backLink('#/') + '<div data-survey-host><div class="sk sk-line"></div><div class="sk sk-line short"></div></div>';
  }

  function surveyLabels() {
    var keys = ['required', 'other', 'otherPlaceholder', 'enterAnswer', 'selectAnswer', 'requiredMsg', 'emailMsg', 'gridMsg',
      'otherMsg', 'notConnected', 'back', 'next', 'submit', 'sending', 'pageOf', 'savedOffline', 'notSent', 'backHome', 'another'];
    var out = {};
    keys.forEach(function (k) { out[k] = t('sv' + k.charAt(0).toUpperCase() + k.slice(1)); });
    return out;
  }

  function mountSurvey() {
    var host = appEl.querySelector('[data-survey-host]');
    if (!host) return;
    ensureSurvey(function () {
      if (!host.isConnected) return;
      window.SurveyForm.mount(host, { endpoint: surveyEndpoint(), lang: state.lang, labels: surveyLabels() });
    });
  }

  // Responses saved while offline are sent the next time the app opens.
  function flushSurveyQueue() {
    var waiting = false;
    try { waiting = !!localStorage.getItem('ssea_survey_queue'); } catch (e) { /* ignore */ }
    var ep = surveyEndpoint();
    if (waiting && ep) ensureSurvey(function () { window.SurveyForm.flush(ep); });
  }

  // Loads js/map.js on demand, so the map still works if an older
  // index.html (without the map.js script tag) is deployed.
  var mapScriptLoading = false;
  function ensureFloorMap(done) {
    if (window.FloorMap) { done(); return; }
    if (mapScriptLoading) return;
    mapScriptLoading = true;
    var s = document.createElement('script');
    s.src = 'js/map.js?v=20261218f';
    s.onload = function () { mapScriptLoading = false; if (window.FloorMap) done(); };
    s.onerror = function () { mapScriptLoading = false; };
    document.head.appendChild(s);
  }

  var inlineMaps = [];
  function mountMaps() {
    inlineMaps.forEach(function (m) { m.destroy(); });
    inlineMaps = [];
    if (!window.FloorMap) {
      if (appEl.querySelector('[data-fm-host]')) ensureFloorMap(mountMaps);
      return;
    }
    var cur = currentFloor();
    if (!cur) return;
    appEl.querySelectorAll('[data-fm-host]').forEach(function (host) {
      var tall = host.classList.contains('fm-host-tall');
      inlineMaps.push(window.FloorMap.create(host, {
        image: cur.image, fallback: cur.fallback, booths: mapBooths(cur.n), areas: mapAreas(cur.n), labels: mapLabels(), maxZoom: 10,
        maxHeight: tall ? Math.max(300, window.innerHeight - 330) : Math.round(window.innerHeight * 0.6),
        onBooth: function (id) { openBoothSheet(id, host); },
        onExpand: function () { openMapOverlay(); }
      }));
    });
  }

  // Switching between floor plans (for example Level 1 and Level 2).
  appEl.addEventListener('click', function (e) {
    var b = e.target.closest('[data-fm-floor]');
    if (!b) return;
    state.mapFloor = parseInt(b.getAttribute('data-fm-floor'), 10);
    appEl.querySelectorAll('[data-fm-floor]').forEach(function (x) {
      var on = x === b || x.getAttribute('data-fm-floor') === b.getAttribute('data-fm-floor');
      x.classList.toggle('on', on); x.setAttribute('aria-selected', on);
    });
    if (parseRoute().name === 'map-editor') { render(true); return; }
    appEl.querySelectorAll('[data-fm-host]').forEach(function (h) {
      var tall = h.classList.contains('fm-host-tall');
      h.innerHTML = '';
      h.className = 'fm-host' + (tall ? ' fm-host-tall' : '');
    });
    mountMaps();
  });

  // Full screen floor plan, opened by "Expand map" or "Show on map".
  var overlayEl = null, overlayMap = null, overlayPushed = false;
  function openMapOverlay(focusId) {
    if (!window.FloorMap) { ensureFloorMap(function () { openMapOverlay(focusId); }); return; }
    if (focusId) {
      var fe = exhibitorRows().filter(function (x) { return x._bid === focusId; })[0];
      if (fe) state.mapFloor = floorOf(fe);
    }
    var cur = currentFloor();
    if (!cur) return;
    if (overlayEl) closeMapOverlay(true);
    overlayEl = document.createElement('div');
    overlayEl.className = 'fm-overlay';
    overlayEl.setAttribute('role', 'dialog');
    overlayEl.setAttribute('aria-modal', 'true');
    overlayEl.setAttribute('aria-label', t('map'));
    overlayEl.innerHTML = '<div class="fm-overlay-bar"><strong>' + esc(t('map')) + '</strong>' +
      '<button type="button" class="sheet-x fm-close" aria-label="' + esc(t('close')) + '"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>' +
      floorTabs(cur) + '<div class="fm-overlay-body"></div><p class="fm-overlay-hint">' + esc(t('tapBooth')) + '</p>';
    document.body.appendChild(overlayEl);
    document.body.classList.add('map-open');
    function makeOverlayMap(fl) {
      var body = overlayEl.querySelector('.fm-overlay-body');
      body.innerHTML = '';
      body.className = 'fm-overlay-body';
      overlayMap = window.FloorMap.create(body, {
        full: true, image: fl.image, fallback: fl.fallback, booths: mapBooths(fl.n), areas: mapAreas(fl.n), labels: mapLabels(), maxZoom: 10,
        onBooth: function (id) { openBoothSheet(id, overlayEl.querySelector('.fm-close')); }
      });
    }
    makeOverlayMap(cur);
    if (focusId) overlayMap.focus(focusId);
    overlayEl.addEventListener('click', function (e) {
      var b = e.target.closest('[data-fm-floor]');
      if (!b) return;
      state.mapFloor = parseInt(b.getAttribute('data-fm-floor'), 10);
      overlayEl.querySelectorAll('[data-fm-floor]').forEach(function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-selected', on); });
      overlayMap.destroy();
      makeOverlayMap(currentFloor());
    });
    overlayEl.querySelector('.fm-close').addEventListener('click', function () { closeMapOverlay(false); });
    overlayEl.querySelector('.fm-close').focus();
    // The phone's back button closes the full screen map instead of leaving the page.
    try { history.pushState({ fmOverlay: true, ssea: navState.id, depth: navState.depth }, ''); overlayPushed = true; } catch (e) { overlayPushed = false; }
  }

  function closeMapOverlay(fromHistory) {
    if (!overlayEl) return;
    if (!sheetEl.hidden) closeSheet();
    overlayMap.destroy();
    overlayEl.remove();
    overlayEl = null; overlayMap = null;
    document.body.classList.remove('map-open');
    if (!fromHistory && overlayPushed) { overlayPushed = false; history.back(); }
    overlayPushed = false;
  }

  window.addEventListener('popstate', function () {
    if (overlayEl && !(history.state && history.state.fmOverlay)) closeMapOverlay(true);
  });

  // Booth details, shown when a booth on the floor plan is tapped.
  function openBoothSheet(id, opener) {
    var e = exhibitorRows().filter(function (x) { return x._bid === id; })[0];
    if (!e) return;
    var logo = safeUrl(e.logo_url);
    var site = safeUrl(e.website);
    var meta = [e.country, L(e, 'category')].filter(Boolean).join(' · ');
    showSheet(e.name,
      '<div class="sheet-handle" aria-hidden="true"></div>' +
      '<button type="button" class="sheet-x" data-close aria-label="' + esc(t('close')) + '"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button>' +
      (logo ? '<div class="sponsor-logo-big booth-logo"><img src="' + esc(logo) + '" alt="' + esc(e.name) + '"></div>' : '<div class="booth-spacer"></div>') +
      (e.booth ? '<p class="sponsor-tier">' + esc(t('booth') + ' ' + e.booth) + '</p>' : '') +
      '<h2 class="sponsor-name">' + esc(e.name) + '</h2>' +
      (meta ? '<p class="booth-meta">' + esc(meta) + '</p>' : '') +
      (L(e, 'description') ? '<div class="booth-desc">' + para(L(e, 'description')) + '</div>' : '') +
      (site ? '<a class="btn btn-block" href="' + esc(site) + '" target="_blank" rel="noopener">' + icon('external') + esc(t('website')) + '</a>' : ''),
      opener, 'sponsor-sheet');
    var x = sheetEl.querySelector('.btn-block') || sheetEl.querySelector('.sheet-x');
    if (x) x.focus();
  }

  appEl.addEventListener('click', function (e) {
    var b = e.target.closest('[data-show-booth]');
    if (b) { e.preventDefault(); openMapOverlay(b.getAttribute('data-show-booth')); }
  });

  // Staff helper at #/map-editor: drag a box over a booth to get its position numbers.
  function pageMapEditor() {
    var cur = currentFloor();
    var img = cur ? cur.image : '';
    return backLink('#/') + '<h1 class="page-title">Map position helper</h1>' +
      '<p class="muted">For staff. Drag a box over a booth (or an area such as Registration) on the floor plan. ' +
      'Then press Copy and paste into the <strong>map_x</strong> cell of that row in the Google Sheet. ' +
      'The four numbers fill map_x, map_y, map_w and map_h. Easiest on a computer.</p>' +
      (cur ? floorTabs(cur) + '<p class="muted small">Floor: <strong>map_floor ' + cur.n + '</strong> (' + esc(cur.label) + ')</p>' : '') +
      (img ? '<div class="fme-wrap"><img src="' + esc(img) + '" alt="Floor plan" draggable="false"><div class="fme-layer"></div><div class="fme-box" hidden></div></div>' +
        '<div class="card fme-out"><h3>Position</h3><p class="fme-values">Drag on the floor plan to draw a box.</p>' +
        '<button type="button" class="btn" data-fme-copy>Copy for Google Sheet</button></div>'
        : emptyState('Add a floor plan picture in the map_image row of the Settings tab first.'));
  }

  function mountMapEditor() {
    var wrap = appEl.querySelector('.fme-wrap');
    if (!wrap) return;
    var box = wrap.querySelector('.fme-box');
    var out = appEl.querySelector('.fme-values');
    var layer = wrap.querySelector('.fme-layer');
    var cur = currentFloor();
    layer.innerHTML = mapBooths(cur.n).map(function (b) {
      return '<div class="fme-existing" style="left:' + b.x + '%;top:' + b.y + '%;width:' + b.w + '%;height:' + b.h + '%"><span>' + esc(b.label) + '</span></div>';
    }).join('') + mapAreas(cur.n).map(function (a) {
      return '<div class="fme-existing area" style="left:' + a.x + '%;top:' + a.y + '%;width:' + a.w + '%;height:' + a.h + '%"><span>' + esc(a.label) + '</span></div>';
    }).join('');
    var start = null, vals = null;
    function pct(e) {
      var r = wrap.getBoundingClientRect();
      return { x: Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100)), y: Math.max(0, Math.min(100, (e.clientY - r.top) / r.height * 100)) };
    }
    function r2(n) { return Math.round(n * 100) / 100; }
    wrap.addEventListener('pointerdown', function (e) { start = pct(e); try { wrap.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } e.preventDefault(); });
    wrap.addEventListener('pointermove', function (e) {
      if (!start) return;
      var p = pct(e);
      vals = { x: r2(Math.min(start.x, p.x)), y: r2(Math.min(start.y, p.y)), w: r2(Math.abs(p.x - start.x)), h: r2(Math.abs(p.y - start.y)) };
      box.hidden = false;
      box.style.cssText = 'left:' + vals.x + '%;top:' + vals.y + '%;width:' + vals.w + '%;height:' + vals.h + '%';
      out.innerHTML = 'map_x <strong>' + vals.x + '</strong> · map_y <strong>' + vals.y + '</strong> · map_w <strong>' + vals.w + '</strong> · map_h <strong>' + vals.h + '</strong>';
    });
    wrap.addEventListener('pointerup', function () { start = null; });
    appEl.querySelector('[data-fme-copy]').addEventListener('click', function () {
      if (!vals) { showToast('Draw a box first'); return; }
      var text = [vals.x, vals.y, vals.w, vals.h].join('\t');
      function done() { showToast('Copied. Paste into the map_x cell.'); }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
      else fallback();
      function fallback() {
        var ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); done(); } catch (err) { showToast(text); }
        ta.remove();
      }
    });
  }

  function pageNotFound() {
    return emptyState(t('notFound'), '<a class="btn" href="#/">' + esc(t('home')) + '</a>');
  }

  /* ---------- navigation ---------- */

  function parseRoute() {
    var hash = window.location.hash.replace(/^#/, '') || '/';
    var parts = hash.split('?');
    var path = parts[0];
    var q = {};
    (parts[1] || '').split('&').forEach(function (kv) {
      if (!kv) return;
      var p = kv.split('=');
      q[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || '');
    });
    var seg = path.split('/').filter(Boolean);
    return { name: seg[0] || 'home', id: seg[1] ? decodeURIComponent(seg[1]) : '', q: q };
  }

  var NAV = [
    { key: 'home', href: '#/', icon: 'home', label: 'home', match: ['home', 'map', 'sponsors', 'venue', 'survey'] },
    { key: 'programme', href: '#/programme', icon: 'programme', label: 'programme', match: ['programme', 'session'] },
    { key: 'speakers', href: '#/speakers', icon: 'speakers', label: 'speakers', match: ['speakers', 'speaker'] },
    { key: 'exhibitors', href: '#/exhibitors', icon: 'exhibitors', label: 'exhibitors', match: ['exhibitors'] },
    { key: 'schedule', href: '#/my-schedule', icon: 'schedule', label: 'schedule', match: ['my-schedule'] }
  ];

  function renderNav(routeName) {
    navEl.innerHTML = NAV.map(function (n) {
      var active = n.match.indexOf(routeName) !== -1;
      return '<a href="' + n.href + '" class="' + (active ? 'active' : '') + '"' + (active ? ' aria-current="page"' : '') + '>' + icon(n.icon) + '<span>' + esc(t(n.label)) + '</span></a>';
    }).join('') +
      '<button type="button" id="lang-btn">' + icon('language') + '<span>' + esc(t('language')) + '</span></button>';
    document.getElementById('lang-btn').addEventListener('click', openLanguageSheet);
  }

  function renderNotice() {
    var d = state.data;
    var msg = '';
    if (d && d.failed.length && !d.usingSample) msg = t('loadError');
    else if (d && d.fromCache) msg = t('offline');
    else if (d && d.usingSample) msg = t('sampleData');
    if (msg) {
      noticeEl.innerHTML = '<span>' + esc(msg) + '</span>' + (d.failed.length || d.fromCache ? ' <button type="button" id="retry">' + esc(t('retry')) + '</button>' : '');
      noticeEl.hidden = false;
      var r = document.getElementById('retry');
      if (r) r.addEventListener('click', function () { load(true); });
    } else {
      noticeEl.hidden = true;
    }
  }

  function render(keepScroll, animate) {
    var route = parseRoute();
    document.documentElement.lang = state.lang === 'zh' ? 'zh-Hans' : state.lang;
    // Only the older text headers get the event name written in; the logo header is left alone.
    var brandText = document.getElementById('brand-text');
    var brandLink = document.getElementById('brand');
    if (!brandText && brandLink && !brandLink.querySelector('img')) brandText = brandLink;
    if (brandText) brandText.textContent = cfg.shortName;
    renderNav(route.name);
    renderNotice();

    if (!state.data) {
      appEl.innerHTML = '<div class="skeleton" aria-busy="true"><span class="sr-only">' + esc(t('loading')) + '</span>' +
        '<div class="sk sk-hero"></div><div class="sk sk-line"></div><div class="sk sk-line short"></div><div class="sk-grid">' +
        new Array(9).join('<div class="sk sk-tile"></div>') + '</div></div>';
      return;
    }

    var html;
    switch (route.name) {
      case 'home': html = pageHome(); break;
      case 'programme': html = pageProgramme(route.q); break;
      case 'session': html = pageSession(route.id); break;
      case 'speakers': html = pageSpeakers(route.q); break;
      case 'speaker': html = pageSpeaker(route.id); break;
      case 'exhibitors': html = pageExhibitors(route.q); break;
      case 'sponsors': html = pageSponsors(); break;
      case 'venue': html = pageVenue(); break;
      case 'my-schedule': html = pageMySchedule(); break;
      case 'map': html = pageMap(); break;
      case 'map-editor': html = pageMapEditor(); break;
      case 'survey': html = pageSurvey(); break;
      default: html = pageNotFound();
    }
    appEl.innerHTML = html;
    afterRender(animate);

    var titles = { home: '', programme: 'programme', session: 'programme', speakers: 'speakers', speaker: 'speakers', exhibitors: 'exhibitors', sponsors: 'sponsors', venue: 'venue', 'my-schedule': 'mySchedule', map: 'map' };
    document.title = (titles[route.name] ? t(titles[route.name]) + ' · ' : '') + cfg.eventName;

    if (!keepScroll) window.scrollTo(0, 0);
  }

  /* ---------- language sheet ---------- */

  function openLanguageSheet() {
    sheetEl.innerHTML = '<h2>' + esc(t('chooseLanguage')) + '</h2><ul class="lang-list">' +
      cfg.languages.map(function (l) {
        var on = l.code === state.lang;
        return '<li><button type="button" data-lang="' + esc(l.code) + '" class="' + (on ? 'on' : '') + '" lang="' + esc(l.code) + '">' + esc(l.label) + (on ? icon('check') : '') + '</button></li>';
      }).join('') + '</ul><button type="button" class="btn ghost" data-close>' + esc(t('close')) + '</button>';
    showSheet(t('chooseLanguage'), sheetEl.innerHTML, document.getElementById('lang-btn'));
    var first = sheetEl.querySelector('button.on') || sheetEl.querySelector('button');
    if (first) first.focus();
  }

  var lastOpener = null;

  function showSheet(label, html, opener, cls) {
    lastOpener = opener || null;
    sheetEl.className = 'sheet' + (cls ? ' ' + cls : '');
    sheetEl.innerHTML = html;
    sheetEl.setAttribute('aria-label', label);
    sheetEl.style.transform = '';
    backdropEl.style.opacity = '';
    sheetEl.classList.remove('closing');
    backdropEl.classList.remove('closing');
    sheetEl.hidden = false;
    backdropEl.hidden = false;
    sheetEl.scrollTop = 0;
    document.body.classList.add('sheet-open');
  }

  // Sponsor detail card: big logo, name, tier and a Visit website button.
  function openSponsorSheet(idx, opener) {
    var sp = sortedSponsors()[idx];
    if (!sp) return;
    var logo = safeUrl(sp.logo_url);
    var url = safeUrl(sp.website);
    var tier = L(sp, 'tier');
    showSheet(sp.name,
      '<div class="sheet-handle" aria-hidden="true"></div>' +
      '<button type="button" class="sheet-x" data-close aria-label="' + esc(t('close')) + '"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button>' +
      '<div class="sponsor-logo-big">' + (logo ? '<img src="' + esc(logo) + '" alt="' + esc(sp.name) + '">' : '<span>' + esc(sp.name) + '</span>') + '</div>' +
      '<h2 class="sponsor-name">' + esc(sp.name) + '</h2>' +
      (tier ? '<p class="sponsor-tier">' + esc(tier) + '</p>' : '') +
      (url ? '<a class="btn btn-block" href="' + esc(url) + '" target="_blank" rel="noopener">' + icon('external') + esc(t('website')) + '</a>' : ''),
      opener, 'sponsor-sheet');
    var focusEl = sheetEl.querySelector('.btn-block') || sheetEl.querySelector('.sheet-x');
    if (focusEl) focusEl.focus();
  }

  function closeSheet(fromDrag) {
    if (sheetEl.hidden || sheetEl.classList.contains('closing')) return;
    var back = lastOpener && document.body.contains(lastOpener) ? lastOpener : document.getElementById('lang-btn');
    lastOpener = null;
    function done() {
      sheetEl.hidden = true;
      backdropEl.hidden = true;
      sheetEl.classList.remove('closing');
      backdropEl.classList.remove('closing');
      sheetEl.style.transform = '';
      sheetEl.style.transition = '';
      backdropEl.style.opacity = '';
      document.body.classList.remove('sheet-open');
      if (back) { try { back.focus({ preventScroll: true }); } catch (e) { back.focus(); } }
    }
    if (reduceMotion) { done(); return; }
    if (fromDrag === true) {
      sheetEl.style.transition = 'transform 0.2s ease-in';
      sheetEl.style.transform = 'translateY(105%)';
    } else {
      sheetEl.classList.add('closing');
    }
    backdropEl.classList.add('closing');
    setTimeout(done, 200);
  }

  appEl.addEventListener('click', function (e) {
    var tile = e.target.closest('[data-sponsor]');
    if (tile) openSponsorSheet(parseInt(tile.getAttribute('data-sponsor'), 10), tile);
  });

  sheetEl.addEventListener('click', function (e) {
    var langBtn = e.target.closest('[data-lang]');
    if (langBtn) {
      state.lang = langBtn.getAttribute('data-lang');
      writeStore(LANG_KEY, state.lang);
      closeSheet();
      render(true);
      return;
    }
    var tabBtn = e.target.closest('[data-a2hs-tab]');
    if (tabBtn) {
      var key = tabBtn.getAttribute('data-a2hs-tab');
      sheetEl.querySelectorAll('[data-a2hs-tab]').forEach(function (b) {
        var on = b === tabBtn;
        b.classList.toggle('on', on);
        b.setAttribute('aria-selected', on);
      });
      sheetEl.querySelectorAll('[data-a2hs-panel]').forEach(function (p) {
        p.hidden = p.getAttribute('data-a2hs-panel') !== key;
      });
      return;
    }
    if (e.target.closest('[data-install-now]') && state.installEvent) {
      var ev = state.installEvent;
      state.installEvent = null;
      closeSheet();
      ev.prompt();
      ev.userChoice.then(function () { render(true); });
      return;
    }
    if (e.target.closest('[data-close]')) closeSheet();
  });
  backdropEl.addEventListener('click', closeSheet);
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (!sheetEl.hidden) closeSheet();
    else if (overlayEl) closeMapOverlay(false);
  });

  /* ---------- bookmarks ---------- */

  function setBookmark(id, on) {
    var i = state.bookmarks.indexOf(id);
    if (on && i === -1) state.bookmarks.push(id);
    if (!on && i !== -1) state.bookmarks.splice(i, 1);
    writeStore(BM_KEY, JSON.stringify(state.bookmarks));
    if (parseRoute().name === 'my-schedule') { render(true); return; }
    // Update the buttons where they are, so the page doesn't jump or flash.
    appEl.querySelectorAll('[data-bookmark]').forEach(function (b) {
      if (b.getAttribute('data-bookmark') !== id) return;
      var label = on ? t('saved') : t('save');
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on);
      b.setAttribute('aria-label', label);
      b.title = label;
      var svg = b.querySelector('svg');
      if (svg) svg.setAttribute('fill', on ? 'currentColor' : 'none');
      var span = b.querySelector('span');
      if (span) span.textContent = label;
      b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
    });
  }

  appEl.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-bookmark]');
    if (!btn) return;
    e.preventDefault();
    var id = btn.getAttribute('data-bookmark');
    var nowOn = !isSaved(id);
    setBookmark(id, nowOn);
    buzz();
    if (nowOn) showToast(t('saved'));
    else showToast(t('removed'), t('undo'), function () { setBookmark(id, true); });
  });

  appEl.addEventListener('click', function (e) {
    var a2hs = e.target.closest('[data-a2hs]');
    if (a2hs) { openA2hs(a2hs); return; }
    if (e.target.closest('[data-install]') && state.installEvent) {
      var ev = state.installEvent;
      state.installEvent = null;
      ev.prompt();
      ev.userChoice.then(function () { render(true); });
      return;
    }
    if (e.target.closest('[data-install-dismiss]')) {
      writeStore(INSTALL_KEY, '1');
      render(true);
    }
  });

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    state.installEvent = e;
    if (parseRoute().name === 'home') render(true);
  });

  window.addEventListener('appinstalled', function () {
    state.installEvent = null;
    render(true);
  });

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function (err) { console.warn('[sw]', err); });
    });
  }

  /* ---------- feel: navigation, feedback, pop-ups ---------- */

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var navState = { id: null, depth: 0, mem: {}, replaceNext: false };
  var lastY = 0;
  try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (e) { /* ignore */ }
  window.addEventListener('scroll', function () { lastY = window.scrollY; }, { passive: true });

  // Give every history entry an id, so going Back can return to the same
  // scroll position, and the in-app Back button knows if there is a page to go back to.
  function stampEntry(depth) {
    var id = 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    try { history.replaceState({ ssea: id, depth: depth }, ''); } catch (e) { /* ignore */ }
    navState.id = id; navState.depth = depth;
  }
  if (history.state && history.state.ssea) { navState.id = history.state.ssea; navState.depth = history.state.depth || 0; }
  else stampEntry(0);

  document.addEventListener('click', function (e) {
    var a = e.target.closest('a');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey) return;
    if (a.hasAttribute('data-back') && navState.depth > 0) {
      e.preventDefault();
      history.back();
      return;
    }
    if (a.hasAttribute('data-replace')) {
      e.preventDefault();
      var href = a.getAttribute('href');
      if (href === location.hash) return;
      navState.replaceNext = true;
      location.replace(href);
      buzz();
      return;
    }
    // Tapping the bottom-bar item for the page you are on scrolls to the top.
    if (a.parentNode === navEl && a.classList.contains('active')) {
      var here = location.hash || '#/';
      if (a.getAttribute('href') === here) {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
      }
    }
  });

  function afterRender(animate) {
    if (animate && !reduceMotion) {
      appEl.classList.remove('page-enter');
      void appEl.offsetWidth;
      appEl.classList.add('page-enter');
    }
    // Fade images in once they have loaded instead of popping in.
    appEl.querySelectorAll('img').forEach(function (img) {
      if (img.complete && img.naturalWidth) img.classList.add('loaded');
    });
    // Keep the chosen day tab in view on narrow screens.
    var tabs = appEl.querySelector('.tabs');
    var active = tabs && tabs.querySelector('.active');
    if (active) tabs.scrollLeft = active.offsetLeft - (tabs.clientWidth - active.offsetWidth) / 2;
    mountMaps();
    mountMapEditor();
    mountSurvey();
  }
  appEl.addEventListener('animationend', function (e) { if (e.target === appEl) appEl.classList.remove('page-enter'); });
  appEl.addEventListener('load', function (e) { if (e.target.tagName === 'IMG') e.target.classList.add('loaded'); }, true);
  appEl.addEventListener('error', function (e) { if (e.target.tagName === 'IMG') e.target.classList.add('loaded', 'broken'); }, true);

  // A tiny vibration on Android when something is saved or switched.
  function buzz() { try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) { /* ignore */ } }

  var toastEl = document.createElement('div');
  toastEl.className = 'toast';
  toastEl.setAttribute('role', 'status');
  toastEl.setAttribute('aria-live', 'polite');
  document.body.appendChild(toastEl);
  var toastTimer = null;

  function showToast(msg, actionLabel, action) {
    toastEl.innerHTML = '<span>' + esc(msg) + '</span>' + (actionLabel ? '<button type="button">' + esc(actionLabel) + '</button>' : '');
    if (actionLabel) {
      toastEl.querySelector('button').addEventListener('click', function () { hideToast(); action(); });
    }
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, actionLabel ? 4000 : 2200);
  }
  function hideToast() { toastEl.classList.remove('show'); }

  // Pop-ups slide down when you drag them from the top.
  (function swipeToClose() {
    var startY = 0, dy = 0, startT = 0, dragging = false;
    sheetEl.addEventListener('touchstart', function (e) {
      if (sheetEl.scrollTop > 0 || e.touches.length !== 1) return;
      dragging = true; dy = 0; startY = e.touches[0].clientY; startT = Date.now();
      sheetEl.style.transition = 'none';
    }, { passive: true });
    sheetEl.addEventListener('touchmove', function (e) {
      if (!dragging) return;
      dy = e.touches[0].clientY - startY;
      if (dy < 0) { dy = 0; dragging = sheetEl.scrollTop === 0; }
      sheetEl.style.transform = dy ? 'translateY(' + dy + 'px)' : '';
      backdropEl.style.opacity = String(Math.max(0.2, 1 - dy / 400));
    }, { passive: true });
    sheetEl.addEventListener('touchend', function () {
      if (!dragging) return;
      dragging = false;
      var fast = dy > 40 && (Date.now() - startT) < 250;
      sheetEl.style.transition = '';
      if (dy > 100 || fast) closeSheet(true);
      else { sheetEl.style.transform = ''; backdropEl.style.opacity = ''; }
    });
  })();

  /* ---------- start ---------- */

  function load(force) {
    if (force) { state.data = null; render(true); }
    return window.DataStore.loadAll().then(function (data) {
      state.data = data;
      render(true);
      flushSurveyQueue();
    });
  }

  window.addEventListener('hashchange', function () {
    if (navState.id) navState.mem[navState.id] = lastY;
    var st = history.state;
    if (!(st && st.ssea)) stampEntry(navState.replaceNext ? navState.depth : navState.depth + 1);
    st = history.state || {};
    var revisit = st.ssea && navState.mem[st.ssea] !== undefined;
    navState.id = st.ssea; navState.depth = st.depth || 0;

    if (navState.replaceNext) {
      // A day tab or letter was tapped: swap the list, keep the tabs in view.
      navState.replaceNext = false;
      render(true, false);
      var title = appEl.querySelector('.page-title');
      if (title) {
        var top = title.getBoundingClientRect().top + window.scrollY - 60;
        if (window.scrollY > top) window.scrollTo(0, top);
      }
      return;
    }
    render(true, true);
    window.scrollTo(0, revisit ? navState.mem[navState.id] : 0);
  });

  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState !== 'visible' || !state.data) return;
    if (Date.now() - state.data.loadedAt > cfg.refreshMinutes * 60000) {
      // Fresh data is loaded quietly while someone is filling in the survey, so the form is not redrawn.
      window.DataStore.loadAll().then(function (data) { state.data = data; if (parseRoute().name !== 'survey') render(true); });
    }
  });

  render(false);
  load(false);
})();
