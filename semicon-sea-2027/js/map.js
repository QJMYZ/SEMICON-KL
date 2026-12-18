/*
  Interactive floor plan: the floor plan picture with tappable booths,
  zoom buttons, pinch and drag, double-tap to zoom, and zone labels.
  Used on the home page, the Exhibition Map page and in full screen.
*/
window.FloorMap = (function () {
  var MIN = 1;
  var BASE = 4;

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function svg(paths) {
    return '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + paths + '</svg>';
  }
  function pos(b) {
    return 'left:' + b.x + '%;top:' + b.y + '%;width:' + b.w + '%;height:' + b.h + '%';
  }
  function swallowNextClick() {
    function h(e) { e.stopPropagation(); e.preventDefault(); window.removeEventListener('click', h, true); }
    window.addEventListener('click', h, true);
    setTimeout(function () { window.removeEventListener('click', h, true); }, 600);
  }
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y) || 1; }
  function mid(a, b) { return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }

  function create(root, opt) {
    var L = opt.labels || {};
    var MAX = opt.maxZoom || 6;
    var labelFs = 0;
    root.classList.add('fm');
    if (opt.full) root.classList.add('fm-full');

    function ctl(name, label, paths) {
      return '<button type="button" class="fm-btn" data-fm="' + name + '" aria-label="' + esc(label) + '" title="' + esc(label) + '">' + svg(paths) + '</button>';
    }

    root.innerHTML =
      '<div class="fm-view">' +
        '<div class="fm-content"><img class="fm-img" alt="' + esc(L.map || '') + '" draggable="false"><div class="fm-layer"></div></div>' +
        '<div class="fm-loading">' + esc(L.loading || 'Loading…') + '</div>' +
      '</div>' +
      '<div class="fm-controls">' +
        ctl('in', L.zoomIn, '<path d="M12 5v14M5 12h14"/>') +
        ctl('out', L.zoomOut, '<path d="M5 12h14"/>') +
        ctl('reset', L.reset, '<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M4.5 4.5v4h4"/>') +
      '</div>' +
      (opt.onExpand ? '<button type="button" class="fm-expand" data-fm="expand">' + svg('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>') + '<span>' + esc(L.expand) + '</span></button>' : '');

    var view = root.querySelector('.fm-view');
    var content = root.querySelector('.fm-content');
    var img = root.querySelector('.fm-img');
    var layer = root.querySelector('.fm-layer');
    var st = { s: 1, x: 0, y: 0, bw: 0, bh: 0, vw: 0, vh: 0, r: 0.66, ready: false };
    var pointers = {};
    var gesture = null;
    var lastTap = 0;
    var pendingFocus = null;

    layer.innerHTML =
      (opt.areas || []).map(function (a) {
        return '<div class="fm-area" style="' + pos(a) + '"><span>' + esc(a.label) + '</span></div>';
      }).join('') +
      (opt.booths || []).map(function (b) {
        return '<button type="button" class="fm-booth" data-booth="' + esc(b.id) + '" style="' + pos(b) + '" aria-label="' + esc(b.title) + '"><span>' + esc(b.label) + '</span></button>';
      }).join('');
    markOverlaps();

    img.onload = function () {
      st.r = (img.naturalHeight / img.naturalWidth) || 0.66;
      st.ready = true;
      root.classList.add('fm-ready');
      layout(true);
      if (pendingFocus) { focus(pendingFocus); pendingFocus = null; }
    };
    img.onerror = function () {
      // Try the backup address once (for example SEMI's own copy) before giving up.
      if (opt.fallback && img.getAttribute('src') !== opt.fallback) { img.src = opt.fallback; return; }
      root.querySelector('.fm-loading').textContent = L.error || 'The floor plan could not be loaded.';
    };
    img.src = opt.image;

    function layout(resetView) {
      if (!opt.full) {
        var w = view.clientWidth;
        view.style.height = Math.round(Math.min(w * st.r, opt.maxHeight || 99999)) + 'px';
      }
      st.vw = view.clientWidth;
      st.vh = view.clientHeight;
      st.bw = Math.min(st.vw, st.vh / st.r);
      st.bh = st.bw * st.r;
      // The plan is laid out BASE times larger than shown and scaled down, so the
      // browser's rounding to whole pixels stays invisible when you zoom in.
      content.style.width = st.bw * BASE + 'px';
      content.style.height = st.bh * BASE + 'px';
      sizeLabels();
      if (resetView) st.s = 1;
      apply(false);
    }

    // Booth numbers are shown on every booth, like SEMI's floor plan. Each
    // number's real width is measured so it fits inside its box with a margin.
    // All numbers share one size (the typical booth's fit) and only shrink where
    // a booth is too small. In tall, narrow booths the number turns sideways when
    // that lets it be clearly bigger. Sizes are in floor plan units, so they grow
    // with the zoom.
    // Some booths overlap on SEMI's plan (an L-shaped booth with a smaller booth in
    // its corner, like 1500 and 1525). The smaller booth is drawn on top, and the
    // bigger booth's number moves to the uncovered part of it where it fits best.
    function markOverlaps() {
      var list = opt.booths || [];
      var els = {};
      layer.querySelectorAll('.fm-booth').forEach(function (el) { els[el.getAttribute('data-booth')] = el; });
      var covers = {};
      for (var i = 0; i < list.length; i++) {
        for (var j = i + 1; j < list.length; j++) {
          var a = list[i], b = list[j];
          var ix = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
          var iy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
          if (ix <= 0.02 || iy <= 0.02) continue;
          var big = a.w * a.h >= b.w * b.h ? a : b, small = big === a ? b : a;
          if (els[small.id]) els[small.id].classList.add('fm-top');
          (covers[big.id] = covers[big.id] || []).push(small);
        }
      }
      Object.keys(covers).forEach(function (id) {
        var A = list.filter(function (x) { return x.id === id; })[0];
        var el = els[id];
        if (!A || !el) return;
        // Candidate areas as fractions of the big booth: the strips beside each covering booth.
        var cands = [];
        covers[id].forEach(function (B) {
          var l = (B.x - A.x) / A.w, r = (B.x + B.w - A.x) / A.w, t = (B.y - A.y) / A.h, btm = (B.y + B.h - A.y) / A.h;
          if (l > 0.05) cands.push({ x: 0, y: 0, w: Math.min(l, 1), h: 1 });
          if (r < 0.95) cands.push({ x: Math.max(r, 0), y: 0, w: 1 - Math.max(r, 0), h: 1 });
          if (t > 0.05) cands.push({ x: 0, y: 0, w: 1, h: Math.min(t, 1) });
          if (btm < 0.95) cands.push({ x: 0, y: Math.max(btm, 0), w: 1, h: 1 - Math.max(btm, 0) });
        });
        // Keep only areas that no covering booth touches.
        cands = cands.filter(function (c) {
          return covers[id].every(function (B) {
            var bx = (B.x - A.x) / A.w, by = (B.y - A.y) / A.h, bw = B.w / A.w, bh = B.h / A.h;
            var ox = Math.min(c.x + c.w, bx + bw) - Math.max(c.x, bx), oy = Math.min(c.y + c.h, by + bh) - Math.max(c.y, by);
            return ox <= 0.001 || oy <= 0.001;
          });
        });
        if (cands.length) el._labelRects = cands;
      });
    }

    var TEXT_K = 5;
    function sizeLabels() {
      var booths = layer.querySelectorAll('.fm-booth');
      if (!booths.length || !st.bw) return;
      // Measure the text as the browser really draws it: set 100px, read every width, then size.
      booths.forEach(function (el) { el.classList.remove('fm-rot'); el.style.fontSize = '100px'; });
      var PAD = 0.68, CAP = 0.55, info = [], sizes = [];
      booths.forEach(function (el) {
        var span = el.firstElementChild;
        var tw = (span ? span.offsetWidth : 0) / 100 || 1;
        var bwPx = parseFloat(el.style.width) / 100 * st.bw * BASE, bhPx = parseFloat(el.style.height) / 100 * st.bh * BASE;
        // A partly covered booth puts its number in the uncovered area where it is biggest.
        var rects = el._labelRects || [{ x: 0, y: 0, w: 1, h: 1 }];
        var best = null;
        rects.forEach(function (r) {
          var w = r.w * bwPx, h = r.h * bhPx;
          // Digits are about 0.72em tall, so CAP of the box height leaves room above and below.
          var flat = Math.min(w * PAD / tw, h * CAP / 0.72);
          var side = Math.min(h * PAD / tw, w * CAP / 0.72);
          var score = Math.max(flat, side * 0.9);
          if (!best || score > best.score) best = { flat: flat, side: side, score: score, r: r };
        });
        el.style.setProperty('--lx', ((best.r.x + best.r.w / 2 - 0.5) * bwPx).toFixed(2) + 'px');
        el.style.setProperty('--ly', ((best.r.y + best.r.h / 2 - 0.5) * bhPx).toFixed(2) + 'px');
        info.push({ el: el, flat: best.flat, side: best.side });
        if (!el._labelRects) sizes.push(best.flat);
      });
      sizes.sort(function (a, b) { return a - b; });
      labelFs = Math.min(sizes.length ? sizes[Math.floor(sizes.length / 2)] : 9 * BASE, 14 * BASE);
      info.forEach(function (o) {
        // Numbers stay level like SEMI's plan; they only turn sideways in a booth
        // too narrow for the shared size, when that makes them clearly bigger.
        var rot = o.flat < labelFs * 0.8 && o.side > o.flat * 1.3;
        var fs = Math.min(rot ? o.side : o.flat, labelFs) * 0.98;
        // Laid out TEXT_K times larger and shrunk back with CSS (scale 0.2), because
        // browsers draw text of 1 to 3px wider than it measures.
        o.el.style.fontSize = (fs * TEXT_K).toFixed(2) + 'px';
        o.el.classList.toggle('fm-rot', rot);
      });
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { sizeLabels(); });

    function clampAxis(p, size, v) {
      return size <= v ? (v - size) / 2 : Math.min(0, Math.max(v - size, p));
    }

    function apply(animate) {
      st.s = Math.max(MIN, Math.min(MAX, st.s));
      st.x = clampAxis(st.x, st.bw * st.s, st.vw);
      st.y = clampAxis(st.y, st.bh * st.s, st.vh);
      content.classList.toggle('fm-anim', !!animate);
      content.style.transform = 'translate(' + st.x + 'px,' + st.y + 'px) scale(' + st.s / BASE + ')';
      root.classList.toggle('fm-zoomed', st.s > 1.01);
      root.classList.toggle('fm-labels', labelFs * st.s >= 5);
      root.style.setProperty('--fm-s', st.s / BASE);
      root.style.setProperty('--fm-k', BASE);
    }

    function zoomAt(px, py, ns, animate) {
      ns = Math.max(MIN, Math.min(MAX, ns));
      var cx = (px - st.x) / st.s, cy = (py - st.y) / st.s;
      st.s = ns;
      st.x = px - cx * ns;
      st.y = py - cy * ns;
      apply(animate);
    }

    function zoomBy(f) { zoomAt(st.vw / 2, st.vh / 2, st.s * f, true); }
    function reset() { st.s = 1; st.x = 0; st.y = 0; apply(true); }

    // Zoom in on one booth and make it pulse.
    function focus(id) {
      if (!st.ready) { pendingFocus = id; return; }
      var b = (opt.booths || []).filter(function (x) { return x.id === id; })[0];
      if (!b) return;
      var ns = Math.min(MAX, 5, Math.max(2.5, Math.min(st.vw * 0.18 / (b.w / 100 * st.bw), st.vh * 0.18 / (b.h / 100 * st.bh))));
      var cx = (b.x + b.w / 2) / 100 * st.bw, cy = (b.y + b.h / 2) / 100 * st.bh;
      st.s = ns;
      st.x = st.vw / 2 - cx * ns;
      st.y = st.vh / 2 - cy * ns;
      apply(true);
      layer.querySelectorAll('.fm-booth').forEach(function (el) {
        if (el.getAttribute('data-booth') !== id) return;
        el.classList.remove('fm-hit'); void el.offsetWidth; el.classList.add('fm-hit');
      });
    }

    function local(e) {
      var r = view.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }

    view.addEventListener('pointerdown', function (e) {
      if (e.button > 0) return;
      pointers[e.pointerId] = local(e);
      try { view.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      var ids = Object.keys(pointers);
      if (ids.length === 1) {
        gesture = { type: 'pan', sx: st.x, sy: st.y, p0: pointers[e.pointerId], moved: false,
          target: e.target.closest ? e.target.closest('.fm-booth') : null };
      } else if (ids.length === 2) {
        var a = pointers[ids[0]], b = pointers[ids[1]];
        gesture = { type: 'pinch', d0: dist(a, b), s0: st.s, m0: mid(a, b), x0: st.x, y0: st.y };
      }
    });

    view.addEventListener('pointermove', function (e) {
      if (!pointers[e.pointerId]) return;
      pointers[e.pointerId] = local(e);
      if (!gesture) return;
      if (gesture.type === 'pan') {
        var p = pointers[e.pointerId];
        var dx = p.x - gesture.p0.x, dy = p.y - gesture.p0.y;
        if (!gesture.moved && Math.abs(dx) + Math.abs(dy) > 6) gesture.moved = true;
        if (gesture.moved && st.s > 1.01) {
          st.x = gesture.sx + dx;
          st.y = gesture.sy + dy;
          apply(false);
        }
      } else {
        var ids = Object.keys(pointers);
        if (ids.length < 2) return;
        var a = pointers[ids[0]], b = pointers[ids[1]];
        var m = mid(a, b);
        var ns = Math.max(MIN, Math.min(MAX, gesture.s0 * dist(a, b) / gesture.d0));
        var cx = (gesture.m0.x - gesture.x0) / gesture.s0, cy = (gesture.m0.y - gesture.y0) / gesture.s0;
        st.s = ns;
        st.x = m.x - cx * ns;
        st.y = m.y - cy * ns;
        apply(false);
      }
    });

    function endPointer(e, cancelled) {
      var g = gesture;
      delete pointers[e.pointerId];
      var left = Object.keys(pointers);
      if (!cancelled && g && g.type === 'pan' && !g.moved && left.length === 0) {
        if (g.target) {
          // The phone sends a click right after the tap. Without this, that click
          // would land on the booth card's dimmed background and close it again.
          swallowNextClick();
          if (opt.onBooth) opt.onBooth(g.target.getAttribute('data-booth'));
        } else {
          var now = Date.now();
          if (now - lastTap < 320) {
            if (st.s > 2.5) reset(); else zoomAt(g.p0.x, g.p0.y, st.s * 2, true);
            lastTap = 0;
          } else {
            lastTap = now;
          }
        }
      }
      if (left.length === 1 && g && g.type === 'pinch') {
        gesture = { type: 'pan', sx: st.x, sy: st.y, p0: pointers[left[0]], moved: true, target: null };
      } else if (left.length === 0) {
        gesture = null;
      }
    }
    view.addEventListener('pointerup', function (e) { endPointer(e, false); });
    view.addEventListener('pointercancel', function (e) { endPointer(e, true); });

    // Keyboard users: Enter or Space on a booth opens it.
    layer.addEventListener('click', function (e) {
      var b = e.target.closest('.fm-booth');
      if (b && e.detail === 0 && opt.onBooth) opt.onBooth(b.getAttribute('data-booth'));
    });

    // Mouse wheel zooms in full screen (or with Ctrl held on the page).
    view.addEventListener('wheel', function (e) {
      if (!opt.full && !e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      var p = local(e);
      zoomAt(p.x, p.y, st.s * (e.deltaY < 0 ? 1.2 : 1 / 1.2), false);
    }, { passive: false });

    root.addEventListener('click', function (e) {
      var c = e.target.closest('[data-fm]');
      if (!c) return;
      var what = c.getAttribute('data-fm');
      if (what === 'in') zoomBy(1.6);
      else if (what === 'out') zoomBy(1 / 1.6);
      else if (what === 'reset') reset();
      else if (what === 'expand' && opt.onExpand) opt.onExpand();
    });

    function onResize() { if (st.ready) layout(false); }
    window.addEventListener('resize', onResize);

    return {
      zoomBy: zoomBy,
      reset: reset,
      focus: focus,
      destroy: function () { window.removeEventListener('resize', onResize); }
    };
  }

  return { create: create };
})();
