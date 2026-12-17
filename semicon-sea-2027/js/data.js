/*
  Loads each tab of the Google Sheet as CSV, turns it into a list of rows,
  and keeps a copy on the phone so the app still works on weak venue Wi-Fi.
*/
window.DataStore = (function () {
  var cfg = window.APP_CONFIG;
  var CACHE_PREFIX = 'ssea27:data:';

  // Small CSV parser that handles quoted fields, commas and line breaks
  // inside quotes, and doubled quotes ("").
  function parseCSV(text) {
    var rows = [];
    var row = [];
    var field = '';
    var inQuotes = false;
    text = text.replace(/^﻿/, '');

    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (inQuotes) {
        if (c === '"') {
          if (text[i + 1] === '"') { field += '"'; i++; }
          else { inQuotes = false; }
        } else {
          field += c;
        }
      } else if (c === '"') {
        inQuotes = true;
      } else if (c === ',') {
        row.push(field); field = '';
      } else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(field); field = '';
        rows.push(row); row = [];
      } else {
        field += c;
      }
    }
    if (field !== '' || row.length) { row.push(field); rows.push(row); }

    if (!rows.length) return [];
    var headers = rows[0].map(function (h) {
      return h.trim().toLowerCase().replace(/\s+/g, '_');
    });
    var out = [];
    for (var r = 1; r < rows.length; r++) {
      var cells = rows[r];
      var hasValue = cells.some(function (v) { return v.trim() !== ''; });
      if (!hasValue) continue;
      var obj = {};
      headers.forEach(function (h, idx) {
        if (h) obj[h] = (cells[idx] || '').trim();
      });
      out.push(obj);
    }
    return out;
  }

  function urlFor(key) {
    if (cfg.csvOverrides && cfg.csvOverrides[key]) return cfg.csvOverrides[key];
    if (cfg.sheetId) {
      return 'https://docs.google.com/spreadsheets/d/' + encodeURIComponent(cfg.sheetId) +
        '/gviz/tq?tqx=out:csv&headers=1&sheet=' + encodeURIComponent(cfg.tabs[key]);
    }
    return 'data/' + key + '.csv';
  }

  function cacheGet(key) {
    try {
      var raw = window.localStorage.getItem(CACHE_PREFIX + key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function cacheSet(key, rows) {
    try {
      window.localStorage.setItem(CACHE_PREFIX + key, JSON.stringify(rows));
    } catch (e) { /* storage full or blocked: carry on without caching */ }
  }

  function loadTab(key) {
    return fetch(urlFor(key), { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status + ' for ' + key);
        return res.text();
      })
      .then(function (text) {
        // Google returns an HTML sign-in page if the sheet is not shared.
        if (/^\s*</.test(text)) throw new Error('Tab "' + key + '" is not readable. Is the sheet shared as "Anyone with the link"?');
        var rows = parseCSV(text);
        cacheSet(key, rows);
        return { rows: rows, fromCache: false };
      })
      .catch(function (err) {
        var cached = cacheGet(key);
        if (cached) return { rows: cached, fromCache: true, error: err };
        return { rows: [], fromCache: false, error: err, missing: true };
      });
  }

  function loadAll() {
    var keys = Object.keys(cfg.tabs);
    return Promise.all(keys.map(loadTab)).then(function (results) {
      var data = { usingSample: !cfg.sheetId && !Object.keys(cfg.csvOverrides || {}).length };
      var fromCache = false;
      var failed = [];
      keys.forEach(function (k, i) {
        data[k] = results[i].rows;
        if (results[i].fromCache) fromCache = true;
        if (results[i].missing && (cfg.optionalTabs || []).indexOf(k) === -1) failed.push(k);
        if (results[i].error && window.console) console.warn('[data]', results[i].error.message);
      });
      data.fromCache = fromCache;
      data.failed = failed;
      data.loadedAt = Date.now();
      return data;
    });
  }

  return { loadAll: loadAll, parseCSV: parseCSV };
})();
