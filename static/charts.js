/* Result figures, drawn from static/data.js (aggregated numbers of the paper's figures). */
(function () {
  'use strict';
  var D = window.AUDIT_DATA;
  if (!D) return;
  document.documentElement.classList.add('js');

  var NS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function h(tag, cls, text, parent) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function f2(v) { return v.toFixed(2); }
  function line(parent, cls, x1, y1, x2, y2) { return el('line', { 'class': cls, x1: x1, y1: y1, x2: x2, y2: y2 }, parent); }
  function text(parent, cls, x, y, str, anchor) {
    var t = el('text', { x: x, y: y, 'text-anchor': anchor || 'start' }, parent);
    if (cls) t.setAttribute('class', cls);
    t.textContent = str;
    return t;
  }

  /* ---- small keys used in legends and tooltips ---- */
  function shapePath(kind, cx, cy, s) {
    if (kind === 'square') return 'M' + (cx - s) + ' ' + (cy - s) + 'h' + 2 * s + 'v' + 2 * s + 'h' + -2 * s + 'z';
    if (kind === 'triangle') return 'M' + cx + ' ' + (cy - s * 1.15) + 'L' + (cx + s * 1.15) + ' ' + (cy + s * 0.9) + 'L' + (cx - s * 1.15) + ' ' + (cy + s * 0.9) + 'z';
    return 'M' + cx + ' ' + (cy - s * 1.3) + 'L' + (cx + s * 1.3) + ' ' + cy + 'L' + cx + ' ' + (cy + s * 1.3) + 'L' + (cx - s * 1.3) + ' ' + cy + 'z';
  }
  function key(kind) {
    var s = el('svg', { width: 20, height: 12, viewBox: '0 0 20 12', 'aria-hidden': 'true' });
    if (kind === 'p-line') line(s, 'lp', 1, 6, 19, 6);
    else if (kind === 'a-line') line(s, 'la', 1, 6, 19, 6);
    else if (kind === 'band') el('rect', { 'class': 'band', x: 1, y: 1, width: 18, height: 10, rx: 2 }, s);
    else if (kind === 'ref') line(s, 'ref', 1, 6, 19, 6);
    else if (kind === 'p-dot') { line(s, 'ci', 1, 6, 19, 6); el('circle', { 'class': 'dot-p', cx: 10, cy: 6, r: 5 }, s); }
    else if (kind === 'a-dot') el('circle', { 'class': 'dot-a', cx: 10, cy: 6, r: 4.5 }, s);
    else if (kind === 'sham') line(s, 'sham', 10, 0.5, 10, 11.5);
    else el('path', { 'class': 'shape', d: shapePath(kind, 10, 6, 4) }, s);
    return s;
  }
  function legend(parent, items) {
    var ul = h('ul', 'legend', null, parent);
    items.forEach(function (it) {
      if (!it) { h('li', 'sep', null, ul).setAttribute('aria-hidden', 'true'); return; }
      var li = h('li', null, null, ul);
      li.appendChild(key(it[0]));
      li.appendChild(document.createTextNode(it[1]));
    });
    return ul;
  }

  /* ---- one tooltip per figure ---- */
  function makeTip(root) {
    var tip = h('div', 'tip', null, root);
    tip.hidden = true;
    tip.setAttribute('role', 'status');
    return {
      show: function (head, rows, cx, cy) {
        tip.replaceChildren();
        h('div', 'tip-head', head, tip);
        rows.forEach(function (r) {
          var row = h('div', 'tip-row', null, tip);
          row.appendChild(key(r[0]));
          h('b', null, r[1], row);
          h('span', null, r[2], row);
        });
        tip.hidden = false;
        var b = root.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight;
        var x = cx - b.left + 14, y = cy - b.top - th - 12;
        if (x + tw > b.width) x = cx - b.left - tw - 14;
        if (x < 0) x = 0;
        if (y < 0) y = cy - b.top + 18;
        tip.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
      },
      hide: function () { tip.hidden = true; }
    };
  }

  function onResize(node, fn) {
    var raf = 0, last = -1;
    function run() {
      raf = 0;
      var w = node.clientWidth;
      if (w && w !== last) { last = w; fn(); }
    }
    if (window.ResizeObserver) new ResizeObserver(function () { if (!raf) raf = requestAnimationFrame(run); }).observe(node);
    else window.addEventListener('resize', run);
    run();
  }

  function buildTable(parent, caption, head, rows) {
    var t = h('table', null, null, parent);
    if (caption) h('caption', null, caption, t).style.cssText = 'text-align:left;padding-bottom:.4rem;font-weight:600;color:var(--text)';
    var tr = h('tr', null, null, h('thead', null, null, t));
    head.forEach(function (c) { h('th', null, c, tr); });
    var tb = h('tbody', null, null, t);
    rows.forEach(function (r) {
      var row = h('tr', null, null, tb);
      r.forEach(function (c) { h('td', null, c, row); });
    });
  }

  /* =====================================================================
     Figure 1: nodules, small multiples (one panel per model)
     ===================================================================== */
  function nodules(root) {
    var ATT = { solid: 'Solid nodules, +20 HU', ggo_faint: 'Faint ground glass, −700 HU' };
    var att = 'solid', active = -1, hovered = null;
    var grid = root.querySelector('.panels'), tableHost = root.querySelector('.table-host');
    var tip = makeTip(root);
    var XS = [3, 5, 8, 12, 20, 30], H = 156, M = { l: 30, r: 10, t: 8, b: 22 };

    legend(root.querySelector('.legend-host'), [
      ['p-line', 'Paired response P'], ['band', '95 % Wilson interval'], ['a-line', 'AUC'], ['ref', 'Chance (0.5)']
    ]);

    var panels = D.models.map(function (m) {
      var p = h('div', 'panel', null, grid);
      h('div', 'panel-title', m.name, p);
      var svg = el('svg', { tabindex: 0, role: 'img' }, p);
      var pn = { m: m, host: p, svg: svg };
      svg.addEventListener('pointermove', function (e) {
        var b = svg.getBoundingClientRect(), px = e.clientX - b.left, best = 0, bd = 1e9;
        XS.forEach(function (d, i) { var dd = Math.abs(pn.x(d) - px); if (dd < bd) { bd = dd; best = i; } });
        setActive(best, pn, e.clientX, e.clientY);
      });
      svg.addEventListener('pointerleave', function () { if (document.activeElement !== svg) setActive(-1, null); });
      svg.addEventListener('focus', function () { focusAt(pn, active < 0 ? XS.length - 1 : active); });
      svg.addEventListener('blur', function () { setActive(-1, null); });
      svg.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        focusAt(pn, Math.max(0, Math.min(XS.length - 1, (active < 0 ? XS.length - 1 : active) + (e.key === 'ArrowRight' ? 1 : -1))));
      });
      return pn;
    });
    h('div', 'axis-title', 'Nodule diameter (mm), log scale', root.querySelector('.axis-host'));

    function focusAt(pn, i) {
      var b = pn.svg.getBoundingClientRect(), pt = D.nodules[att][pn.m.id][i];
      setActive(i, pn, b.left + pn.x(pt.d), b.top + pn.y(pt.P));
    }

    function setActive(i, pn, cx, cy) {
      active = i; hovered = pn;
      panels.forEach(function (q) {
        if (!q.hover) return;
        if (i < 0) { q.hover.setAttribute('visibility', 'hidden'); return; }
        var pt = D.nodules[att][q.m.id][i], X = q.x(pt.d);
        q.hover.setAttribute('visibility', 'visible');
        q.cross.setAttribute('x1', X); q.cross.setAttribute('x2', X);
        q.dp.setAttribute('cx', X); q.dp.setAttribute('cy', q.y(pt.P));
        q.da.setAttribute('cx', X); q.da.setAttribute('cy', q.y(pt.auc));
      });
      if (i < 0 || !pn) { tip.hide(); return; }
      var v = D.nodules[att][pn.m.id][i];
      tip.show(pn.m.name + ' · ' + v.d + ' mm', [
        ['p-line', f2(v.P), 'P (' + f2(v.lo) + '–' + f2(v.hi) + ')'],
        ['a-line', f2(v.auc), 'AUC']
      ], cx, cy);
    }

    function drawPanel(pn) {
      var w = pn.host.clientWidth, svg = pn.svg, pts = D.nodules[att][pn.m.id];
      svg.replaceChildren();
      svg.setAttribute('width', w); svg.setAttribute('height', H);
      svg.setAttribute('viewBox', '0 0 ' + w + ' ' + H);
      svg.setAttribute('aria-label', pn.m.name + ', ' + ATT[att] + ': paired response P and AUC by nodule diameter. Use the arrow keys to read values.');
      var lx = Math.log(2.7), ux = Math.log(33);
      var x = pn.x = function (d) { return M.l + (Math.log(d) - lx) / (ux - lx) * (w - M.l - M.r); };
      var y = pn.y = function (v) { return M.t + (1.02 - v) / (1.02 - 0.25) * (H - M.t - M.b); };
      [0.75, 1].forEach(function (v) { line(svg, 'grid', M.l, y(v), w - M.r, y(v)); });
      line(svg, 'ref', M.l, y(0.5), w - M.r, y(0.5));
      line(svg, 'axis', M.l, y(0.25), w - M.r, y(0.25));
      [0.5, 0.75, 1].forEach(function (v) { text(svg, null, M.l - 7, y(v) + 4, v === 1 ? '1.0' : String(v), 'end'); });
      XS.forEach(function (d) { text(svg, null, x(d), H - 5, String(d), 'middle'); });
      var up = pts.map(function (p) { return x(p.d) + ' ' + y(p.hi); });
      var dn = pts.slice().reverse().map(function (p) { return x(p.d) + ' ' + y(p.lo); });
      el('path', { 'class': 'band', d: 'M' + up.concat(dn).join('L') + 'Z' }, svg);
      el('path', { 'class': 'la', d: 'M' + pts.map(function (p) { return x(p.d) + ' ' + y(p.auc); }).join('L') }, svg);
      el('path', { 'class': 'lp', d: 'M' + pts.map(function (p) { return x(p.d) + ' ' + y(p.P); }).join('L') }, svg);
      pn.hover = el('g', { visibility: 'hidden' }, svg);
      pn.cross = line(pn.hover, 'cross', 0, M.t, 0, y(0.25));
      pn.da = el('circle', { 'class': 'dot-a', r: 4.5 }, pn.hover);
      pn.dp = el('circle', { 'class': 'dot-p', r: 5 }, pn.hover);
      el('rect', { x: 0, y: 0, width: w, height: H, fill: 'transparent' }, svg);
    }

    function drawTable() {
      tableHost.replaceChildren();
      var rows = [];
      D.models.forEach(function (m) {
        D.nodules[att][m.id].forEach(function (p) {
          rows.push([m.name, String(p.d), f2(p.P), f2(p.lo) + '–' + f2(p.hi), f2(p.auc)]);
        });
      });
      buildTable(tableHost, ATT[att], ['Model', 'Diameter (mm)', 'P', '95 % interval', 'AUC'], rows);
    }

    function draw() { panels.forEach(drawPanel); if (active >= 0 && hovered) setActive(-1, null); }
    root.querySelectorAll('input[name="att"]').forEach(function (inp) {
      inp.addEventListener('change', function () { if (inp.checked) { att = inp.value; draw(); drawTable(); } });
    });
    onResize(grid, draw);
    drawTable();
  }

  /* =====================================================================
     Figure 2: all findings, one row per model
     ===================================================================== */
  function findings(root) {
    var host = root.querySelector('.plot'), tableHost = root.querySelector('.table-host');
    var tip = makeTip(root);
    var REAL = [['square', 'lidc', 'LIDC-IDRI nodules'], ['triangle', 'ctrate', 'CT-RATE nodules'], ['diamond', 'eff', 'CT-RATE effusions']];

    legend(root.querySelector('.legend-host'), [
      ['p-dot', 'P with 95 % interval'], ['a-dot', 'AUC'], ['sham', 'Sham P'], ['ref', 'Chance (0.5)'], null,
      ['square', REAL[0][2]], ['triangle', REAL[1][2]], ['diamond', REAL[2][2]]
    ]);

    function draw() {
      var W = Math.max(host.clientWidth, 820), n = D.panels.length + 1;
      var LW = 112, GAP = 22, TOP = 50, RH = 32, rows = D.models.length;
      var PW = (W - LW - GAP * (n - 1) - 4) / n, BOT = TOP + rows * RH, HT = BOT + 26;
      host.replaceChildren();
      var svg = el('svg', { width: W, height: HT, viewBox: '0 0 ' + W + ' ' + HT, role: 'group',
        'aria-label': 'Paired response, AUC and sham response per model for four conditions, and AUC on real data.' }, host);
      var wash = el('rect', { 'class': 'rowwash', x: 0, width: W, height: RH, rx: 6, visibility: 'hidden' }, svg);
      D.models.forEach(function (m, r) { text(svg, 'rowlab', LW - 14, TOP + r * RH + RH / 2 + 4, m.name, 'end'); });

      function frame(i, t1, t2) {
        var x0 = LW + i * (PW + GAP);
        var x = function (v) { return x0 + 7 + (v - 0.25) / 0.75 * (PW - 14); };
        text(svg, 't1', x0, 15, t1);
        text(svg, 't2', x0, 32, t2);
        [0.25, 0.75, 1].forEach(function (v) { line(svg, 'grid', x(v), TOP - 4, x(v), BOT); });
        line(svg, 'ref', x(0.5), TOP - 4, x(0.5), BOT);
        line(svg, 'axis', x0, BOT, x0 + PW, BOT);
        (PW >= 128 ? [0.25, 0.5, 0.75, 1] : [0.5, 1]).forEach(function (v) { text(svg, null, x(v), BOT + 17, v === 1 ? '1.0' : String(v), 'middle'); });
        return { x0: x0, x: x };
      }
      function hit(fr, r, label, head, tiprows) {
        var y0 = TOP + r * RH;
        var a = el('rect', { 'class': 'hit', x: fr.x0, y: y0, width: PW, height: RH, tabindex: 0, role: 'img', 'aria-label': label }, svg);
        function show(cx, cy) { wash.setAttribute('y', y0); wash.setAttribute('visibility', 'visible'); tip.show(head, tiprows, cx, cy); }
        function hide() { wash.setAttribute('visibility', 'hidden'); tip.hide(); }
        a.addEventListener('pointermove', function (e) { show(e.clientX, e.clientY); });
        a.addEventListener('pointerleave', function () { if (document.activeElement !== a) hide(); });
        a.addEventListener('focus', function () { var b = a.getBoundingClientRect(); show(b.left + b.width / 2, b.top); });
        a.addEventListener('blur', hide);
      }

      D.panels.forEach(function (p, i) {
        var fr = frame(i, p.title, p.sub), x = fr.x;
        D.models.forEach(function (m, r) {
          var v = p.rows[m.id], cy = TOP + r * RH + RH / 2;
          line(svg, 'conn', x(v.auc), cy, x(v.P), cy);
          line(svg, 'ci', x(v.lo), cy, x(v.hi), cy);
          line(svg, 'sham', x(v.sham), cy - 8, x(v.sham), cy + 8);
          el('circle', { 'class': 'dot-p', cx: x(v.P), cy: cy, r: 5.5 }, svg);
          el('circle', { 'class': 'dot-a' + (Math.abs(x(v.P) - x(v.auc)) < 11 ? ' over' : ''), cx: x(v.auc), cy: cy, r: 5 }, svg);
        });
        D.models.forEach(function (m, r) {
          var v = p.rows[m.id], head = m.name + ' · ' + p.title + ', ' + p.sub;
          hit(fr, r, head + ': P ' + f2(v.P) + ' (95 % interval ' + f2(v.lo) + ' to ' + f2(v.hi) + '), AUC ' + f2(v.auc) + ', sham P ' + f2(v.sham), head, [
            ['p-dot', f2(v.P), 'P (' + f2(v.lo) + '–' + f2(v.hi) + ')'],
            ['a-dot', f2(v.auc), 'AUC'],
            ['sham', f2(v.sham), 'Sham P']
          ]);
        });
      });

      var fr = frame(D.panels.length, 'Real data', 'AUC');
      D.models.forEach(function (m, r) {
        var v = D.real[m.id], cy = TOP + r * RH + RH / 2;
        var vals = REAL.map(function (k) { return v[k[1]]; });
        line(svg, 'range', fr.x(Math.min.apply(null, vals)), cy, fr.x(Math.max.apply(null, vals)), cy);
        REAL.forEach(function (k) { el('path', { 'class': 'shape', d: shapePath(k[0], fr.x(v[k[1]]), cy, 4.2) }, svg); });
      });
      D.models.forEach(function (m, r) {
        var v = D.real[m.id], head = m.name + ' · AUC on real data';
        hit(fr, r, head + ': ' + REAL.map(function (k) { return k[2] + ' ' + f2(v[k[1]]); }).join(', '), head,
          REAL.map(function (k) { return [k[0], f2(v[k[1]]), k[2]]; }));
      });
    }

    var rows = [];
    D.panels.forEach(function (p) {
      D.models.forEach(function (m) {
        var v = p.rows[m.id];
        rows.push([p.title + ', ' + p.sub, m.name, f2(v.P), f2(v.lo) + '–' + f2(v.hi), f2(v.auc), f2(v.sham)]);
      });
    });
    buildTable(tableHost, 'Synthetic and transplanted findings', ['Condition', 'Model', 'P', '95 % interval', 'AUC', 'Sham P'], rows);
    buildTable(tableHost, 'AUC on real data', ['Model'].concat(REAL.map(function (k) { return k[2]; })),
      D.models.map(function (m) { return [m.name].concat(REAL.map(function (k) { return f2(D.real[m.id][k[1]]); })); }));

    onResize(host, draw);
  }

  var a = document.getElementById('chart-nodules'), b = document.getElementById('chart-findings');
  if (a) nodules(a);
  if (b) findings(b);
})();
