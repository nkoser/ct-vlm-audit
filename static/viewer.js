/* Comparison viewer: clean CT on the left of the line, inserted finding or sham on the right. */
(function () {
  'use strict';
  var root = document.getElementById('cmp');
  if (!root) return;

  var F = {
    nodule: {
      tag: '12 mm nodule', win: 'Lung window, W 1500 / L −600', field: 132, bar: 20,
      ins: 'A solid 12 mm nodule (+20 HU) inserted into the left lung, blurred with a point spread function and overlaid with noise that matches the surrounding lung.',
      sham: 'The sham applies the same noise with the same random seed to the same region, but leaves the attenuation unchanged. In the lung window it looks like the clean CT.',
      alt: 'axial section of the left lung'
    },
    effusion: {
      tag: '400 ml effusion', win: 'Soft-tissue window, W 400 / L 40', field: 223.5, bar: 50,
      ins: 'A 400 ml pleural effusion: fluid of 10 HU fills the lowest part of the left hemithorax and receives noise matched to the soft tissue of the same axial slab.',
      sham: 'The sham applies the same noise to the same region, but leaves the attenuation unchanged.',
      alt: 'axial section of the left hemithorax'
    },
    ptx: {
      tag: '20 % pneumothorax', win: 'Lung window, W 1500 / L −600', field: 228, bar: 50,
      ins: 'A pneumothorax of 20 % of the lung volume: air replaces the highest part of the left lung behind a thin pleural line and receives noise matched to the air outside the body.',
      sham: 'The sham applies the same noise to the same region, but adds no air. For pneumothoraces, this noise alone changed the scores of four models.',
      alt: 'axial section of the left lung'
    }
  };

  var stage = root.querySelector('.cmp-stage'), imgA = root.querySelector('.cmp-a'), imgB = root.querySelector('.cmp-b');
  var range = root.querySelector('.cmp-range'), tagA = root.querySelector('.cmp-tag-a'), tagB = root.querySelector('.cmp-tag-b');
  var desc = root.querySelector('.cmp-desc'), meta = root.querySelector('.cmp-meta'), bar = root.querySelector('.cmp-bar');
  var state = { f: 'nodule', side: 'ins', diff: false };

  function src(f, k) { return 'static/viewer/' + f + '-' + k + '.webp'; }

  function render() {
    var f = F[state.f], name = state.side === 'ins' ? f.tag : 'Sham';
    imgA.src = src(state.f, 'clean');
    imgB.src = src(state.f, (state.diff ? 'd' : '') + state.side);
    imgA.alt = 'Clean CT, ' + f.alt + '.';
    imgB.alt = (state.diff ? 'Difference between ' + name.toLowerCase() + ' and clean CT, ' : name + ', ') + f.alt + '.';
    tagB.textContent = state.diff ? 'Δ ' + name : name.charAt(0).toUpperCase() + name.slice(1);
    desc.textContent = f[state.side];
    meta.textContent = state.diff ? f.win + ' · right of the line: difference, ±300 HU' : f.win;
    bar.textContent = f.bar + ' mm';
    bar.style.width = (f.bar / f.field * 100) + '%';   /* field: width of the section in mm */
  }

  function setPos(p) {
    p = Math.max(0, Math.min(100, p));
    stage.style.setProperty('--pos', p + '%');
    range.value = p;
    range.setAttribute('aria-valuetext', Math.round(p) + ' % clean, ' + Math.round(100 - p) + ' % ' + tagB.textContent.toLowerCase());
    tagA.classList.toggle('hide', p < 16);
    tagB.classList.toggle('hide', p > 70);
  }

  function fromPointer(e) {
    var b = stage.getBoundingClientRect();
    setPos((e.clientX - b.left) / b.width * 100);
  }
  var dragging = false;
  stage.addEventListener('pointerdown', function (e) {
    if (e.button) return;
    dragging = true;
    try { stage.setPointerCapture(e.pointerId); } catch (err) {}
    range.focus({ preventScroll: true });
    fromPointer(e);
    e.preventDefault();
  });
  stage.addEventListener('pointermove', function (e) { if (dragging) fromPointer(e); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (t) {
    stage.addEventListener(t, function () { dragging = false; });
  });
  range.addEventListener('input', function () { setPos(+range.value); });

  root.querySelectorAll('input[name="finding"]').forEach(function (inp) {
    inp.addEventListener('change', function () { if (inp.checked) { state.f = inp.value; render(); setPos(+range.value); } });
  });
  root.querySelectorAll('input[name="side"]').forEach(function (inp) {
    inp.addEventListener('change', function () { if (inp.checked) { state.side = inp.value; render(); setPos(+range.value); } });
  });
  var diff = root.querySelector('input[name="diff"]');
  diff.addEventListener('change', function () { state.diff = diff.checked; render(); setPos(+range.value); });

  render();
  setPos(+range.value);

  /* fetch the other images once the page is idle, so switching is instant */
  function preload() {
    Object.keys(F).forEach(function (f) {
      ['clean', 'ins', 'sham', 'dins', 'dsham'].forEach(function (k) { new Image().src = src(f, k); });
    });
  }
  if (window.requestIdleCallback) requestIdleCallback(preload); else setTimeout(preload, 800);
})();
