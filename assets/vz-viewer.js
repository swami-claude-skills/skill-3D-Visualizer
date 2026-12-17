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
  const VERSION = '1.3.0';
  const MODULES = { views: true, ortho: true, autoRotate: true, maximize: true, zoomRegion: true, nav: true, zoomButtons: true, help: true, hint: true, cube: true, probe: true,
    shading: true, wireframe: true, solid: true, grid: true, box: false, exaggerate: false, light: true, section: true,
    measure: true, stats: true, items: true, transform: true, importFiles: true, exportStl: false, snapshot: true, health: true, panelToggle: true, hoverName: true };
  // title, what it does, hot key — used for the tooltips and for VZ.controlsTable()
  const TIPS = {
    iso: ['Isometric view', 'Looks at the model from the front-right, above.', '1', 'View'],
    top: ['Top view', 'Looks straight down (plan view).', '2', 'View'],
    front: ['Front view', 'Looks from the front.', '3', 'View'],
    right: ['Right view', 'Looks from the right side.', '4', 'View'],
    back: ['Back view', 'Looks from the back.', '5', 'View'],
    left: ['Left view', 'Looks from the left side.', '6', 'View'],
    fit: ['Fit', 'Frames the whole model, keeping the current direction. Double-click empty space in the view also fits; double-click the model centres the view on that point.', 'F', 'View'],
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
    'cut faces': ['Cut faces', 'Filled covers each section cut with solid faces in the part\'s own colour, so a cut model reads as solid; open shows the hollow shell. Filled is the default, remembered in this browser.', '', 'Section cut'],
    'section cut': ['Section cut', 'Trims the model from any side; a pink outline shows each active cut. "reset" clears every cut.', '', 'Section cut'],
    probe: ['Probe readout', 'X, Y, Z and slope under the pointer, top-left of the frame.', '', 'Mouse'],
    mouse: ['Orbit / pan / zoom', 'Drag empty space to orbit (or pan, with drag: pan on), right-drag or Shift-drag for the other, scroll or pinch to zoom, double-click to fit. Touch: one finger follows the drag choice, two fingers pinch and slide.', '', 'Mouse'],
    measure: ['Measure', 'Click two points for 3D distance, plan distance and height difference. Each measurement is kept in the Measure tab. Esc cancels a first point; Esc again stops measuring.', 'M', 'Measure'],
    export: ['Export STL', 'Saves the visible model as a binary STL, Z-up, at true scale, inside a .zip (claude.ai only saves allowlisted file types, and .stl is not one).', '', 'Export'],
    health: ['3D health', 'Graphics card, canvas size, mesh memory and a log of graphics resets; the viewer rebuilds itself after a reset.', '', 'Measure'],
    'safe graphics': ['Safe graphics', 'Draws with less graphics memory: no edge smoothing, 1× pixels and the low-power graphics chip. It turns on by itself after the browser resets the 3D graphics, and stays on in this browser until you turn it off.', '', 'Measure'],
    snap: ['Snap', 'Where a measure point lands on the triangle under the pointer: a vertex, an edge midpoint, the face center, anywhere along an edge, or anywhere on the face. The nearest allowed kind wins. Remembered in this browser.', '', 'Measure'],
    stop: ['Stop measuring', 'Turns measure off. Saved measurements stay in the Measure tab.', 'M · or Esc', 'Measure'],
    panel: ['Hide panel', 'Hides the side panel so the 3D view fills the width; the button then reads show panel. Remembered in this browser.', 'P', 'View'],
    'see-through': ['See-through', 'While measuring, the model turns see-through and the pointer also snaps to vertices, edges and faces behind the front surface. Remembered in this browser.', 'V', 'Measure'],
    measurements: ['Measurements', 'Every distance you have measured: the total, then the X, Y and Z parts. ✕ removes one; clear all removes them all.', '', 'Measure'],
    items: ['Items', 'Every item in the view. Click a row to select it; the eye hides or shows it.', '', 'Items'],
    'turn left': ['Rotate', 'Rotate 15° counterclockwise.', 'Shift + R', 'Selected'],
    'turn right': ['Rotate', 'Rotate 15° clockwise. Key: R.', 'R', 'Selected'],
    'to floor': ['Drop to floor', 'Set the elevation to the floor so the item sits on it.', '', 'Selected'],
    'reset size': ['Reset size', 'Set the size back to the item\'s own size, as it was opened.', '', 'Selected'],
    'lock selection': ['Lock', 'Locks the selected item, or every selected item, so it can\'t be moved, rotated or resized; shows unlock when they are all locked. Shift-click items to select several.', 'L', 'View'],
    transform: ['Transform', 'Turns moving, rotating and resizing the selected item on or off. Off by default, so dragging the model always turns the view. If the selected item is locked, you are offered to unlock it.', 'T', 'View'],
    'move item': ['Move, rotate, resize', 'Drag the selected item to move it. While dragging, hold Shift to keep one direction, Option to move up/down, Cmd to rotate (Shift+Cmd 1°). Drag a cube on a face to resize; Option resizes both sides, Shift resizes evenly in every direction. Arrows nudge it (Shift: 10×); R rotates 15°.', '', 'Selected'],
    'lock all': ['Lock all', 'Locks every item, so none can be moved, turned or resized.', '', 'Items'],
    'unlock all': ['Unlock all', 'Unlocks every item.', '', 'Items'],
    'saved lock state': ['Saved state', 'Brings back each item\'s own lock from before the last lock all or unlock all.', '', 'Items'],
    'item lock': ['Lock', 'Locked: it can\'t be moved or snapped. Click to unlock. Unlocked: free to move. Click to lock its position.', '', 'Items'],
    'item eye': ['Show or hide', 'Hides this item in the view, or shows it again. A hidden item is left out of fit, measure and export.', '', 'Items'],
    'delete item': ['Delete', 'Deletes the selected item. Undo brings it back.', 'Delete', 'Items'],
    undo: ['Undo', 'Takes back the last change to the items: a delete, hide or show, rename or opened file.', 'Ctrl/Cmd + Z', 'Items'],
    redo: ['Redo', 'Does again the change you just undid.', 'Ctrl/Cmd + Shift + Z', 'Items'],
    'centre on it': ['Centre on it', 'Turns the view around the middle of the selected item.', '', 'Items'],
    'fit to it': ['Fit to it', 'Frames the selected item.', '', 'Items'],
    'show all': ['Show all', 'Show every item at once. Undo puts them back.', '', 'Items'],
    'hide all': ['Hide all', 'Hide every item at once. Undo puts them back.', '', 'Items'],
    'saved state': ['Saved state', 'Brings back each item\'s own show/hide setting from just before the last show all or hide all. Undo puts it back.', '', 'Items'],
    deselect: ['Deselect', 'Clears the selection.', 'Esc', 'Items'],
    'open a model': ['Open a model', 'Opens a 3D model file from your computer: click to choose one, or drop it on this box or on the 3D view. The file stays on your computer; nothing is uploaded.', '', 'Import'],
    'file units': ['File units', 'The units the file was drawn in. STEP, IGES, 3MF and DAE files carry their units and glTF is in metres; for OBJ, STL, FBX and PLY the size decides unless you pick.', '', 'Import'],
    'up axis': ['Up axis', 'Which axis points up in the file. By format reads STL, 3MF, PLY, STEP and IGES as Z up (CAD, 3D printing) and glTF, OBJ, FBX as Y up; a DAE file says itself.', '', 'Import'],
    'open as': ['Open as', 'Replace the model in the view, or add the file beside what is already there.', '', 'Import'],
    snapshot: ['Save PNG', 'Saves the 3D view as it looks now (without the view cube and labels) as a PNG picture.', '', 'Export'],
    'cap view': ['', 'View: camera views and controls for the 3D view.', '', 'View'],
    'cap display': ['', 'Display: what the 3D view shows and how the surface is drawn.', '', 'Display'],
    'cap light': ['', 'Light: direction of the main light. Azimuth turns it around the model, elevation raises it, intensity sets its brightness.', '', 'Light'],
    'cap section cut': ['', 'Section cut: trims the model from each side to see inside. Each active cut gets a pink outline; reset puts every cut back.', '', 'Section cut'],
    'cap drag': ['', 'Drag: what dragging empty space in the view does. Orbit turns the model, pan slides it. Shift-drag does the other one, and right-drag always pans.', '', 'Mouse'],
    split: ['Panel width', 'Drag to make the side panel wider or narrower. Arrow keys move it too (Shift: bigger steps); double-click resets it. Remembered in this browser.', '← → · Shift + ← →', 'View'],
    'open all': ['Open all', 'Opens every sub-section in this tab. Alt/Option-click a sub-section title does the same.', '', 'View'],
    'close all': ['Close all', 'Closes every sub-section in this tab.', '', 'View'],
  };
  // colours of the control groups: bar labels, panel group titles and the controls table
  const GCOL = { Mouse: '#38dafa', View: '#38fa79', Display: '#dafa38', Light: '#fa9938', 'Section cut': '#fa3899', Measure: '#ea38fa', Items: '#00e5ff', Import: '#38fa79', Export: '#3879fa', Health: '#38dafa' };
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
    const names = [...new Set(Object.keys(TIPS).filter(k => !/^cap /.test(k)).concat(['orbit', 'pan', 'reset', 'clear all', 'export STL', 'save PNG', 'hide panel', 'show panel', 'exit maximize', 'restart 3D view', '? how to move']))].filter(n => n.length >= 5 && /[ +-]/.test(n)).sort((a, b) => b.length - a.length);
    const tn = Object.keys(TABC).sort((a, b) => b.length - a.length).map(reEsc);
    RT = [['vz-rt-chip', new RegExp('(?:^|(?<=[^\\w-]))(' + names.map(reEsc).join('|') + ')(?![\\w-])', 'gi')],
      ['vz-rt-tab', tn.length ? new RegExp('\\b(?:the )?(' + tn.join('|') + ') tab\\b', 'g') : /(?!)/g],
      ['vz-rt-ok', /\b(green|in range)\b/gi], ['vz-rt-near', /\b(yellow|close to range)\b/gi],
      ['vz-rt-bad', /\b(pink|out of range|cannot be undone|can't be undone|read[- ]only|not saved|is lost|are lost)\b/gi], ['vz-rt-miss', /\b(gr[ae]y)\b/gi],
      ['vz-rt-red', /\bred\b/gi], ['vz-rt-blue', /\bblue\b/gi], ['vz-rt-orange', /\borange\b/gi],
      ['vz-rt-ui', /\b(view cube|view bar|3D view|3D frame|side panel|the eye|the lock)\b/gi],
      ['vz-rt-act', /\b((?:double-|right-|Shift-|Option-|Alt-|Ctrl-|Cmd-|Shift \+ )?(?:click|drag|scroll|pinch|hover)(?:s|ed|ing)?|Esc|Shift|Option|Alt|Cmd|Ctrl)\b/gi],
      ['vz-rt-num', /(?<![\w.#-])[−-]?\d+(?:[.,]\d+)*(?:\s?(?:–|to)\s?[−-]?\d+(?:\.\d+)?)?(?:\s?(?:°|%|lm\b|K\b|px\b|mm\b|cm\b|ft\b|in\b|MB\b|MP\b|"|×))?/g]];
    return RT;
  }
  function rtInline(str) {
    const marks = [];
    rtRules().forEach(([cls, re]) => { re.lastIndex = 0; let m; while ((m = re.exec(str))) { if (!m[0].trim()) { re.lastIndex++; continue; }
      const a = m.index, b = a + m[0].length; if (!marks.some(k => a < k[1] && b > k[0])) marks.push([a, b, cls]); } });
    marks.sort((x, y) => x[0] - y[0]); let o = '', i = 0;
    marks.forEach(([a, b, cls]) => { const t = str.slice(a, b), tc = cls === 'vz-rt-tab' ? TABC[(/(?:the )?(.+) tab$/.exec(t) || [])[1]] : '';
      o += esc(str.slice(i, a)) + '<span class="' + cls + '"' + (tc ? ' style="color:' + tc + '"' : '') + '>' + esc(t) + '</span>'; i = b; });
    return o + esc(str.slice(i));
  }
  // a short lead-in before a colon ("Measure: …") is set bold; a long tip gets one sentence per line, the first bold
  function richHTML(text) {
    const s = String(text || '').trim(); if (!s) return '';
    const split = t => t.split(/(?<=[.!?])\s+(?=[A-Z0-9“"(])/);
    const lines = (first, rest) => first + rest.map(t => '<br><span class="vz-rt-bul">›</span>' + rtInline(t)).join('');
    const lead = /^([^:.?!]{2,38}):\s+(.+)$/s.exec(s);
    if (lead && !/\d$/.test(lead[1])) { const ps = s.length > 100 ? split(lead[2]) : [lead[2]];
      return lines('<span class="vz-rt-lead">' + rtInline(lead[1]) + ':</span> ' + rtInline(ps[0]), ps.slice(1)); }
    const ps = s.length > 100 ? split(s) : [s];
    if (ps.length > 1) return lines('<span class="vz-rt-lead">' + rtInline(ps[0]) + '</span>', ps.slice(1));
    return rtInline(s);
  }
  const TABC = {};   // panel tab name -> colour, so "the Measure tab" in any tip shows in that tab's colour
  function addTabName(n, c) { if (TABC[n] !== c) { TABC[n] = c; RT = null; } }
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
    tipFor = n; tipEl.innerHTML = (n.dataset.tip ? '<div class="t">' + esc(n.dataset.tip) + '</div>' : '') + '<div>' + richHTML(n.dataset.tipBody || '') + '</div>' + (n.dataset.tipKeys ? '<div class="k"><span>Hot key</span> ' + capsHTML(n.dataset.tipKeys) + '</div>' : '');
    tipEl.classList.add('show'); const r = n.getBoundingClientRect(), w = tipEl.offsetWidth, h = tipEl.offsetHeight;
    let x = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), innerWidth - w - 8), y = r.bottom + 8; if (y + h > innerHeight - 8) y = Math.max(8, r.top - h - 8);
    tipEl.style.left = x + 'px'; tipEl.style.top = y + 'px';
  }
  function hideTip() { clearTimeout(tipT); tipFor = null; if (tipEl) tipEl.classList.remove('show'); }
  function attachTip(node, key, over) {
    const t = over || TIPS[key]; if (!t) return; node.dataset.tip = t[0]; node.dataset.tipBody = t[1]; delete node.dataset.autotip; delete node.dataset.tip0;
    if (t[2]) node.dataset.tipKeys = t[2]; else delete node.dataset.tipKeys; node.removeAttribute('title');
  }

  /* full names on hover (from the room editor): text cut off with … shows its whole text in the tooltip */
  let mctx = null;
  function textW(n, t) { mctx = mctx || document.createElement('canvas').getContext('2d'); const cs = getComputedStyle(n); mctx.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily; return mctx.measureText(t).width; }
  function cutText(n) {
    if (n.tagName === 'SELECT') { const o = n.options[n.selectedIndex]; return o && textW(n, o.text) > n.clientWidth - 22 ? o.text : ''; }
    if (/^(INPUT|TEXTAREA|CANVAS)$/.test(n.tagName)) return '';
    // only short labels count, never a scroll area or a box of other controls
    if (n.children.length > 2 || n.querySelector('input, select, button, textarea, .vz-row')) return '';
    if (n.scrollWidth > n.clientWidth + 1 && n.clientWidth > 0) { const cs = getComputedStyle(n);
      if (/(auto|scroll)/.test(cs.overflowY + cs.overflowX)) return ''; const t = n.textContent.trim(); if (t.length > 160) return '';
      if (cs.overflowX !== 'visible' || cs.textOverflow === 'ellipsis') return t; }
    return '';
  }
  function fullNames(target) {
    for (let n = target, d = 0; n && d < 4; n = n.parentElement, d++) {
      if (!(n instanceof HTMLElement) || n.classList.contains('vz')) return;
      const full = cutText(n);
      if (full) { if (!n.dataset.autotip) { n.dataset.autotip = '1'; n.dataset.tip0 = JSON.stringify([n.dataset.tip, n.dataset.tipBody, n.dataset.tipKeys]); }
        const o = JSON.parse(n.dataset.tip0), up = o[0] == null && n.parentElement ? n.parentElement.closest('[data-tip]') : null;
        const title = o[0] != null ? o[0] : up ? up.dataset.tip : '', body = o[1] != null ? o[1] : up ? up.dataset.tipBody : '';
        n.dataset.tip = title; n.dataset.tipBody = full + (body ? (/[.!?]$/.test(full) ? ' ' : '. ') + body : ''); return; }
      if (n.dataset.autotip) { const o = JSON.parse(n.dataset.tip0); ['tip', 'tipBody', 'tipKeys'].forEach((k, i) => { if (o[i] == null) delete n.dataset[k]; else n.dataset[k] = o[i]; });
        delete n.dataset.autotip; delete n.dataset.tip0; }
    }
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
    // a message over the view that fades after a few seconds (the room editor's toast), with an × to close it now
    const toastEl = el('div', 'vz-toast'); toastEl.setAttribute('role', 'status'); stage.append(toastEl); let toastT = 0;
    function toast(t, ms, action) { clearTimeout(toastT); toastEl.textContent = t;
      if (action) { const a = el('button', 'vz-btn vz-toasta', esc(action.label)); a.type = 'button'; a.addEventListener('click', () => { clearTimeout(toastT); toastEl.classList.remove('show'); action.fn(); }); toastEl.append(a); }
      const x = el('button', 'vz-toastx', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Close this message');
      x.addEventListener('click', () => { clearTimeout(toastT); toastEl.classList.remove('show'); }); toastEl.append(x); toastEl.classList.add('show');
      toastT = setTimeout(() => toastEl.classList.remove('show'), ms || 5200); }
    // the name of the part under the pointer, next to the pointer (opt.hoverText(pick, api) can give its own text)
    const hovEl = el('div', 'vz-hover'); stage.append(hovEl);
    function hoverName(p, e) {
      let t = null; if (p && !meas) { if (opt.hoverText) t = opt.hoverText(p, api); else { for (let o = p.object; o && o !== root; o = o.parent) if (o.name && !/^vz-/.test(o.name)) { t = o.name; break; }
        let it = p.object; while (it && it.parent && it.parent !== root) it = it.parent;   // the room's hover tip adds " · locked"
        if (t && it && it.userData && it.userData.vzLocked) t = { title: t, sub: 'locked' }; } }
      if (!t || !e) { hovEl.classList.remove('show'); return; }
      if (typeof t === 'string') hovEl.innerHTML = '<b>' + esc(t) + '</b>'; else hovEl.innerHTML = '<b>' + esc(t.title || '') + '</b>' + (t.sub ? '<span>' + esc(t.sub) + '</span>' : '');
      const r = stage.getBoundingClientRect(); let x = e.clientX - r.left + 14, y = e.clientY - r.top + 16; hovEl.classList.add('show');
      const w = hovEl.offsetWidth, h = hovEl.offsetHeight; if (x + w > r.width - 6) x = e.clientX - r.left - w - 10; if (y + h > r.height - 6) y = e.clientY - r.top - h - 10;
      hovEl.style.left = x + 'px'; hovEl.style.top = y + 'px'; }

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
    // tip: what the tab or sub-section holds, shown room-style as "Title: tip" (the room editor's TAB_TIPS and HEAD_TIPS)
    const SUBTIP = 'Click to open or close; Alt/Option-click opens or closes every subsection.';
    const grp = (title, color, parent, tip) => {
      if (!parent) { const g = el('div', 'vz-grp vz-pane'), b = el('div', 'vz-gbody'), t = el('button', 'vz-tab', esc(title)), n = tabs.children.length, tc = color || TABCOL[n % TABCOL.length];
        t.type = 'button'; t.setAttribute('role', 'tab'); t.style.setProperty('--tc', tc); t.addEventListener('click', () => selectTab(g)); addTabName(title, tc);
        attachTip(t, '', ['', title + ': ' + (tip || 'opens this tab of the side panel.'), '']);
        g._tab = t; b._grp = g; g.append(b); tabs.append(t); panel.append(g); host.classList.remove('vz-nopanel');
        let saved = null; try { saved = localStorage.getItem(TABKEY); } catch (e) {}
        if (!curPane || saved === title) selectTab(g, true); return b; }
      const g = el('div', 'vz-grp vz-sub'), h = el('button', 'vz-gh', '<span>' + esc(title) + '</span><span class="vz-chev">▶</span>'), b = el('div', 'vz-gbody');
      h.type = 'button'; attachTip(h, '', ['', title + ': ' + (tip ? tip.replace(/\s*$/, ' ') : '') + SUBTIP, '']); g.append(h, b); setOpen(g, false); h.addEventListener('click', e => { const on = b.hidden; (e.altKey ? [...parent.querySelectorAll('.vz-grp.vz-sub')] : [g]).forEach(x => setOpen(x, on)); });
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
    if (opt.panel === false || !M.measure && !M.stats && !M.exportStl && !M.snapshot && !M.health && !M.importFiles && !M.items) host.classList.add('vz-nopanel');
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
    let wireCol = (() => { try { return localStorage.getItem(opt.wireColorKey || 'vz.wireColor'); } catch (e) { return null; } })() || opt.wireColor || '#00e5ff';
    let autoRot = false, wireOn = false, wireAll = 'auto', solidOn = true, flat = !!opt.flat, gridOn = true, boxOn = !!opt.boxOn, EX = 1, mode = 'model';
    let B = { min: [0, 0, 0], max: [1, 1, 1], c: [.5, .5, .5], s: [1, 1, 1], r: 1 };   // bounds, model frame, true scale
    const PX_BUDGET = 2.6e6, MOVE_PX = 5;
    const dirty = (n = 3) => { dirtyFrames = Math.max(dirtyFrames, n); };
    const isHelper = o => { for (let p = o; p; p = p.parent) if (p.userData && p.userData.vzHelper) return true; return false; };
    const isShown = o => { for (let p = o; p && p !== root; p = p.parent) if (!p.visible) return false; return true; };   // items hidden in the Items tab
    const meshes = () => { const out = []; if (root) root.traverse(o => { if ((o.isMesh || o.isInstancedMesh) && !isHelper(o) && isShown(o)) out.push(o); }); return out; };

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
    let tfOn = !!opt.transformOn, tfB = null;   // transform on/off (toolbar), off by default
    let floorZ = 0, handleG = null, handleHot = null, tdrag = null;   // transform handles (see "transform" below)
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
      const ov = override(meas && seeThru ? 'xray' : mode);
      meshes().forEach(o => {
        if (o.userData.vzOrig === undefined) o.userData.vzOrig = o.material;
        o.material = ov || o.userData.vzOrig;
        (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (!m) return;
          if ('flatShading' in m && m.flatShading !== flat) { m.flatShading = flat; m.needsUpdate = true; }
          // while the wireframe shows, push the surface back a hair so its lines aren't half hidden in it
          if (m.polygonOffset !== !!wireOn) { m.polygonOffset = !!wireOn; m.polygonOffsetFactor = 1; m.polygonOffsetUnits = 1; m.needsUpdate = true; }
          m.visible = solidOn; m.clippingPlanes = planes.length ? planes : null; m.clipShadows = true; });
      });
      if (wireGroup) wireGroup.forEach(l => { l.material.opacity = solidOn ? .35 : .75; l.material.clippingPlanes = planes.length ? planes : null; });
      buildCaps();
      dirty(3);
    }

    /* ---------- filled section cut: stencil caps, one per active cut and shown mesh (v1.3.0) ----------
       For each cut plane and mesh, the mesh's back faces add 1 to the stencil and its front faces take 1
       (clipped by that plane only), so pixels where the plane runs through solid material are non-zero;
       a large plane on the cut, clipped by the other cuts, is drawn only there, in the mesh's colour,
       and puts the stencil back to 0 for the next mesh. Needs closed (watertight) meshes. */
    const CAPKEY = opt.capKey || 'vz.cap';
    let capOn = (() => { try { const v = localStorage.getItem(CAPKEY); if (v === '1' || v === '0') return v === '1'; } catch (e) {} return opt.sectionCap !== false; })();
    let capGroup = null; const capPairs = [];
    function clearCaps() {
      if (capGroup) { helpers.remove(capGroup); capGroup.traverse(o => { if (o.isMesh) { if (o.userData.vzCapGeo) o.geometry.dispose(); o.material.dispose(); } }); capGroup = null; }
      capPairs.length = 0;
    }
    function buildCaps() {
      clearCaps();
      if (!capOn || !planes.length || !solidOn || mode === 'xray' || (meas && seeThru) || !B) return;
      capGroup = new THREE.Group(); capGroup.name = 'vz-caps'; helpers.add(capGroup);
      const ms = meshes().filter(m => !m.isInstancedMesh); let order = 1;
      planes.forEach((pl, pi) => {
        const others = planes.filter((_, j) => j !== pi), pt = pl.coplanarPoint(new THREE.Vector3());
        ms.forEach(src => {
          const wr = (side, op) => { const w = new THREE.Mesh(src.geometry, new THREE.MeshBasicMaterial({ side, colorWrite: false, depthWrite: false, depthTest: false,
              stencilWrite: true, stencilFunc: THREE.AlwaysStencilFunc, stencilFail: op, stencilZFail: op, stencilZPass: op, clippingPlanes: [pl] }));
            w.matrixAutoUpdate = false; w.renderOrder = order; w.frustumCulled = false; capGroup.add(w); capPairs.push([w, src]); };
          wr(THREE.BackSide, THREE.IncrementWrapStencilOp); wr(THREE.FrontSide, THREE.DecrementWrapStencilOp);
          const sm = Array.isArray(src.material) ? src.material[0] : src.material;
          const cap = new THREE.Mesh(new THREE.PlaneGeometry(B.r * 8, B.r * 8), new THREE.MeshStandardMaterial({
            color: sm && sm.color ? sm.color.clone() : new THREE.Color(0xc9bca8), roughness: .85, metalness: 0, side: THREE.DoubleSide, flatShading: true,
            stencilWrite: true, stencilRef: 0, stencilFunc: THREE.NotEqualStencilFunc, stencilFail: THREE.ReplaceStencilOp, stencilZFail: THREE.ReplaceStencilOp, stencilZPass: THREE.ReplaceStencilOp,
            clippingPlanes: others.length ? others : null }));
          cap.userData.vzCapGeo = true; cap.position.copy(pt); cap.lookAt(pt.clone().add(pl.normal)); cap.renderOrder = order + .5; cap.frustumCulled = false;
          cap.onAfterRender = r => r.clearStencil(); capGroup.add(cap); order++;
        });
      });
      syncCaps();
    }
    function syncCaps() {   // writers follow their meshes (moved items, animations, swapped geometry)
      capPairs.forEach(([w, src]) => { src.updateWorldMatrix(true, false); w.matrix.copy(src.matrixWorld); if (w.geometry !== src.geometry) w.geometry = src.geometry; w.matrixWorldNeedsUpdate = true; });
    }
    function setCap(on) { capOn = !!on; try { localStorage.setItem(CAPKEY, capOn ? '1' : '0'); } catch (e) {} if (capSel) capSel.value = capOn ? 'filled' : 'open'; buildCaps(); dirty(3); }
    let capSel = null;
    let wireGroup = null;
    function buildWire() {
      if (wireGroup) wireGroup.forEach(l => { if (l.parent) l.parent.remove(l); l.geometry.dispose(); l.material.dispose(); }); wireGroup = null;
      if (!wireOn) { applyMaterials(); dirty(2); return; }
      wireGroup = [];
      meshes().forEach(o => { if (!o.geometry || o.isInstancedMesh) return;
        // auto: feature edges, unless the shape is so smooth they'd show little more than the outline (a relief, a scan); then every triangle
        const tris = (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
        let g = wireAll === true ? null : new THREE.EdgesGeometry(o.geometry, 20), all = wireAll === true;
        if (g && wireAll === 'auto' && g.attributes.position.count / 2 < tris / 50) { g.dispose(); g = null; all = true; }
        if (!g) g = new THREE.WireframeGeometry(o.geometry);
        // feature edges at full strength; every triangle a little see-through over the surface, so the shape still reads
        const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: wireCol, transparent: all && solidOn, opacity: all && solidOn ? .45 : 1 }));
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
      return pickAll(cx, cy, 1)[0] || null;
    }
    // up to n hits under the pointer, front to back, skipping what a section cut hides
    function pickAll(cx, cy, n) {
      if (!renderer) return []; const r = renderer.domElement.getBoundingClientRect(), out = [];
      ndc.set((cx - r.left) / r.width * 2 - 1, -(cy - r.top) / r.height * 2 + 1); rc.setFromCamera(ndc, cam);
      const hits = rc.intersectObjects(meshes().filter(m => m.material && (Array.isArray(m.material) || m.material.visible || (meas && seeThru))), false);
      for (const h of hits) { if (planes.some(pl => pl.distanceToPoint(h.point) < 0)) continue; out.push(toPick(h.point, h)); if (out.length >= n) break; }
      return out;
    }
    function toPick(w, h) { const mp = fromW([w.x, w.y, w.z]); mp[2] = floorZ + (mp[2] - floorZ) / EX;
      let slope = null; if (h.face) { const n = h.face.normal.clone().transformDirection(h.object.matrixWorld); slope = Math.acos(Math.min(1, Math.abs(n.dot(UPW)))) * 180 / Math.PI; }
      return { x: mp[0], y: mp[1], z: mp[2], slope, world: w.clone(), object: h.object, hit: h }; }
    // measure: mA is the pending first point; MS keeps every finished measurement { a, b } (model frame, true scale)
    let meas = false, mA = null; const MS = [];
    const XKEY = opt.xrayKey || 'vz.xray'; let seeThru = (() => { try { return localStorage.getItem(XKEY) === '1'; } catch (e) { return false; } })();
    const measEl = hud.querySelector('.vz-meas');
    // measure snapping on the triangle under the pointer: vertex, edge midpoint, along an edge, else the face
    const SKEY = opt.snapKey || 'vz.snap', SNAPK = [['vertex', 'vertex'], ['midpoint', 'edge midpoint'], ['center', 'face center'], ['edge', 'along edge'], ['face', 'on face']];
    const snapOn = Object.assign({ vertex: true, midpoint: true, center: true, edge: true, face: true }, (() => { try { return JSON.parse(localStorage.getItem(SKEY)) || {}; } catch (e) { return {}; } })());
    const SNAPCOL = { vertex: 0x00e5ff, midpoint: 0x38fa79, center: 0xea38fa, edge: 0xdafa38, face: 0xfa9938 };
    function triW(h) { const o = h.object, g = o.geometry, P = g && g.attributes && g.attributes.position; if (!h.face || !P) return null;
      const m = new THREE.Matrix4().copy(o.matrixWorld); if (o.isInstancedMesh && h.instanceId != null) { const im = new THREE.Matrix4(); o.getMatrixAt(h.instanceId, im); m.multiply(im); }
      return [h.face.a, h.face.b, h.face.c].map(i => new THREE.Vector3().fromBufferAttribute(P, i).applyMatrix4(m)); }
    // see-through on: the triangles behind the front surface count too (the room editor's snap X-ray)
    function snapAt(cx, cy) {
      if (opt.pick) { const p = pickAt(cx, cy); return p ? Object.assign(p, { snap: 'face' }) : null; }
      const list = pickAll(cx, cy, meas && seeThru ? 8 : 1).filter(p => p.hit); if (!list.length) return null;
      const r = renderer.domElement.getBoundingClientRect(), mx = cx - r.left, my = cy - r.top;
      const scr = v => { const q = v.clone().project(cam); return [(q.x + 1) / 2 * r.width, (1 - q.y) / 2 * r.height]; };
      let best = null; const offer = (kind, v, lim, bias, hit) => { if (!snapOn[kind]) return; const s2 = scr(v), d = Math.hypot(s2[0] - mx, s2[1] - my); if (d > lim) return; if (!best || d + bias < best.s) best = { s: d + bias, v, kind, hit }; };
      const tris = list.map(p => [p.hit, triW(p.hit)]).filter(x => x[1]);
      tris.forEach(([h, tri]) => { tri.forEach(v => offer('vertex', v, 12, -2, h));
        [[0, 1], [1, 2], [2, 0]].forEach(([i, j]) => offer('midpoint', tri[i].clone().lerp(tri[j], .5), 12, 0, h));
        offer('center', tri[0].clone().add(tri[1]).add(tri[2]).multiplyScalar(1 / 3), 16, 0, h); });   // centre of the triangle under the pointer
      if (!best && snapOn.edge) tris.forEach(([h, tri]) => [[0, 1], [1, 2], [2, 0]].forEach(([i, j]) => { const a = scr(tri[i]), b = scr(tri[j]), vx = b[0] - a[0], vy = b[1] - a[1], L2 = vx * vx + vy * vy || 1;
        const t = Math.min(1, Math.max(0, ((mx - a[0]) * vx + (my - a[1]) * vy) / L2)); offer('edge', tri[i].clone().lerp(tri[j], t), 7, 0, h); }));
      if (best) return Object.assign(toPick(best.v, best.hit), { snap: best.kind });
      return snapOn.face ? Object.assign(list[0], { snap: 'face' }) : null;
    }
    // markers reuse one sphere geometry and one material each (no new GPU objects per click)
    // v1.2.0: markers, line and labels are an SVG overlay in screen pixels, so they stay the same clear size at any zoom
    const SVGNS = 'http://www.w3.org/2000/svg', mov = document.createElementNS(SVGNS, 'svg'); mov.setAttribute('class', 'vz-mov'); stage.append(mov);
    const slbl = el('div', 'vz-snaplbl'), pills = []; slbl.hidden = true; stage.append(slbl);
    const pill = i => { if (!pills[i]) { pills[i] = el('div', 'vz-mdist'); stage.append(pills[i]); } pills[i].hidden = false; return pills[i]; };
    const LU = v => L(v) + (opt.formatLength ? '' : U);
    let hoverP = null;
    const snapWord = k => (SNAPK.find(x => x[0] === k) || ['', 'on face'])[1];
    function scrOf(p) { if (!renderer || !p) return null; const w = toW([p.x, p.y, zv(p.z)]), q = new THREE.Vector3(w[0], w[1], w[2]).project(cam); if (q.z > 1) return null;
      const r = renderer.domElement.getBoundingClientRect(); return [(q.x + 1) / 2 * r.width, (1 - q.y) / 2 * r.height]; }
    const dist3 = (a, b) => Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
    function drawOverlay() {
      if (!MS.length && !mA && !hoverP) { if (mov.firstChild) mov.innerHTML = ''; slbl.hidden = true; pills.forEach(p => p.hidden = true); return; }
      const A = scrOf(mA), H = mA ? scrOf(hoverP) : null, P = scrOf(hoverP); let h = '', pi = 0;
      const line = (a, b, cls) => '<line class="vz-ml-halo" x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '"/><line class="' + cls + '" x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '"/>';
      const dot = q => '<circle class="vz-mpt" cx="' + q[0] + '" cy="' + q[1] + '" r="5.5"/>';
      MS.forEach((m, i) => { const a = scrOf(m.a), b = scrOf(m.b); if (!a || !b) return; h += line(a, b, 'vz-ml') + dot(a) + dot(b);
        const d = pill(pi++); d.textContent = (MS.length > 1 ? (i + 1) + ' · ' : '') + LU(dist3(m.a, m.b));
        d.style.left = (a[0] + b[0]) / 2 - d.offsetWidth / 2 + 'px'; d.style.top = (a[1] + b[1]) / 2 - d.offsetHeight - 8 + 'px'; });
      pills.slice(pi).forEach(p => p.hidden = true);
      if (A && H) h += line(A, H, 'vz-ml vz-ml-live');
      if (A) h += dot(A);
      if (P && meas) { const k = hoverP.snap, x = P[0], y = P[1];
        h += k === 'vertex' ? '<circle class="vz-sm vz-sm-vertex" cx="' + x + '" cy="' + y + '" r="8"/>' :
          k === 'midpoint' ? '<path class="vz-sm vz-sm-midpoint" d="M' + x + ' ' + (y - 9) + 'L' + (x + 9) + ' ' + y + 'L' + x + ' ' + (y + 9) + 'L' + (x - 9) + ' ' + y + 'Z"/>' :
          k === 'center' ? '<path class="vz-sm vz-sm-center" d="M' + (x - 9) + ' ' + y + 'H' + (x + 9) + 'M' + x + ' ' + (y - 9) + 'V' + (y + 9) + '"/><circle class="vz-sm vz-sm-center" cx="' + x + '" cy="' + y + '" r="5"/>' :
          k === 'edge' ? '<rect class="vz-sm vz-sm-edge" x="' + (x - 6.5) + '" y="' + (y - 6.5) + '" width="13" height="13"/>' :
          '<circle class="vz-sm vz-sm-face" cx="' + x + '" cy="' + y + '" r="6"/><circle class="vz-sm-c" cx="' + x + '" cy="' + y + '" r="2"/>';
        slbl.hidden = false; slbl.dataset.k = k; slbl.innerHTML = '<b>' + esc(snapWord(k)) + '</b>' + (mA ? ' · ' + esc(LU(dist3(mA, hoverP))) : '');
        const sr = stage.getBoundingClientRect(), lw = slbl.offsetWidth; slbl.style.left = Math.min(x + 14, sr.width - lw - 6) + 'px'; slbl.style.top = Math.max(4, y + 14) + 'px';
      } else slbl.hidden = true;
      mov.innerHTML = h;
    }
    function showSnap(p) { hoverP = p && meas ? p : null; measEl.dataset.snap = hoverP ? snapWord(hoverP.snap) : ''; if (meas) updateMeasText();
      if (renderer && meas) renderer.domElement.style.cursor = p ? 'crosshair' : 'not-allowed'; drawOverlay(); }
    function updateMeasText() {
      const sn = measEl.dataset.snap ? ' · snap: ' + measEl.dataset.snap : '', m = MS[MS.length - 1];
      const last = m ? 'last: ' + LU(dist3(m.a, m.b)) + ' · plan ' + LU(Math.hypot(m.b.x - m.a.x, m.b.y - m.a.y)) + ' · ΔZ ' + LU(m.b.z - m.a.z) : '';
      measEl.textContent = meas ? (mA ? 'Measure: click the second point. Esc cancels this one; Esc again stops measuring.' : 'Measure: click the first point. Esc or M stops.') + sn + (last ? '\n' + last : '') : last;
    }
    function updateMeasure() { if (!meas) { hoverP = null; if (renderer) renderer.domElement.style.cursor = ''; } chip.hidden = !meas; updateMeasText(); drawOverlay(); renderMeasList(); dirty(2); }
    let mList = null, mSub = null;
    function renderMeasList() {
      if (!mList) return; const D = v => esc(LU(v));
      mList.innerHTML = MS.length ? MS.map((m, i) => '<div class="vz-mrow"><span class="vz-mnum">' + (i + 1) + '</span><span class="vz-mtxt"><b>' + D(dist3(m.a, m.b)) + '</b><br>x ' + D(m.b.x - m.a.x) + ' · y ' + D(m.b.y - m.a.y) + ' · z ' + D(m.b.z - m.a.z) + '</span>' +
        '<button type="button" class="vz-mx" data-i="' + i + '" aria-label="Remove measurement ' + (i + 1) + '">✕</button></div>').join('') +
        (MS.length > 1 ? '<div class="vz-mtot">' + MS.length + ' measurements · total <b>' + D(MS.reduce((s2, m) => s2 + dist3(m.a, m.b), 0)) + '</b></div>' : '')
        : '<div class="vz-note">None yet. Turn on measure and click two points in the 3D view.</div>';
      mList.querySelectorAll('.vz-mx').forEach(b => attachTip(b, '', ['Remove', 'Removes this measurement.', '']));
    }
    function addMeasure(p) { if (!mA) { mA = p; act('measure first point (' + p.snap + ')'); }
      else { MS.push({ a: mA, b: p }); mA = null; act('measured ' + LU(dist3(MS[MS.length - 1].a, p))); if (mSub) { setOpen(mSub, true); if (mSub._pane && opt.panel !== false) selectTab(mSub._pane, true); } }
      updateMeasure(); }
    function clearMeasures() { MS.length = 0; mA = null; act('measurements cleared'); updateMeasure(); }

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
          last = now; stepTurn(now); stepFocus(now); const moved = controls.update();
          if (opt.onFrame) opt.onFrame(api, now);
          if ((moved || tw || autoRot || dirtyFrames > 0 || !drawnOnce) && onScreen) { if (handleG) handleFacing(); if (capPairs.length) syncCaps(); renderer.render(scene, cam); if (M.cube) drawCube(); if (mA || hoverP || MS.length) drawOverlay(); if (dirtyFrames > 0) dirtyFrames--; drawnOnce = true; }
        } catch (e) { fail('Drawing the model failed.', e); }
      });
      cv.addEventListener('dblclick', e => { if (meas) return; const p = pickAt(e.clientX, e.clientY); if (p && p.world) focusAt(p.world); else view('fit'); });
      let down = null;
      cv.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; hoverName(null); stage.focus({ preventScroll: true }); });
      // a click that wobbles a few pixels is still a click: it only counts as a drag past MOVE_PX
      cv.addEventListener('pointerup', e => { if (!down) return; const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y) >= MOVE_PX; down = null;
        if (moved || e.button !== 0) return;
        if (!meas) { if (M.items) { const p = pickAt(e.clientX, e.clientY), it = p ? itemOf(p.object) : null; if (it && (e.shiftKey || e.ctrlKey || e.metaKey)) toggleItem(it); else selectItem(it); } return; }
        const p = snapAt(e.clientX, e.clientY);
        if (!p) { toast('Nothing to measure to here. Point at the model, or turn on more snap kinds in the Measure tab.'); return; } addMeasure(p); });
      cv.addEventListener('pointerleave', () => { if (hoverP) showSnap(null); hoverName(null); });
      let pend = false;
      if (M.probe || M.measure || M.hoverName) cv.addEventListener('pointermove', e => { if (pend || e.buttons) return; pend = true; requestAnimationFrame(() => { pend = false;
        if (meas) showSnap(snapAt(e.clientX, e.clientY)); if (!M.probe && !M.hoverName) return;
        const p = pickAt(e.clientX, e.clientY); if (M.hoverName) hoverName(p, e); if (!M.probe) return;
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
      gnote.innerHTML = '<b>The browser paused the 3D view.</b><span>This happens when the computer\'s graphics are busy, after sleep, or when many 3D pages are open. Trying to bring it back…</span>';
      const rb = el('button', 'vz-btn on', 'restart 3D view'); rb.type = 'button'; attachTip(rb, '', ['Restart 3D view', 'Starts the 3D view again now instead of waiting. The model and the view stay as they were.', '']);
      rb.addEventListener('click', () => { clearTimeout(lostTimer); recover('restarted by hand'); }); gnote.append(rb); gnote.classList.add('on'); health();
      clearTimeout(lostTimer); lostTimer = setTimeout(() => recover('rebuilt with a new context'), 2500);
    }
    function onRestored() { clearTimeout(lostTimer); recover('restored by the browser'); }
    function recover(how) { restart(); const l = LOSS[LOSS.length - 1]; if (l) l.fix = how + (safeGfx ? ', safe graphics' : ''); act('3D view ' + how); saveTrail(); gnote.classList.remove('on'); toast('The 3D view is back' + (safeGfx ? ', in safe graphics.' : '.')); health(); }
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
    // slide the orbit centre (and the camera with it) to a point, over 300 ms
    let fw = null;
    function focusAt(w) { if (!controls) return; fw = { from: controls.target.clone(), to: w.clone(), t0: performance.now() }; act('centred on a point'); }
    function stepFocus(now) { if (!fw) return; const t = Math.min(1, (now - fw.t0) / 300), e = 1 - Math.pow(1 - t, 3), nt = fw.from.clone().lerp(fw.to, e), d = nt.clone().sub(controls.target);
      controls.target.copy(nt); cam.position.add(d); if (cam !== persp) persp.position.add(d); if (t >= 1) fw = null; dirty(2); }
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
    function setNav(m, quiet) { nav = m === 'pan' ? 'pan' : 'orbit'; navBs.forEach(b => b.classList.toggle('on', b.dataset.nav === nav)); stage.classList.toggle('vz-nav-pan', nav === 'pan'); applyNav(); setHint();
      if (!quiet) { try { localStorage.setItem(NAVKEY, nav); } catch (e) {} act('drag mode ' + nav); } }
    const zoomMult = e => e.shiftKey ? .25 : e.altKey ? 3 : 1;   // Shift fine, Option/Alt big
    // f < 1 zooms in, f > 1 zooms out, toward the orbit centre
    function zoomBy(f) { if (!started || !controls) return; const t = controls.target;
      if (cam === ortho) { ortho.zoom = Math.min(200, Math.max(.02, ortho.zoom / f)); ortho.updateProjectionMatrix(); }
      else { const off = cam.position.clone().sub(t), d = Math.min(controls.maxDistance, Math.max(controls.minDistance, off.length() * f)); cam.position.copy(t).addScaledVector(off.normalize(), d); }
      controls.update(); dirty(4); }
    function setHint() { if (!M.hint) return; hint.innerHTML = (opt.hint || ((nav === 'pan' ? 'drag empty space to pan · Shift-drag to orbit' : 'drag empty space to orbit · right-drag or Shift-drag to pan') +
      ' · scroll or pinch to zoom · double-click the model to centre on it')) + (M.help ? ' · <b>? how to move</b> lists every control' : ''); }
    function navHelp() { const r = (k, d) => '<div class="vz-hrow"><span class="vz-hk">' + capsHTML(k) + '</span><span>' + d + '</span></div>', h = t => '<div class="vz-hh">' + t + '</div>';
      const o = [h('Turn (orbit)'), r('drag empty space', 'turns the model (with <b>orbit</b> on)'), r('Shift + drag', 'turns the model (with <b>pan</b> on)'), r('one-finger drag', 'on a touch screen, follows the drag choice')];
      if (M.cube) o.push(r('view cube', 'click a face, edge or corner to look from there; drag it to turn; the arrows turn 90°, ⌂ goes home'));
      if (M.autoRotate) o.push(r('auto-rotate · R', 'slowly turns the model'));
      o.push(h('Slide (pan)'), r('right-drag', 'slides the view'), r('Shift + drag', 'slides the view (with <b>orbit</b> on)'), r('drag empty space', 'slides the view (with <b>pan</b> on)'), r('two-finger drag', 'on a touch screen, slides the view'));
      o.push(h('Zoom'), r('scroll · pinch', 'zooms in and out; a trackpad\'s two-finger swipe does too; hold Shift for fine, Option (Alt) for fast'));
      if (M.zoomButtons) o.push(r('zoom + / zoom − · + / − keys', 'same, by button or key; hold the button to keep going'), r('Shift · Option (Alt)', 'add to a zoom button or key: Shift is fine (¼), Option is fast (3×)'));
      if (M.zoomRegion) o.push(r('zoom region · Z', 'drag a box to zoom to it; Option (Alt) + drag does it too'));
      o.push(r('fit · F', 'frames the whole model; double-click empty space does too'), r('double-click the model', 'centres the view on that point, so it turns and zooms around it'));
      if (M.views || M.ortho) { o.push(h('Views')); if (M.views) o.push(r('1–6', 'iso, top, front, right, back, left')); if (M.ortho) o.push(r('O', 'perspective or orthographic')); }
      if (M.maximize) o.push(r('maximize · X', 'fills the window; Esc leaves'));
      if (M.panelToggle && opt.panel !== false) o.push(r('hide panel · P', 'hides or shows the side panel; drag its left edge to resize it'));
      if (M.measure) o.push(h('Measure'), r('measure · M', 'click two points; they snap to vertices, edge midpoints, face centers and edges (turn kinds off in the panel); each measurement is kept'),
        r('see-through · V', 'while measuring, snap to points behind the front surface too'), r('Esc', 'cancels the first point; Esc again stops measuring'));
      if (M.items) o.push(h('Items'), r('click', 'selects the item under the pointer; Esc deselects'), r('Shift / Ctrl / Cmd + click', 'adds an item to the selection, or takes it out'), r('lock · L', 'locks or unlocks the selected items'));
      if (M.items && M.transform) o.push(r('transform · T', 'turns moving, rotating and resizing on or off (off to start)'), r('drag', 'with transform on, moves the selected item on the floor plane'), r('while dragging: Shift', 'locks the move to left ↔ right (X) or back ↕ front (Y)'), r('while dragging: Option', 'moves it up and down'),
        r('while dragging: Cmd', 'turns it in 15° steps; with Shift, 1° steps'), r('drag a face cube', 'resizes that side; Option resizes both sides; Shift resizes evenly in every direction'), r('arrows', 'nudge by 1' + U + '; Shift nudges 10' + U), r('R · Shift + R', 'rotate 15° one way or the other'));
      if (M.items) o.push(r('Delete', 'deletes the selected item'), r('Cmd + Z · Cmd + Shift + Z', 'undo, redo'));
      (opt.helpRows || []).forEach(x => { if (x.length === 1) o.push(h(esc(x[0]))); else o.push(r(x[0], esc(x[1]))); });
      o.push('<div class="vz-hnote">Keys work after you click inside the 3D view, and never while you\'re typing in a field. Esc closes this list.</div>'); return o.join(''); }
    setHint(); stage.classList.toggle('vz-nav-pan', nav === 'pan');
    // Shift flips orbit and pan, so the cursor flips with it
    const shiftCur = e => stage.classList.toggle('vz-shift', !!e.shiftKey); addEventListener('keydown', shiftCur); addEventListener('keyup', shiftCur); stage.addEventListener('pointermove', shiftCur);
    addEventListener('blur', () => stage.classList.remove('vz-shift'));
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
    const barLbl = t => { const s = el('span', 'vz-bar-lbl', esc(t)); s.style.setProperty('--lc', BARCOL[t] || GCOL[t]); attachTip(s, 'cap ' + t.toLowerCase()); return s; };
    const KEYS = {}; let orthoB = null, rotB = null, maxB = null, wfB = null, soB = null, grB = null, bxB = null, meB = null;
    function setMax(on) { host.classList.toggle('max', on); document.body.classList.toggle('vz-maxed', on); if (maxB) { maxB.classList.toggle('on', on); maxB.innerHTML = (on ? 'exit maximize' : 'maximize') + '<kbd>' + (on ? 'esc' : 'X') + '</kbd>'; } act(on ? 'maximized' : 'left maximize'); setTimeout(resize, 30); }
    const vb = bars.view;
    if (M.views || M.ortho || M.autoRotate || M.zoomRegion || M.maximize) vb.append(barLbl('View'));
    let r1 = row(vb);
    if (M.views) { [['iso', '1'], ['top', '2'], ['front', '3'], ['right', '4'], ['back', '5'], ['left', '6'], ['fit', 'F']].forEach(([n, k]) => { btn(r1, n, k, () => view(n)); KEYS[k.toLowerCase()] = () => view(n); }); }
    r1 = row(vb);
    if (M.ortho) { orthoB = btn(r1, 'ortho', 'O', () => setCam(cam !== ortho)); KEYS.o = () => orthoB.click(); }
    if (M.autoRotate) { rotB = btn(r1, 'auto-rotate', 'R', () => { autoRot = !autoRot; if (controls) controls.autoRotate = autoRot; rotB.classList.toggle('on', autoRot); dirty(2); }); KEYS.r = () => rotB.click(); }
    if (M.zoomRegion) { zrB = btn(r1, 'zoom region', 'Z', () => setZR(!zrMode)); KEYS.z = () => zrB.click(); }
    if (M.nav) { const r = row(vb); r.classList.add('vz-seg'); const cap = el('span', 'vz-cap vz-bar-lbl', 'drag'); cap.style.setProperty('--lc', '#c084fc'); attachTip(cap, 'cap drag'); r.append(cap);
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
    if (M.panelToggle && opt.panel !== false) { const pb = btn(vb, 'hide panel', 'P', () => setPanelHidden(!host.classList.contains('vz-hidepanel')), 'panel'); pb.classList.add('vz-panelb', 'vz-push');
      const pbText = h => { pb.innerHTML = (h ? 'show panel' : 'hide panel') + '<kbd>P</kbd>'; pb.classList.toggle('on', h); }; pbText(host.classList.contains('vz-hidepanel')); KEYS.p = () => pb.click();
      function setPanelHidden(h) { host.classList.toggle('vz-hidepanel', h); pbText(h); PS.hide = h || undefined; savePS(); act(h ? 'side panel hidden' : 'side panel shown'); setTimeout(resize, 30); } }
    if (M.maximize) { maxB = btn(vb, 'maximize', 'X', () => setMax(!host.classList.contains('max'))); maxB.classList.add('vz-max'); if (!vb.querySelector('.vz-panelb')) maxB.classList.add('vz-push'); KEYS.x = () => maxB.click();
      maxB.addEventListener('animationend', () => maxB.classList.remove('vz-flash')); }

    if (M.cube) KEYS.home = goHome;
    const db = bars.display;
    if (M.shading || M.wireframe || M.solid || M.grid || M.box || M.exaggerate) db.append(barLbl('Display'));
    let modeSel = null, surfSel = null;
    if (M.shading) { modeSel = select(db, 'shading', (opt.shadingModes || [['model', 'Model colours'], ['clay', 'Clay'], ['normals', 'Normals'], ['xray', 'X-ray']]), 'model', v => setMode(v)); }
    r1 = row(db);
    if (M.wireframe) { wfB = btn(r1, 'wireframe', 'W', () => { wireOn = !wireOn; wfB.classList.toggle('on', wireOn); buildWire(); }); KEYS.w = () => wfB.click();
      const ws = select(r1, '', [['auto', 'auto'], ['edges', 'feature edges'], ['all', 'every triangle']], 'auto', v => { wireAll = v === 'all' ? true : v === 'auto' ? 'auto' : false; if (wireOn) buildWire(); }); attachTip(ws, '', ['Wireframe density', 'Auto draws feature edges, or every triangle when the shape is so smooth that feature edges would show only its outline. Feature edges draws only the creases and outlines; every triangle draws the whole mesh (heavier).', '']);
      const wc = el('input', 'vz-color'); wc.type = 'color'; wc.value = wireCol; r1.append(wc);
      attachTip(wc, '', ['Wireframe colour', 'Pick the colour of the wireframe lines. Remembered in this browser.', '']);
      wc.addEventListener('input', () => { wireCol = wc.value; if (wireGroup) wireGroup.forEach(l => l.material.color.set(wireCol)); dirty(2); try { localStorage.setItem(opt.wireColorKey || 'vz.wireColor', wireCol); } catch (e) {} act('wireframe colour ' + wireCol); }); }
    if (M.solid) { soB = btn(r1, 'solid', 'H', () => { solidOn = !solidOn; soB.classList.toggle('on', solidOn); if (wireOn) buildWire(); else applyMaterials(); }); soB.classList.add('on'); KEYS.h = () => soB.click();
      surfSel = select(r1, '', [['smooth', 'smooth'], ['flat', 'flat']], flat ? 'flat' : 'smooth', v => { flat = v === 'flat'; applyMaterials(); }); attachTip(surfSel, 'surface'); }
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
    if (M.section) { sb.append(barLbl('Section cut'));
      CUTAX.forEach(a => [0, 1].forEach(end => { const lbl = a.toUpperCase() + (end ? ' to' : ' from');
        const i = range(sb, lbl, 0, 1, .01, end ? 1 : 0, U, v => { const k = 'xyz'.indexOf(a), lo = B.min[k], hi = B.max[k];
          cut[a + end] = end ? (v >= hi - 1e-9 ? null : v) : (v <= lo + 1e-9 ? null : v); updateCuts(); }, 'section cut');
        cutIn[a + end] = i; }));
      const cr = row(sb); btn(cr, 'reset', '', resetCuts, 'section cut');
      capSel = select(cr, '', [['filled', 'cut faces: filled'], ['open', 'cut faces: open']], capOn ? 'filled' : 'open', v => setCap(v === 'filled')); attachTip(capSel, 'cut faces'); }

    /* ---------- side panel ---------- */
    let mStat = null, exStat = null, xrB = null;
    function setMeas(on) { meas = !!on; if (meB) meB.classList.toggle('on', meas); stage.classList.toggle('measuring', meas); if (!meas) { mA = null; measEl.dataset.snap = ''; }
      if (xrB) xrB.hidden = !meas; if (seeThru) applyMaterials(); act(meas ? 'measure on' : 'measure off'); updateMeasure(); }
    chipB.addEventListener('click', () => setMeas(false));
    /* ---------- items + selection (from the room editor's Items and Selected tabs): each top-level object in the model is an item ---------- */
    let selMulti = [], selBoxes = [], lkB = null;   // several items selected (Shift / Ctrl / Cmd-click), their outlines, the lock button
    let selObj = null, selBox = null, itemsBody = null, selBody = null, visSaved = null, lockSaved = null;
    // history (the room editor's undo / redo): each step knows how to take itself back and do itself again
    const UNDO = [], REDO = []; let undoB = null, redoB = null;
    function record(label, undoFn, redoFn) { UNDO.push({ label, undoFn, redoFn }); if (UNDO.length > 80) UNDO.shift(); REDO.length = 0; syncUR(); }
    function syncUR() { if (undoB) { undoB.disabled = !UNDO.length; attachTip(undoB, '', ['Undo', UNDO.length ? 'Undo: ' + UNDO[UNDO.length - 1].label + '.' : TIPS.undo[1], TIPS.undo[2]]); }
      if (redoB) { redoB.disabled = !REDO.length; attachTip(redoB, '', ['Redo', REDO.length ? 'Redo: ' + REDO[REDO.length - 1].label + '.' : TIPS.redo[1], TIPS.redo[2]]); } }
    function undo() { const s = UNDO.pop(); if (!s) return; s.undoFn(); REDO.push(s); act('undo ' + s.label); refresh({ refit: false }); syncUR(); }
    function redo() { const s = REDO.pop(); if (!s) return; s.redoFn(); UNDO.push(s); act('redo ' + s.label); refresh({ refit: false }); syncUR(); }
    const putAt = (o, i) => { root.add(o); const c = root.children; c.splice(c.indexOf(o), 1); c.splice(Math.min(i, c.length), 0, o); };
    const items = () => root ? root.children.filter(o => !isHelper(o)) : [];
    const itemOf = o => { for (; o && o.parent && o.parent !== root; o = o.parent); return o && o.parent === root ? o : null; };
    const itemName = (o, i) => o.name || (o.isMesh ? 'Mesh ' : 'Group ') + ((i == null ? items().indexOf(o) : i) + 1);
    function itemBox(o) { const bx = new THREE.Box3(), tmp = new THREE.Box3(); let any = false; o.updateMatrixWorld(true);
      o.traverse(m => { if ((m.isMesh || m.isInstancedMesh) && !isHelper(m) && m.geometry) { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); tmp.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld); bx.union(tmp); any = true; } });
      if (!any) return null; const a = fromW([bx.min.x, bx.min.y, bx.min.z]), b = fromW([bx.max.x, bx.max.y, bx.max.z]);
      const mn = [0, 1, 2].map(k => Math.min(a[k], b[k])), mx = [0, 1, 2].map(k => Math.max(a[k], b[k]));
      if (EX !== 1) { mx[2] = floorZ + (mx[2] - floorZ) / EX; mn[2] = floorZ + (mn[2] - floorZ) / EX; }
      return { min: mn, max: mx, s: mn.map((v, k) => mx[k] - v), c: mn.map((v, k) => (v + mx[k]) / 2), w: bx }; }
    // the selection: one item (selObj), or several when Shift / Ctrl / Cmd-click adds more (selObj is then the last picked)
    const selList = () => (selMulti.length > 1 ? selMulti : selObj ? [selObj] : []).filter(o => o.parent === root);
    function drawSel() { selBoxes.forEach(b => { helpers.remove(b); b.geometry.dispose(); b.material.dispose(); }); selBoxes = [];
      selList().forEach(o => { if (!o.visible) return; const ib = itemBox(o); if (!ib) return; const s = ib.w.getSize(new THREE.Vector3()), c = ib.w.getCenter(new THREE.Vector3());
        const bx = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(Math.max(s.x, 1e-6), Math.max(s.y, 1e-6), Math.max(s.z, 1e-6))), new THREE.LineBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: o === selObj ? .9 : .6, depthTest: false }));
        bx.position.copy(c); bx.renderOrder = 5; bx.userData.vzHelper = true; helpers.add(bx); selBoxes.push(bx); }); drawHandles(); dirty(2); }
    // Shift / Ctrl / Cmd-click: add to or take out of the selection, as the room editor does
    function toggleItem(o) { if (!o || o.parent !== root) return; const l = selList(), i = l.indexOf(o);
      if (i >= 0) { l.splice(i, 1); if (selObj === o) selObj = l[l.length - 1] || null; } else { l.push(o); selObj = o; }
      selMulti = l.length > 1 ? l : []; drawSel(); renderItems(); act((i >= 0 ? 'took out ' : 'added ') + itemName(o));
      if (selBody && opt.panel !== false && !host.classList.contains('vz-hidepanel')) selectTab(selBody._grp, true);
      if (tfOn && l.length && l.every(isLocked)) lockAsk(); if (opt.onSelect) opt.onSelect(selObj, api); }
    function deleteItems(list) { list = list.filter(o => o.parent === root); if (!list.length) return; if (list.length === 1) return deleteItem(list[0]);
      const at = list.map(o => [o, root.children.indexOf(o)]).sort((a, b) => a[1] - b[1]); selectItem(null, true); list.forEach(o => root.remove(o));
      record('delete ' + list.length + ' items', () => at.forEach(([o, i]) => putAt(o, i)), () => list.forEach(o => root.remove(o))); act('deleted ' + list.length + ' items'); refresh({ refit: false }); }
    function setLockMany(list, v) { list = list.filter(o => isLocked(o) !== v); if (!list.length) return; list.forEach(o => { o.userData.vzLocked = v; });
      record((v ? 'lock ' : 'unlock ') + (list.length > 1 ? list.length + ' items' : itemName(list[0])), () => list.forEach(o => { o.userData.vzLocked = !v; }), () => list.forEach(o => { o.userData.vzLocked = v; }));
      act((v ? 'locked ' : 'unlocked ') + list.length); drawSel(); renderItems(); }
    function syncLockB() { if (!lkB) return; const l = selList(), all = !!l.length && l.every(isLocked); lkB.disabled = !l.length;
      lkB.innerHTML = (all ? '🔓 unlock' : '🔒 lock') + '<kbd>L</kbd>'; lkB.classList.toggle('on', all); }
    function selectItem(o, quiet) { if (o && o.parent !== root) o = null; if (o === selObj && selMulti.length < 2) return; selObj = o; selMulti = []; drawSel(); renderItems(); if (o && tfOn && isLocked(o)) lockAsk();
      if (o && !quiet) { act('selected ' + itemName(o)); if (selBody && opt.panel !== false && !host.classList.contains('vz-hidepanel')) selectTab(selBody._grp, true); }
      if (opt.onSelect) opt.onSelect(o, api); }
    function deleteItem(o) { if (!o || o.parent !== root) return; const n = itemName(o), i = root.children.indexOf(o); if (selList().includes(o)) selectItem(null, true); root.remove(o);
      record('delete ' + n, () => putAt(o, i), () => root.remove(o)); act('deleted ' + n); refresh({ refit: false }); }
    function setShown(o, v, quiet) { o.visible = v; if (!quiet) record((v ? 'show ' : 'hide ') + itemName(o), () => { o.visible = !v; }, () => { o.visible = v; }); act((v ? 'showed ' : 'hid ') + itemName(o)); refresh({ refit: false }); }
    const isLocked = o => !!(o && o.userData && o.userData.vzLocked);
    function setLocked(o, v, quiet) { if (!o) return; v = !!v; if (isLocked(o) === v) return; o.userData.vzLocked = v;
      if (!quiet) record((v ? 'lock ' : 'unlock ') + itemName(o), () => { o.userData.vzLocked = !v; }, () => { o.userData.vzLocked = v; }); act((v ? 'locked ' : 'unlocked ') + itemName(o)); drawSel(); renderItems(); }
    function renderItems() { if (M.transform) tfHint(); syncLockB();
      if (itemsBody) { const list = items(); itemsBody.innerHTML = ''; itemsBody.append(el('div', 'vz-note', list.length ? list.length + (list.length > 1 ? ' items' : ' item') + '. Click a row to select it; the eye hides an item. Show all and hide all (lock all and unlock all) change every item at once, and saved state brings back each item\'s own setting from before.' : 'No items. Open a model in the Import tab, or drop a file on the 3D view.'));
        if (list.length) { // the room editor's group bar: show all, hide all, saved state, and how many are hidden
          const nh = list.filter(o => !o.visible).length, same = visSaved && list.every(o => !visSaved.has(o) || visSaved.get(o) === o.visible), gb = row(itemsBody); gb.classList.add('vz-grpvis');
          const setAll = v => { if (!list.some(o => o.visible !== v)) return; const before = new Map(list.map(o => [o, o.visible])), mixed = nh > 0 && nh < list.length;
            if (mixed || !visSaved) visSaved = new Map(before);   // keep the item-by-item setting to come back to: taken when it's mixed, or the first time
            list.forEach(o => o.visible = v); record((v ? 'show all' : 'hide all'), () => before.forEach((x, o) => o.visible = x), () => list.forEach(o => o.visible = v)); act(v ? 'showed all items' : 'hid all items'); refresh({ refit: false }); };
          btn(gb, 'show all', '', () => setAll(true)).classList.toggle('on', !nh); btn(gb, 'hide all', '', () => setAll(false)).classList.toggle('on', nh === list.length);
          const sb = btn(gb, 'saved state', '', () => { if (!visSaved) return; const before = new Map(list.map(o => [o, o.visible])); list.forEach(o => { if (visSaved.has(o)) o.visible = visSaved.get(o); });
            record('saved show/hide state', () => before.forEach((x, o) => o.visible = x), () => list.forEach(o => { if (visSaved.has(o)) o.visible = visSaved.get(o); })); act('saved show/hide state'); refresh({ refit: false }); });
          sb.disabled = !visSaved; sb.classList.toggle('on', !!same); gb.append(el('span', 'vz-mute', nh ? '<b>' + nh + '</b> hidden' : 'all shown'));
          // the same bar for the lock: lock all, unlock all, saved state (each item's own lock from before), and how many are locked
          const nl = list.filter(isLocked).length, lsame = lockSaved && list.every(o => !lockSaved.has(o) || lockSaved.get(o) === isLocked(o)), lb = row(itemsBody); lb.classList.add('vz-grpvis');
          const lockAll = v => { if (!list.some(o => isLocked(o) !== v)) return; const before = new Map(list.map(o => [o, isLocked(o)])), mixed = nl > 0 && nl < list.length;
            if (mixed || !lockSaved) lockSaved = new Map(before);
            const put = m => { m.forEach((x, o) => { o.userData.vzLocked = x; }); }, all = new Map(list.map(o => [o, v]));
            put(all); record(v ? 'lock all' : 'unlock all', () => put(before), () => put(all)); act(v ? 'locked all items' : 'unlocked all items'); drawSel(); renderItems(); };
          btn(lb, 'lock all', '', () => lockAll(true), 'lock all').classList.toggle('on', nl === list.length); btn(lb, 'unlock all', '', () => lockAll(false), 'unlock all').classList.toggle('on', !nl);
          const lsb = btn(lb, 'saved state', '', () => { if (!lockSaved) return; const before = new Map(list.map(o => [o, isLocked(o)])), saved = new Map(list.filter(o => lockSaved.has(o)).map(o => [o, lockSaved.get(o)])), put = m => m.forEach((x, o) => { o.userData.vzLocked = x; });
            put(saved); record('saved lock state', () => put(before), () => put(saved)); act('saved lock state'); drawSel(); renderItems(); }, 'saved lock state');
          lsb.disabled = !lockSaved; lsb.classList.toggle('on', !!lsame); lb.append(el('span', 'vz-mute', nl ? '<b>' + nl + '</b> locked' : 'none locked')); }
        const ls = el('div', 'vz-ilist'); itemsBody.append(ls);
        list.forEach((o, i) => { const ib = itemBox(o), lk = isLocked(o), r = el('div', 'vz-irow' + (selList().includes(o) ? ' on' : '') + (o.visible ? '' : ' off') + (lk ? ' locked' : ''));
          const eye = el('button', 'vz-eye', o.visible ? '👁' : '–'); eye.type = 'button'; eye.setAttribute('aria-label', (o.visible ? 'Hide ' : 'Show ') + itemName(o, i)); attachTip(eye, 'item eye');
          eye.addEventListener('click', e => { e.stopPropagation(); setShown(o, !o.visible); });
          const lb = el('button', 'vz-lk ' + (lk ? 'is-locked' : 'is-free'), lk ? '🔒' : '🔓'); lb.type = 'button'; lb.setAttribute('aria-label', (lk ? 'Unlock ' : 'Lock ') + itemName(o, i));
          attachTip(lb, '', lk ? ['Locked', 'It can\'t be moved or snapped. Click to unlock.', ''] : ['Unlocked', 'Free to move. Click to lock its position.', '']);
          lb.addEventListener('click', e => { e.stopPropagation(); setLocked(o, !lk); });
          const nm = el('span', 'vz-iname'); nm.textContent = itemName(o, i); const sz = el('span', 'vz-isub'); sz.textContent = ib ? ib.s.map(v => fmt(v, 1)).join(' × ') + U : 'empty';
          r.append(eye, lb, nm); if (lk) r.append(el('span', 'vz-ilock', '· locked')); r.append(sz); r.addEventListener('click', e => (e.shiftKey || e.ctrlKey || e.metaKey) ? toggleItem(o) : selectItem(o)); ls.append(r); }); }
      if (selBody) { const o = selObj, key = o ? [selList().map(x => x.uuid + isLocked(x) + x.visible).join(','), o.name, tfOn].join('|') : '';
        if (o && selBody._key === key && selBody._upd) { selBody._upd(); return; }   // same item: update the readouts in place, so a field being edited (and its spinner) keeps working
        selBody.innerHTML = ''; selBody._key = key; const ups = []; selBody._upd = () => ups.forEach(f => f());
        const many = selList(); if (many.length > 1) { // the room editor's panel for several objects
          selBody.append(el('div', 'vz-note', '<b>' + many.length + ' items selected.</b> Shift-, Ctrl- or Cmd-click items in the 3D view or in the Items tab to add or remove them. With transform on, drag any one to move them all; arrows nudge, R rotates them together. Delete removes them, Esc clears the selection.'));
          const ls = el('div', 'vz-ilist'); selBody.append(ls);
          many.forEach(x => { const ib = itemBox(x), r = el('div', 'vz-irow' + (x === selObj ? ' on' : '') + (isLocked(x) ? ' locked' : '')), nm = el('span', 'vz-iname'); nm.textContent = itemName(x) + (x === selObj ? ' (last picked)' : '');
            const sz = el('span', 'vz-isub'); sz.textContent = ib ? ib.s.map(v => fmt(v, 1)).join(' × ') + U : 'empty'; r.append(nm); if (isLocked(x)) r.append(el('span', 'vz-ilock', '· locked')); r.append(sz); r.addEventListener('click', () => selectItem(x)); ls.append(r); });
          const ra = row(selBody); [['⟲ 15°', -15, 'turn left'], ['⟳ 15°', 15, 'turn right']].forEach(([t, a, tk]) => { const b = btn(ra, t, '', () => turnItem(a), tk); b.disabled = !canMoveAny(); });
          const all = many.every(isLocked); btn(ra, all ? '🔓 unlock all' : '🔒 lock all', '', () => setLockMany(many, !all), 'lock selection');
          const rb = row(selBody); btn(rb, 'clear selection', 'Esc', () => selectItem(null), 'deselect'); const db = btn(rb, 'delete all', '', () => deleteItems(many), 'delete item'); db.classList.add('vz-danger'); return; }
        if (!o) { selBody.append(el('div', 'vz-note', 'Nothing selected. Click an item in the 3D view or in the Items tab.')); return; }
        const ib = itemBox(o); let tris = 0; o.traverse(m => { if ((m.isMesh || m.isInstancedMesh) && m.geometry && m.geometry.attributes.position) { const g = m.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3 * (m.isInstancedMesh ? m.count : 1); } });
        const nr = row(selBody, 'name'), ni = el('input', 'vz-text'); ni.type = 'text'; ni.value = o.name || ''; ni.placeholder = itemName(o); nr.append(ni); attachTip(nr, '', ['Name', 'The name of this item, shown in the Items tab and when you point at it. Press Enter or click away to apply.', '']);
        ni.addEventListener('change', () => { const was = o.name, now = ni.value.trim(); if (was === now) return; o.name = now; record('rename ' + (was || itemName(o)), () => { o.name = was; }, () => { o.name = now; }); act('renamed an item'); renderItems(); }); ni.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') ni.blur(); });
        const st = el('div', 'vz-stats'), stU = () => { const ib = itemBox(o); st.innerHTML = ib ? 'size <b>' + ib.s.map(v => fmt(v, 1)).join(' × ') + esc(U) + '</b> (X × Y × Z)<br>centre <b>' + ib.c.map(v => fmt(v, 1)).join(', ') + '</b><br>from <b>' + ib.min.map(v => fmt(v, 1)).join(', ') + '</b> to <b>' + ib.max.map(v => fmt(v, 1)).join(', ') + '</b><br>triangles <b>' + Math.round(tris).toLocaleString() + '</b>' + (o.visible ? '' : '<br><span class="vz-warn">hidden</span>') : 'This item has no geometry.'; }; stU(); ups.push(stU); selBody.append(st);
        const cr = row(selBody), cb = (lbl, v, fn, tip) => { const l = el('label', 'vz-chk'), c = el('input'); c.type = 'checkbox'; c.checked = v; c.addEventListener('change', () => fn(c.checked)); l.append(c, document.createTextNode(' ' + lbl)); cr.append(l); attachTip(l, '', tip); };
        cb('Visible', o.visible, v => setShown(o, v), ['Visible', 'Untick to hide this item. A hidden item is left out of fit, measure and export.', '']);
        cb('Locked', isLocked(o), v => setLocked(o, v), ['Locked', 'Lock this item so it cannot be dragged.', '']);
        if (M.transform && ib) tfFields(o, ups);
        const r1 = row(selBody); btn(r1, o.visible ? 'hide' : 'show', '', () => setShown(o, !o.visible), 'item eye');
        if (ib) { btn(r1, 'centre on it', '', () => { const b = itemBox(o); if (b) focusAt(b.w.getCenter(new THREE.Vector3())); }); btn(r1, 'fit to it', '', () => fitItem(o)); }
        const r2 = row(selBody), db = btn(r2, 'delete', '', () => deleteItem(o), 'delete item'); db.classList.add('vz-danger');
        btn(r2, 'deselect', 'Esc', () => selectItem(null)); }
    }
    /* ---------- transform: move, rotate and resize the selected item, as Room Layout 3D does ----------
       Drag the selected item to move it on the floor plane. Hold a key after you start dragging to change what the drag does:
       Shift keeps one direction (X or Y, whichever the mouse moves along more), Option/Alt moves it up and down, Cmd/Ctrl turns it
       in 15° steps (with Shift, 1°). Changing keys mid-drag carries on from where the item is. A small cube floats outside each face:
       drag one to move that face (the opposite face stays put; Option moves both sides). Arrows nudge, R / Shift+R rotate 15°.
       A locked item can't be moved, turned or resized. Every change goes into undo. */
    const MOVE_HINT = 'Drag to move. While dragging, hold Shift to keep one direction, Option to move up/down, Cmd to rotate (Shift+Cmd 1°).';
    const DRAG_KEYS = 'Shift: lock direction · Option: up/down · Cmd: rotate (Shift+Cmd 1°)';
    const AXW = new THREE.Vector3(...toW([1, 0, 0])), AYW = new THREE.Vector3(...toW([0, 1, 0])), D2R = Math.PI / 180;
    const movable = () => selList().filter(o => o.visible && !isLocked(o));
    const canMoveAny = () => !!(M.transform && M.items && tfOn && !meas && movable().length);   // drag, arrows and R work on every unlocked selected item
    const canMove = () => !!(M.transform && M.items && tfOn && selMulti.length < 2 && selObj && selObj.parent === root && selObj.visible && !isLocked(selObj) && !meas);
    const tSnap = o => ({ p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone(), r: o.userData.vzRot || 0 });
    const tPut = (o, t) => { o.position.copy(t.p); o.quaternion.copy(t.q); o.scale.copy(t.s); o.userData.vzRot = t.r; o.updateMatrixWorld(true); };
    const toLoc = w => w.clone().divide(root.scale);   // a world move -> a move in the model root (root only scales the up axis)
    const norm360 = a => ((a % 360) + 360) % 360;
    function tCommit(o, before, label) { const after = tSnap(o); if (before.p.equals(after.p) && before.q.equals(after.q) && before.s.equals(after.s)) return;
      record(label, () => tPut(o, before), () => tPut(o, after)); act(label); refresh({ refit: false }); }
    const snapG = list => list.map(o => [o, tSnap(o)]);
    function tCommitG(before, label) { const after = before.map(([o]) => [o, tSnap(o)]); if (after.every(([o, a], i) => { const b = before[i][1]; return a.p.equals(b.p) && a.q.equals(b.q) && a.s.equals(b.s); })) return;
      record(label, () => before.forEach(([o, t]) => tPut(o, t)), () => after.forEach(([o, t]) => tPut(o, t))); act(label); refresh({ refit: false }); }
    function groupCentreW(list) { const bx = new THREE.Box3(); list.forEach(o => { const ib = itemBox(o); if (ib) bx.union(ib.w); }); return bx.isEmpty() ? null : bx.getCenter(new THREE.Vector3()); }
    // turn every item about one centre (each item about its own when it is alone), clockwise seen from above
    function turnGroup(bases, deg, cL) { const q = new THREE.Quaternion().setFromAxisAngle(UPW, -deg * D2R);
      bases.forEach(([o, b]) => { o.quaternion.copy(q).multiply(b.q); o.position.copy(b.p).sub(cL).applyQuaternion(q).add(cL); o.userData.vzRot = norm360(b.r + deg); o.updateMatrixWorld(true); }); }
    const label1 = (list, verb) => verb + ' ' + (list.length > 1 ? list.length + ' items' : itemName(list[0]));
    function tStatus(t) { if (!M.hint) return; if (t) hint.textContent = t; else setHint(); }
    function tfHint() { if (tdrag) return; tStatus(canMoveAny() ? MOVE_HINT : ''); }
    // the item's own box (in its local frame), its centre, and for each local axis the size and the direction in the world
    function tFrame(o) { o.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(o.matrixWorld).invert(), m4 = new THREE.Matrix4(), bx = new THREE.Box3(), t = new THREE.Box3(); let any = false;
      o.traverse(m => { if ((m.isMesh || m.isInstancedMesh) && !isHelper(m) && m.geometry) { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); t.copy(m.geometry.boundingBox).applyMatrix4(m4.multiplyMatrices(inv, m.matrixWorld)); bx.union(t); any = true; } });
      if (!any) return null; const c = bx.getCenter(new THREE.Vector3()), ax = [], size = [];
      for (let k = 0; k < 3; k++) { const a = c.clone(), b = c.clone(); a.setComponent(k, bx.min.getComponent(k)); b.setComponent(k, bx.max.getComponent(k)); const wa = o.localToWorld(a), wb = o.localToWorld(b);
        size.push(wa.distanceTo(wb)); ax.push(new THREE.Vector3().setFromMatrixColumn(o.matrixWorld, k).normalize()); }
      // which local axis is width (closest to X), depth (Y) and height (up)
      const hk = [0, 1, 2].sort((a, b) => Math.abs(ax[b].dot(UPW)) - Math.abs(ax[a].dot(UPW)))[0], rest = [0, 1, 2].filter(k => k !== hk), wk = Math.abs(ax[rest[0]].dot(AXW)) >= Math.abs(ax[rest[1]].dot(AXW)) ? rest[0] : rest[1], dk = rest.find(k => k !== wk);
      return { box: bx, c, ax, size, wk, dk, hk }; }
    function turnBy(o, deg, base) { base = base || tSnap(o); tPut(o, base); const ib = itemBox(o); if (!ib) return; const c = root.worldToLocal(ib.w.getCenter(new THREE.Vector3()));
      const q = new THREE.Quaternion().setFromAxisAngle(UPW, -deg * D2R);   // positive turns clockwise seen from above, as in the room editor
      o.quaternion.copy(q).multiply(base.q); o.position.copy(base.p).sub(c).applyQuaternion(q).add(c); o.userData.vzRot = norm360(base.r + deg); o.updateMatrixWorld(true); }
    // scale the item about a point of its own (local frame) that stays where it is; f is [fx, fy, fz] on its local axes
    function scaleAbout(o, f, anchor, base) { tPut(o, base); const a0 = o.localToWorld(anchor.clone()); o.scale.set(base.s.x * f[0], base.s.y * f[1], base.s.z * f[2]); o.updateMatrixWorld(true);
      o.position.add(toLoc(a0.sub(o.localToWorld(anchor.clone())))); o.updateMatrixWorld(true); }
    function turnItem(deg) { if (!canMoveAny()) return; const list = movable(), c = groupCentreW(list); if (!c) return; const b = snapG(list); turnGroup(b, deg, root.worldToLocal(c.clone())); tCommitG(b, label1(list, 'rotate') + ' ' + (deg > 0 ? '+' : '') + deg + '°'); }
    function moveGroup(list, dW, label) { const b = snapG(list); list.forEach(o => { o.position.add(toLoc(dW)); o.updateMatrixWorld(true); }); tCommitG(b, label); }
    function moveItem(o, dW, label) { const b = tSnap(o); o.position.add(toLoc(dW)); o.updateMatrixWorld(true); tCommit(o, b, label); }
    // Resize handles: a small cube on each face of the selected item, floating just outside it so grabbing the item still moves it
    let hMats = null; const hGeo = () => hMats.g;
    function drawHandles() { if (handleG) { helpers.remove(handleG); handleG = null; } if (!canMove() || tdrag && !tdrag.handle) { dirty(2); return; }
      const o = selObj, fr = tFrame(o); if (!fr) return;
      if (!hMats) hMats = { n: new THREE.MeshBasicMaterial({ color: 0x00e5ff, depthTest: false, transparent: true }), hot: new THREE.MeshBasicMaterial({ color: 0xfa9938, depthTest: false, transparent: true }), g: new THREE.BoxGeometry(1, 1, 1) };
      const s = Math.max(B.r * .012, Math.min(B.r * .04, Math.max(...fr.size) * .06)), gap = s * 1.3, q = o.getWorldQuaternion(new THREE.Quaternion());
      handleG = new THREE.Group(); handleG.userData.vzHelper = true; handleG.name = 'vz-handles';
      [0, 1, 2].forEach(k => [1, -1].forEach(sign => { const p = fr.c.clone(); p.setComponent(k, sign > 0 ? fr.box.max.getComponent(k) : fr.box.min.getComponent(k));
        const hot = handleHot && handleHot.k === k && handleHot.sign === sign, m = new THREE.Mesh(hGeo(), hot ? hMats.hot : hMats.n);
        m.position.copy(o.localToWorld(p)).addScaledVector(fr.ax[k], sign * gap); m.quaternion.copy(q); m.scale.setScalar(s); m.renderOrder = 40;
        m.userData = { vzHelper: true, handle: { k, sign, up: k === fr.hk } }; m.userData.u = fr.ax[k].clone(); handleG.add(m); }));
      helpers.add(handleG); handleFacing(); dirty(2); }
    // a handle whose axis points at the camera can't be pulled, so it is hidden for that view
    function handleFacing() { const v = cam.getWorldDirection(new THREE.Vector3()); handleG.children.forEach(m => { m.visible = Math.abs(m.userData.u.dot(v)) < .9; }); }
    function handleAt(cx, cy) { if (!handleG) return null; handleFacing(); const r = renderer.domElement.getBoundingClientRect(); ndc.set((cx - r.left) / r.width * 2 - 1, -(cy - r.top) / r.height * 2 + 1); rc.setFromCamera(ndc, cam);
      const h = rc.intersectObjects(handleG.children.filter(m => m.visible), false)[0]; return h ? h.object : null; }
    const rayAt = (cx, cy) => { const r = renderer.domElement.getBoundingClientRect(); ndc.set((cx - r.left) / r.width * 2 - 1, -(cy - r.top) / r.height * 2 + 1); rc.setFromCamera(ndc, cam); return rc.ray; };
    function tSizes(o) { const fr = tFrame(o); return fr ? L(fr.size[fr.wk]) + ' wide × ' + L(fr.size[fr.dk]) + ' deep × ' + L(fr.size[fr.hk] / EX) + ' high' : ''; }
    function startTDrag(e) {
      if (!M.transform || e.button !== 0 || e.altKey || e.ctrlKey || e.metaKey || zrMode || meas || !canMoveAny() || !renderer || e.target !== renderer.domElement) return;
      const o = selObj, hm = canMove() ? handleAt(e.clientX, e.clientY) : null; if (e.shiftKey && !hm) return;   // Shift-drag elsewhere pans; on a face cube it resizes evenly
      if (hm) { const hd = hm.userData.handle, fr = tFrame(o); if (!fr) return; const an = fr.c.clone(); an.setComponent(hd.k, hd.sign > 0 ? fr.box.min.getComponent(hd.k) : fr.box.max.getComponent(hd.k));
        tdrag = { o, handle: hd, u: fr.ax[hd.k].clone(), p0: hm.position.clone(), H: fr.size[hd.k], anchor: an, centre: fr.c.clone(), base: tSnap(o), before: tSnap(o), down: [e.clientX, e.clientY], id: e.pointerId };
        handleHot = hd; drawHandles(); }
      else { const mv = movable(), hit = pickAll(e.clientX, e.clientY, 24).find(h => mv.includes(itemOf(h.object))); if (!hit) return;   // a selected item can be grabbed even where something is in front of it; a locked one turns the view
        tdrag = { o: itemOf(hit.object), group: mv, gp: hit.world.clone(), before: snapG(mv), down: [e.clientX, e.clientY], id: e.pointerId, mode: null }; }
      e.preventDefault(); e.stopPropagation(); stage.setPointerCapture(e.pointerId); hoverName(null); stage.focus({ preventScroll: true }); stage.classList.add('vz-moving'); }
    function moveTDrag(e) { const d = tdrag; if (!d || e.pointerId !== d.id) return false; e.stopPropagation();
      if (!d.moved && Math.hypot(e.clientX - d.down[0], e.clientY - d.down[1]) < (d.handle ? 3 : MOVE_PX)) return true;   // a click that wobbles a pixel or two is still a click
      const o = d.o, ray = rayAt(e.clientX, e.clientY); let msg = '';
      if (d.handle) { const hd = d.handle, w0 = d.p0.clone().sub(ray.origin), b = d.u.dot(ray.direction), dd = d.u.dot(w0), ee = ray.direction.dot(w0), den = 1 - b * b; if (den < 1e-4) return true;
        const t = (b * ee - dd) / den, sym = e.altKey, MIN = Math.max(d.H * .01, 1e-6); if (d.H < 1e-9) return true;
        const size = Math.max(MIN, d.H + hd.sign * t * (sym ? 2 : 1)), even = e.shiftKey, f = even ? [size / d.H, size / d.H, size / d.H] : [1, 1, 1]; f[hd.k] = size / d.H;
        scaleAbout(o, f, sym ? d.centre : d.anchor, d.base); d.moved = true; drawSel(); renderItems();
        tStatus(itemName(o) + ': ' + tSizes(o) + (even ? ' (evenly, ' + Math.round(size / d.H * 100) + '%)' : '') + (sym ? ' (both sides)' : '') + ' · Shift: evenly · Option: both sides'); return true; }
      const mode = (e.metaKey || e.ctrlKey) ? 'rot' : e.altKey ? 'up' : 'floor';
      if (d.mode !== mode) { const first = !d.mode; d.mode = mode; d.base = snapG(d.group); d.px = first ? d.down[0] : e.clientX; d.py = first ? d.down[1] : e.clientY; d.lockAxis = null;
        const gc = groupCentreW(d.group), gp = first ? d.gp : gc || d.gp; d.gp0 = gp.clone(); d.start = null; d.cL = root.worldToLocal((gc || gp).clone());
        if (mode === 'floor') { d.plane = new THREE.Plane().setFromNormalAndCoplanarPoint(UPW, gp); const q = new THREE.Vector3(); if (first) d.start = gp.clone(); else if (ray.intersectPlane(d.plane, q)) d.start = q.clone(); }
        if (mode === 'up') { const n = cam.getWorldDirection(new THREE.Vector3()); n.addScaledVector(UPW, -n.dot(UPW)); if (n.lengthSq() < 1e-6) n.copy(AYW); n.normalize();
          d.plane = new THREE.Plane().setFromNormalAndCoplanarPoint(n, gp); const q = new THREE.Vector3(); if (ray.intersectPlane(d.plane, q)) d.start = q.clone(); } }
      if (mode === 'floor') { const p = new THREE.Vector3(); if (!d.start || !ray.intersectPlane(d.plane, p)) return true;
        const dW = p.sub(d.start); let a = dW.dot(AXW), b = dW.dot(AYW);
        if (!e.shiftKey) d.lockAxis = null;
        else { // pick the axis that runs closest to the way the mouse has moved on screen since the drag began, and keep it until Shift is let go
          const mx = e.clientX - d.px, my = e.clientY - d.py;
          if (!d.lockAxis && Math.hypot(mx, my) > 6) { const r = renderer.domElement.getBoundingClientRect(), scr = v => { const q = v.clone().project(cam); return [q.x * r.width / 2, -q.y * r.height / 2]; }, s0 = scr(d.gp0);
            const along = A => { const s1 = scr(d.gp0.clone().add(A.clone().multiplyScalar(B.r * .1))), vx = s1[0] - s0[0], vy = s1[1] - s0[1], Ln = Math.hypot(vx, vy) || 1; return Math.abs((vx * mx + vy * my) / Ln); };
            d.lockAxis = along(AXW) >= along(AYW) ? 'x' : 'y'; }
          if (d.lockAxis === 'x') b = 0; else if (d.lockAxis === 'y') a = 0; else { a = 0; b = 0; }
          msg = d.lockAxis === 'x' ? 'locked to left ↔ right (X)' : d.lockAxis === 'y' ? 'locked to back ↕ front (Y)' : 'Shift: move the mouse to pick a direction'; }
        const dL = toLoc(AXW.clone().multiplyScalar(a).addScaledVector(AYW, b)); d.base.forEach(([x, t]) => { tPut(x, t); x.position.add(dL); x.updateMatrixWorld(true); }); }
      else if (mode === 'up') { const p = new THREE.Vector3(); if (!d.start || !ray.intersectPlane(d.plane, p)) return true;
        const dL = toLoc(UPW.clone().multiplyScalar(p.sub(d.start).dot(UPW))); d.base.forEach(([x, t]) => { tPut(x, t); x.position.add(dL); x.updateMatrixWorld(true); }); const ib = itemBox(o); msg = 'up ↕ down · elevation ' + (ib ? L(ib.min[2]) + U : ''); }
      else { const step = e.shiftKey ? 1 : 15, ang = Math.round((e.clientX - d.px) * .5 / step) * step; turnGroup(d.base, ang, d.cL);
        msg = 'rotating ' + (ang > 0 ? '+' : '') + ang + '° · now ' + Math.round(o.userData.vzRot || 0) + '°'; }
      if (!d.moved) { d.moved = true; if (handleG) { helpers.remove(handleG); handleG = null; } } drawSel(); renderItems();
      tStatus((msg ? msg + ' · ' : '') + DRAG_KEYS); return true; }
    function endTDrag(e) { const d = tdrag; if (!d || e.pointerId !== d.id) return false; e.stopPropagation(); tdrag = null; handleHot = null; stage.classList.remove('vz-moving');
      if (d.moved) { if (d.handle) tCommit(d.o, d.before, 'resize ' + itemName(d.o)); else tCommitG(d.before, label1(d.group, 'move')); } drawSel(); tfHint(); return true; }
    if (M.transform && M.items) {
      stage.addEventListener('pointerdown', startTDrag, true);
      let tPend = null;
      stage.addEventListener('pointermove', e => { if (moveTDrag(e)) return; if (e.buttons || !canMoveAny() || !renderer || e.target !== renderer.domElement) { stage.classList.remove('vz-grabit', 'vz-rs-ew', 'vz-rs-ns'); return; }
        const first = !tPend; tPend = e; if (first) requestAnimationFrame(() => { const e2 = tPend; tPend = null; if (!canMoveAny() || tdrag) return; tHover(e2); }); }, true);
      const tHover = e => {
        const mv = movable(), hm = canMove() ? handleAt(e.clientX, e.clientY) : null, grab = !hm && !e.altKey && pickAll(e.clientX, e.clientY, 24).some(h => mv.includes(itemOf(h.object)));
        stage.classList.toggle('vz-rs-ns', !!hm && hm.userData.handle.up); stage.classList.toggle('vz-rs-ew', !!hm && !hm.userData.handle.up); stage.classList.toggle('vz-grabit', grab); };
      stage.addEventListener('pointerup', endTDrag, true); stage.addEventListener('pointercancel', endTDrag, true); }
    // Arrows follow the screen: right moves right as you see it, up moves away from you, along whichever axis is closest to that in this view
    function nudgeKey(e) { if (!canMoveAny()) return false; const k = e.key;
      if (k === 'r' || k === 'R') { turnItem(e.shiftKey ? -15 : 15); return true; }
      const scr = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[k]; if (!scr) return false;
      const f = cam.getWorldDirection(new THREE.Vector3()); f.addScaledVector(UPW, -f.dot(UPW));
      if (f.lengthSq() < 1e-6) { f.copy(cam.up).applyQuaternion(cam.quaternion); f.addScaledVector(UPW, -f.dot(UPW)); if (f.lengthSq() < 1e-6) f.copy(AYW); }
      const ax = v => Math.abs(v.dot(AXW)) >= Math.abs(v.dot(AYW)) ? AXW.clone().multiplyScalar(Math.sign(v.dot(AXW))) : AYW.clone().multiplyScalar(Math.sign(v.dot(AYW)));
      const fw = ax(f), rt = ax(f.clone().cross(UPW)), step = e.shiftKey ? 10 : 1;
      const mv = movable(); moveGroup(mv, rt.multiplyScalar(scr[0] * step).add(fw.multiplyScalar(scr[1] * step)), label1(mv, 'nudge')); return true; }
    // the Selected tab's fields, as the room editor's: X, Y, elevation, width, depth, height, rotation, scale
    function tfFields(o, ups) { if (!tFrame(o)) return; const lk = isLocked(o), box = el('div', 'vz-tfields'); selBody.append(box);
      const num = v => String(+(+v).toFixed(Math.max(DEC, 2)));
      const fld = (lbl, get, tip, apply) => { const l = el('label', 'vz-tf'), s = el('span', '', esc(lbl)), i = el('input', 'vz-text'); i.type = 'number'; i.step = 'any'; i.disabled = lk || !tfOn;
        const show = () => { if (document.activeElement !== i || tdrag) i.value = num(get()); }; i.value = num(get()); ups.push(show);
        i.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') i.blur(); });
        i.addEventListener('blur', () => { i.value = num(get()); });
        i.addEventListener('change', () => { const n = parseFloat(i.value); if (!isFinite(n)) { i.value = num(get()); return; } if (Math.abs(n - get()) > 1e-9) apply(n); });
        l.append(s, i); box.append(l); attachTip(l, '', [lbl, tip + (lk ? ' Unlock the item to change it.' : !tfOn ? ' Turn on transform (T) in the View bar to change it.' : ''), '']); };
      const ibC = k => { const b = itemBox(o); return b ? (k === 2 ? b.min[2] : b.c[k]) : 0; };
      const mv = (k, n) => { const dm = [0, 0, 0]; dm[k] = n - ibC(k); moveItem(o, new THREE.Vector3(...toW(dm)).multiply(root.scale), 'move ' + itemName(o)); };
      fld('X', () => ibC(0), 'X: distance from the origin to the item\'s centre, left to right' + U + '.', n => mv(0, n));
      fld('Y', () => ibC(1), 'Y: distance from the origin to the item\'s centre, front to back' + U + '.', n => mv(1, n));
      fld('Elevation', () => ibC(2), 'Elevation: height of the item\'s bottom above the origin' + U + '.', n => mv(2, n));
      const which = { w: 'wk', d: 'dk', h: 'hk' }, sz = a => { const fr = tFrame(o); return fr ? fr.size[fr[which[a]]] / (a === 'h' ? EX : 1) : 0; };
      const sizeF = (lbl, a, tip) => fld(lbl, () => sz(a), tip, n => { if (n <= 0) return renderItems(); const fr = tFrame(o), b = tSnap(o), f = [1, 1, 1]; f[fr[which[a]]] = n / sz(a); scaleAbout(o, f, fr.c, b); tCommit(o, b, 'resize ' + itemName(o)); });
      sizeF('Width', 'w', 'Width: left to right, before rotation.'); sizeF('Depth', 'd', 'Depth: front to back, before rotation.'); sizeF('Height', 'h', 'Height: bottom to top.');
      fld('Rotation (°)', () => o.userData.vzRot || 0, 'Rotation in degrees, clockwise seen from above. R rotates 15° at a time.', n => { const b = tSnap(o); turnBy(o, n - (o.userData.vzRot || 0), b); tCommit(o, b, 'rotate ' + itemName(o)); });
      if (!o.userData.vzS0) o.userData.vzS0 = o.scale.clone();
      const pct = () => o.scale.x / (o.userData.vzS0.x || 1) * 100;
      fld('Scale (%)', pct, 'Scale: 100% is the item\'s own size, as it was opened. Changes every side together, about the centre.', n => { if (n <= 0) return renderItems(); const b = tSnap(o), r = n / pct(); scaleAbout(o, [r, r, r], tFrame(o).c, b); tCommit(o, b, 'scale ' + itemName(o)); });
      const ra = row(selBody); [['⟲ 15°', -15, 'turn left'], ['⟳ 15°', 15, 'turn right']].forEach(([t, a, tk]) => { const b = btn(ra, t, '', () => turnItem(a), tk); b.disabled = lk || !tfOn; });
      const fb = btn(ra, 'drop to floor', '', () => { const others = items().filter(x => x !== o && x.visible).map(itemBox).filter(Boolean), fl = others.length ? Math.min(...others.map(x => x.min[2])) : 0; mv(2, fl); }, 'to floor'); fb.disabled = lk || !tfOn;
      const rb = btn(ra, 'reset size', '', () => { const b = tSnap(o), s0 = o.userData.vzS0; scaleAbout(o, [s0.x / o.scale.x, s0.y / o.scale.y, s0.z / o.scale.z], tFrame(o).c, b); tCommit(o, b, 'reset size of ' + itemName(o)); }, 'reset size'); rb.disabled = lk || !tfOn; }
    // A locked item can't be moved: say so, with a button that unlocks it (undoable)
    function lockAsk() { const l = selList(); if (!l.length || !l.every(isLocked)) return;
      toast((l.length > 1 ? 'The ' + l.length + ' selected items are locked, so they' : itemName(l[0]) + ' is locked, so it') + ' can\'t be moved, rotated or resized.', 9000, { label: 'unlock', fn: () => setLockMany(l, false) }); }
    function setTF(on) { tfOn = !!on; if (tfB) tfB.classList.toggle('on', tfOn); act(tfOn ? 'transform on' : 'transform off'); stage.classList.remove('vz-grabit', 'vz-rs-ew', 'vz-rs-ns'); drawSel(); renderItems();
      if (!tfOn) { tfHint(); return; }
      if (!selList().length) toast('Transform is on. Click an item to select it, then drag it to move it, or drag a cube on a face to resize it.'); else lockAsk(); }
    function fitItem(o) { const ib = itemBox(o); if (!ib || !controls) return; const keep = B; B = { min: ib.min, max: ib.max, c: ib.c, s: ib.s, r: Math.max(1e-6, Math.hypot(...ib.s) / 2) }; view('fit'); B = keep; act('fit to ' + itemName(o)); }
    if (M.items) { KEYS.delete = KEYS.backspace = () => deleteItems(selList());
      // ↶ undo / ↷ redo in the View bar, before hide panel, as in the room editor's toolbar
      const ur = row(bars.view), pushB = bars.view.querySelector('.vz-push'); if (pushB) bars.view.insertBefore(ur, pushB);
      if (M.transform) { tfB = btn(ur, 'transform', 'T', () => setTF(!tfOn), 'transform'); tfB.classList.toggle('on', tfOn); KEYS.t = () => tfB.click(); }
      lkB = btn(ur, '🔒 lock', 'L', () => { const l = selList(); if (!l.length) return toast('Select an item first: click it in the 3D view, or Shift-click to select several.'); setLockMany(l, !l.every(isLocked)); }, 'lock selection'); KEYS.l = () => { if (!lkB.disabled) lkB.click(); }; syncLockB();
      undoB = btn(ur, '↶ undo', '', undo, 'undo'); redoB = btn(ur, '↷ redo', '', redo, 'redo'); syncUR();
      if (opt.panel !== false) { itemsBody = grp('Items', '#00e5ff', null, 'everything in the view, one row per item. Click a row to select it; the eye hides it or shows it again.');
        selBody = grp('Selected', '#60a5fa', null, 'the item you clicked, in the 3D view or in the Items tab: its name, size and position, and buttons to hide, centre on, fit to or delete it.'); } }

    if (opt.panel !== false && (M.measure || M.stats)) { const g = grp(opt.measureTitle || 'Measure', '#5eead4', null, M.measure ? 'the distances you have measured and which points measure snaps to. Click two points in the 3D view to add one.' + (M.stats ? ' Also the model size, triangles and vertices.' : '') : 'the model size, triangles and vertices.');
      if (M.measure) { const r = row(g); meB = btn(r, 'measure', 'M', () => setMeas(!meas)); KEYS.m = () => meB.click();
        btn(r, 'clear all', '', clearMeasures, 'measurements');
        const ss = grp('Snap to', null, g, 'which points measure snaps to on the triangle under the pointer: vertices, edge midpoints, face centers, anywhere along an edge, and anywhere on a face. Saved in this browser.');
        const sr = row(ss); sr.classList.add('vz-snaprow'); attachTip(sr, 'snap');
        SNAPK.forEach(([k, word]) => { const lb = el('label', 'vz-chk'), c = el('input'); c.type = 'checkbox'; c.checked = !!snapOn[k];
          c.addEventListener('change', () => { snapOn[k] = c.checked; try { localStorage.setItem(SKEY, JSON.stringify(snapOn)); } catch (e) {} });
          lb.style.setProperty('--sc', '#' + SNAPCOL[k].toString(16).padStart(6, '0')); lb.append(c, document.createTextNode(word)); sr.append(lb); });
        const ml = grp('Measurements', null, g, 'every measurement in this view: the total distance, then the x, y and z parts.'); mSub = ml.parentNode; mSub._pane = g._grp;
        mList = el('div', 'vz-mlist'); ml.append(mList); renderMeasList();
        mList.addEventListener('click', e => { const b = e.target.closest('.vz-mx'); if (!b) return; MS.splice(+b.dataset.i, 1); hideTip(); act('measurement removed'); updateMeasure(); }); }
      if (M.stats) { const sz = grp('Model size', null, g, 'the size of the model, where it sits, and how many meshes, triangles and vertices it has.'); mStat = el('div', 'vz-stats'); sz.append(mStat); }
    } else if (M.measure) { const r = row(bars.view); if (maxB) bars.view.insertBefore(r, maxB); meB = btn(r, 'measure', 'M', () => setMeas(!meas)); KEYS.m = () => meB.click(); }
    // see-through sits in the measuring chip over the view, so it is there whichever tab is open
    if (M.measure) { xrB = el('button', 'vz-btn', 'see-through<kbd>V</kbd>'); xrB.type = 'button'; xrB.hidden = true; xrB.classList.toggle('on', seeThru); attachTip(xrB, 'see-through'); chip.insertBefore(xrB, chipB);
      xrB.addEventListener('click', () => { seeThru = !seeThru; xrB.classList.toggle('on', seeThru); try { localStorage.setItem(XKEY, seeThru ? '1' : '0'); } catch (e) {} act('see-through ' + (seeThru ? 'on' : 'off')); hoverP = null; applyMaterials(); drawOverlay(); });
      KEYS.v = () => { if (meas) xrB.click(); }; }
    function stats() {
      if (!mStat) return; if (!hasModel) { mStat.textContent = 'no model yet'; return; }
      let tris = 0, verts = 0; meshes().forEach(m => { const g = m.geometry; if (!g || !g.attributes.position) return; const n = g.attributes.position.count, k = m.isInstancedMesh ? m.count : 1; verts += n * k; tris += (g.index ? g.index.count / 3 : n / 3) * k; });
      mStat.innerHTML = 'size <b>' + fmt(B.s[0], 1) + ' × ' + fmt(B.s[1], 1) + ' × ' + fmt(B.s[2], 1) + U + '</b> (X × Y × Z)' + (UNITS === 'mm' ? '<br>&nbsp;&nbsp;= ' + B.s.map(v => (v / 25.4).toFixed(2) + '″').join(' × ') : '') +
        '<br>from <b>' + B.min.map(v => fmt(v, 1)).join(', ') + '</b> to <b>' + B.max.map(v => fmt(v, 1)).join(', ') + '</b>' +
        '<br>meshes <b>' + meshes().length + '</b> · triangles <b>' + Math.round(tris).toLocaleString() + '</b> · vertices <b>' + verts.toLocaleString() + '</b>';
    }
    /* ---------- import (from the room editor's Import / Export tab and its models.js / occt.js) ----------
       glTF/GLB, OBJ, FBX, STL, 3MF, PLY, DAE with three's readers (inlined, or passed in opt.loaders), and STEP / IGES with
       OpenCascade (occt-import-js, 7.7 MB, loaded the first time one is opened). SketchUp (.skp) gets a guide to export it first. */
    const LD = Object.assign({}, ...['STLLoader', 'OBJLoader', 'GLTFLoader', 'FBXLoader', 'ThreeMFLoader', 'PLYLoader', 'ColladaLoader'].map(k => THREE[k] ? { [k]: THREE[k] } : {}), opt.loaders || {});
    const FFL = opt.fflate || global.fflate || null;   // unzips 3MF (and compressed FBX); r128's libs/fflate.min.js or the fflate module
    const CAD_EXT = new Set(['step', 'stp', 'iges', 'igs']), OCCT_ON = opt.occt !== false && M.importFiles;
    const IMP = [['glb', 'GLTFLoader'], ['gltf', 'GLTFLoader'], ['obj', 'OBJLoader'], ['fbx', 'FBXLoader'], ['stl', 'STLLoader'], ['3mf', 'ThreeMFLoader'], ['ply', 'PLYLoader'], ['dae', 'ColladaLoader']]
      .filter(x => LD[x[1]]).map(x => x[0]).concat(OCCT_ON ? ['step', 'stp', 'iges', 'igs'] : [], ['skp']);
    // Files whose usual up axis is Z (CAD, 3D printing). glTF, OBJ, FBX, DAE are Y up (a DAE file says which way is up and its reader turns it).
    const UF = { mm: 1, cm: 10, m: 1000, in: 25.4, ft: 304.8 }, Z_UP = new Set(['stl', '3mf', 'ply', 'step', 'stp', 'iges', 'igs']);
    const IKEY = opt.importKey || 'vz.import';
    const impO = Object.assign({ units: 'auto', up: 'auto', as: 'replace' }, (() => { try { return JSON.parse(localStorage.getItem(IKEY)) || {}; } catch (e) { return {}; } })());
    let impStat = null, importing = false, skpBox = null;
    function guessUnits(obj) {   // the units that make the model a plausible size, 3 in to 50 ft
      const s = new THREE.Box3().setFromObject(obj).getSize(new THREE.Vector3()), D = Math.max(s.x, s.y, s.z) || 1;
      for (const u of ['mm', 'cm', 'in', 'm', 'ft']) { const v = D * UF[u] / 25.4; if (v >= 3 && v <= 600) return u; } return 'mm'; }
    const isSKP = buf => { const b = new Uint8Array(buf, 0, Math.min(64, buf.byteLength)); let t = ''; for (let i = 0; i < b.length; i++) if (b[i] >= 32 && b[i] < 127) t += String.fromCharCode(b[i]); return b[0] === 0xff && b[1] === 0xfe && /SketchUp/i.test(t); };
    // STEP / IGES: OpenCascade compiled to WebAssembly (occt-import-js, LGPL), from opt.occtBase (a folder next to the page) or the CDN
    const OCCT_VERSION = '0.0.23'; let occtP = null;
    const loadScript = src => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.async = true; s.onload = () => res(); s.onerror = () => { s.remove(); rej(new Error('could not load ' + src)); }; document.head.appendChild(s); });
    function loadOCCT(onStatus) { if (occtP) return occtP;
      occtP = (async () => { let lastErr; const dirs = (opt.occtBase ? [opt.occtBase.replace(/\/?$/, '/')] : (() => { try { const b = new URL('vendor/', document.baseURI); return /^https?:$/.test(b.protocol) ? [b.href] : []; } catch (e) { return []; } })()).concat(['https://cdn.jsdelivr.net/npm/occt-import-js@' + OCCT_VERSION + '/dist/']);
        for (const dir of dirs) { try {
          if (typeof global.occtimportjs !== 'function') { onStatus('Loading the STEP reader (7.7 MB, first time only)…'); await loadScript(dir + 'occt-import-js.js'); }
          if (typeof global.occtimportjs !== 'function') throw new Error('STEP reader did not start');
          return await global.occtimportjs({ locateFile: f => dir + f }); } catch (e) { lastErr = e; try { delete global.occtimportjs; } catch (_) { global.occtimportjs = undefined; } } }
        occtP = null; throw new Error('the STEP reader could not be loaded (' + (lastErr && lastErr.message) + '). Check the connection, or convert the file to glTF, OBJ or 3MF first'); })();
      return occtP; }
    async function parseCAD(buf, ext, onStatus) { const occt = await loadOCCT(onStatus); onStatus('Reading the ' + ext.toUpperCase() + ' file (large assemblies take a while)…'); await new Promise(r => setTimeout(r, 30));
      const params = { linearUnit: 'inch', linearDeflectionType: 'bounding_box_ratio', linearDeflection: 0.001, angularDeflection: 0.5 }, bytes = new Uint8Array(buf);
      const res = ext === 'iges' || ext === 'igs' ? occt.ReadIgesFile(bytes, params) : occt.ReadStepFile(bytes, params); if (!res || !res.success) throw new Error('this ' + ext.toUpperCase() + ' file could not be read');
      const mats = new Map(), mat = c => { const k = c ? c.map(v => v.toFixed(3)).join(',') : 'none'; if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color: c ? new THREE.Color(c[0], c[1], c[2]) : new THREE.Color('#9aa0aa'), roughness: .6, metalness: .1 })); return mats.get(k); };
      const meshes = res.meshes.map(m => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(m.attributes.position.array, 3));
        if (m.attributes.normal) g.setAttribute('normal', new THREE.Float32BufferAttribute(m.attributes.normal.array, 3)); g.setIndex(m.index.array); if (!m.attributes.normal) g.computeVertexNormals();
        let material = mat(m.color); const faces = m.brep_faces || [];
        if (faces.some(f => f.color)) { const list = [], at = new Map(); faces.forEach(f => { const mm = mat(f.color || m.color); let i = at.get(mm); if (i == null) { i = list.length; at.set(mm, i); list.push(mm); } g.addGroup(f.first * 3, (f.last - f.first + 1) * 3, i); }); material = list; }
        const mesh = new THREE.Mesh(g, material); mesh.name = m.name || ''; return mesh; });
      const build = node => { const grp = new THREE.Group(); grp.name = node.name || ''; (node.meshes || []).forEach(i => grp.add(meshes[i].parent ? meshes[i].clone() : meshes[i])); (node.children || []).forEach(c => grp.add(build(c))); return grp; };
      return res.root ? build(res.root) : (() => { const g = new THREE.Group(); meshes.forEach(m => g.add(m)); return g; })(); }
    class SkpError extends Error { constructor() { super('SketchUp (.skp) files need one quick step first: see the Import tab'); this.code = 'skp'; } }
    async function parseFile(file, onStatus) {
      const ext = file.name.split('.').pop().toLowerCase(); onStatus = onStatus || (() => {});
      if (!IMP.includes(ext)) throw new Error('.' + ext + ' files can\'t be opened here (this page opens ' + IMP.map(e => '.' + e).join(', ') + ')');
      if (ext === 'skp') throw new SkpError();
      const buf = await file.arrayBuffer(); if (isSKP(buf)) throw new SkpError();
      const text = () => new TextDecoder().decode(buf), grey = () => new THREE.MeshStandardMaterial({ color: 0x9aa0aa, roughness: .8 });
      switch (ext) {
        case 'glb': case 'gltf': { const src = ext === 'glb' ? buf : (gltfToGLB(text()) || text());
          const obj = await new Promise((res, rej) => new LD.GLTFLoader().parse(src, '', g => res(g.scene), e => rej(new Error('the glTF file could not be read' + (ext === 'gltf' ? '; a .gltf that points to separate .bin or image files needs to be saved as one .glb' : '')))));
          return { obj, ext, units: 'm' }; }
        case 'obj': { const o = new LD.OBJLoader().parse(text()); o.traverse(n => { if (n.isMesh) n.material = grey(); }); return { obj: o, ext }; }
        case 'stl': { const g = new LD.STLLoader().parse(buf); g.computeVertexNormals(); return { obj: new THREE.Mesh(g, grey()), ext }; }
        case 'ply': { const g = new LD.PLYLoader().parse(buf); g.computeVertexNormals(); return { obj: new THREE.Mesh(g, g.hasAttribute('color') ? new THREE.MeshStandardMaterial({ vertexColors: true }) : grey()), ext }; }
        case 'fbx': return { obj: new LD.FBXLoader().parse(buf, ''), ext };
        case '3mf': { const obj = new LD.ThreeMFLoader().parse(buf); let units;   // the reader ignores the file's unit; read it ourselves
          try { const z = FFL.unzipSync(new Uint8Array(buf)), k = Object.keys(z).find(n => /\.model$/i.test(n)), t = new TextDecoder().decode(z[k] || new Uint8Array()), m = /<model[^>]*\sunit="(\w+)"/.exec(t);
            units = { millimeter: 'mm', centimeter: 'cm', meter: 'm', inch: 'in', foot: 'ft', micron: null }[m ? m[1] : 'millimeter'] || 'mm'; } catch (e) { units = 'mm'; }
          return { obj, ext, units, upZ: true }; }
        case 'dae': return { obj: new LD.ColladaLoader().parse(text(), '').scene, ext, units: 'm', upZ: false };   // the reader applies the file's unit (to metres) and turns Z-up files
        default: return { obj: await parseCAD(buf, ext, onStatus), ext, units: 'in', upZ: true };   // STEP, IGES
      }
    }
    // SketchUp's own format is closed and no reader for it runs dependably in a browser: the room editor's guide
    function skpGuide() { if (!skpBox) { toast('SketchUp files need one quick step first: see the Import tab.'); return; } skpBox.hidden = false;
      if (opt.panel !== false && !host.classList.contains('vz-hidepanel')) selectTab(skpBox._grp, true); toast('SketchUp files need one quick step first: see the Import tab.'); }
    async function importFile(file, o2) {
      o2 = Object.assign({}, impO, o2 || {}); if (importing) { toast('Still reading the last file…'); return null; } importing = true;
      if (impStat) impStat.textContent = 'Reading ' + file.name + '…';
      try {
        const res = await parseFile(file, t => { if (impStat) impStat.textContent = t; }), upZ = o2.up === 'auto' ? (res.upZ != null ? res.upZ : Z_UP.has(res.ext)) : o2.up === 'z';
        const u = res.units && o2.units === 'auto' ? res.units : o2.units === 'auto' ? guessUnits(res.obj) : o2.units;
        const wrap = new THREE.Group(), inner = new THREE.Group(); inner.add(res.obj); wrap.add(inner); wrap.name = file.name.replace(/\.[^.]+$/, '');
        inner.scale.setScalar(UF[UNITS] ? UF[u] / UF[UNITS] : 1);   // file units -> this viewer's units
        if (upZ !== (UP === 'z')) inner.rotation.x = upZ ? -Math.PI / 2 : Math.PI / 2;   // file up axis -> this viewer's up axis
        const before = items(); if (o2.as === 'add' && hasModel) api.add(wrap); else setObject(wrap, { keepHistory: true });
        const replaced = o2.as === 'add' && before.length ? [] : before;
        record('open ' + file.name, () => { root.remove(wrap); replaced.forEach(x => root.add(x)); }, () => { replaced.forEach(x => root.remove(x)); root.add(wrap); });
        const msg = 'Opened ' + file.name + ' (' + u + ', ' + (upZ ? 'Z' : 'Y') + ' up): ' + fmt(B.s[0], 1) + ' × ' + fmt(B.s[1], 1) + ' × ' + fmt(B.s[2], 1) + U + '.';
        if (impStat) impStat.textContent = msg; toast(msg); act('opened ' + file.name); if (opt.onImport) opt.onImport(wrap, { file, units: u, upZ }, api); return wrap;
      } catch (e) { if (e && e.code === 'skp') { if (impStat) impStat.textContent = ''; skpGuide(); return null; } console.warn('VZ import failed', e); const m = 'Could not open ' + file.name + ': ' + (e && e.message || e) + '.'; if (impStat) impStat.innerHTML = '<span class="vz-warn">' + esc(m) + '</span>'; toast(m); return null; }
      finally { importing = false; }
    }
    if (M.importFiles && IMP.length) {
      const acc = IMP.map(e => '.' + e).join(',');
      // files dropped on the 3D view open too
      stage.addEventListener('dragover', e => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) { e.preventDefault(); stage.classList.add('vz-dropover'); } });
      stage.addEventListener('dragleave', e => { if (!stage.contains(e.relatedTarget)) stage.classList.remove('vz-dropover'); });
      stage.addEventListener('drop', e => { stage.classList.remove('vz-dropover'); const f = e.dataTransfer && e.dataTransfer.files[0]; if (!f) return; e.preventDefault(); importFile(f); });
      if (opt.panel !== false) { const g = grp('Import', '#4ade80', null, 'open a 3D model file from your computer by choosing it or dropping it on the 3D view. Nothing is uploaded.');
        const has = e => IMP.includes(e), mesh = [['glb', 'glTF/GLB'], ['obj', 'OBJ'], ['fbx', 'FBX'], ['stl', 'STL'], ['3mf', '3MF'], ['ply', 'PLY'], ['dae', 'DAE']].filter(x => has(x[0])).map(x => x[1]);
        const list = a => a.length > 1 ? a.slice(0, -1).join(', ') + (a.length > 2 ? ',' : '') + ' and ' + a[a.length - 1] : a[0] || '';
        g.append(el('div', 'vz-note', 'Opens <b>' + mesh.join(', ') + '</b>' + (OCCT_ON ? ', and CAD files: <span class="vz-rt-chip">STEP</span> and <span class="vz-rt-chip">IGES</span> (read by OpenCascade, a <b>7.7</b> MB reader loaded the first time)' : '') + '. <span class="vz-rt-chip">SketchUp (.skp)</span> needs a quick export first. The file stays on your computer; nothing is uploaded.'));
        skpBox = el('div', 'vz-guide'); skpBox.hidden = true; skpBox._grp = g._grp; skpBox.innerHTML = '<b>SketchUp (.skp) files: one quick step first</b><span>SketchUp\'s own format is closed and no reader for it runs dependably in a browser, so save the model in an open format, then open that file here:</span>' +
          '<ol><li><b>SketchUp desktop (Pro, or Make 2017):</b> File ▸ Export ▸ 3D Model ▸ <b>COLLADA (.dae)</b>. Keep "Export texture maps" on. glTF works too, from SketchUp 2025 on or with a glTF exporter extension.</li>' +
          '<li><b>3D Warehouse:</b> on the model\'s page, Download ▸ <b>Collada file</b> (or glTF when it is offered) instead of the SketchUp version.</li><li><b>SketchUp for Web:</b> Download ▸ <b>STL</b> (shapes only, no colors), or open it in SketchUp desktop and export COLLADA.</li></ol>';
        const ok = btn(skpBox, 'got it', '', () => { skpBox.hidden = true; }); ok.classList.add('vz-primary'); g.append(skpBox);
        const drop = el('label', 'vz-drop'), inp = el('input'); inp.type = 'file'; inp.accept = acc; drop.append(inp, el('span', '', 'Choose a file or drop it here')); attachTip(drop, 'open a model'); g.append(drop);
        inp.addEventListener('change', () => { if (inp.files[0]) importFile(inp.files[0]); inp.value = ''; });
        ['dragover', 'dragenter'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('over'); }));
        drop.addEventListener('dragleave', () => drop.classList.remove('over'));
        drop.addEventListener('drop', e => { e.preventDefault(); e.stopPropagation(); drop.classList.remove('over'); const f = e.dataTransfer.files[0]; if (f) importFile(f); });
        impStat = el('div', 'vz-note', ''); g.append(impStat);
        const so = grp('Units, up axis and open as', null, g, 'how the next file is read: its units, which axis is up, and whether it replaces the model. The defaults suit most files. Saved in this browser.');
        const save = () => { try { localStorage.setItem(IKEY, JSON.stringify(impO)); } catch (e) {} };
        select(so, 'file units', [['auto', 'From the file, else guess'], ['mm', 'mm'], ['cm', 'cm'], ['m', 'm'], ['in', 'inches'], ['ft', 'feet']], impO.units, v => { impO.units = v; save(); });
        select(so, 'up axis', [['auto', 'By format (Z for STL, 3MF, STEP)'], ['y', 'Y up (glTF, OBJ, most)'], ['z', 'Z up (CAD, 3D printing)']], impO.up, v => { impO.up = v; save(); });
        select(so, 'open as', [['replace', 'replace the model'], ['add', 'add to the view']], impO.as, v => { impO.as = v; save(); });
        so.append(el('div', 'vz-note', 'Sizes come from the file. STEP, IGES, 3MF and DAE files carry their units; for OBJ, STL, FBX, PLY and glTF the units are guessed from the size unless you pick them. A model that lands too big or too small can be opened again with other units, or sized in the Selected tab.'));
        so.append(el('div', 'vz-note', '<b>Up axis:</b> on <b>By format</b>, STL, 3MF, PLY, STEP and IGES files are read <b>Z up</b> (CAD and 3D printing draw Z up); glTF, OBJ and FBX are read <b>Y up</b>, and a DAE file says which way is up itself. Pick Y up or Z up when a model opens lying on its side. The message after opening says which was used.')); }
    }

    if (opt.panel !== false && (M.exportStl || M.snapshot)) { const g = grp('Export', '#f472b6', null, M.exportStl ? 'save the visible model as an STL file at true scale' + (M.snapshot ? ', or the 3D view as a PNG picture.' : '.') : 'save the 3D view as a PNG picture.'); const r = row(g);
      if (M.exportStl) btn(r, 'export STL', '', () => exportSTL(), 'export').classList.add('vz-primary');
      if (M.snapshot) btn(r, 'save PNG', '', () => snapshot(), 'snapshot');
      exStat = el('div', 'vz-note', (M.exportStl ? 'Binary STL of the visible model, Z-up, at true scale (' + (UNITS || 'model units') + ')' + (opt.zip === false ? '.' : ', saved as a .zip.') + ' ' : '') + (M.snapshot ? 'PNG: the 3D view as it looks now.' : '')); g.append(exStat);
      // inside a claude.ai Artifact with no save hook: the tab stays, with a note when the downloads capability is not granted
      if (!opt.save && global.claude && typeof global.claude.use === 'function') global.claude.use('downloads').then(d => { if (!d && exStat) exStat.innerHTML += '<br><span class="vz-warn">Saving files is not available in this view of the page, so the buttons will say so. Open the page on claude.ai in a browser to save.</span>'; }).catch(() => {}); }
    if (opt.panel !== false && M.health) { const g = grp('3D health', '#93c5fd', null, 'the graphics card, canvas size and mesh memory, safe graphics, and a log of graphics resets with what happened just before each.'); hStat = el('div', 'vz-stats'); g.append(hStat);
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
    // the 3D view as it looks now, on the stage's dark background, as a PNG (claude.ai downloads accept .png as is)
    function snapshot(name) {
      if (!renderer) return Promise.resolve(null); if (capPairs.length) syncCaps(); renderer.render(scene, cam); const gl = renderer.domElement, c = document.createElement('canvas'); c.width = gl.width; c.height = gl.height;
      const x = c.getContext('2d'), g = x.createRadialGradient(c.width / 2, c.height * .4, 0, c.width / 2, c.height * .4, Math.max(c.width, c.height) * .75);
      g.addColorStop(0, '#1c2430'); g.addColorStop(1, '#0d0d0f'); x.fillStyle = g; x.fillRect(0, 0, c.width, c.height); x.drawImage(gl, 0, 0); dirty(2);
      const file = (name || opt.fileName || 'model') + '-view.png';
      return new Promise(res => c.toBlob(res, 'image/png')).then(b => { if (!b) throw new Error('no image');
        if (exStat) exStat.innerHTML = 'Saving <b>' + esc(file) + '</b>…'; act('PNG snapshot');
        return saveFile(b, file).then(r => { const t = r === false ? 'Saving is not available on this page.' : 'Saved ' + file + '.'; if (exStat) exStat.innerHTML = r === false ? '<span class="vz-warn">' + t + '</span>' : 'Saved <b>' + esc(file) + '</b>.'; toast(t); return b; },
          e => { const t = e && e.code === 'declined' ? 'Save cancelled.' : 'Could not save ' + file + (e && e.code ? ' (' + e.code + ')' : '') + '.'; if (exStat) exStat.innerHTML = '<span class="vz-warn">' + esc(t) + '</span>'; toast(t); return b; }); });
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
      if ((e.ctrlKey || e.metaKey) && M.items && e.key.toLowerCase() === 'z') { e.preventDefault(); e.stopPropagation(); if (e.shiftKey) redo(); else undo(); return; }
      if ((e.ctrlKey || e.metaKey) && M.items && e.key.toLowerCase() === 'y') { e.preventDefault(); e.stopPropagation(); redo(); return; }
      if (e.ctrlKey || e.metaKey) return;
      if (M.zoomButtons && /^(Equal|Minus|NumpadAdd|NumpadSubtract)$/.test(e.code)) { e.preventDefault(); e.stopPropagation(); zoomBy(Math.pow(/Minus|Subtract/.test(e.code) ? 1.15 : 1 / 1.15, zoomMult(e))); return; }
      if (e.altKey) return; if (M.transform && nudgeKey(e)) { e.preventDefault(); e.stopPropagation(); return; } const k = e.key.toLowerCase();
      const fn = k === 'escape' ? () => { if (helpPop && !helpPop.hidden) helpPop.hidden = true; else if (zrMode) setZR(false); else if (meas && mA) { mA = null; act('measure point cancelled'); updateMeasure(); } else if (meas) setMeas(false); else if (selObj) selectItem(null); else if (host.classList.contains('max')) setMax(false); } : KEYS[k];
      if (fn) { e.preventDefault(); e.stopPropagation(); if (started) fn(); }
    });
    addEventListener('keydown', e => { if (e.key !== 'Escape' || host.contains(document.activeElement) && document.activeElement === stage) return; if (helpPop && !helpPop.hidden) { helpPop.hidden = true; return; } if (host.classList.contains('max')) setMax(false); });
    host.addEventListener('mouseover', e => { fullNames(e.target); const n = e.target.closest('[data-tip]'); if (!n || !host.contains(n) || n === tipFor) return; clearTimeout(tipT); tipT = setTimeout(() => showTip(n), 300); });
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
      o2 = o2 || {}; if (!o2.keepHistory) { UNDO.length = REDO.length = 0; syncUR(); } clear(true); if (obj) root.add(obj); return refresh({ refit: o2.refit !== false });
    }
    function clear(keep) { [...root.children].forEach(c => root.remove(c)); hasModel = false; mA = null; MS.length = 0; if (!keep) refresh(); }
    function refresh(o2) {
      o2 = o2 || {}; const prevEX = EX; if (EX !== 1) { EX = 1; root.scale.set(1, 1, 1); root.position.set(0, 0, 0); }
      if (M.items) items().forEach(o => { if (o.userData.vzLocked === undefined) o.userData.vzLocked = opt.startLocked !== false; });   // items start locked (Swami), so a drag orbits until you unlock one
      root.updateMatrixWorld(true); hasModel = computeBounds(); floorZ = hasModel ? B.min[2] : 0; empty.classList.toggle('on', !hasModel);
      if (prevEX !== 1) { EX = prevEX; applyEx(); computeBounds(); }
      if (hasModel && started) { setClip(); buildGrid(); if (o2.refit) view(opt.view || 'iso'); }
      if (o2.refit) resetCuts(); else updateCuts();
      if (wireOn) buildWire(); else applyMaterials(); buildBox(); setLight(); updateMeasure(); stats(); health(); if (selObj && selObj.parent !== root) selObj = null; drawSel(); renderItems(); dirty(6);
      if (opt.onModel) opt.onModel(api); return api;
    }

    const api = {
      VERSION, THREE, scene, root, helpers, host, stage, bars, panel, modules: M,
      get camera() { return cam; }, get renderer() { return renderer; }, get controls() { return controls; }, get bounds() { return B; },
      setObject, add(obj) { root.add(obj); return refresh({ refit: !hasModel }); }, clear, refresh, view, fit: () => view('fit'),
      setOrtho: setCam, setNav, get nav() { return nav; }, zoomBy, setMode, setLegend, setMaximized: setMax, flash: flashMax, dirty, pick: pickAt, exportSTL, health, toModel: fromW, toWorld: toW,
      group: (title, color, parent, tip) => grp(title, color, parent, tip), ui: { row, button: btn, range, select, tip: attachTip },
      setMeasure: setMeas, get snap() { return Object.assign({}, snapOn); }, setSnap(k, on) { if (k in snapOn) { snapOn[k] = !!on; try { localStorage.setItem(SKEY, JSON.stringify(snapOn)); } catch (e) {} } },
      setSafeGraphics(on) { setSafe(on, 'by the page'); if (started) restart(); health(); }, get safeGraphics() { return safeGfx; },
      setPanelWidth: w => setPW(w, true), log: act, toast, snapshot, importFile,
      setSectionCap: on => setCap(on), get sectionCap() { return capOn; },
      get items() { return items(); }, get selected() { return selObj; }, get selection() { return selList(); }, toggleSelect: o => toggleItem(o), lockSelection: v => setLockMany(selList(), v !== false), undo, redo, select: o => selectItem(o), deleteItem, setItemVisible: setShown, setItemLocked: (o, v) => setLocked(o, v), isLocked, rotateItem: deg => turnItem(deg), setTransform: on => setTF(on), get transform() { return tfOn; }, moveItem: (o, dx, dy, dz) => isLocked(o) ? null : moveItem(o, new THREE.Vector3(...toW([dx || 0, dy || 0, dz || 0])).multiply(root.scale), 'move ' + itemName(o)), focus: w => focusAt(w),
      get measurements() { const P = p => ({ x: p.x, y: p.y, z: p.z, snap: p.snap }); return MS.map(m => ({ a: P(m.a), b: P(m.b), dist: dist3(m.a, m.b) })); },
      clearMeasurements: clearMeasures, setSeeThrough(on) { if (xrB && !!on !== seeThru) xrB.click(); },
      addButton(barName, s) { const b = btn(row(bars[barName] || bars.display), s.label, s.key || '', () => { if (s.toggle) b.classList.toggle('on'); s.onClick && s.onClick(b.classList.contains('on'), api); dirty(3); });
        if (s.tip) attachTip(b, '', [s.tip[0], s.tip[1], s.key || '']); if (s.key) KEYS[s.key.toLowerCase()] = () => b.click(); return b; },
      addKey(k, fn) { KEYS[k.toLowerCase()] = fn; },
      dispose() { teardown(); host.innerHTML = ''; host.classList.remove('vz', 'max', 'vz-nopanel'); document.body.classList.remove('vz-maxed'); },
    };
    if (opt.object) setObject(opt.object); else stats();
    return api;
  }

  /* a .gltf whose buffers and images are embedded is repacked as GLB in memory, so GLTFLoader never fetches data: URLs
     (an Artifact page may not). Returns null when it points to outside files. From the room editor's models.js */
  function dataBytes(uri) {
    const m = /^data:([^;,]*)((?:;[^;,]*)*?)(;base64)?,(.*)$/s.exec(uri || ''); if (!m) return null;
    if (m[3]) { const s = atob(m[4]), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return { mime: m[1], bytes: u }; }
    return { mime: m[1], bytes: new TextEncoder().encode(decodeURIComponent(m[4])) };
  }
  function gltfToGLB(src) {
    let j; try { j = JSON.parse(src); } catch (e) { return null; }
    const chunks = []; let len = 0, ok = true;
    const add = bytes => { const pad = (4 - len % 4) % 4; if (pad) { chunks.push(new Uint8Array(pad)); len += pad; } const at = len; chunks.push(bytes); len += bytes.length; return at; };
    const offs = (j.buffers || []).map(b => { const d = b.uri == null ? null : dataBytes(b.uri); if (!d) { ok = false; return 0; } return add(d.bytes); });
    if (!ok) return null;
    j.bufferViews = (j.bufferViews || []).map(v => Object.assign(v, { buffer: 0, byteOffset: (v.byteOffset || 0) + offs[v.buffer] }));
    (j.images || []).forEach(im => { if (im.uri == null) return; const d = dataBytes(im.uri); if (!d) { ok = false; return; }
      j.bufferViews.push({ buffer: 0, byteOffset: add(d.bytes), byteLength: d.bytes.length }); im.bufferView = j.bufferViews.length - 1; im.mimeType = im.mimeType || d.mime || 'image/png'; delete im.uri; });
    if (!ok) return null;
    { const pad = (4 - len % 4) % 4; if (pad) { chunks.push(new Uint8Array(pad)); len += pad; } }
    if (len) j.buffers = [{ byteLength: len }]; else { delete j.buffers; if (!j.bufferViews.length) delete j.bufferViews; }
    let js = new TextEncoder().encode(JSON.stringify(j)); const jp = (4 - js.length % 4) % 4;
    if (jp) { const t = new Uint8Array(js.length + jp).fill(0x20); t.set(js); js = t; }
    const total = 12 + 8 + js.length + (len ? 8 + len : 0), out = new Uint8Array(total), dv = new DataView(out.buffer);
    dv.setUint32(0, 0x46546C67, true); dv.setUint32(4, 2, true); dv.setUint32(8, total, true); dv.setUint32(12, js.length, true); dv.setUint32(16, 0x4E4F534A, true); out.set(js, 20);
    if (len) { let o = 20 + js.length; dv.setUint32(o, len, true); dv.setUint32(o + 4, 0x004E4942, true); o += 8; for (const c of chunks) { out.set(c, o); o += c.length; } }
    return out.buffer;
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
    const M = Object.assign({}, MODULES, modules || {}), pick = [['mouse', 1], ['orbit', M.nav], ['pan', M.nav], ['zoom +', M.zoomButtons], ['zoom −', M.zoomButtons], ['how to move', M.help], ['probe', M.probe], ['iso', M.views], ['top', M.views], ['front', M.views], ['right', M.views], ['back', M.views], ['left', M.views], ['fit', M.views],
      ['view cube', M.cube], ['ortho', M.ortho], ['auto-rotate', M.autoRotate], ['zoom region', M.zoomRegion], ['maximize', M.maximize], ['shading', M.shading], ['surface', M.solid],
      ['wireframe', M.wireframe], ['solid', M.solid], ['box', M.box], ['grid + axes', M.grid], ['Z exaggerate', M.exaggerate], ['azimuth', M.light], ['elevation', M.light], ['intensity', M.light],
      ['section cut', M.section], ['cut faces', M.section], ['items', M.items], ['delete item', M.items], ['transform', M.items && M.transform], ['lock selection', M.items], ['move item', M.items && M.transform], ['undo', M.items], ['redo', M.items], ['measure', M.measure], ['measurements', M.measure], ['see-through', M.measure], ['open a model', M.importFiles], ['export', M.exportStl], ['snapshot', M.snapshot], ['health', M.health], ['safe graphics', M.health], ['snap', M.measure], ['panel', M.panelToggle], ['split', M.panelToggle]];
    const rows = pick.filter(p => p[1]).map(p => TIPS[p[0]]).concat(extraRows || []);
    const col = GCOL;
    return '<table><thead><tr><th>Control</th><th>Group</th><th>What it does</th><th>Hot key</th></tr></thead><tbody>' +
      rows.map(t => '<tr><td><strong>' + esc(t[0]) + '</strong></td><td><span class="tid" style="--tc:' + (col[t[3]] || '#38dafa') + '">' + esc(t[3] || '') + '</span></td><td>' + esc(t[1]) + '</td><td>' + (t[2] ? capsHTML(t[2]) : '—') + '</td></tr>').join('') + '</tbody></table>';
  }

  global.VZ = { create, controlsTable, zip: zipBlob, caps: capsHTML, rich: richHTML, TIPS, MODULES, VERSION };
})(typeof window !== 'undefined' ? window : this);
