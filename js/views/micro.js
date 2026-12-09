/* ============================================================
   views/micro.js — station 11's first picture: from the microscope to a drawing, one mark at a time (30 Nov 2026).

   A photograph of plant cells, taken through a school microscope, and a drawing traced from that same photograph
   (js/views/micro-data.js). The buttons follow the five marks of Daniel's own slides, in his order and his words:
     Outline   clear outline, no shading, no eraser marks
     Size      the drawing fills all the space
     Labels    every part named, ruler used for label lines
     Detail 1  the nucleus is the right size for the cell
     Detail 2  the cells are arranged neatly
   Each has a version that earns the mark and a version that loses it (his slide "The 5 mistakes"). Detail 1 and Detail 2
   change with the specimen, so both can be seen on a cheek cell too. "See the photo" lays the photograph under the drawing,
   in register, to compare.

   What is drawn is what the photograph shows: each cell wall as two lines (0610 schemes: "double line … for entire cell
   wall"), the nuclei that can be seen, and the cell membrane only where there is a gap between it and the wall.

   MicroDraw.make(ctx) → { el, show(part), say, note, credit }   used by js/views/drawing.js
   LabYear             the months in which this picture shows, and to whom (see below)
   ============================================================ */
(function (global) {
  'use strict';
  var D = global.MICRO;
  function h(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function f1(v) { return Math.round(v * 10) / 10; }
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function poly(p, close) { return 'M' + p.map(function (q) { return f1(q[0]) + ' ' + f1(q[1]); }).join('L') + (close ? 'Z' : ''); }
  function ell(n, cls, s) { return '<ellipse class="' + cls + '" cx="' + f1(n[0]) + '" cy="' + f1(n[1]) + '" rx="' + f1(n[2] * (s || 1)) + '" ry="' + f1(n[3] * (s || 1)) + '"/>'; }
  function path(d, cls, extra) { return '<path class="' + cls + '" d="' + d + '"' + (extra || '') + '/>'; }
  function inPoly(p, x, y) { var c = false; for (var i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; }
  /* where a level line at y meets a path: every x */
  function atY(p, y, close) {
    var out = [];
    for (var i = close ? 0 : 1; i < p.length; i++) { var a = p[(i + p.length - 1) % p.length], b = p[i]; if ((a[1] > y) !== (b[1] > y)) out.push(a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])); }
    return out.sort(function (a, b) { return a - b; });
  }
  function centre(p) { var x = 0, y = 0; p.forEach(function (q) { x += q[0]; y += q[1]; }); return [x / p.length, y / p.length]; }
  function area(p) { var s = 0; for (var i = 0, j = p.length - 1; i < p.length; j = i++) s += (p[j][0] + p[i][0]) * (p[j][1] - p[i][1]); return Math.abs(s / 2); }

  /* ---------- when it shows ----------
     From 1 December to 31 July, to everyone. From 1 August to 30 November, only to a signed-in pupil of Year 10 or above
     (Daniel, 30 Nov 2026). The year comes with the pupil's own progress answer (the labs script; js/app.js pull); it counts
     only while that pupil is the one signed in. */
  var LabYear = { year: 0, email: '' };
  LabYear.set = function (year, email) { LabYear.year = +year || 0; LabYear.email = LabYear.year ? String(email || '').trim().toLowerCase() : ''; mark(); };
  LabYear.open = function () {
    var m = new Date().getMonth();
    if (m < 7 || m > 10) return true;
    var who = global.SignIn && global.SignIn.who ? global.SignIn.who() : null;
    return LabYear.year >= 10 && !!who && String(who.email || '').trim().toLowerCase() === LabYear.email;
  };
  var last = null;
  function mark() {
    var on = LabYear.open();
    document.documentElement.classList.toggle('drawing-closed', !on);
    if (last !== null && last !== on) document.dispatchEvent(new CustomEvent('labyear'));
    last = on;
  }
  LabYear.check = mark;
  global.LabYear = LabYear;
  mark();
  /* a page left open over a month's end, or a pupil who signs out */
  setInterval(mark, 60000);
  document.addEventListener('visibilitychange', mark);

  /* ---------- the steps ---------- */
  var STEPS = [['look', 'Photo'], ['outline', 'Outline'], ['size', 'Size'], ['labels', 'Labels'], ['detail1', 'Detail 1'], ['detail2', 'Detail 2'], ['mine', 'Finished']];
  var NAMES = { wall: 'Cell wall', membrane: 'Cell membrane', cytoplasm: 'Cytoplasm', nucleus: 'Nucleus' };
  var SAY = {
    look: 'Plant cells stained with iodine solution. Observe them, then draw them on paper.',
    'look-wall': 'Cell wall: a narrow band around each cell. The walls of neighbouring cells look like one band.',
    'look-membrane': 'Cell membrane: the edge of the cytoplasm, seen only where a gap separates it from the cell wall.',
    'look-cytoplasm': 'Cytoplasm: the yellow, grainy material inside the cell membrane.',
    'look-nucleus': 'Nucleus: round, stained orange-brown. Draw it only in the cells where you can see it.',
    outline: ['one clear, continuous line for each edge, and no shading', 'sketchy lines, and shading'],
    size: ['the drawing is large: it fills the space, with room for the labels', 'too small: the drawing leaves empty space'],
    labels: ['every part named, with ruled lines that touch the part', 'lines not ruled, lines that cross, the cell membrane not named'],
    detail1: ['each nucleus is the right size: about seven fit across this cell, as in the photograph', 'each nucleus is too big for its cell'],
    detail2: ['the cells are arranged neatly, as in the photograph: neighbouring cells touch', 'the cells do not fit together: there are gaps, and some cells overlap'],
    'detail1-cheek': ['the nucleus is the right size: about nine fit across the cell, so it is 1/9 of the width', 'the nucleus is too big for the cell'],
    'detail2-cheek': ['an irregular shape, as in the photograph, and no cell wall', 'a smooth, round shape with a cell wall: an animal cell has no cell wall'],
    mine: 'The finished drawing earns all five marks. Under your own drawing, write the magnification used.',
    wall: 'The cell wall, coloured here: a narrow band, drawn as two lines.'
  };
  var TITLE = { outline: 'Outline', size: 'Size', labels: 'Labels', detail1: 'Detail 1', detail2: 'Detail 2' };
  var CREDIT = 'Photograph: Dr Mompel’s students, through a school microscope. Drawing: traced from it for this lab.';
  var CREDIT_CHEEK = 'Cheek cell: Dr. Shikha Jaggi, Wikimedia Commons, CC BY-SA 4.0, cropped. Drawing: traced from it for this lab.';
  var NOTE = 'The drawing shows what can be seen in the photograph. The circle is the edge of the field of view, not a cell wall. The cell membrane is drawn only where a gap separates it from the cell wall: in the rest of the cell it touches the wall and cannot be seen as a line. The vacuole has no edge that you can see here, so it is not drawn. The white spot is reflected light, and the brown patches have no clear round edge, so they are not drawn.';

  /* ---------- the drawing's pieces (a circle of radius 500 in a 1000 box) ---------- */
  var CELLS = D.cells, AREA = CELLS.map(area);
  var HOME = D.nuc.map(function (n) { for (var i = 0; i < CELLS.length; i++) if (inPoly(CELLS[i], n[0], n[1])) return i; return -1; });
  /* a cell cut by the edge of the field of view is open there: no line along the circle */
  function rim(q) { return Math.hypot(q[0] - 500, q[1] - 500) > 496; }
  var EDGES = CELLS.map(function (c) {
    var cut = -1, i;
    for (i = 0; i < c.length; i++) if (rim(c[i]) && rim(c[(i + 1) % c.length])) { cut = i; break; }
    if (cut < 0) return poly(c, true);
    var runs = [], cur = [];
    for (i = 1; i <= c.length; i++) {
      var a = c[(cut + i) % c.length], b = c[(cut + i + 1) % c.length];
      cur.push(a);
      if (rim(a) && rim(b)) { if (cur.length > 1) runs.push(cur); cur = []; }
    }
    if (cur.length > 1) runs.push(cur);
    return runs.map(function (r) { return poly(r); }).join('');
  });
  function edges(cls) { return EDGES.map(function (d) { return d ? path(d, cls) : ''; }).join(''); }
  function lines(cls) {
    return edges(cls) + D.memb.map(function (m) { return path(poly(m), cls); }).join('') + D.nuc.map(function (n) { return ell(n, cls); }).join('');
  }
  function field(cls) { return '<circle class="' + (cls || 'mi-field') + '" cx="500" cy="500" r="500"/>'; }
  /* the part each label touches: [name, side, x, y] */
  var LABELS = (function () {
    var mb = D.memb.filter(function (m) { var c = centre(m); return c[0] < 75 && c[1] > 560 && c[1] < 690; })[0];
    var wl = D.walls.filter(function (w) { return atY(w, 388).some(function (x) { return x > 940 && x < 990; }); })[0];
    var nu = D.nuc.filter(function (n) { return n[0] > 890 && n[1] > 640 && n[1] < 740; })[0];
    return [['cytoplasm', 'L', 112, 470], ['cell membrane', 'L', mb ? atY(mb, 624)[0] : 50, 624],
            ['cell wall', 'R', wl ? atY(wl, 388).filter(function (x) { return x > 940; })[0] : 975, 388], ['nucleus', 'R', nu[0] + nu[2] * 0.6, nu[1]]];
  })();

  function wobble(x0, y0, x1, y1, seed) {
    var r = rng(seed), n = 7, p = [[x0, y0]];
    for (var i = 1; i < n; i++) p.push([x0 + (x1 - x0) * i / n + (r() - .5) * 20, y0 + (y1 - y0) * i / n + (r() - .5) * 26]);
    p.push([x1, y1]);
    var d = 'M' + f1(p[0][0]) + ' ' + f1(p[0][1]);
    for (i = 1; i < p.length - 1; i++) d += 'Q' + f1(p[i][0]) + ' ' + f1(p[i][1]) + ' ' + f1((p[i][0] + p[i + 1][0]) / 2) + ' ' + f1((p[i][1] + p[i + 1][1]) / 2);
    return d + 'L' + f1(x1) + ' ' + f1(y1);
  }
  /* side: [left margin, right margin], f: the labels' letters */
  function label(t, side, x, y, f, M, cls, txt) {
    var tx = side === 'L' ? -24 : 1024;
    return '<line class="' + cls + '" x1="' + f1(x) + '" y1="' + f1(y) + '" x2="' + tx + '" y2="' + f1(y) + '"/>' +
      '<text class="' + txt + '" style="font-size:' + f1(f) + 'px" x="' + (tx + (side === 'L' ? -10 : 10)) + '" y="' + f1(y + f * .34) + '" text-anchor="' + (side === 'L' ? 'end' : 'start') + '">' + t + '</text>';
  }
  function allLabels(f, M, cls, txt) { return LABELS.map(function (L) { return label(L[0], L[1], L[2], L[3], f, M, cls, txt); }).join(''); }

  /* Outline lost: each edge drawn three times, a little apart and with gaps, and shading */
  var SKETCH = null;
  function sketch() {
    if (SKETCH) return SKETCH;
    var r = rng(7), s = '<defs><clipPath id="miField"><circle cx="500" cy="500" r="500"/></clipPath>';
    var dark = CELLS.map(function (c, i) { return i; }).filter(function (i) { return AREA[i] > 24000; }).filter(function (i, k) { return k % 2 === 0; });
    s += '<clipPath id="miShade">' + dark.map(function (i) { return path(poly(CELLS[i], true), ''); }).join('') + '</clipPath></defs>';
    var hatch = ''; for (var x = -600; x < 1000; x += 19) hatch += 'M' + f1(x + r() * 6) + ' 1000l' + f1(560 + r() * 30) + ' -1000';
    s += '<path class="mi-hatch" clip-path="url(#miShade)" d="' + hatch + '"/><g clip-path="url(#miField)">';
    CELLS.forEach(function (c) {
      for (var k = 0; k < 3; k++) {
        var dx = (r() - .5) * 11, dy = (r() - .5) * 11, sc = 1 + (r() - .5) * .02, m = centre(c);
        s += path(poly(c.map(function (q) { return [m[0] + (q[0] - m[0]) * sc + dx + (r() - .5) * 3, m[1] + (q[1] - m[1]) * sc + dy + (r() - .5) * 3]; }), true), 'mi-sketch', ' stroke-dasharray="' + (46 + k * 23) + ' ' + (9 + k * 6) + '" stroke-dashoffset="' + Math.round(r() * 60) + '"');
      }
    });
    s += '</g>' + D.nuc.map(function (n) { return ell(n, 'mi-sketchfill'); }).join('');
    return (SKETCH = s);
  }
  /* Detail 2 lost: each cell smaller, turned and moved, so there are gaps, and one cell lies over another */
  var APART = null;
  function apart() {
    if (APART) return APART;
    var s = '';
    CELLS.forEach(function (c, i) {
      if (AREA[i] < 9000) return;
      var m = centre(c), big = AREA[i] > 55000, turn = [7, -9, 5, -6, 10, -4, 8][i % 7], sc = big ? .8 : .78;
      var dx = i === 2 ? -70 : i === 5 ? 60 : 0, dy = i === 2 ? 26 : i === 5 ? -34 : 0;
      s += '<g transform="translate(' + f1(m[0] + dx) + ' ' + f1(m[1] + dy) + ') rotate(' + turn + ') scale(' + sc + ') translate(' + f1(-m[0]) + ' ' + f1(-m[1]) + ')">' + path(poly(c, true), 'mi-apart') +
        D.nuc.map(function (n, k) { return HOME[k] === i ? ell(n, 'mi-apart') : ''; }).join('') + '</g>';
    });
    return (APART = s);
  }
  /* a row of dashed nuclei, side by side, across a cell at the level y: how many times the nucleus fits across its cell */
  function across(c, n, y) {
    var xs = atY(c, y, true), a = xs.filter(function (x) { return x < n[0]; }).pop(), b = xs.filter(function (x) { return x > n[0]; })[0];
    var k = Math.round((b - a) / (n[2] * 2)), g = (b - a) / k, s = '';
    for (var i = 0; i < k; i++) s += '<ellipse class="mi-ghost" cx="' + f1(a + g * (i + .5)) + '" cy="' + f1(y) + '" rx="' + f1(Math.min(n[2], g / 2 - 1)) + '" ry="' + f1(n[3]) + '"/>';
    return s;
  }
  /* the level at which a shape is widest */
  function widest(p) {
    var ys = p.map(function (q) { return q[1]; }), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys), best = 0, at = y0;
    for (var y = y0 + 2; y < y1; y += 2) { var x = atY(p, y, true), w = x.length > 1 ? x[x.length - 1] - x[0] : 0; if (w > best) { best = w; at = y; } }
    return at;
  }

  function make(ctx) {
    var st = { step: 'look', bad: false, lit: '', photo: false, cheek: false };
    var root = h('div', 'mi');
    var bar = h('div', 'vbar mi__bar');
    var stage = h('div', 'mi__stage');
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'mi__svg'); svg.setAttribute('role', 'img');
    svg.innerHTML = '<defs><clipPath id="miClip"><circle cx="500" cy="500" r="500"/></clipPath></defs><rect class="dw-paper mi-paper"/>' +
      '<image class="mi-photo" href="assets/photos/micro-cells.jpg" x="0" y="0" width="1000" height="1000" clip-path="url(#miClip)"/><g class="mi-dyn"></g>';
    var paper = svg.querySelector('.mi-paper'), img = svg.querySelector('.mi-photo'), dyn = svg.querySelector('.mi-dyn');
    stage.appendChild(svg);
    var see = h('button', 'mi__see', 'See the photo'); see.type = 'button';
    stage.appendChild(see);
    var row = h('div', 'vbar mi__row');
    var say = h('p', 'dwv__say mi__say'); say.setAttribute('aria-live', 'polite');
    [bar, stage, row, say].forEach(function (e) { root.appendChild(e); });

    var keys = STEPS.map(function (s) {
      var b = h('button', 'cellv__mode', s[1]); b.type = 'button'; b.setAttribute('data-step', s[0]);
      b.addEventListener('click', function () { go(s[0]); ctx.pick(s[0], { stay: true }); });
      bar.appendChild(b); return b;
    });
    if (global.PicButtons) global.PicButtons.mark(bar, { ask: false });
    function chip(text, on, fn, cls) { var b = h('button', 'cellv__mode' + (cls ? ' ' + cls : ''), text); b.type = 'button'; b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.addEventListener('click', fn); row.appendChild(b); return b; }
    see.addEventListener('click', function () { st.photo = !st.photo; paint(); });

    var timer = [];
    function stop() { timer.forEach(clearTimeout); timer = []; }
    function go(step) { if (step !== st.step) { st.bad = false; st.lit = ''; st.photo = false; if (step !== 'detail1' && step !== 'detail2') st.cheek = false; } st.step = step; paint(true); }

    function rowOf() {
      row.innerHTML = ''; row.__pb = null; row.className = 'vbar mi__row';
      if (st.step === 'look') {
        row.appendChild(h('span', 'mi__k', 'Find'));
        Object.keys(NAMES).forEach(function (k) { chip(NAMES[k], st.lit === k, function () { st.lit = st.lit === k ? '' : k; paint(); }); });
      } else if (TITLE[st.step]) {
        chip('Earns the mark', !st.bad, function () { st.bad = false; paint(); }, 'mi__ok');
        chip('Loses the mark', st.bad, function () { st.bad = true; st.photo = false; paint(); }, 'mi__no');
        if (st.step === 'outline' && !st.bad) { var t = chip('Trace again', false, function () { paint(true); }); t.removeAttribute('aria-pressed'); t.setAttribute('data-act', ''); }
        if (st.step === 'detail1' || st.step === 'detail2') {
          row.appendChild(h('span', 'mi__k mi__k2', 'Specimen'));
          chip('Plant cells', !st.cheek, function () { st.cheek = false; paint(); });
          chip('Cheek cell', st.cheek, function () { st.cheek = true; paint(); });
        }
      }
      if (global.PicButtons && row.querySelector('button')) global.PicButtons.mark(row, { ask: false });
    }

    function paint(trace) {
      stop();
      keys.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-step') === st.step || (st.step === 'wall' && b.getAttribute('data-step') === 'mine') ? 'true' : 'false'); });
      rowOf();
      draw(!!trace);
      var s = st.step, key = s === 'look' && st.lit ? 'look-' + st.lit : s + (st.cheek ? '-cheek' : ''), t = SAY[key], out;
      if (Array.isArray(t)) out = '<b class="mi-v ' + (st.bad ? 'mi-v--no' : 'mi-v--ok') + '">' + TITLE[s] + ' ' + (st.bad ? '✗' : '✓') + '</b> ' + t[st.bad ? 1 : 0] + '.';
      else out = t;
      say.innerHTML = out;
      api.say = out; api.note = NOTE; api.credit = st.cheek ? CREDIT_CHEEK : CREDIT;
      ctx.caption();
    }

    function draw(trace) {
      var w = stage.clientWidth || 600, hh = stage.clientHeight || 460, phone = w < 520;
      var withLabels = st.step === 'labels' || st.step === 'mine' || st.step === 'wall' || (st.step === 'look' && st.lit);
      var need = !phone || withLabels, pad = 26, f = 34, L = 0, R = 0;
      for (var i = 0; i < 4; i++) {
        /* .7 of a font (about 10 px) more on each side: "cell membrane" had ended 5 px from the paper's edge (tools/edge-names.mjs, 9 Dec 2026) */
        L = need ? f * .56 * 13 + 46 + f * .7 : pad; R = need ? f * .56 * 9 + 46 + f * .7 : pad;
        var ppu = phone ? w / (1000 + L + R) : Math.min(w / (1000 + L + R), hh / (1000 + 2 * pad));
        f = (phone ? 13 : 15) / ppu;
      }
      /* the sheet of paper fills its place */
      var vw = 1000 + L + R, vh = 1000 + 2 * pad, x0 = -L, y0 = -pad;
      if (global.innerWidth > 1000) { if (vw * hh / w > vh) { y0 -= (vw * hh / w - vh) / 2; vh = vw * hh / w; } else { x0 -= (vh * w / hh - vw) / 2; vw = vh * w / hh; } }
      svg.setAttribute('viewBox', [f1(x0), f1(y0), f1(vw), f1(vh)].join(' '));
      paper.setAttribute('x', f1(x0)); paper.setAttribute('y', f1(y0)); paper.setAttribute('width', f1(vw)); paper.setAttribute('height', f1(vh));
      var cheek = st.cheek, onPhoto = st.step === 'look' || st.photo, s = '', c = D.cheek, k = 1000 / c.w, oy = (1000 - c.h * k) / 2;
      img.setAttribute('href', 'assets/photos/' + (cheek ? 'micro-cheek.jpg' : 'micro-cells.jpg'));
      if (cheek) { img.removeAttribute('clip-path'); img.setAttribute('y', f1(oy)); img.setAttribute('height', f1(c.h * k)); }
      else { img.setAttribute('clip-path', 'url(#miClip)'); img.setAttribute('y', 0); img.setAttribute('height', 1000); }
      var reduce = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
      trace = trace && st.step === 'outline' && !st.bad && !reduce;
      img.style.opacity = onPhoto || trace ? 1 : 0;
      dyn.setAttribute('class', 'mi-dyn' + (onPhoto || trace ? ' is-onphoto' : ''));
      see.hidden = st.step === 'look' || st.step === 'size' || st.bad || trace;
      see.textContent = st.photo ? 'Hide the photo' : 'See the photo'; see.setAttribute('aria-pressed', st.photo ? 'true' : 'false');
      if (cheek) { dyn.innerHTML = cheekDraw(c, k, oy); svg.setAttribute('aria-label', 'A drawing of one human cheek cell, traced from its photograph.'); return; }
      var P = 'mi-pen', step = st.step;
      if (step === 'look') {
        if (st.lit === 'wall') s = D.walls.map(function (p) { return path(poly(p), 'mi-halo') + path(poly(p), 'mi-lit'); }).join('');
        if (st.lit === 'membrane') s = D.memb.map(function (p) { return path(poly(p), 'mi-halo') + path(poly(p), 'mi-lit'); }).join('');
        if (st.lit === 'nucleus') s = D.nuc.map(function (n) { return ell(n, 'mi-halo', 1.12) + ell(n, 'mi-lit', 1.12); }).join('');
        s = '<g clip-path="url(#miClip)">' + s + '</g>';
        if (st.lit) { var q = LABELS.filter(function (x) { return x[0] === NAMES[st.lit].toLowerCase(); })[0]; s += label(q[0], q[1], q[2], q[3], f, 0, 'mi-leadhalo', 'mi-none') + label(q[0], q[1], q[2], q[3], f, 0, 'mi-lead', 'mi-lab'); }
      } else if (step === 'outline') {
        if (st.bad) s = field() + sketch();
        else if (trace) {
          s = '<g class="mi-tr" clip-path="url(#miClip)">' + D.walls.map(function (p) { return path(poly(p), 'mi-tr1', ' pathLength="1"'); }).join('') +
            D.memb.map(function (p) { return path(poly(p), 'mi-tr2', ' pathLength="1"'); }).join('') + D.nuc.map(function (n) { return ell(n, 'mi-tr3'); }).join('') + '</g>';
          timer.push(setTimeout(function () { draw(false); }, 3600));
        } else s = field() + lines('mi-pen mi-o');
      } else if (step === 'size') {
        /* the space given: the sheet, a little inside its edge */
        var bx = x0 + 14, by = y0 + 10, bw = vw - 28, bh = vh - 20, full = '<rect class="mi-space" x="' + f1(bx) + '" y="' + f1(by) + '" width="' + f1(bw) + '" height="' + f1(bh) + '"/>';
        if (st.bad) s = full + '<rect class="mi-empty" x="' + f1(bx + 430) + '" y="' + f1(by + 24) + '" width="' + f1(bw - 454) + '" height="' + f1(bh - 48) + '"/><rect class="mi-empty" x="' + f1(bx + 24) + '" y="' + f1(by + 430) + '" width="382" height="' + f1(bh - 454) + '"/><g transform="translate(' + f1(bx + 30) + ' ' + f1(by + 30) + ') scale(.37)">' + field() + lines('mi-pen mi-pen--small') + '</g>' +
          '<text class="mi-emptyt" style="font-size:' + f1(f) + 'px" x="' + f1(bx + 430 + (bw - 454) / 2) + '" y="' + f1(by + bh / 2) + '" text-anchor="middle">empty space</text>';
        else s = full + field() + lines(P);
      } else if (step === 'labels') {
        s = field() + lines('mi-pen mi-pale');
        if (st.bad) {
          var n9 = D.nuc.filter(function (n) { return n[0] < 260 && n[1] > 700; })[0], cw = LABELS[2];
          s += path(wobble(-24, 470, n9[0], n9[1], 3), 'mi-l mi-hand') + '<text class="mi-hand-t" style="font-size:' + f1(f) + 'px" x="-34" y="' + f1(470 + f * .34) + '" text-anchor="end">nucleus</text>' +
            path(wobble(-24, 624, 150, 440, 9), 'mi-l mi-hand') + '<text class="mi-hand-t" style="font-size:' + f1(f) + 'px" x="-34" y="' + f1(624 + f * .34) + '" text-anchor="end">cytoplasm</text>' +
            path(wobble(1024, 340, cw[2], cw[3], 5), 'mi-l mi-hand') + '<text class="mi-hand-t" style="font-size:' + f1(f) + 'px" x="1034" y="' + f1(340 + f * .34) + '">cell wall</text>';
        } else s += allLabels(f, 0, 'mi-l', 'mi-lt');
      } else if (step === 'detail1') {
        s = field() + edges('mi-pen mi-pale') + D.memb.map(function (p) { return path(poly(p), 'mi-pen mi-pale'); }).join('');
        if (st.bad) s += '<g clip-path="url(#miClip)">' + D.nuc.map(function (n) { return ell(n, 'mi-d1', 2.4); }).join('') + '</g>';
        else {
          var up = D.nuc.reduce(function (b, n, i) { return Math.hypot(n[0] - 634, n[1] - 144) < Math.hypot(D.nuc[b][0] - 634, D.nuc[b][1] - 144) ? i : b; }, 0);
          s += across(CELLS[HOME[up]], D.nuc[up], D.nuc[up][1] - D.nuc[up][3] * 2.15) + D.nuc.map(function (n) { return ell(n, 'mi-d1'); }).join('');
        }
      } else if (step === 'detail2') {
        if (st.bad) s = field() + '<g clip-path="url(#miClip)">' + apart() + '</g>';
        else s = field() + CELLS.map(function (p) { return path(poly(p, true), 'mi-d2'); }).join('') + lines('mi-pen');
      } else {                                                       /* the finished drawing; with the wall's band coloured when its card is open */
        if (step === 'wall') s += path('M0 500a500 500 0 1 0 1000 0a500 500 0 1 0 -1000 0Z' + CELLS.map(function (p) { return poly(p, true); }).join(''), 'mi-band', ' fill-rule="evenodd"');
        s += field() + lines(P) + allLabels(f, 0, 'mi-lk', 'mi-ltk');
      }
      dyn.innerHTML = s;
      svg.setAttribute('aria-label', step === 'look' ? 'A photograph of plant cells stained with iodine solution, seen with a school microscope' + (st.lit ? ', with each ' + NAMES[st.lit].toLowerCase() + ' lit.' : '.') :
        'A drawing of the plant cells, traced from the photograph. ' + String(Array.isArray(SAY[step]) ? TITLE[step] + ': ' + SAY[step][st.bad ? 1 : 0] : SAY[step]));
    }

    function cheekDraw(c, k, oy) {
      var T = function (p) { return p.map(function (q) { return [q[0] * k, q[1] * k + oy]; }); };
      var cell = T(c.cells[0]), n0 = c.nuc[0], n = [n0[0] * k, n0[1] * k + oy, n0[2] * k, n0[3] * k], s = '';
      if (st.step === 'detail1') {
        s = path(poly(cell, true), 'mi-pen mi-pale');
        s += st.bad ? ell(n, 'mi-d1', 2.4) : across(cell, n, widest(cell)) + ell(n, 'mi-d1');
      } else if (st.bad) {
        var xs = cell.map(function (q) { return q[0]; }), ys = cell.map(function (q) { return q[1]; }), x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
        var e = [(x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2];
        s = ell(e, 'mi-apart') + ell([e[0], e[1], e[2] - 22, e[3] - 22], 'mi-apart') + ell(n, 'mi-apart');
      } else s = path(poly(cell, true), 'mi-d2') + path(poly(cell, true), 'mi-pen mi-o2') + ell(n, 'mi-pen');
      return s;
    }

    var api = {
      el: root, say: '', note: NOTE, credit: CREDIT,
      show: function (part) {
        if (part === 'change') { st.step = 'detail1'; st.bad = false; st.photo = false; st.cheek = true; paint(); return; }
        if (part === 'wall') { st.bad = false; st.cheek = false; st.photo = false; st.step = 'wall'; paint(); return; }
        for (var i = 0; i < STEPS.length; i++) if (STEPS[i][0] === part) { if (part !== st.step) go(part); return; }
      },
      paint: function () { paint(); }, stop: function () { if (timer.length) { stop(); draw(false); } }
    };
    var ro = 0;
    if (global.ResizeObserver) new ResizeObserver(function () { if (timer.length) return; clearTimeout(ro); ro = setTimeout(function () { if (stage.clientWidth) draw(false); }, 60); }).observe(stage);
    paint();
    return api;
  }
  global.MicroDraw = { make: make };

  /* ---------- Mark your own drawing: five marks, the pupil's own ticks; nothing is saved ---------- */
  var ASK = [
    ['outline', 'Outline', 'Is each edge one clear, continuous line, with no shading and no eraser marks?', 'draw each edge once, with one clear line, and shade nothing'],
    ['size', 'Size', 'Does it fill the space?', 'draw it again, larger, so that it fills the space'],
    ['labels', 'Labels', 'Is every part named, with ruled label lines that touch the part?', 'name every part you can see, with ruled lines that touch it'],
    ['detail1', 'Detail 1', 'Is each nucleus the right size for its cell?', 'compare each nucleus with its cell in the photograph, then draw it the right size'],
    ['detail2', 'Detail 2', 'Are the cells arranged neatly, as in the photograph?', 'draw each cell so that it touches the next one, with no gaps']
  ];
  if (global.CircLearn) global.CircLearn.add('markmine', function (spec) {
    var W = global.Widgets, box = h('div', 'widget mine'), got = {};
    box.appendChild(h('div', 'widget__h', W.esc(spec.title || 'Mark your own drawing')));
    var list = h('div', 'mine__list');
    ASK.forEach(function (a) {
      var r = h('div', 'mine__r'); r.setAttribute('role', 'group'); r.setAttribute('aria-label', a[1]);
      r.appendChild(h('div', 'mine__t', '<b>' + a[1] + '</b> ' + a[2]));
      var b = h('div', 'mine__b');
      [['Yes', 1], ['Not yet', 0]].forEach(function (o) {
        var k = h('button', 'mine__k', o[0]); k.type = 'button'; k.setAttribute('aria-pressed', 'false');
        k.addEventListener('click', function () {
          got[a[0]] = o[1];
          Array.prototype.forEach.call(b.children, function (x, i) { x.setAttribute('aria-pressed', (i === 0) === !!o[1] ? 'true' : 'false'); });
          if (global.Plate) global.Plate.focus(a[0]);
          sum();
        });
        b.appendChild(k);
      });
      r.appendChild(b); list.appendChild(r);
    });
    box.appendChild(list);
    var out = h('p', 'mine__out'); out.setAttribute('aria-live', 'polite'); box.appendChild(out);
    function sum() {
      var n = 0, all = 0, next = '';
      ASK.forEach(function (a) { if (a[0] in got) { all++; if (got[a[0]]) n++; else if (!next) next = a[3]; } });
      out.innerHTML = all < 5 ? 'You have marked ' + all + ' of 5.' + (next ? ' To get the next mark: ' + next + '.' : '')
        : '<b>Your drawing: ' + n + ' / 5.</b> ' + (next ? 'To get the next mark: ' + next + '.' : 'All five marks.');
    }
    sum();
    return box;
  });
})(window);
