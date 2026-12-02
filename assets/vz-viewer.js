/* ===== VZ 3D Visualizer v1.2.0 — Swami's reusable three.js viewer.
   Controls and look come from the Image to Relief Generator viewer: View bar (iso/top/front/right, fit, ortho,
   auto-rotate, zoom region, drag orbit/pan, zoom +/−, "? how to move", flashing Maximize), Display bar (shading, flat/smooth, wireframe, solid, grid + axes,
   box, Z exaggeration), view cube, probe readout, Light bar, Section cut bar, side panel (measure, export, 3D health),
   house tooltips with keycaps and light formatting, focus-only hot keys, a resizable and hideable side panel,
   measure snapping, and safe graphics after a crash. Works with any THREE.Object3D, three.js r128 (global THREE) or newer (ES modules).
   Usage:  const v = VZ.create(hostEl, { THREE, OrbitControls, up: 'z', units: 'mm' });  v.setObject(mesh);
   MIT-licensed three.js is not included here; pass it in or load it first. ===== */
(function (global) {
  'use strict';
  const VERSION = '1.2.0';
  const MODULES = { views: true, ortho: true, autoRotate: true, maximize: true, zoomRegion: true, nav: true, zoomButtons: true, help: true, hint: true, cube: true, probe: true,
    shading: true, wireframe: true, solid: true, grid: true, box: false, exaggerate: false, light: true, section: true,
    measure: true, stats: true, exportStl: false, health: true, panelToggle: true };
  // title, what it does, hot key — used for the tooltips and for VZ.controlsTable()
  const TIPS = {
    iso: ['Isometric view', 'Looks at the model from the front-right, above.', '1', 'View'],
    top: ['Top view', 'Looks straight down (plan view).', '2', 'View'],
    front: ['Front view', 'Looks from the front.', '3', 'View'],
    right: ['Right view', 'Looks from the right side.', '4', 'View'],
    fit: ['Fit', 'Frames the whole model, keeping the current direction. Double-click the view also fits.', 'F', 'View'],
    ortho: ['Orthographic', 'Switches between perspective and orthographic. Orthographic has no foreshortening: true plan and elevation views.', 'O', 'View'],
    'auto-rotate': ['Auto-rotate', 'Slowly turns the model around its centre, for a presentation view.', 'R', 'View'],
    'zoom region': ['Zoom region', 'Turn on, then drag a box in the view: the view zooms to fit that box and the button turns off.', 'Z · or Alt/Option + drag · Esc cancels', 'View'],
    maximize: ['Maximize', 'Fills the browser window with the viewer; the button turns red and reads exit maximize. It flashes each time the viewer comes into view.', 'X · Esc exits', 'View'],
    orbit: ['Drag: orbit', 'Dragging empty space in the view turns the model around its centre. Right-drag or Shift-drag still pans. Remembered in this browser.', '', 'Mouse'],
    pan: ['Drag: pan', 'Dragging empty space in the view slides the model sideways and up or down, without turning it. Shift-drag orbits while this is on. Remembered in this browser.', '', 'Mouse'],
    drag: ['Drag mode', 'What dragging empty space does: orbit turns the model, pan slides it. Shift-drag does the other one, and right-drag always pans.', '', 'Mouse'],
    'zoom +': ['Zoom in', 'Zooms toward the centre of the view. Hold to keep zooming. Hold Shift for fine steps, Option (Alt) for big steps, on the button or the key.', '+ · Shift + + fine · Option + + fast', 'View'],
    'zoom −': ['Zoom out', 'Zooms away from the centre of the view. Hold to keep zooming. Hold Shift for fine steps, Option (Alt) for big steps, on the button or the key.', '− · Shift + − fine · Option + − fast', 'View'],
    'how to move': ['How to move', 'Opens a list of every mouse, trackpad, touch and key control for moving around the view.', '?', 'View'],
    'view cube': ['View cube', 'Top-right of the frame. Turns with the camera. Click a face, an edge or a corner to look from there; drag it to orbit. Double-click fits the view, and scrolling over it zooms.', '', 'View'],
    'cube home': ['Home view', 'Back to the home direction, then fit. The standard iso view unless you set your own in the menu.', 'Home', 'View'],
    'cube menu': ['View cube menu', 'Perspective or orthographic, set or reset the Home view, fit to view.', '', 'View'],
    'cube turn': ['Turn 90°', 'Turns the view 90° left or right around the vertical.', '', 'View'],
    shading: ['Shading', 'Colours the surface: the model’s own colours, clay, normals (shows surface direction) or x-ray (see-through).', '', 'Display'],
    surface: ['Flat or smooth', 'Smooth blends the shading across faces; flat lights every facet on its own, showing the mesh as it really is.', '', 'Display'],
    wireframe: ['Wireframe', 'Draws the mesh edges over the surface, or on their own when the solid is hidden. Pick feature edges or every triangle.', 'W', 'Display'],
    solid: ['Solid', 'Shows or hides the shaded solid. Hide it with wireframe on to see the bare mesh.', 'H', 'Display'],
    'grid + axes': ['Grid + axes', 'Floor grid and the X (red), Y (green), Z (blue) axes at the origin.', 'G', 'Display'],
    box: ['Box', 'Outlines the box around the model.', 'S', 'Display'],
    'Z exaggerate': ['Z exaggeration', 'Stretches the heights 0.5× to 3× for viewing only. Readouts and exports stay at true scale.', '', 'Display'],
    azimuth: ['Light azimuth', 'Compass direction the key light comes from, 0° to 360°. Low, side-on light shows small detail best.', '', 'Light'],
    elevation: ['Light elevation', 'Height of the key light above the horizon, 5° (grazing) to 90° (straight down).', '', 'Light'],
    intensity: ['Light intensity', 'Brightness of the key light.', '', 'Light'],
    'section cut': ['Section cut', 'Trims the model from any side; a pink outline shows each active cut. "reset" clears every cut.', '', 'Section cut'],
    probe: ['Probe readout', 'X, Y, Z and slope under the pointer, top-left of the frame.', '', 'Mouse'],
    mouse: ['Orbit / pan / zoom', 'Drag empty space to orbit (or pan, with drag: pan on), right-drag or Shift-drag for the other, scroll or pinch to zoom, double-click to fit. Touch: one finger follows the drag choice, two fingers pinch and slide.', '', 'Mouse'],
    measure: ['Measure', 'Click two points for 3D distance, plan distance and height difference.', 'M', 'Measure'],
    export: ['Export STL', 'Saves the visible model as a binary STL, Z-up, at true scale, inside a .zip (claude.ai only saves allowlisted file types, and .stl is not one).', '', 'Export'],
    health: ['3D health', 'Graphics card, canvas size, mesh memory and a log of graphics resets; the viewer rebuilds itself after a reset.', '', 'Measure'],
    'safe graphics': ['Safe graphics', 'Draws with less graphics memory: no edge smoothing, 1× pixels and the low-power graphics chip. It turns on by itself after the browser resets the 3D graphics, and stays on in this browser until you turn it off.', '', 'Measure'],
    snap: ['Snap', 'Where a measure point lands on the triangle under the pointer: a vertex, an edge midpoint, the face center, anywhere along an edge, or anywhere on the face. The nearest allowed kind wins. Remembered in this browser.', '', 'Measure'],
    stop: ['Stop measuring', 'Turns measure off and clears the points.', 'M · or Esc', 'Measure'],
    panel: ['Side panel', 'Shows or hides the side panel, giving the 3D view the full width. Remembered in this browser.', 'P', 'View'],
    split: ['Panel width', 'Drag to make the side panel wider or narrower. Arrow keys move it too (Shift: bigger steps); double-click resets it. Remembered in this browser.', '← → · Shift + ← →', 'View'],
    'open all': ['Open all', 'Opens every sub-section in this tab. Alt/Option-click a sub-section title does the same.', '', 'View'],
    'close all': ['Close all', 'Closes every sub-section in this tab.', '', 'View'],
  };
  // colours of the control groups: bar labels, panel group titles and the controls table
  const GCOL = { Mouse: '#38dafa', View: '#38fa79', Display: '#dafa38', Light: '#fa9938', 'Section cut': '#fa3899', Measure: '#ea38fa', Export: '#3879fa', Health: '#38dafa' };
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  /* ---------- keycaps: hot keys drawn as small key boxes (Mac symbols on a Mac, words elsewhere) ---------- */
  const IS_MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '');
  const KMAC = { shift: '⇧', alt: '⌥', option: '⌥', 'alt/option': '⌥', 'option (alt)': '⌥', cmd: '⌘', 'ctrl/cmd': '⌘', ctrl: '⌃', esc: 'esc', enter: '↩', delete: '⌫' };
  const KWIN = { shift: 'Shift', alt: 'Alt', option: 'Alt', 'alt/option': 'Alt', 'option (alt)': 'Alt', cmd: 'Ctrl', 'ctrl/cmd': 'Ctrl', ctrl: 'Ctrl', esc: 'Esc', enter: 'Enter', delete: 'Delete' };
  function keyLabel(w) { const m = (IS_MAC ? KMAC : KWIN)[w.toLowerCase()]; if (m) return m;
    return /^[A-Z0-9?]$/.test(w) || /^[0-9]–[0-9]$/.test(w) || /^[←→↑↓−]$/.test(w) ? w : null; }
  const kcap = l => '<kbd class="vz-kc">' + esc(l) + '</kbd>';
  // "Shift + drag", "Z · or Alt/Option + drag", "+ / −" -> HTML with keycaps; a "+" between two words joins them
  function capsHTML(str) {
    const toks = String(str).replace(/Option \(Alt\)/g, 'Option').split(/(\s+|\+|\/(?=\s)|\s\/|,|·|\(|\)|\.)/).filter(t => t);
    const words = toks.map((t, i) => ({ t, i })).filter(o => o.t.trim()), out = toks.map(t => esc(t));
    const sep = x => !x || ['/', '·', ',', '(', ')', '.'].includes(x.t.trim());
    words.forEach((o, wi) => { if (o.t === '+') { out[o.i] = sep(words[wi - 1]) || sep(words[wi + 1]) ? kcap('+') : '<span class="vz-kj">+</span>'; return; }
      const l = keyLabel(o.t); if (l) out[o.i] = kcap(l); });
    return out.join('');
  }
  /* ---------- rich text for tooltips: lead-in bold, long tips one sentence per line, button names as chips,
     pointer and key actions, numbers and colour words coloured ---------- */
  const reEsc = t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  let RT = null;
  function rtRules() {
    if (RT) return RT;
    const names = [...new Set(Object.keys(TIPS).concat(['orbit', 'pan', 'reset', 'clear', 'export STL', '? how to move']))].filter(n => n.length >= 5 && /[ +-]/.test(n)).sort((a, b) => b.length - a.length);
    RT = [['vz-rt-chip', new RegExp('(?:^|(?<=[^\\w-]))(' + names.map(reEsc).join('|') + ')(?![\\w-])', 'gi')],
      ['vz-rt-red', /\bred\b/gi], ['vz-rt-green', /\bgreen\b/gi], ['vz-rt-blue', /\bblue\b/gi], ['vz-rt-pink', /\bpink\b/gi], ['vz-rt-orange', /\borange\b/gi],
      ['vz-rt-act', /\b((?:double-|right-|Shift-|Option-|Alt-)?(?:click|drag|scroll|pinch|hover)(?:s|ed|ing)?|Esc|Shift|Option|Alt|Cmd|Ctrl)\b/gi],
      ['vz-rt-num', /(?<![\w.#-])[−-]?\d+(?:[.,]\d+)*(?:\s?(?:–|to)\s?[−-]?\d+(?:\.\d+)?)?(?:\s?(?:°|%|px\b|mm\b|MB\b|MP\b|×))?/g]];
    return RT;
  }
  function rtInline(str) {
    const marks = [];
    rtRules().forEach(([cls, re]) => { re.lastIndex = 0; let m; while ((m = re.exec(str))) { if (!m[0].trim()) { re.lastIndex++; continue; }
      const a = m.index, b = a + m[0].length; if (!marks.some(k => a < k[1] && b > k[0])) marks.push([a, b, cls]); } });
    marks.sort((x, y) => x[0] - y[0]); let o = '', i = 0;
    marks.forEach(([a, b, cls]) => { o += esc(str.slice(i, a)) + '<span class="' + cls + '">' + esc(str.slice(a, b)) + '</span>'; i = b; });
    return o + esc(str.slice(i));
  }
  function richHTML(text) {
    const s = String(text || '').trim(); if (!s) return '';
    const ps = s.length > 100 ? s.split(/(?<=[.!?])\s+(?=[A-Z0-9“"(])/) : [s];
    if (ps.length < 2) return rtInline(s);
    return '<span class="vz-rt-lead">' + rtInline(ps[0]) + '</span>' + ps.slice(1).map(t => '<br><span class="vz-rt-bul">›</span>' + rtInline(t)).join('');
  }
  const V3 = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm: a => { const m = Math.hypot(...a) || 1; return a.map(v => v / m); } };
  const nice = x => { const p = Math.pow(10, Math.floor(Math.log10(Math.max(x, 1e-9)))), f = x / p; return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p; };

  /* ---------- one shared tooltip per page ---------- */
  let tipEl = null, tipFor = null, tipT = 0;
  function tipInit() {
    if (tipEl) return; tipEl = el('div', 'vz-tip'); tipEl.setAttribute('role', 'tooltip'); document.body.appendChild(tipEl);
    addEventListener('scroll', hideTip, { passive: true });
  }
  function showTip(n) {
    tipFor = n; tipEl.innerHTML = '<div class="t">' + esc(n.dataset.tip) + '</div><div>' + richHTML(n.dataset.tipBody || '') + '</div>' + (n.dataset.tipKeys ? '<div class="k"><span>Hot key</span> ' + capsHTML(n.dataset.tipKeys) + '</div>' : '');
    tipEl.classList.add('show'); const r = n.getBoundingClientRect(), w = tipEl.offsetWidth, h = tipEl.offsetHeight;
    let x = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), innerWidth - w - 8), y = r.bottom + 8; if (y + h > innerHeight - 8) y = Math.max(8, r.top - h - 8);
    tipEl.style.left = x + 'px'; tipEl.style.top = y + 'px';
  }
  function hideTip() { clearTimeout(tipT); tipFor = null; if (tipEl) tipEl.classList.remove('show'); }
  function attachTip(node, key, over) {
    const t = over || TIPS[key]; if (!t) return; node.dataset.tip = t[0]; node.dataset.tipBody = t[1];
    if (t[2]) node.dataset.tipKeys = t[2]; else delete node.dataset.tipKeys; node.removeAttribute('title');
  }

  function create(host, opt) {
    opt = opt || {};
    if (typeof host === 'string') host = document.querySelector(host);
    const THREE = opt.THREE || global.THREE, OC = opt.OrbitControls || (THREE && THREE.OrbitControls);
    if (!host) throw new Error('VZ: host element not found');
    if (!THREE || !OC) throw new Error('VZ: pass { THREE, OrbitControls } or load three.js r128 + OrbitControls first');
    const M = Object.assign({}, MODULES, opt.modules || {});
    const UP = opt.up === 'y' ? 'y' : 'z', UNITS = opt.units == null ? 'mm' : opt.units, DEC = opt.decimals == null ? 2 : opt.decimals;
    const REV = parseInt(THREE.REVISION, 10) || 128, LK = REV >= 155 ? Math.PI : 1;   // r155+ uses physical light units
    // model frame: x right, y back, z up. World is the same for up:'z'; for up:'y' (glTF / three default) model (x,y,z) = world (x,-z,y)
    const toW = UP === 'z' ? a => a.slice() : a => [a[0], a[2], -a[1]];
    const fromW = UP === 'z' ? a => a.slice() : a => [a[0], -a[2], a[1]];
    const UPW = new THREE.Vector3(...toW([0, 0, 1])), upIdx = UP === 'z' ? 2 : 1;
    const fmt = (v, d = DEC) => (+v).toFixed(d), U = UNITS ? ' ' + UNITS : '';
    const L = opt.formatLength || (v => fmt(v));   // readout format hook, e.g. feet-inches for the room editor
    tipInit();

    /* ---------- UI shell ---------- */
    host.classList.add('vz'); host.innerHTML = '';
    if (opt.height) host.style.setProperty('--vz-h', typeof opt.height === 'number' ? opt.height + 'px' : opt.height);
    const frame = el('div', 'vz-frame'), panel = el('div', 'vz-panel');
    const bars = { view: el('div', 'vz-bar vz-bar-top'), display: el('div', 'vz-bar vz-bar-top'), light: el('div', 'vz-bar vz-bar-bot'), section: el('div', 'vz-bar vz-bar-bot') };
    Object.entries(bars).forEach(([k, b]) => { b.setAttribute('role', 'toolbar'); b.setAttribute('aria-label', k); });
    const stage = el('div', 'vz-stage'); stage.tabIndex = 0; stage.setAttribute('aria-label', (opt.label || '3D viewer') + ' — drag to orbit or pan, right-drag to pan, scroll to zoom, ? lists every control');
    const split = el('div', 'vz-split'); split.setAttribute('role', 'separator'); split.setAttribute('aria-orientation', 'vertical'); split.setAttribute('aria-label', 'Side panel width'); split.tabIndex = 0; attachTip(split, 'split');
    frame.append(bars.view, bars.display, stage, bars.light, bars.section); host.append(frame, split, panel);
    const hud = el('div', 'vz-hud', '<div>X <b data-p="x">—</b> · Y <b data-p="y">—</b></div><div>Z <b data-p="z">—</b> · slope <b data-p="s">—</b></div><div class="vz-meas"></div>');
    const badge = el('div', 'vz-badge', 'perspective'), legend = el('div', 'vz-legend'), gnote = el('div', 'vz-gnote');
    const empty = el('div', 'vz-busy on', esc(opt.emptyText || 'No model loaded yet'));
    const errBox = el('div', 'vz-err'); errBox.hidden = true;
    stage.append(badge, legend, empty, gnote, errBox); if (M.probe || M.measure) stage.append(hud);
    const hint = el('div', 'vz-hint'); if (M.hint) { stage.append(hint); host.classList.add('vz-hashint'); }
    const chip = el('div', 'vz-toolchip', '<span class="vz-tdot"></span><span>Measuring: click two points</span>'), chipB = el('button', 'vz-btn', 'stop ✕'); chipB.type = 'button';
    chip.append(chipB); chip.hidden = true; attachTip(chipB, 'stop'); stage.append(chip);
    const q = s => hud.querySelector(s);

    // panel groups start collapsed; "open all" / "close all" sit sticky at the top once there are two or more
    const setOpen = (g, on) => { const h = g.firstChild, b = g.lastChild; b.hidden = !on; h.setAttribute('aria-expanded', String(on)); g.classList.toggle('open', on); };
    // Side panel like the room editor's: a row of coloured tabs, one per top-level group, then the open tab's content.
    // Sub-groups inside a tab are collapsible rows (all start closed); open all / close all work on the open tab's rows.
    const TABCOL = ['#5eead4', '#f472b6', '#93c5fd', '#facc15', '#4ade80', '#fb923c', '#c084fc', '#60a5fa', '#d6b48a', '#fb7185'];
    const TABKEY = opt.tabKey || 'vz.tab', tabs = el('div', 'vz-tabs'); tabs.setAttribute('role', 'tablist');
    const sub = el('div', 'vz-subtools'), openAll = el('button', 'vz-btn vz-open', '▲ open all'), closeAll = el('button', 'vz-btn vz-close', '▼ close all');
    let curPane = null;
    [openAll, closeAll].forEach((b, i) => { b.type = 'button'; attachTip(b, i ? 'close all' : 'open all'); b.addEventListener('click', () => { if (curPane) curPane.querySelectorAll('.vz-grp.vz-sub').forEach(g => setOpen(g, !i)); }); sub.append(b); });
    panel.append(tabs, sub);
    function selectTab(g, quiet) { if (!g || g.hidden) g = [...panel.querySelectorAll('.vz-pane')].find(x => !x.hidden); if (!g) return; curPane = g;
      panel.querySelectorAll('.vz-pane').forEach(x => { x.classList.toggle('on', x === g); x._tab.classList.toggle('on', x === g); x._tab.setAttribute('aria-selected', String(x === g)); });
      sub.hidden = !g.querySelector('.vz-sub'); if (!quiet) { try { localStorage.setItem(TABKEY, g._tab.textContent); } catch (e) {} act('panel tab ' + g._tab.textContent); } setTimeout(() => health(), 0); }
    function hideGroup(body, h) { const g = body._grp || body.parentNode; g.hidden = h; if (g._tab) g._tab.hidden = h; if (g === curPane && h) selectTab(null, true); }
    const grp = (title, color, parent) => {
      if (!parent) { const g = el('div', 'vz-grp vz-pane'), b = el('div', 'vz-gbody'), t = el('button', 'vz-tab', esc(title)), n = tabs.children.length;
        t.type = 'button'; t.setAttribute('role', 'tab'); t.style.setProperty('--tc', color || TABCOL[n % TABCOL.length]); t.addEventListener('click', () => selectTab(g));
        g._tab = t; b._grp = g; g.append(b); tabs.append(t); panel.append(g); host.classList.remove('vz-nopanel');
        let saved = null; try { saved = localStorage.getItem(TABKEY); } catch (e) {}
        if (!curPane || saved === title) selectTab(g, true); return b; }
      const g = el('div', 'vz-grp vz-sub'), h = el('button', 'vz-gh', '<span>' + esc(title) + '</span><span class="vz-chev">▶</span>'), b = el('div', 'vz-gbody');
      h.type = 'button'; g.append(h, b); setOpen(g, false); h.addEventListener('click', e => { const on = b.hidden; (e.altKey ? [...parent.querySelectorAll('.vz-grp.vz-sub')] : [g]).forEach(x => setOpen(x, on)); });
      parent.append(g); if (curPane && curPane.contains(parent)) sub.hidden = false; return b;
    };
    const row = (g, label) => { const r = el('div', 'vz-row'); if (label) r.append(el('label', '', esc(label))); g.append(r); return r; };
    const btn = (r, text, key, fn, tipKey) => { const b = el('button', 'vz-btn', esc(text) + (key ? '<kbd>' + esc(key) + '</kbd>' : '')); b.type = 'button'; b.addEventListener('click', fn); r.append(b); attachTip(b, tipKey || text); return b; };
    const range = (g, label, min, max, step, val, unit, fn, tipKey) => {
      const r = row(g, label), i = el('input'); i.type = 'range'; i.min = min; i.max = max; i.step = step; i.value = val;
      const v = el('span', 'val', val + unit); i.addEventListener('input', () => { v.textContent = i.value + unit; fn(+i.value, false); });
      i.addEventListener('change', () => fn(+i.value, true)); r.append(i, v); attachTip(r, tipKey || label);
      i.setVal = (x, mx) => { if (mx != null) { i.max = mx; } i.value = x; v.textContent = (+x).toFixed(i.step < 1 ? 1 : 0) + unit; }; return i;
    };
    const select = (g, label, opts, val, fn, tipKey) => { const r = label ? row(g, label) : g, s = el('select');
      opts.forEach(([v, t]) => { const o = el('option', '', esc(t)); o.value = v; s.append(o); }); s.value = val; s.addEventListener('change', () => fn(s.value)); r.append(s); attachTip(label ? r : s, tipKey || label); return s; };
    if (opt.panel === false || !M.measure && !M.stats && !M.exportStl && !M.health) host.classList.add('vz-nopanel');
    /* ---------- side panel width (drag, arrow keys, double-click resets) and hide, remembered per browser ---------- */
    const PKEY = opt.panelKey || 'vz.panel', PW0 = 300;
    let PS = (() => { try { return JSON.parse(localStorage.getItem(PKEY)) || {}; } catch (e) { return {}; } })();
    const savePS = () => { try { localStorage.setItem(PKEY, JSON.stringify(PS)); } catch (e) {} };
    function setPW(w, save) { const hw = host.getBoundingClientRect().width || 1200; w = Math.round(Math.max(240, Math.min(hw * .6, w)));
      host.style.setProperty('--vz-pw', w + 'px'); PS.w = w; if (save) savePS(); }
    if (PS.w) host.style.setProperty('--vz-pw', PS.w + 'px');
    if (PS.hide) host.classList.add('vz-hidepanel');
    split.addEventListener('pointerdown', e => { if (e.button !== 0) return; e.preventDefault(); split.setPointerCapture(e.pointerId); split.classList.add('on');
      const mv = ev => setPW(host.getBoundingClientRect().right - ev.clientX - (host.classList.contains('max') ? 10 : 0), false);
      const up = () => { split.classList.remove('on'); split.removeEventListener('pointermove', mv); split.removeEventListener('pointerup', up); split.removeEventListener('pointercancel', up); savePS(); act('panel width ' + PS.w + ' px'); };
      split.addEventListener('pointermove', mv); split.addEventListener('pointerup', up); split.addEventListener('pointercancel', up); });
    split.addEventListener('keydown', e => { if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; e.preventDefault(); e.stopPropagation();
      const cur = panel.getBoundingClientRect().width || PW0; setPW(cur + (e.key === 'ArrowLeft' ? 1 : -1) * (e.shiftKey ? 64 : 16), true); });
    split.addEventListener('dblclick', () => { delete PS.w; host.style.removeProperty('--vz-pw'); savePS(); });

    /* ---------- three.js state ---------- */
    let renderer = null, scene, root, helpers, persp, ortho, cam, controls, hemi, key, grid, axes, boxHelper = null, cutLines = null;
    let started = false, failed = false, onScreen = true, dirtyFrames = 4, tw = null, drawnOnce = false;
    let autoRot = false, wireOn = false, wireAll = false, solidOn = true, flat = false, gridOn = true, boxOn = !!opt.boxOn, EX = 1, mode = 'model';
    let B = { min: [0, 0, 0], max: [1, 1, 1], c: [.5, .5, .5], s: [1, 1, 1], r: 1 };   // bounds, model frame, true scale
    const PX_BUDGET = 2.6e6, MOVE_PX = 5;
    const dirty = (n = 3) => { dirtyFrames = Math.max(dirtyFrames, n); };
    const isHelper = o => { for (let p = o; p; p = p.parent) if (p.userData && p.userData.vzHelper) return true; return false; };
    const meshes = () => { const out = []; if (root) root.traverse(o => { if ((o.isMesh || o.isInstancedMesh) && !isHelper(o)) out.push(o); }); return out; };

    scene = new THREE.Scene(); root = new THREE.Group(); root.name = 'vz-root'; helpers = new THREE.Group(); helpers.userData.vzHelper = true; scene.add(root, helpers);
    hemi = new THREE.HemisphereLight(0xbfd0ff, 0x302820, .7 * LK); hemi.position.copy(UPW); scene.add(hemi);
    key = new THREE.DirectionalLight(0xffffff, .9 * LK); scene.add(key, key.target);
    persp = new THREE.PerspectiveCamera(35, 1, .1, 1e5); persp.up.copy(UPW);
    ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, -1e5, 1e5); ortho.up.copy(UPW); cam = persp;
    axes = new THREE.AxesHelper(1); axes.userData.vzHelper = true; helpers.add(axes);

    /* ---------- bounds + framing ---------- */
    function computeBounds() {
      const bx = new THREE.Box3(), tmp = new THREE.Box3(); let any = false;
      root.updateMatrixWorld(true);
      meshes().forEach(m => { if (!m.geometry) return; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); tmp.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld); bx.union(tmp); any = true; });
      if (!any) return false;
      // world box -> model frame (true scale: divide the exaggerated up axis back)
      const a = fromW([bx.min.x, bx.min.y, bx.min.z]), b = fromW([bx.max.x, bx.max.y, bx.max.z]);
      const mn = [0, 1, 2].map(k => Math.min(a[k], b[k])), mx = [0, 1, 2].map(k => Math.max(a[k], b[k]));
      if (EX !== 1) { const z0 = floorZ; mx[2] = z0 + (mx[2] - z0) / EX; mn[2] = z0 + (mn[2] - z0) / EX; }
      B = { min: mn, max: mx, c: mn.map((v, k) => (v + mx[k]) / 2), s: mn.map((v, k) => mx[k] - v), r: Math.max(1e-6, Math.hypot(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]) / 2) };
      return true;
    }
    const zv = z => floorZ + (z - floorZ) * EX;               // true model z -> displayed model z
    let floorZ = 0;
    const showB = () => ({ min: [B.min[0], B.min[1], zv(B.min[2])], max: [B.max[0], B.max[1], zv(B.max[2])] });
    const centerW = () => { const s = showB(); return new THREE.Vector3(...toW([(s.min[0] + s.max[0]) / 2, (s.min[1] + s.max[1]) / 2, (s.min[2] + s.max[2]) / 2])); };
    function camDir() { if (!controls) return V3.norm([.55, -.95, .75]); const p = cam.position, t = controls.target; return V3.norm(fromW([p.x - t.x, p.y - t.y, p.z - t.z])); }
    function frameDist(dirM) {   // distance (perspective) and half-height (ortho) that fit the shown box seen from dirM
      const f = dirM.map(v => -v); let r = V3.cross(f, [0, 0, 1]); if (Math.hypot(...r) < 1e-4) r = [1, 0, 0]; r = V3.norm(r); const u = V3.cross(r, f);
      const s = showB(), c = [0, 1, 2].map(k => (s.min[k] + s.max[k]) / 2), rect = stage.getBoundingClientRect(), asp = Math.max(.2, rect.width / Math.max(1, rect.height));
      const tv = Math.tan(persp.fov * Math.PI / 360), th = tv * asp; let d = 0, hh = 0;
      for (let i = 0; i < 8; i++) { const p = [i & 1 ? s.max[0] : s.min[0], i & 2 ? s.max[1] : s.min[1], i & 4 ? s.max[2] : s.min[2]], v = V3.sub(p, c);
        const x = Math.abs(V3.dot(v, r)), y = Math.abs(V3.dot(v, u)), z = -V3.dot(v, f);
        d = Math.max(d, z + Math.max(x / th, y / tv)); hh = Math.max(hh, y, x / asp); }
      return { d: d * 1.1, hh: hh * 1.15 };
    }
    let orthoH = 1;
    function fitOrtho() { const r = stage.getBoundingClientRect(), a = r.width / Math.max(1, r.height);
      ortho.left = -orthoH * a; ortho.right = orthoH * a; ortho.top = orthoH; ortho.bottom = -orthoH; ortho.updateProjectionMatrix(); }
    const DIRS = { iso: [.55, -.95, .75], top: [0, -0.0001, 1], front: [0, -1, 0.0001], right: [1, 0, 0.0001], back: [0, 1, .0001], left: [-1, 0, .0001], bottom: [0, -0.0001, -1] };
    function view(name) {
      if (!started || !controls) return; const dirM = name === 'fit' ? camDir() : V3.norm(DIRS[name] || DIRS.iso);
      const c = centerW(), F = frameDist(dirM), dW = new THREE.Vector3(...toW(dirM));
      tw = null; controls.target.copy(c); persp.position.copy(c).addScaledVector(dW, F.d); ortho.position.copy(c).addScaledVector(dW, Math.max(F.d, B.r * 4));
      orthoH = F.hh; ortho.zoom = 1; fitOrtho(); persp.lookAt(c); ortho.lookAt(c); controls.update(); dirty(4);
    }
    function setClip() {   // near/far from the model size so tiny and huge models both draw cleanly
      persp.near = Math.max(B.r / 2000, 1e-4); persp.far = B.r * 400; persp.updateProjectionMatrix();
      ortho.near = -B.r * 200; ortho.far = B.r * 200; ortho.updateProjectionMatrix();
      if (controls) { controls.minDistance = B.r * .01; controls.maxDistance = B.r * 60; }
    }

    /* ---------- materials: shading modes, flat/smooth, solid on/off, section cut planes ---------- */
    const planes = [];   // active clipping planes
    const OVR = {};
    function override(m) {
      if (m === 'model') return null;
      if (!OVR[m]) OVR[m] = m === 'clay' ? new THREE.MeshStandardMaterial({ color: 0xc9bca8, roughness: .85, metalness: 0, side: THREE.DoubleSide })
        : m === 'normals' ? new THREE.MeshNormalMaterial({ side: THREE.DoubleSide })
        : new THREE.MeshStandardMaterial({ color: 0x8fd8ff, roughness: .4, metalness: 0, transparent: true, opacity: .22, depthWrite: false, side: THREE.DoubleSide });
      return OVR[m];
    }
    function applyMaterials() {
      const ov = override(mode);
      meshes().forEach(o => {
        if (o.userData.vzOrig === undefined) o.userData.vzOrig = o.material;
        o.material = ov || o.userData.vzOrig;
        (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (!m) return;
          if ('flatShading' in m && m.flatShading !== flat) { m.flatShading = flat; m.needsUpdate = true; }
          m.visible = solidOn; m.clippingPlanes = planes.length ? planes : null; m.clipShadows = true; });
      });
      if (wireGroup) wireGroup.forEach(l => { l.material.opacity = solidOn ? .35 : .75; l.material.clippingPlanes = planes.length ? planes : null; });
      dirty(3);
    }
    let wireGroup = null;
    function buildWire() {
      if (wireGroup) wireGroup.forEach(l => { if (l.parent) l.parent.remove(l); l.geometry.dispose(); l.material.dispose(); }); wireGroup = null;
      if (!wireOn) { dirty(2); return; }
      wireGroup = [];
      meshes().forEach(o => { if (!o.geometry || o.isInstancedMesh) return;
        const g = wireAll ? new THREE.WireframeGeometry(o.geometry) : new THREE.EdgesGeometry(o.geometry, 20);
        const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: solidOn ? .35 : .75 }));
        l.userData.vzHelper = true; l.renderOrder = 2; o.add(l); wireGroup.push(l); });
      applyMaterials();
    }
    function buildBox() {
      if (boxHelper) { helpers.remove(boxHelper); boxHelper.geometry.dispose(); boxHelper = null; }
      if (!boxOn || !started) { dirty(2); return; }
      const s = showB(), sz = toW([s.max[0] - s.min[0], s.max[1] - s.min[1], s.max[2] - s.min[2]]).map(Math.abs);
      boxHelper = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(...sz)), new THREE.LineBasicMaterial({ color: 0xfa9938, transparent: true, opacity: .7 }));
      boxHelper.position.copy(centerW()); helpers.add(boxHelper); dirty(2);
    }
    function buildGrid() {
      if (grid) { helpers.remove(grid); grid.geometry.dispose(); }
      const cell = opt.gridStep || nice(Math.max(B.s[0], B.s[1], 1e-6) / 10), n = 40;
      grid = new THREE.GridHelper(cell * n, n, 0x0f2a33, 0x0b1216); grid.material.transparent = true; grid.material.opacity = .55;
      if (UP === 'z') grid.rotation.x = Math.PI / 2;
      const cx = Math.round(B.c[0] / cell) * cell, cy = Math.round(B.c[1] / cell) * cell, g0 = toW([cx, cy, floorZ - B.r * .0005]);
      grid.position.set(...g0); grid.userData.vzHelper = true; helpers.add(grid);
      axes.scale.setScalar(cell * 3); axes.position.set(...toW([0, 0, floorZ + B.r * .0005]));
      grid.visible = axes.visible = gridOn && M.grid; dirty(2);
    }

    /* ---------- exaggeration: scale the up axis about the floor (display only) ---------- */
    function applyEx() {
      root.scale.set(1, 1, 1); root.position.set(0, 0, 0); root.scale.setComponent(upIdx, EX);
      root.position.setComponent(upIdx, (UP === 'z' ? floorZ : floorZ) * (1 - EX));
      root.updateMatrixWorld(true); buildBox(); updateMeasure(); updateCuts(); dirty(4);
    }

    /* ---------- section cut (any mesh: three.js clipping planes) ---------- */
    const cut = { x0: null, x1: null, y0: null, y1: null, z0: null, z1: null };
    const CUTAX = (opt.sectionAxes || 'xyz').split('');
    function updateCuts() {
      planes.length = 0; if (cutLines) { helpers.remove(cutLines); cutLines.geometry.dispose(); cutLines = null; }
      const v = [], s = showB();
      [['x', 0], ['y', 1], ['z', 2]].forEach(([a, k]) => [0, 1].forEach(end => {
        let val = cut[a + end]; if (val == null) return; const dv = k === 2 ? zv(val) : val;
        const n = [0, 0, 0]; n[k] = end ? -1 : 1; const p = [0, 0, 0]; p[k] = dv;
        // three keeps points where n·p + c >= 0; root may be scaled, planes are in world space
        planes.push(new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3(...toW(n)), new THREE.Vector3(...toW(p))));
        const o1 = (k + 1) % 3, o2 = (k + 2) % 3, pad = B.r * .02, c4 = [[s.min[o1] - pad, s.min[o2] - pad], [s.max[o1] + pad, s.min[o2] - pad], [s.max[o1] + pad, s.max[o2] + pad], [s.min[o1] - pad, s.max[o2] + pad]];
        for (let i = 0; i < 4; i++) { const A = [0, 0, 0], Bq = [0, 0, 0]; A[k] = Bq[k] = dv; [A[o1], A[o2]] = c4[i]; [Bq[o1], Bq[o2]] = c4[(i + 1) % 4]; v.push(...toW(A), ...toW(Bq)); }
      }));
      if (v.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
        cutLines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xfa3899 })); helpers.add(cutLines); }
      applyMaterials();
    }

    /* ---------- picking (probe + measure) ---------- */
    const rc = new THREE.Raycaster(), ndc = new THREE.Vector2();
    function pickAt(cx, cy) {
      if (opt.pick) return opt.pick(cx, cy, api);
      if (!renderer) return null; const r = renderer.domElement.getBoundingClientRect();
      ndc.set((cx - r.left) / r.width * 2 - 1, -(cy - r.top) / r.height * 2 + 1); rc.setFromCamera(ndc, cam);
      const hits = rc.intersectObjects(meshes().filter(m => m.material && (Array.isArray(m.material) || m.material.visible)), false);
      for (const h of hits) {
        if (planes.some(pl => pl.distanceToPoint(h.point) < 0)) continue;   // hidden by a section cut
        return toPick(h.point, h);
      }
      return null;
    }
    function toPick(w, h) { const mp = fromW([w.x, w.y, w.z]); mp[2] = floorZ + (mp[2] - floorZ) / EX;
      let slope = null; if (h.face) { const n = h.face.normal.clone().transformDirection(h.object.matrixWorld); slope = Math.acos(Math.min(1, Math.abs(n.dot(UPW)))) * 180 / Math.PI; }
      return { x: mp[0], y: mp[1], z: mp[2], slope, world: w.clone(), object: h.object, hit: h }; }
    let meas = false, mA = null, mB = null;
    const measEl = hud.querySelector('.vz-meas');
    // measure snapping on the triangle under the pointer: vertex, edge midpoint, along an edge, else the face
    const SKEY = opt.snapKey || 'vz.snap', SNAPK = [['vertex', 'vertex'], ['midpoint', 'edge midpoint'], ['center', 'face center'], ['edge', 'along edge'], ['face', 'on face']];
    const snapOn = Object.assign({ vertex: true, midpoint: true, center: true, edge: true, face: true }, (() => { try { return JSON.parse(localStorage.getItem(SKEY)) || {}; } catch (e) { return {}; } })());
    const SNAPCOL = { vertex: 0x00e5ff, midpoint: 0x38fa79, center: 0xea38fa, edge: 0xdafa38, face: 0xfa9938 };
    function triW(h) { const o = h.object, g = o.geometry, P = g && g.attributes && g.attributes.position; if (!h.face || !P) return null;
      const m = new THREE.Matrix4().copy(o.matrixWorld); if (o.isInstancedMesh && h.instanceId != null) { const im = new THREE.Matrix4(); o.getMatrixAt(h.instanceId, im); m.multiply(im); }
      return [h.face.a, h.face.b, h.face.c].map(i => new THREE.Vector3().fromBufferAttribute(P, i).applyMatrix4(m)); }
    function snapAt(cx, cy) {
      const p = pickAt(cx, cy); if (!p || !p.hit || opt.pick) return p ? Object.assign(p, { snap: 'face' }) : null;
      const tri = triW(p.hit); if (!tri) return snapOn.face ? Object.assign(p, { snap: 'face' }) : null;
      const r = renderer.domElement.getBoundingClientRect(), mx = cx - r.left, my = cy - r.top;
      const scr = v => { const q = v.clone().project(cam); return [(q.x + 1) / 2 * r.width, (1 - q.y) / 2 * r.height]; };
      let best = null; const offer = (kind, v, lim, bias) => { if (!snapOn[kind]) return; const s2 = scr(v), d = Math.hypot(s2[0] - mx, s2[1] - my); if (d > lim) return; if (!best || d + bias < best.s) best = { s: d + bias, v, kind }; };
      tri.forEach(v => offer('vertex', v, 12, -2));
      [[0, 1], [1, 2], [2, 0]].forEach(([i, j]) => offer('midpoint', tri[i].clone().lerp(tri[j], .5), 12, 0));
      offer('center', tri[0].clone().add(tri[1]).add(tri[2]).multiplyScalar(1 / 3), 16, 0);   // centre of the triangle under the pointer
      if (!best && snapOn.edge) [[0, 1], [1, 2], [2, 0]].forEach(([i, j]) => { const a = scr(tri[i]), b = scr(tri[j]), vx = b[0] - a[0], vy = b[1] - a[1], L2 = vx * vx + vy * vy || 1;
        const t = Math.min(1, Math.max(0, ((mx - a[0]) * vx + (my - a[1]) * vy) / L2)); offer('edge', tri[i].clone().lerp(tri[j], t), 7, 0); });
      if (best) return Object.assign(toPick(best.v, p.hit), { snap: best.kind });
      return snapOn.face ? Object.assign(p, { snap: 'face' }) : null;
    }
    // markers reuse one sphere geometry and one material each (no new GPU objects per click)
    // v1.2.0: markers, line and labels are an SVG overlay in screen pixels, so they stay the same clear size at any zoom
    const SVGNS = 'http://www.w3.org/2000/svg', mov = document.createElementNS(SVGNS, 'svg'); mov.setAttribute('class', 'vz-mov'); stage.append(mov);
    const slbl = el('div', 'vz-snaplbl'), dlbl = el('div', 'vz-mdist'); slbl.hidden = dlbl.hidden = true; stage.append(slbl, dlbl);
    let hoverP = null;
    const snapWord = k => (SNAPK.find(x => x[0] === k) || ['', 'on face'])[1];
    function scrOf(p) { if (!renderer || !p) return null; const w = toW([p.x, p.y, zv(p.z)]), q = new THREE.Vector3(w[0], w[1], w[2]).project(cam); if (q.z > 1) return null;
      const r = renderer.domElement.getBoundingClientRect(); return [(q.x + 1) / 2 * r.width, (1 - q.y) / 2 * r.height]; }
    const dist3 = (a, b) => Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
    function drawOverlay() {
      if (!mA && !hoverP) { if (mov.firstChild) mov.innerHTML = ''; slbl.hidden = dlbl.hidden = true; return; }
      const A = scrOf(mA), Bp = scrOf(mB), H = mA && !mB ? scrOf(hoverP) : null, P = scrOf(hoverP); let h = '';
      const line = (a, b, cls) => '<line class="vz-ml-halo" x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '"/><line class="' + cls + '" x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '"/>';
      const dot = q => '<circle class="vz-mpt" cx="' + q[0] + '" cy="' + q[1] + '" r="5.5"/>';
      if (A && Bp) { h += line(A, Bp, 'vz-ml'); dlbl.hidden = false; dlbl.textContent = L(dist3(mA, mB)) + (opt.formatLength ? '' : U);
        dlbl.style.left = (A[0] + Bp[0]) / 2 - dlbl.offsetWidth / 2 + 'px'; dlbl.style.top = (A[1] + Bp[1]) / 2 - dlbl.offsetHeight - 8 + 'px'; } else dlbl.hidden = true;
      if (A && H) h += line(A, H, 'vz-ml vz-ml-live');
      if (A) h += dot(A); if (Bp) h += dot(Bp);
      if (P && meas) { const k = hoverP.snap, x = P[0], y = P[1];
        h += k === 'vertex' ? '<circle class="vz-sm vz-sm-vertex" cx="' + x + '" cy="' + y + '" r="8"/>' :
          k === 'midpoint' ? '<path class="vz-sm vz-sm-midpoint" d="M' + x + ' ' + (y - 9) + 'L' + (x + 9) + ' ' + y + 'L' + x + ' ' + (y + 9) + 'L' + (x - 9) + ' ' + y + 'Z"/>' :
          k === 'center' ? '<path class="vz-sm vz-sm-center" d="M' + (x - 9) + ' ' + y + 'H' + (x + 9) + 'M' + x + ' ' + (y - 9) + 'V' + (y + 9) + '"/><circle class="vz-sm vz-sm-center" cx="' + x + '" cy="' + y + '" r="5"/>' :
          k === 'edge' ? '<rect class="vz-sm vz-sm-edge" x="' + (x - 6.5) + '" y="' + (y - 6.5) + '" width="13" height="13"/>' :
          '<circle class="vz-sm vz-sm-face" cx="' + x + '" cy="' + y + '" r="6"/><circle class="vz-sm-c" cx="' + x + '" cy="' + y + '" r="2"/>';
        slbl.hidden = false; slbl.dataset.k = k; slbl.innerHTML = '<b>' + esc(snapWord(k)) + '</b>' + (mA && !mB ? ' · ' + esc(L(dist3(mA, hoverP)) + (opt.formatLength ? '' : U)) : '');
        const sr = stage.getBoundingClientRect(), lw = slbl.offsetWidth; slbl.style.left = Math.min(x + 14, sr.width - lw - 6) + 'px'; slbl.style.top = Math.max(4, y + 14) + 'px';
      } else slbl.hidden = true;
      mov.innerHTML = h;
    }
    function showSnap(p) { hoverP = p && meas ? p : null; measEl.dataset.snap = hoverP ? snapWord(hoverP.snap) : ''; if (meas) updateMeasText(); drawOverlay(); }
    function updateMeasText() {
      const sn = measEl.dataset.snap ? ' · snap: ' + measEl.dataset.snap : '';
      if (mA && mB) { const dx = mB.x - mA.x, dy = mB.y - mA.y, dz = mB.z - mA.z;
        measEl.textContent = 'dist ' + L(Math.hypot(dx, dy, dz)) + ' · plan ' + L(Math.hypot(dx, dy)) + ' · ΔZ ' + L(dz) + (opt.formatLength ? '' : U); }
      else measEl.textContent = meas ? (mA ? 'measure: click the second point' : 'measure: click the first point') + sn : '';
    }
    function updateMeasure() { if (!meas) hoverP = null; chip.hidden = !meas; updateMeasText(); drawOverlay(); dirty(2); }

    /* ---------- renderer, controls, render loop ---------- */
    function makeControls() {
      controls = new OC(cam, renderer.domElement); controls.enableDamping = true; controls.dampingFactor = .08; controls.screenSpacePanning = true;
      controls.autoRotate = autoRot; controls.autoRotateSpeed = 1.2; controls.maxPolarAngle = Math.PI * .98; controls.addEventListener('change', () => dirty(2)); applyNav(); setClip();
    }
    function setCam(isOrtho) {
      if (!started) return; const to = isOrtho ? ortho : persp; if (cam === to) return;
      const t = controls.target.clone(), dist = cam.position.distanceTo(t), dir = cam.position.clone().sub(t).normalize();
      if (isOrtho) { orthoH = dist * Math.tan(persp.fov * Math.PI / 360) / Math.max(1e-6, cam.zoom || 1); ortho.zoom = 1; ortho.position.copy(t).addScaledVector(dir, Math.max(dist, B.r * 4)); fitOrtho(); }
      else { const d = orthoH / ortho.zoom / Math.tan(persp.fov * Math.PI / 360); persp.position.copy(t).addScaledVector(dir, d); }
      controls.dispose(); cam = to; makeControls(); controls.target.copy(t); cam.lookAt(t); controls.update();
      badge.textContent = isOrtho ? 'orthographic' : 'perspective'; if (orthoB) orthoB.classList.toggle('on', isOrtho); dirty(4);
    }
    function gpuName(gl) { try { const x = gl.getExtension('WEBGL_debug_renderer_info'); return String(x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)).replace(/^ANGLE \((.*)\)$/, '$1'); } catch (e) { return ''; } }
    let GPU = '', lastSz = '';
    /* safe graphics: no antialias, 1x pixels, low-power GPU. On after a graphics reset, remembered per browser */
    const GKEY = opt.gfxKey || 'vz.gfx';
    let safeGfx = opt.safeGraphics != null ? !!opt.safeGraphics : (() => { try { return localStorage.getItem(GKEY) === 'safe'; } catch (e) { return false; } })();
    let safeB = null;
    function setSafe(on, why) { safeGfx = !!on; try { on ? localStorage.setItem(GKEY, 'safe') : localStorage.removeItem(GKEY); } catch (e) {}
      if (safeB) safeB.classList.toggle('on', safeGfx); act((safeGfx ? 'safe graphics on' : 'safe graphics off') + (why ? ' (' + why + ')' : '')); }
    function resize() {
      dirty(4); if (!renderer) return; const r = stage.getBoundingClientRect(); if (!r.width || !r.height) return;
      const pr = safeGfx ? 1 : Math.max(.75, Math.min(2, devicePixelRatio || 1, Math.sqrt(PX_BUDGET / Math.max(1, r.width * r.height))));   // ≤ ~2.6 MP canvas
      if (Math.abs(renderer.getPixelRatio() - pr) > .01) renderer.setPixelRatio(pr);
      renderer.setSize(r.width, r.height, false); persp.aspect = r.width / r.height; persp.updateProjectionMatrix(); fitOrtho();
      const sz = Math.round(r.width) + ' × ' + Math.round(r.height); if (sz !== lastSz) { if (lastSz) act('3D frame resized to ' + sz + ' px'); lastSz = sz; }
    }
    function buildRenderer() {
      const cv = document.createElement('canvas'); cv.className = 'vz-gl';
      renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: !safeGfx, alpha: true, powerPreference: safeGfx ? 'low-power' : 'high-performance', preserveDrawingBuffer: !!opt.preserveDrawingBuffer });
      renderer.setClearColor(0x000000, 0); renderer.localClippingEnabled = true;
      if ('outputColorSpace' in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace || 'srgb';   // r152+: colour-managed, hex colours show as authored (r128 keeps its linear default for the same result)
      GPU = gpuName(renderer.getContext()); stage.prepend(cv);
      cv.addEventListener('webglcontextlost', onLost, false); cv.addEventListener('webglcontextrestored', onRestored, false);
      makeControls(); resize();
      let last = performance.now(); drawnOnce = false;
      renderer.setAnimationLoop(now => {
        if (failed) return;
        try {
          last = now; stepTurn(now); const moved = controls.update();
          if (opt.onFrame) opt.onFrame(api, now);
          if ((moved || tw || autoRot || dirtyFrames > 0 || !drawnOnce) && onScreen) { renderer.render(scene, cam); if (M.cube) drawCube(); if (mA || hoverP) drawOverlay(); if (dirtyFrames > 0) dirtyFrames--; drawnOnce = true; }
        } catch (e) { fail('Drawing the model failed.', e); }
      });
      cv.addEventListener('dblclick', () => view('fit'));
      let down = null;
      cv.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; stage.focus({ preventScroll: true }); });
      // a click that wobbles a few pixels is still a click: it only counts as a drag past MOVE_PX
      cv.addEventListener('pointerup', e => { if (!down) return; const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y) >= MOVE_PX; down = null;
        if (moved || !meas || e.button !== 0) return; const p = snapAt(e.clientX, e.clientY); if (!p) return;
        if (!mA || mB) { mA = p; mB = null; } else mB = p; act('measure point (' + p.snap + ')'); updateMeasure(); });
      cv.addEventListener('pointerleave', () => { if (hoverP) showSnap(null); });
      let pend = false;
      if (M.probe || M.measure) cv.addEventListener('pointermove', e => { if (pend || e.buttons) return; pend = true; requestAnimationFrame(() => { pend = false;
        if (meas) showSnap(snapAt(e.clientX, e.clientY)); if (!M.probe) return;
        const p = pickAt(e.clientX, e.clientY);
        if (!p) { ['x', 'y', 'z', 's'].forEach(k => q('[data-p="' + k + '"]').textContent = '—'); return; }
        q('[data-p="x"]').textContent = L(p.x); q('[data-p="y"]').textContent = L(p.y); q('[data-p="z"]').textContent = L(p.z);
        q('[data-p="s"]').textContent = p.slope == null ? '—' : fmt(p.slope, 1) + '°'; }); });
    }
    function start() {
      if (started) return; started = true;
      try { buildRenderer(); } catch (e) { fail('The 3D view could not start. This browser may have 3D graphics (WebGL) turned off.', e); return; }
      if (hasModel) { computeBounds(); setClip(); buildGrid(); view(opt.view || 'iso'); } else buildGrid();
      setLight(); applyMaterials(); buildBox(); health();
    }

    /* ---------- failure + graphics resets ---------- */
    function fail(msg, err) {
      failed = true; console.error('[VZ viewer]', msg, err || '');
      errBox.innerHTML = '<b>3D view stopped</b><div>' + esc(msg) + '</div>' + (err ? '<code>' + esc(String(err && (err.message || err))).slice(0, 300) + '</code>' : '') +
        '<div class="vz-row"><button type="button" class="vz-btn" data-a="restart">restart viewer</button></div>';
      errBox.hidden = false; errBox.querySelector('[data-a="restart"]').addEventListener('click', restart);
    }
    function teardown() {
      try { if (renderer) { const cv = renderer.domElement; cv.removeEventListener('webglcontextlost', onLost); cv.removeEventListener('webglcontextrestored', onRestored);
        renderer.setAnimationLoop(null); renderer.dispose(); cv.remove(); } } catch (e) {}
      try { if (controls) controls.dispose(); } catch (e) {} renderer = controls = null;
    }
    function camState() { return controls ? { p: cam.position.clone(), t: controls.target.clone(), o: cam === ortho, z: cam.zoom, h: orthoH } : null; }
    function camRestore(s) { if (!s) return; if (s.o) setCam(true); cam.position.copy(s.p); controls.target.copy(s.t); if (s.o) { orthoH = s.h; ortho.zoom = s.z; fitOrtho(); } cam.lookAt(s.t); controls.update(); dirty(4); }
    function restart() { const s = camState(); teardown(); errBox.hidden = true; failed = false; started = false; if (cam === ortho) { cam = persp; } start(); camRestore(s); }
    const T0 = performance.now(), ACT = [], LOSS = []; let lostTimer = 0;
    // the last resets are kept in this browser, so a crash that reloads the page still shows what happened before it
    const TKEY = opt.trailKey || 'vz.trail';
    const PREV = (() => { try { return JSON.parse(localStorage.getItem(TKEY)) || []; } catch (e) { return []; } })();
    const saveTrail = () => { try { localStorage.setItem(TKEY, JSON.stringify(PREV.concat(LOSS.map(l => ({ date: l.date, time: l.time, up: l.up, hidden: l.hidden, before: l.before, fix: l.fix })), []).slice(-6))); } catch (e) {} };
    const ago = ms => ms < 90e3 ? Math.round(ms / 1000) + ' s' : ms < 5400e3 ? Math.round(ms / 60e3) + ' min' : (ms / 3600e3).toFixed(1) + ' h';
    function act(t) { ACT.push([performance.now(), t]); if (ACT.length > 24) ACT.shift(); }
    function onLost(e) {
      e.preventDefault(); const now = performance.now();
      LOSS.push({ t: now, date: new Date().toLocaleDateString([], { month: 'short', day: 'numeric' }), time: new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' }), up: ago(now - T0), hidden: document.hidden,
        before: ACT.filter(a => now - a[0] < 120e3).slice(-4).map(a => ago(now - a[0]) + ' before: ' + a[1]), fix: '' });
      act('graphics reset by the browser'); if (!safeGfx && opt.autoSafe !== false) setSafe(true, 'after a graphics reset'); saveTrail();
      if (LOSS.filter(l => now - l.t < 120e3).length >= 3) { clearTimeout(lostTimer); health();
        fail('The browser reset the 3D graphics three times in two minutes, so the viewer stopped retrying. Closing other 3D or video tabs usually helps.'); return; }
      gnote.textContent = 'Graphics reset by the browser — reconnecting…'; gnote.classList.add('on'); health();
      clearTimeout(lostTimer); lostTimer = setTimeout(() => recover('rebuilt with a new context'), 2500);
    }
    function onRestored() { clearTimeout(lostTimer); recover('restored by the browser'); }
    function recover(how) { restart(); const l = LOSS[LOSS.length - 1]; if (l) l.fix = how + (safeGfx ? ', safe graphics' : ''); act('3D view ' + how); saveTrail(); gnote.classList.remove('on'); health(); }
    let hStat = null;
    function gpuMB() { let b = 0; scene.traverse(o => { const g = o.geometry; if (!g || !g.attributes) return; Object.values(g.attributes).forEach(a => { if (a.array) b += a.array.byteLength; }); if (g.index) b += g.index.array.byteLength; }); return b / 1e6; }
    function health() {
      if (!hStat) return; const mp = renderer ? renderer.domElement.width * renderer.domElement.height / 1e6 : 0;
      hStat.innerHTML = 'graphics <b>' + esc(GPU || '—') + '</b><br>3D canvas <b>' + mp.toFixed(1) + ' MP</b> · mesh about <b>' + gpuMB().toFixed(1) + ' MB</b>' +
        '<br>three.js <b>r' + REV + '</b> · page open <b>' + ago(performance.now() - T0) + '</b> · graphics resets <b>' + LOSS.length + '</b>' +
        '<br>graphics mode <b>' + (safeGfx ? 'safe' : 'full') + '</b>' + (safeGfx ? ' (no smoothing, 1× pixels, low-power chip)' : '');
      const row1 = (l, old) => '<div><b>' + (old && l.date ? esc(l.date) + ' ' : '') + esc(l.time) + '</b> after ' + esc(l.up) + (l.hidden ? ', <span class="vz-warn">tab in the background</span>' : '') +
        (l.fix ? ' → ' + esc(l.fix) : '') + '<br>' + esc(l.before && l.before.length ? l.before.join(' · ') : 'nothing happened on this page in the 2 minutes before') + '</div>';
      if (LOSS.length) hStat.innerHTML += '<div class="vz-glog">' + LOSS.slice(-6).reverse().map(l => row1(l)).join('') + '</div>';
      if (PREV.length) hStat.innerHTML += '<div class="vz-glog"><div class="vz-gold">before this page was loaded</div>' + PREV.slice().reverse().map(l => row1(l, true)).join('') + '</div>';
    }
    document.addEventListener('visibilitychange', () => act(document.hidden ? 'tab hidden' : 'tab shown again'));

    /* ---------- view cube (from the room editor): a shaded 3D cube drawn by the main renderer into the top-right
       corner, so the page keeps one WebGL context. Click a face, edge or corner to look from there, drag it to orbit,
       double-click to fit, scroll over it to zoom. Home, a menu and two 90° turn arrows sit around it; its X/Y/Z triad stays. ---------- */
    function applyDir(d) { if (!controls) return; const t = controls.target, dist = cam.position.distanceTo(t), w = toW(d); cam.position.set(t.x + w[0] * dist, t.y + w[1] * dist, t.z + w[2] * dist); cam.lookAt(t); dirty(2); }
    function turnTo(d) { const to = V3.norm(Math.abs(d[2]) > .999 ? [0, -0.002, Math.sign(d[2])] : d); tw = { from: camDir(), to, t0: performance.now() }; }
    function stepTurn(now) { if (!tw) return; const t = Math.min(1, (now - tw.t0) / 380), e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      applyDir(V3.norm(tw.from.map((v, k) => v + (tw.to[k] - v) * e))); if (t >= 1) tw = null; }
    const HOMEKEY = opt.homeKey || 'vz.home';
    const cubeBox = el('div', 'vz-cubebox', '<div class="vz-cubec"></div><canvas class="vz-triad"></canvas>' +
      '<button type="button" class="vz-cubeb vz-cube-home" data-cube="home">⌂</button><button type="button" class="vz-cubeb vz-cube-menu" data-cube="menu" aria-haspopup="true">▾</button>' +
      '<button type="button" class="vz-cubeb vz-cube-l" data-cube="turnL">↶</button><button type="button" class="vz-cubeb vz-cube-r" data-cube="turnR">↷</button>' +
      '<div class="vz-cube-name" aria-live="polite"></div><div class="vz-cube-pop" role="menu"><button type="button" data-cube="persp">Perspective</button><button type="button" data-cube="ortho">Orthographic</button>' +
      '<hr><button type="button" data-cube="setHome">Set current view as Home</button><button type="button" data-cube="resetHome">Reset Home</button><hr><button type="button" data-cube="fit">Fit to view</button></div>');
    const cubeC = cubeBox.querySelector('.vz-cubec'), cubeName = cubeBox.querySelector('.vz-cube-name'), triad = cubeBox.querySelector('.vz-triad'), tctx = triad.getContext('2d');
    if (M.cube) { stage.append(cubeBox); attachTip(cubeC, 'view cube');
      [['home', 'cube home'], ['menu', 'cube menu'], ['turnL', 'cube turn'], ['turnR', 'cube turn']].forEach(([a, k]) => attachTip(cubeBox.querySelector('[data-cube="' + a + '"]'), k)); } else badge.style.right = '10px';
    const csc = new THREE.Scene(), ccam = new THREE.OrthographicCamera(-1.85, 1.85, 1.85, -1.85, .1, 20);
    csc.add(new THREE.AmbientLight(0xffffff, .51 * LK)); const cdl = new THREE.DirectionalLight(0xffffff, .51 * LK); ccam.add(cdl); cdl.position.set(.4, .8, 1); csc.add(ccam);
    const CBASE = new THREE.Color(0x1b2129), CHOT = new THREE.Color(0x00e5ff), cpieces = [], cflat = [], KB = .6, band = n => n < 0 ? [-1, -KB] : n > 0 ? [KB, 1] : [-KB, KB];
    const V = a => new THREE.Vector3(...toW(a));   // model frame -> world frame
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) { if (!i && !j && !k) continue;
      const bx = band(i), by = band(j), bz = band(k), sz = toW([bx[1] - bx[0], by[1] - by[0], bz[1] - bz[0]]).map(Math.abs);
      const m = new THREE.Mesh(new THREE.BoxGeometry(sz[0], sz[1], sz[2]), new THREE.MeshLambertMaterial({ color: CBASE.clone() }));
      m.position.copy(V([(bx[0] + bx[1]) / 2, (by[0] + by[1]) / 2, (bz[0] + bz[1]) / 2])); m.userData.v = [i, j, k]; csc.add(m); cpieces.push(m); }
    csc.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(2, 2, 2)), new THREE.LineBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: .55 })));
    // face labels, model frame: FRONT is -Y, TOP is +Z
    [[[1, 0, 0], 'RIGHT'], [[-1, 0, 0], 'LEFT'], [[0, 0, 1], 'TOP'], [[0, 0, -1], 'BOTTOM'], [[0, -1, 0], 'FRONT'], [[0, 1, 0], 'BACK']].forEach(([nm, txt]) => {
      const n = V(nm), c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
      x.fillStyle = '#e8e8ec'; x.font = '700 ' + (txt.length > 5 ? 24 : 28) + 'px "JetBrains Mono", monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 64, 66);
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
      const isFlat = Math.abs(nm[2]) > .5, up = isFlat ? V([0, nm[2] > 0 ? 1 : -1, 0]) : UPW.clone(), right = new THREE.Vector3().crossVectors(up, n).normalize();
      pl.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, n)); pl.position.copy(n).multiplyScalar(1.003); pl.raycast = () => {}; pl.userData.n = n; csc.add(pl); if (isFlat) cflat.push(pl); });
    const CAX = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]].map(V);
    function uprightFlat() { const su = new THREE.Vector3(0, 1, 0).applyQuaternion(ccam.quaternion);   // TOP / BOTTOM turn in 90° steps to read upright
      cflat.forEach(pl => { const n = pl.userData.n, u = su.clone().addScaledVector(n, -su.dot(n)); if (u.lengthSq() < 1e-4) return;
        const best = CAX.reduce((a, b) => b.dot(u) > a.dot(u) ? b : a); if (pl.userData.up === best) return; pl.userData.up = best;
        pl.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(best, n).normalize(), best, n)); }); }
    let cubeHover = null, cdrag = null;
    function drawCube() {
      if (!renderer || !M.cube) return; const r = renderer, cr = r.domElement.getBoundingClientRect(), b = cubeC.getBoundingClientRect(); if (!b.width || !cr.width) return;
      ccam.quaternion.copy(cam.quaternion); ccam.position.set(0, 0, 6).applyQuaternion(ccam.quaternion); ccam.updateMatrixWorld();
      uprightFlat(); cpieces.forEach(p => p.material.color.copy(p === cubeHover ? CHOT : CBASE));
      const ac = r.autoClear; r.autoClear = false; r.setScissorTest(true); r.setScissor(b.left - cr.left, cr.bottom - b.bottom, b.width, b.height); r.setViewport(b.left - cr.left, cr.bottom - b.bottom, b.width, b.height);
      r.clearDepth(); r.render(csc, ccam); r.setScissorTest(false); r.setViewport(0, 0, cr.width, cr.height); r.autoClear = ac;
      // X / Y / Z triad (model frame: Z is up), bottom-left of the cube
      const dpr = Math.min(2, devicePixelRatio || 1), S = 40; if (triad.width !== S * dpr) triad.width = triad.height = S * dpr;
      const d = camDir(), f = d.map(v => -v); let rr = V3.cross(f, [0, 0, 1]); if (Math.hypot(...rr) < 1e-4) rr = [1, 0, 0]; rr = V3.norm(rr); const u = V3.cross(rr, f), o = [12 * dpr, S * dpr - 12 * dpr];
      tctx.clearRect(0, 0, triad.width, triad.height);
      [[[1, 0, 0], '#e0443e', 'X'], [[0, 1, 0], '#3fbf4a', 'Y'], [[0, 0, 1], '#3a7bff', 'Z']].forEach(([a, col, lb]) => {
        const e = [o[0] + V3.dot(a, rr) * 11 * dpr, o[1] - V3.dot(a, u) * 11 * dpr]; tctx.strokeStyle = col; tctx.lineWidth = 1.8 * dpr;
        tctx.beginPath(); tctx.moveTo(...o); tctx.lineTo(...e); tctx.stroke(); tctx.fillStyle = col; tctx.font = '700 ' + (8.5 * dpr) + 'px "JetBrains Mono",monospace'; tctx.textAlign = 'center'; tctx.textBaseline = 'middle';
        tctx.fillText(lb, e[0] + (e[0] - o[0]) * .45, e[1] + (e[1] - o[1]) * .45); });
    }
    const cray = new THREE.Raycaster(), cndc = new THREE.Vector2();
    const cubePick = e => { const b = cubeC.getBoundingClientRect(); cndc.set((e.clientX - b.left) / b.width * 2 - 1, -((e.clientY - b.top) / b.height * 2 - 1)); cray.setFromCamera(cndc, ccam); const h = cray.intersectObjects(cpieces, false)[0]; return h ? h.object : null; };
    function pieceName(v) { const [i, j, k] = v, p = []; if (k) p.push(k > 0 ? 'top' : 'bottom'); if (j) p.push(j > 0 ? 'back' : 'front'); if (i) p.push(i > 0 ? 'right' : 'left');
      const n = p.length === 1 ? 'face' : p.length === 2 ? 'edge' : 'corner', s = p.join(p.length === 3 ? ' ' : '-').replace(/^(\w+) (\w+) (\w+)$/, '$1 $2-$3'); return s.charAt(0).toUpperCase() + s.slice(1) + ' ' + n; }
    cubeC.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); hideTip(); cdrag = { x: e.clientX, y: e.clientY, moved: false }; cubeC.setPointerCapture(e.pointerId); tw = null; });
    cubeC.addEventListener('pointermove', e => {
      if (cdrag) { const dx = e.clientX - cdrag.x, dy = e.clientY - cdrag.y; if (!cdrag.moved && Math.hypot(dx, dy) < 4) return; cdrag.moved = true; cdrag.x = e.clientX; cdrag.y = e.clientY; cubeC.style.cursor = 'grabbing';
        const d = camDir(); let az = Math.atan2(d[1], d[0]), elv = Math.asin(Math.max(-1, Math.min(1, d[2])));
        az -= dx * .014; elv = Math.max(-Math.PI / 2 + .01, Math.min(Math.PI / 2 - .01, elv + dy * .014)); applyDir([Math.cos(elv) * Math.cos(az), Math.cos(elv) * Math.sin(az), Math.sin(elv)]); return; }
      const h = cubePick(e); if (h !== cubeHover) { cubeHover = h; cubeName.textContent = h ? pieceName(h.userData.v) : ''; dirty(2); } cubeC.style.cursor = h ? 'pointer' : 'grab'; });
    cubeC.addEventListener('pointerleave', () => { if (cdrag) return; cubeHover = null; cubeName.textContent = ''; dirty(2); });
    const cubeUp = e => { if (!cdrag) return; const was = cdrag.moved; cdrag = null; cubeC.style.cursor = 'pointer';
      if (!was && e.type === 'pointerup') { const h = cubePick(e); if (h) { turnTo(V3.norm(h.userData.v)); act('view cube: ' + pieceName(h.userData.v)); } } };
    cubeC.addEventListener('pointerup', cubeUp); cubeC.addEventListener('pointercancel', cubeUp);
    cubeC.addEventListener('dblclick', e => { e.preventDefault(); view('fit'); });
    cubeC.addEventListener('wheel', e => { e.preventDefault(); e.stopPropagation(); zoomBy(Math.pow(e.deltaY > 0 ? 1.1 : 1 / 1.1, zoomMult(e))); }, { passive: false });
    const homeDir = () => { try { const v = JSON.parse(localStorage.getItem(HOMEKEY) || 'null'); if (Array.isArray(v) && v.length === 3) return v; } catch (e) {} return null; };
    function goHome() { const h = homeDir(); if (!h) { view(opt.view || 'iso'); return; } turnTo(V3.norm(h)); setTimeout(() => view('fit'), 420); }
    function turnBy(sign) { const d = camDir(), c = Math.cos(sign * Math.PI / 2), s = Math.sin(sign * Math.PI / 2); turnTo(V3.norm([d[0] * c - d[1] * s, d[0] * s + d[1] * c, d[2]])); }
    cubeBox.addEventListener('click', e => { const b = e.target.closest('[data-cube]'); if (!b) return; e.stopPropagation(); const a = b.dataset.cube;
      if (a === 'menu') { cubeBox.classList.toggle('popopen'); return; } cubeBox.classList.remove('popopen');
      if (a === 'home') goHome(); else if (a === 'turnL') turnBy(-1); else if (a === 'turnR') turnBy(1); else if (a === 'fit') view('fit');
      else if (a === 'persp' || a === 'ortho') setCam(a === 'ortho');
      else if (a === 'setHome') { try { localStorage.setItem(HOMEKEY, JSON.stringify(camDir().map(n => +n.toFixed(4)))); } catch (e2) {} act('home view set'); }
      else if (a === 'resetHome') { try { localStorage.removeItem(HOMEKEY); } catch (e2) {} act('home view reset'); } });
    cubeBox.addEventListener('pointerdown', e => e.stopPropagation());
    document.addEventListener('click', e => { if (!cubeBox.contains(e.target)) cubeBox.classList.remove('popopen'); });

    /* ---------- zoom region: button, Z, or Alt/Option + drag ---------- */
    const zrBox = el('div', 'vz-zrect'); stage.append(zrBox);
    let zrMode = false, zr = null, zrB = null;
    /* ---------- navigation: drag orbit/pan, zoom +/−, how-to-move list, hint line ---------- */
    const NAVKEY = opt.navKey || 'vz.nav', navBs = []; let helpB = null, helpPop = null;
    let nav = opt.nav || (() => { try { return localStorage.getItem(NAVKEY) || 'orbit'; } catch (e) { return 'orbit'; } })();
    // what a left-drag on empty space does; Shift-drag does the other (OrbitControls), right-drag always pans
    function applyNav() { if (!controls) return; const pan = nav === 'pan' || controls.enableRotate === false;
      controls.mouseButtons.LEFT = pan ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE; if (controls.touches) controls.touches.ONE = pan ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE; }
    function setNav(m, quiet) { nav = m === 'pan' ? 'pan' : 'orbit'; navBs.forEach(b => b.classList.toggle('on', b.dataset.nav === nav)); applyNav(); setHint();
      if (!quiet) { try { localStorage.setItem(NAVKEY, nav); } catch (e) {} act('drag mode ' + nav); } }
    const zoomMult = e => e.shiftKey ? .25 : e.altKey ? 3 : 1;   // Shift fine, Option/Alt big
    // f < 1 zooms in, f > 1 zooms out, toward the orbit centre
    function zoomBy(f) { if (!started || !controls) return; const t = controls.target;
      if (cam === ortho) { ortho.zoom = Math.min(200, Math.max(.02, ortho.zoom / f)); ortho.updateProjectionMatrix(); }
      else { const off = cam.position.clone().sub(t), d = Math.min(controls.maxDistance, Math.max(controls.minDistance, off.length() * f)); cam.position.copy(t).addScaledVector(off.normalize(), d); }
      controls.update(); dirty(4); }
    function setHint() { if (!M.hint) return; hint.innerHTML = (opt.hint || ((nav === 'pan' ? 'drag empty space to pan · Shift-drag to orbit' : 'drag empty space to orbit · right-drag or Shift-drag to pan') +
      ' · scroll or pinch to zoom · double-click to fit')) + (M.help ? ' · <b>? how to move</b> lists every control' : ''); }
    function navHelp() { const r = (k, d) => '<div class="vz-hrow"><span class="vz-hk">' + capsHTML(k) + '</span><span>' + d + '</span></div>', h = t => '<div class="vz-hh">' + t + '</div>';
      const o = [h('Turn (orbit)'), r('drag empty space', 'turns the model (with <b>orbit</b> on)'), r('Shift + drag', 'turns the model (with <b>pan</b> on)'), r('one-finger drag', 'on a touch screen, follows the drag choice')];
      if (M.cube) o.push(r('view cube', 'click a face, edge or corner to look from there; drag it to turn; the arrows turn 90°, ⌂ goes home'));
      if (M.autoRotate) o.push(r('auto-rotate · R', 'slowly turns the model'));
      o.push(h('Slide (pan)'), r('right-drag', 'slides the view'), r('Shift + drag', 'slides the view (with <b>orbit</b> on)'), r('drag empty space', 'slides the view (with <b>pan</b> on)'), r('two-finger drag', 'on a touch screen, slides the view'));
      o.push(h('Zoom'), r('scroll · pinch', 'zooms in and out; a trackpad\'s two-finger swipe does too; hold Shift for fine, Option (Alt) for fast'));
      if (M.zoomButtons) o.push(r('zoom + / zoom − · + / − keys', 'same, by button or key; hold the button to keep going'), r('Shift · Option (Alt)', 'add to a zoom button or key: Shift is fine (¼), Option is fast (3×)'));
      if (M.zoomRegion) o.push(r('zoom region · Z', 'drag a box to zoom to it; Option (Alt) + drag does it too'));
      o.push(r('fit · F', 'frames the whole model; double-click the view does too'));
      if (M.views || M.ortho) { o.push(h('Views')); if (M.views) o.push(r('1–4', 'iso, top, front, right')); if (M.ortho) o.push(r('O', 'perspective or orthographic')); }
      if (M.maximize) o.push(r('maximize · X', 'fills the window; Esc leaves'));
      if (M.panelToggle && opt.panel !== false) o.push(r('panel · P', 'hides or shows the side panel; drag its left edge to resize it'));
      if (M.measure) o.push(h('Measure'), r('measure · M', 'click two points; they snap to vertices, edge midpoints and edges (turn kinds off in the panel)'), r('Esc', 'stops measuring'));
      (opt.helpRows || []).forEach(x => { if (x.length === 1) o.push(h(esc(x[0]))); else o.push(r(x[0], esc(x[1]))); });
      o.push('<div class="vz-hnote">Keys work after you click inside the 3D view, and never while you\'re typing in a field. Esc closes this list.</div>'); return o.join(''); }
    setHint();
    // wheel, trackpad swipe and Chrome pinch (ctrl + wheel) zoom here instead of in OrbitControls, so Shift (fine) and Option (fast) work
    stage.addEventListener('wheel', e => { if (!renderer || e.target !== renderer.domElement) return; e.preventDefault(); e.stopPropagation();
      let d = e.deltaY || (e.shiftKey ? e.deltaX : 0); if (!d) return; if (e.deltaMode === 1) d *= 16; else if (e.deltaMode === 2) d *= 400;
      zoomBy(Math.pow(.95, -zoomMult(e) * d * .01 * (e.ctrlKey ? 3 : 1))); }, { capture: true, passive: false });
    // Safari sends trackpad pinch as gesture events, not ctrl + wheel: turn them into zoom too, with the same modifiers
    let gScale = 1; stage.addEventListener('gesturestart', e => { e.preventDefault(); gScale = e.scale || 1; });
    stage.addEventListener('gesturechange', e => { e.preventDefault(); const s = e.scale || 1; zoomBy(Math.pow(gScale / s, zoomMult(e))); gScale = s; });
    stage.addEventListener('gestureend', e => e.preventDefault());
    function setZR(v) { zrMode = v; if (zrB) zrB.classList.toggle('on', v); stage.classList.toggle('zooming', v); if (!v) { zr = null; zrBox.style.display = 'none'; } }
    function zoomToBox(x0, y0, x1, y1) {
      const sr = stage.getBoundingClientRect(), bw = Math.abs(x1 - x0), bh = Math.abs(y1 - y0); if (bw < 8 || bh < 8 || !controls) return;
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, ratio = Math.max(.03, Math.max(bw / sr.width, bh / sr.height));
      const hit = pickAt(cx, cy); let T;
      if (hit && hit.world) T = hit.world.clone();
      else { const r = renderer.domElement.getBoundingClientRect(); ndc.set((cx - r.left) / r.width * 2 - 1, -(cy - r.top) / r.height * 2 + 1); rc.setFromCamera(ndc, cam);
        const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(cam.getWorldDirection(new THREE.Vector3()), controls.target); T = new THREE.Vector3(); if (!rc.ray.intersectPlane(pl, T)) return; }
      const dir = cam.position.clone().sub(controls.target).normalize();
      if (cam === ortho) { const dist = cam.position.distanceTo(controls.target); ortho.zoom = Math.min(200, ortho.zoom / ratio); ortho.updateProjectionMatrix(); controls.target.copy(T); cam.position.copy(T).addScaledVector(dir, dist); }
      else { const dist = Math.max(B.r * .02, cam.position.distanceTo(T) * ratio); controls.target.copy(T); cam.position.copy(T).addScaledVector(dir, dist); }
      cam.lookAt(T); controls.update(); dirty(4);
    }
    if (M.zoomRegion) {
      stage.addEventListener('pointerdown', e => {
        if (!(zrMode || e.altKey) || e.button !== 0 || e.target.closest('.vz-cubebox') || e.target.closest('.vz-err')) return;
        e.preventDefault(); e.stopPropagation(); zr = { x: e.clientX, y: e.clientY, id: e.pointerId }; stage.setPointerCapture(e.pointerId); }, true);
      stage.addEventListener('pointermove', e => { if (!zr || e.pointerId !== zr.id) return; e.stopPropagation(); const sr = stage.getBoundingClientRect();
        Object.assign(zrBox.style, { display: 'block', left: Math.min(zr.x, e.clientX) - sr.left + 'px', top: Math.min(zr.y, e.clientY) - sr.top + 'px', width: Math.abs(e.clientX - zr.x) + 'px', height: Math.abs(e.clientY - zr.y) + 'px' }); }, true);
      const zrEnd = e => { if (!zr || e.pointerId !== zr.id) return; e.stopPropagation(); const a = zr; zr = null; zrBox.style.display = 'none';
        if (e.type === 'pointerup' && started) { zoomToBox(a.x, a.y, e.clientX, e.clientY); if (zrMode) setZR(false); } };
      stage.addEventListener('pointerup', zrEnd, true); stage.addEventListener('pointercancel', zrEnd, true);
      const altCur = e => stage.classList.toggle('alt-zoom', !!e.altKey); addEventListener('keydown', altCur); addEventListener('keyup', altCur); stage.addEventListener('pointermove', altCur);
      addEventListener('blur', () => stage.classList.remove('alt-zoom'));
    }

    /* ---------- bars ---------- */
    const BARCOL = { View: '#60a5fa', Display: '#4ade80', Light: '#facc15', 'Section cut': '#f472b6' };   // the room editor's toolbar caps
    const barLbl = t => { const s = el('span', 'vz-bar-lbl', esc(t)); s.style.setProperty('--lc', BARCOL[t] || GCOL[t]); return s; };
    const KEYS = {}; let orthoB = null, rotB = null, maxB = null, wfB = null, soB = null, grB = null, bxB = null, meB = null;
    function setMax(on) { host.classList.toggle('max', on); document.body.classList.toggle('vz-maxed', on); if (maxB) { maxB.classList.toggle('on', on); maxB.innerHTML = (on ? 'exit maximize' : 'maximize') + '<kbd>' + (on ? 'esc' : 'X') + '</kbd>'; } act(on ? 'maximized' : 'left maximize'); setTimeout(resize, 30); }
    const vb = bars.view;
    if (M.views || M.ortho || M.autoRotate || M.zoomRegion || M.maximize) vb.append(barLbl('View'));
    let r1 = row(vb);
    if (M.views) { [['iso', '1'], ['top', '2'], ['front', '3'], ['right', '4'], ['fit', 'F']].forEach(([n, k]) => { btn(r1, n, k, () => view(n)); KEYS[k.toLowerCase()] = () => view(n); }); }
    r1 = row(vb);
    if (M.ortho) { orthoB = btn(r1, 'ortho', 'O', () => setCam(cam !== ortho)); KEYS.o = () => orthoB.click(); }
    if (M.autoRotate) { rotB = btn(r1, 'auto-rotate', 'R', () => { autoRot = !autoRot; if (controls) controls.autoRotate = autoRot; rotB.classList.toggle('on', autoRot); dirty(2); }); KEYS.r = () => rotB.click(); }
    if (M.zoomRegion) { zrB = btn(r1, 'zoom region', 'Z', () => setZR(!zrMode)); KEYS.z = () => zrB.click(); }
    if (M.nav) { const r = row(vb); r.classList.add('vz-seg'); const cap = el('span', 'vz-cap vz-bar-lbl', 'drag'); cap.style.setProperty('--lc', '#c084fc'); attachTip(cap, 'drag'); r.append(cap);
      ['orbit', 'pan'].forEach(m => { const b = btn(r, m, '', () => setNav(m)); b.dataset.nav = m; navBs.push(b); }); setNav(nav, true); }
    if (M.zoomButtons) { const r = row(vb); [['zoom +', 1 / 1.15], ['zoom −', 1.15]].forEach(([n, f]) => { const b = btn(r, n, '', () => {}); let t = null;
        const stop = () => { clearInterval(t); t = null; };
        b.addEventListener('pointerdown', e => { if (e.button !== 0) return; const m = zoomMult(e); zoomBy(Math.pow(f, m)); stop(); t = setInterval(() => zoomBy(Math.pow(f, m * .5)), 90); });
        ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, stop)); }); }
    // the list opens under its button, right-aligned, or left-aligned when the button sits near the left edge (the bar wrapped)
    function placeHelp() { helpPop.style.left = helpPop.style.right = ''; const r = helpPop.getBoundingClientRect(); if (r.left < 8) { helpPop.style.left = '0'; helpPop.style.right = 'auto'; } }
    if (M.help) { const w = el('div', 'vz-helpw'); helpB = btn(w, '? how to move', '', e => { e.stopPropagation(); helpPop.hidden = !helpPop.hidden; if (!helpPop.hidden) placeHelp(); }, 'how to move');
      helpB.setAttribute('aria-haspopup', 'true'); helpPop = el('div', 'vz-helppop', navHelp()); helpPop.hidden = true; w.append(helpPop); vb.append(w);
      helpPop.addEventListener('click', e => e.stopPropagation()); document.addEventListener('click', e => { if (!w.contains(e.target)) helpPop.hidden = true; });
      KEYS['?'] = () => helpB.click(); }
    if (M.panelToggle && opt.panel !== false) { const pb = btn(vb, 'panel', 'P', () => setPanelHidden(!host.classList.contains('vz-hidepanel'))); pb.classList.add('vz-panelb', 'vz-push');
      pb.classList.toggle('on', !host.classList.contains('vz-hidepanel')); KEYS.p = () => pb.click();
      function setPanelHidden(h) { host.classList.toggle('vz-hidepanel', h); pb.classList.toggle('on', !h); PS.hide = h || undefined; savePS(); act(h ? 'side panel hidden' : 'side panel shown'); setTimeout(resize, 30); } }
    if (M.maximize) { maxB = btn(vb, 'maximize', 'X', () => setMax(!host.classList.contains('max'))); maxB.classList.add('vz-max'); if (!vb.querySelector('.vz-panelb')) maxB.classList.add('vz-push'); KEYS.x = () => maxB.click();
      maxB.addEventListener('animationend', () => maxB.classList.remove('vz-flash')); }

    if (M.cube) KEYS.home = goHome;
    const db = bars.display;
    if (M.shading || M.wireframe || M.solid || M.grid || M.box || M.exaggerate) db.append(barLbl('Display'));
    let modeSel = null, surfSel = null;
    if (M.shading) { modeSel = select(db, 'shading', (opt.shadingModes || [['model', 'Model colours'], ['clay', 'Clay'], ['normals', 'Normals'], ['xray', 'X-ray']]), 'model', v => setMode(v)); }
    r1 = row(db);
    if (M.wireframe) { wfB = btn(r1, 'wireframe', 'W', () => { wireOn = !wireOn; wfB.classList.toggle('on', wireOn); buildWire(); }); KEYS.w = () => wfB.click();
      const ws = select(r1, '', [['edges', 'feature edges'], ['all', 'every triangle']], 'edges', v => { wireAll = v === 'all'; if (wireOn) buildWire(); }); attachTip(ws, '', ['Wireframe density', 'Feature edges draws only the creases and outlines; every triangle draws the whole mesh (heavier).', '']); }
    if (M.solid) { soB = btn(r1, 'solid', 'H', () => { solidOn = !solidOn; soB.classList.toggle('on', solidOn); applyMaterials(); }); soB.classList.add('on'); KEYS.h = () => soB.click();
      surfSel = select(r1, '', [['smooth', 'smooth'], ['flat', 'flat']], 'smooth', v => { flat = v === 'flat'; applyMaterials(); }); attachTip(surfSel, 'surface'); }
    r1 = row(db);
    if (M.box) { bxB = btn(r1, opt.boxLabel || 'box', 'S', () => { boxOn = !boxOn; bxB.classList.toggle('on', boxOn); buildBox(); }, 'box'); bxB.classList.toggle('on', boxOn); KEYS.s = () => bxB.click();
      if (opt.boxLabel) attachTip(bxB, '', [opt.boxLabel.replace(/^./, c => c.toUpperCase()), opt.boxTip || TIPS.box[1], 'S']); }
    if (M.grid) { grB = btn(r1, 'grid + axes', 'G', () => { gridOn = !gridOn; grB.classList.toggle('on', gridOn); if (grid) grid.visible = axes.visible = gridOn; dirty(2); }); grB.classList.add('on'); KEYS.g = () => grB.click(); }
    else axes.visible = false;
    if (M.exaggerate) range(db, 'Z exaggerate', .5, 3, .1, 1, '×', v => { EX = v; applyEx(); });

    const lb = bars.light; let lAz, lEl, lIn;
    function setLight() { const az = (lAz ? +lAz.value : 315) * Math.PI / 180, elv = (lEl ? +lEl.value : 38) * Math.PI / 180;
      const d = toW([Math.cos(elv) * Math.sin(az), Math.cos(elv) * Math.cos(az), Math.sin(elv)]), c = centerW();
      key.position.set(c.x + d[0] * B.r * 4, c.y + d[1] * B.r * 4, c.z + d[2] * B.r * 4); key.target.position.copy(c); key.intensity = (lIn ? +lIn.value : .9) * LK; dirty(3); }
    if (M.light) { lb.append(barLbl('Light'));
      lAz = range(lb, 'azimuth', 0, 360, 1, 315, '°', setLight); lEl = range(lb, 'elevation', 5, 90, 1, 38, '°', setLight); lIn = range(lb, 'intensity', 0, 2, .05, .9, '', setLight); }

    const sb = bars.section, cutIn = {};
    function rangeCuts() { const st = nice(Math.max(...B.s, 1e-6) / 200);
      CUTAX.forEach(a => { const k = 'xyz'.indexOf(a); [0, 1].forEach(end => { const i = cutIn[a + end]; if (!i) return;
        i.min = Math.floor(B.min[k] / st) * st; i.step = st; i.setVal(end ? Math.ceil(B.max[k] / st) * st : i.min, Math.ceil(B.max[k] / st) * st); i.min = Math.floor(B.min[k] / st) * st; }); }); }
    function resetCuts() { Object.keys(cut).forEach(k => cut[k] = null); rangeCuts(); updateCuts(); }
    if (M.section) { sb.append(barLbl('Section cut')); attachTip(sb.lastChild, 'section cut');
      CUTAX.forEach(a => [0, 1].forEach(end => { const lbl = a.toUpperCase() + (end ? ' to' : ' from');
        const i = range(sb, lbl, 0, 1, .01, end ? 1 : 0, U, v => { const k = 'xyz'.indexOf(a), lo = B.min[k], hi = B.max[k];
          cut[a + end] = end ? (v >= hi - 1e-9 ? null : v) : (v <= lo + 1e-9 ? null : v); updateCuts(); }, 'section cut');
        cutIn[a + end] = i; }));
      btn(row(sb), 'reset', '', resetCuts, 'section cut'); }

    /* ---------- side panel ---------- */
    let mStat = null, exStat = null;
    function setMeas(on) { meas = !!on; if (meB) meB.classList.toggle('on', meas); stage.classList.toggle('measuring', meas); if (!meas) { mA = mB = null; measEl.dataset.snap = ''; } act(meas ? 'measure on' : 'measure off'); updateMeasure(); }
    chipB.addEventListener('click', () => setMeas(false));
    if (opt.panel !== false && (M.measure || M.stats)) { const g = grp(opt.measureTitle || 'Measure', '#5eead4');
      if (M.measure) { const r = row(g); meB = btn(r, 'measure', 'M', () => setMeas(!meas)); KEYS.m = () => meB.click();
        btn(r, 'clear', '', () => { mA = mB = null; updateMeasure(); }, 'measure');
        const sr = row(g, 'snap to'); sr.classList.add('vz-snaprow'); attachTip(sr, 'snap');
        SNAPK.forEach(([k, word]) => { const lb = el('label', 'vz-chk'), c = el('input'); c.type = 'checkbox'; c.checked = !!snapOn[k];
          c.addEventListener('change', () => { snapOn[k] = c.checked; try { localStorage.setItem(SKEY, JSON.stringify(snapOn)); } catch (e) {} });
          lb.style.setProperty('--sc', '#' + SNAPCOL[k].toString(16).padStart(6, '0')); lb.append(c, document.createTextNode(word)); sr.append(lb); }); }
      if (M.stats) { mStat = el('div', 'vz-stats'); g.append(mStat); }
    } else if (M.measure) { const r = row(bars.view); if (maxB) bars.view.insertBefore(r, maxB); meB = btn(r, 'measure', 'M', () => setMeas(!meas)); KEYS.m = () => meB.click(); }
    function stats() {
      if (!mStat) return; if (!hasModel) { mStat.textContent = 'no model yet'; return; }
      let tris = 0, verts = 0; meshes().forEach(m => { const g = m.geometry; if (!g || !g.attributes.position) return; const n = g.attributes.position.count, k = m.isInstancedMesh ? m.count : 1; verts += n * k; tris += (g.index ? g.index.count / 3 : n / 3) * k; });
      mStat.innerHTML = 'size <b>' + fmt(B.s[0], 1) + ' × ' + fmt(B.s[1], 1) + ' × ' + fmt(B.s[2], 1) + U + '</b> (X × Y × Z)' + (UNITS === 'mm' ? '<br>&nbsp;&nbsp;= ' + B.s.map(v => (v / 25.4).toFixed(2) + '″').join(' × ') : '') +
        '<br>from <b>' + B.min.map(v => fmt(v, 1)).join(', ') + '</b> to <b>' + B.max.map(v => fmt(v, 1)).join(', ') + '</b>' +
        '<br>meshes <b>' + meshes().length + '</b> · triangles <b>' + Math.round(tris).toLocaleString() + '</b> · vertices <b>' + verts.toLocaleString() + '</b>';
    }
    if (opt.panel !== false && M.exportStl) { const g = grp('Export', '#f472b6'); const r = row(g); const eb = btn(r, 'export STL', '', () => exportSTL(), 'export'); eb.classList.add('vz-primary');
      exStat = el('div', 'vz-note', 'Binary STL of the visible model, Z-up, at true scale (' + (UNITS || 'model units') + ')' + (opt.zip === false ? '.' : ', saved as a .zip.')); g.append(exStat);
      // inside a claude.ai Artifact with no save hook: hide the group when the downloads capability is not granted
      if (!opt.save && global.claude && typeof global.claude.use === 'function') global.claude.use('downloads').then(d => { if (!d) hideGroup(g, true); }).catch(() => {}); }
    if (opt.panel !== false && M.health) { const g = grp('3D health', '#93c5fd'); hStat = el('div', 'vz-stats'); g.append(hStat);
      const hr = row(g); safeB = btn(hr, 'safe graphics', '', () => { setSafe(!safeGfx, 'by hand'); restart(); health(); }); safeB.classList.toggle('on', safeGfx);
      g.append(el('div', 'vz-note', 'The browser can take the 3D graphics away at any time (low graphics memory, too many 3D tabs, a graphics switch or driver reset). The viewer then rebuilds itself and logs what happened just before.'));
      setInterval(() => { if (curPane === g._grp) health(); }, 5000); }

    function exportSTL(name) {
      const tris = [], inv = new THREE.Matrix4().copy(root.matrixWorld).invert ? new THREE.Matrix4().copy(root.matrixWorld).invert() : new THREE.Matrix4().getInverse(root.matrixWorld);
      const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), mtx = new THREE.Matrix4(), inst = new THREE.Matrix4();
      meshes().forEach(o => { const g = o.geometry; if (!g || !g.attributes.position || (o.material && !Array.isArray(o.material) && !o.material.visible)) return;
        const P = g.attributes.position, I = g.index, n = I ? I.count : P.count, cnt = o.isInstancedMesh ? o.count : 1;
        for (let k = 0; k < cnt; k++) { mtx.multiplyMatrices(inv, o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(k, inst); mtx.multiply(inst); }
          for (let t = 0; t + 2 < n; t += 3) { const i0 = I ? I.getX(t) : t, i1 = I ? I.getX(t + 1) : t + 1, i2 = I ? I.getX(t + 2) : t + 2;
            a.fromBufferAttribute(P, i0).applyMatrix4(mtx); b.fromBufferAttribute(P, i1).applyMatrix4(mtx); c.fromBufferAttribute(P, i2).applyMatrix4(mtx);
            tris.push(fromW([a.x, a.y, a.z]), fromW([b.x, b.y, b.z]), fromW([c.x, c.y, c.z])); } } });
      const nt = tris.length / 3, buf = new ArrayBuffer(84 + nt * 50), dv = new DataView(buf);
      const head = 'VZ 3D Visualizer STL, Z-up, ' + (UNITS || 'units'); for (let i = 0; i < Math.min(80, head.length); i++) dv.setUint8(i, head.charCodeAt(i)); dv.setUint32(80, nt, true);
      for (let t = 0; t < nt; t++) { const p = tris.slice(3 * t, 3 * t + 3), n = V3.norm(V3.cross(V3.sub(p[1], p[0]), V3.sub(p[2], p[0]))), o = 84 + t * 50;
        [n, p[0], p[1], p[2]].forEach((v, j) => v.forEach((x, m) => dv.setFloat32(o + j * 12 + m * 4, x || 0, true))); }
      const blob = new Blob([buf], { type: 'model/stl' }), file = (name || opt.fileName || 'model') + '.stl';
      // v1.1.1: claude.ai downloads accept only allowlisted types (zip yes, stl no), so the STL goes inside <name>.stl.zip
      const out = opt.zip === false ? blob : zipBlob([{ name: file, data: new Uint8Array(buf) }]), outName = opt.zip === false ? file : file + '.zip';
      const info = nt.toLocaleString() + ' triangles, ' + (buf.byteLength / 1e6).toFixed(1) + ' MB';
      if (exStat) exStat.innerHTML = 'Saving <b>' + esc(outName) + '</b>…';
      saveFile(out, outName).then(r => { if (exStat) exStat.innerHTML = r === false ? '<span class="vz-warn">Saving is not available on this page.</span>' : 'Saved <b>' + esc(outName) + '</b>: ' + info + '.'; },
        e => { const c = e && e.code; console.warn('VZ export failed', e);
          if (exStat) exStat.innerHTML = '<span class="vz-warn">' + (c === 'declined' ? 'Save cancelled.' : 'Could not save ' + esc(outName) + (c ? ' (' + esc(c) + ')' : '') + '.') + '</span>'; });
      return blob;
    }
    // opt.save first; else the claude.ai downloads capability; else a plain browser download. Resolves false when nothing can save.
    async function saveFile(blob, filename) {
      if (opt.save) return opt.save(blob, filename);
      if (global.claude && typeof global.claude.use === 'function') { const d = await global.claude.use('downloads'); if (!d) return false; return d.save({ filename, data: blob }); }
      const u = URL.createObjectURL(blob), x = el('a'); x.href = u; x.download = filename; document.body.append(x); x.click(); x.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
    }

    /* ---------- shading modes + legend ---------- */
    function setMode(m) { mode = m; if (modeSel && modeSel.value !== m) modeSel.value = m; legend.style.display = 'none';
      if (opt.onShading && opt.onShading(m, api) === true) { dirty(3); return; } applyMaterials(); }
    function setLegend(title, gradient, lo, hi) { if (!title) { legend.style.display = 'none'; return; } legend.style.display = 'block';
      legend.innerHTML = esc(title) + '<div class="bar" style="background:' + esc(gradient) + '"></div><div class="ends"><span>' + esc(lo) + '</span><span>' + esc(hi) + '</span></div>'; }

    /* ---------- hot keys: only while the viewer has focus ---------- */
    stage.addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey) return;
      if (M.zoomButtons && /^(Equal|Minus|NumpadAdd|NumpadSubtract)$/.test(e.code)) { e.preventDefault(); e.stopPropagation(); zoomBy(Math.pow(/Minus|Subtract/.test(e.code) ? 1.15 : 1 / 1.15, zoomMult(e))); return; }
      if (e.altKey) return; const k = e.key.toLowerCase();
      const fn = k === 'escape' ? () => { if (helpPop && !helpPop.hidden) helpPop.hidden = true; else if (zrMode) setZR(false); else if (host.classList.contains('max')) setMax(false); else if (meas && meB) meB.click(); } : KEYS[k];
      if (fn) { e.preventDefault(); e.stopPropagation(); if (started) fn(); }
    });
    addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (helpPop && !helpPop.hidden) { helpPop.hidden = true; return; } if (host.classList.contains('max')) setMax(false); });
    host.addEventListener('mouseover', e => { const n = e.target.closest('[data-tip]'); if (!n || !host.contains(n) || n === tipFor) return; clearTimeout(tipT); tipT = setTimeout(() => showTip(n), 300); });
    host.addEventListener('mouseout', e => { const n = e.target.closest('[data-tip]'); if (n && !n.contains(e.relatedTarget)) hideTip(); });
    host.addEventListener('pointerdown', hideTip, true);
    ['input', 'change', 'click', 'pointerup', 'pointerdown', 'keydown', 'wheel'].forEach(t => host.addEventListener(t, () => dirty(6), { passive: true, capture: true }));

    /* ---------- lazy start + Maximize flash each time the viewer comes into view ---------- */
    if (global.IntersectionObserver) new IntersectionObserver(es => { onScreen = es[es.length - 1].isIntersecting; if (onScreen) dirty(4); }).observe(stage);
    let shown = false;
    function flashMax() { if (!maxB) return; maxB.classList.remove('vz-flash'); void maxB.offsetWidth; maxB.classList.add('vz-flash'); }
    new ResizeObserver(() => { const r = stage.getBoundingClientRect(), vis = r.width > 50 && r.height > 50;
      if (vis) { start(); resize(); if (!shown && opt.flash !== false) setTimeout(flashMax, 250); } shown = vis; }).observe(stage);

    /* ---------- model in / out ---------- */
    let hasModel = false;
    function setObject(obj, o2) {
      o2 = o2 || {}; clear(true); if (obj) root.add(obj); return refresh({ refit: o2.refit !== false });
    }
    function clear(keep) { [...root.children].forEach(c => root.remove(c)); hasModel = false; mA = mB = null; if (!keep) refresh(); }
    function refresh(o2) {
      o2 = o2 || {}; const prevEX = EX; if (EX !== 1) { EX = 1; root.scale.set(1, 1, 1); root.position.set(0, 0, 0); }
      root.updateMatrixWorld(true); hasModel = computeBounds(); floorZ = hasModel ? B.min[2] : 0; empty.classList.toggle('on', !hasModel);
      if (prevEX !== 1) { EX = prevEX; applyEx(); computeBounds(); }
      if (hasModel && started) { setClip(); buildGrid(); if (o2.refit) view(opt.view || 'iso'); }
      if (o2.refit) resetCuts(); else updateCuts();
      if (wireOn) buildWire(); else applyMaterials(); buildBox(); setLight(); updateMeasure(); stats(); health(); dirty(6);
      if (opt.onModel) opt.onModel(api); return api;
    }

    const api = {
      VERSION, THREE, scene, root, helpers, host, stage, bars, panel, modules: M,
      get camera() { return cam; }, get renderer() { return renderer; }, get controls() { return controls; }, get bounds() { return B; },
      setObject, add(obj) { root.add(obj); return refresh({ refit: !hasModel }); }, clear, refresh, view, fit: () => view('fit'),
      setOrtho: setCam, setNav, get nav() { return nav; }, zoomBy, setMode, setLegend, setMaximized: setMax, flash: flashMax, dirty, pick: pickAt, exportSTL, health, toModel: fromW, toWorld: toW,
      group: (title, color, parent) => grp(title, color, parent), ui: { row, button: btn, range, select, tip: attachTip },
      setMeasure: setMeas, get snap() { return Object.assign({}, snapOn); }, setSnap(k, on) { if (k in snapOn) { snapOn[k] = !!on; try { localStorage.setItem(SKEY, JSON.stringify(snapOn)); } catch (e) {} } },
      setSafeGraphics(on) { setSafe(on, 'by the page'); if (started) restart(); health(); }, get safeGraphics() { return safeGfx; },
      setPanelWidth: w => setPW(w, true), log: act,
      addButton(barName, s) { const b = btn(row(bars[barName] || bars.display), s.label, s.key || '', () => { if (s.toggle) b.classList.toggle('on'); s.onClick && s.onClick(b.classList.contains('on'), api); dirty(3); });
        if (s.tip) attachTip(b, '', [s.tip[0], s.tip[1], s.key || '']); if (s.key) KEYS[s.key.toLowerCase()] = () => b.click(); return b; },
      addKey(k, fn) { KEYS[k.toLowerCase()] = fn; },
      dispose() { teardown(); host.innerHTML = ''; host.classList.remove('vz', 'max', 'vz-nopanel'); document.body.classList.remove('vz-maxed'); },
    };
    if (opt.object) setObject(opt.object); else stats();
    return api;
  }

  /* minimal .zip writer (stored, no compression): files = [{ name, data: Uint8Array | string }] -> Blob application/zip */
  let CRC = null;
  function crc32(b) { if (!CRC) { CRC = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRC[n] = c >>> 0; } }
    let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function zipBlob(files) {
    const enc = new TextEncoder(), parts = [], cen = []; let off = 0;
    const d = new Date(), dt = ((d.getFullYear() - 1980) << 9 | (d.getMonth() + 1) << 5 | d.getDate()) & 0xFFFF, tm = (d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1) & 0xFFFF;
    files.forEach(f => { const nm = enc.encode(f.name), data = typeof f.data === 'string' ? enc.encode(f.data) : f.data, crc = crc32(data);
      const lh = new DataView(new ArrayBuffer(30)); [[0, 0x04034b50, 4], [4, 20, 2], [6, 0x0800, 2], [8, 0, 2], [10, tm, 2], [12, dt, 2], [14, crc, 4], [18, data.length, 4], [22, data.length, 4], [26, nm.length, 2], [28, 0, 2]]
        .forEach(([o, v, n]) => n === 4 ? lh.setUint32(o, v, true) : lh.setUint16(o, v, true));
      const ch = new DataView(new ArrayBuffer(46)); [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [8, 0x0800, 2], [10, 0, 2], [12, tm, 2], [14, dt, 2], [16, crc, 4], [20, data.length, 4], [24, data.length, 4], [28, nm.length, 2], [30, 0, 2], [32, 0, 2], [34, 0, 2], [36, 0, 2], [38, 0, 4], [42, off, 4]]
        .forEach(([o, v, n]) => n === 4 ? ch.setUint32(o, v, true) : ch.setUint16(o, v, true));
      parts.push(lh, nm, data); cen.push(ch, nm); off += 30 + nm.length + data.length; });
    const size = cen.reduce((s, p) => s + p.byteLength, 0), end = new DataView(new ArrayBuffer(22));
    [[0, 0x06054b50, 4], [8, files.length, 2], [10, files.length, 2], [12, size, 4], [16, off, 4]].forEach(([o, v, n]) => n === 4 ? end.setUint32(o, v, true) : end.setUint16(o, v, true));
    return new Blob(parts.concat(cen, [end]), { type: 'application/zip' });
  }

  /* rows for the "Viewer controls and hot keys" table a dashboard puts under the viewer */
  function controlsTable(modules, extraRows) {
    const M = Object.assign({}, MODULES, modules || {}), pick = [['mouse', 1], ['orbit', M.nav], ['pan', M.nav], ['zoom +', M.zoomButtons], ['zoom −', M.zoomButtons], ['how to move', M.help], ['probe', M.probe], ['iso', M.views], ['top', M.views], ['front', M.views], ['right', M.views], ['fit', M.views],
      ['view cube', M.cube], ['ortho', M.ortho], ['auto-rotate', M.autoRotate], ['zoom region', M.zoomRegion], ['maximize', M.maximize], ['shading', M.shading], ['surface', M.solid],
      ['wireframe', M.wireframe], ['solid', M.solid], ['box', M.box], ['grid + axes', M.grid], ['Z exaggerate', M.exaggerate], ['azimuth', M.light], ['elevation', M.light], ['intensity', M.light],
      ['section cut', M.section], ['measure', M.measure], ['export', M.exportStl], ['health', M.health], ['safe graphics', M.health], ['snap', M.measure], ['panel', M.panelToggle], ['split', M.panelToggle]];
    const rows = pick.filter(p => p[1]).map(p => TIPS[p[0]]).concat(extraRows || []);
    const col = GCOL;
    return '<table><thead><tr><th>Control</th><th>Group</th><th>What it does</th><th>Hot key</th></tr></thead><tbody>' +
      rows.map(t => '<tr><td><strong>' + esc(t[0]) + '</strong></td><td><span class="tid" style="--tc:' + (col[t[3]] || '#38dafa') + '">' + esc(t[3] || '') + '</span></td><td>' + esc(t[1]) + '</td><td>' + (t[2] ? capsHTML(t[2]) : '—') + '</td></tr>').join('') + '</tbody></table>';
  }

  global.VZ = { create, controlsTable, zip: zipBlob, caps: capsHTML, rich: richHTML, TIPS, MODULES, VERSION };
})(typeof window !== 'undefined' ? window : this);
