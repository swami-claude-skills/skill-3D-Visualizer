# VZ viewer: options and API

`VZ.create(host, options)` builds the viewer inside `host` (an element or a CSS selector) and returns the viewer object `v`.
The 3D scene starts the first time the frame is visible, so a viewer inside a collapsed dashboard section costs nothing until it is opened.

## Options

| Option | Default | What it does |
|---|---|---|
| `THREE`, `OrbitControls` | `window.THREE`, `THREE.OrbitControls` | Pass these on ES-module pages (three r152+). Classic pages that inline r128 can leave them out. |
| `up` | `'z'` | `'z'` for CAD/CNC models (relief, STL from Fusion). `'y'` for three.js/glTF scenes (the room editor). Views, the cube, section cut, probe and STL export all follow it. |
| `units` | `'mm'` | Label on readouts and sliders. `''` for none. |
| `decimals` | `2` | Readout decimals. |
| `formatLength` | none | `v => string` for readouts, e.g. feet-inches (the room editor's `fmtLen`). |
| `modules` | see below | Turn parts on or off. |
| `panel` | `true` | `false` hides the side panel (pages with their own panel); Measure then sits in the View bar. |
| `height` | fills the window under the sticky header | Frame height: a number (px) or any CSS length. |
| `view` | `'iso'` | Starting view: `iso`, `top`, `front`, `right`. |
| `boxLabel`, `boxTip`, `boxOn` | `'box'` | Rename the box module, e.g. `'stock box'` for reliefs. |
| `shadingModes` | model colours, clay, normals, x-ray | `[[value, label], ...]` for the shading menu. Custom values need `onShading`. |
| `onShading(mode, v)` | none | Handle a custom shading value; return `true` when you handled it (the built-in material swap is then skipped). |
| `sectionAxes` | `'xyz'` | Which section cut sliders to show, e.g. `'xy'` for a relief. |
| `gridStep` | automatic | Grid cell size in model units. |
| `pick(clientX, clientY, v)` | raycast | Replace picking (probe, measure, zoom region) with your own, e.g. the relief's fast heightfield ray-march. Return `{x, y, z, slope, world}` in model frame, true scale, or `null`. |
| `save(blob, filename)` | claude.ai downloads capability inside an Artifact, else a browser download | Where exported files go. May return a promise; a rejection shows under the Export button. |
| `zip` | `true` | Wrap the exported STL in `<name>.stl.zip` (claude.ai only saves allowlisted types, and `.stl` is not one). `false` saves a bare `.stl`; only for pages outside claude.ai. |
| `fileName` | `'model'` | STL file name, without extension (`relief` saves `relief.stl.zip`). |
| `onFrame(v, now)`, `onModel(v)` | none | Hooks for animation (toolpath playback) and model changes. |
| `emptyText`, `label` | | Empty-state text and the stage's aria label. |
| `nav` | remembered, else `'orbit'` | What a left-drag on empty space does: `'orbit'` or `'pan'`. Shift-drag does the other one; right-drag always pans. The person's choice is remembered per browser under `navKey`. |
| `navKey` | `'vz.nav'` | localStorage key for the drag choice. Give a page its own key only if it must not share the choice with other viewer pages. |
| `hint` | built from the drag choice | Replace the hint line under the model (HTML you wrote, not data). |
| `helpRows` | none | Extra rows for the "? how to move" list: `[heading]` or `[control, what it does]`, e.g. `['drag an item', 'moves it on the floor plan']`. |
| `flash` | `true` | `false` stops the Maximize flash, 3 pulses (keep it on in Swami's pages). |
| `panelKey` | `'vz.panel'` | localStorage key for the side panel's width and hidden state. |
| `snapKey` | `'vz.snap'` | localStorage key for the measure snap kinds (`vertex`, `midpoint`, `center`, `edge`, `face`). |
| `safeGraphics` | remembered, else `false` | Force safe graphics on or off: no antialias, 1× pixels, low-power GPU. |
| `autoSafe` | `true` | Switch to safe graphics by itself after the browser resets the 3D graphics. |
| `tabKey` | `'vz.tab'` | localStorage key for the open side-panel tab. |
| `homeKey` | `'vz.home'` | localStorage key for the view cube's Home direction. |
| `loaders` | the global `THREE.STLLoader`, `OBJLoader`, `GLTFLoader`, `FBXLoader`, `ThreeMFLoader`, `PLYLoader`, `ColladaLoader` | Reader classes for the Import tab, for ES-module pages: `{ STLLoader, OBJLoader, GLTFLoader, FBXLoader, ThreeMFLoader, PLYLoader, ColladaLoader }`. Formats without a reader are left out of the list. |
| `fflate` | the global `fflate` | Unzips 3MF files (to read their units) and compressed FBX; pass the fflate module on ES-module pages. |
| `occt`, `occtBase` | `true`, `vendor/` next to the page | STEP and IGES through OpenCascade (occt-import-js 0.0.23, 7.7 MB, loaded the first time); `occt: false` leaves them out. The reader is fetched from `occtBase`, else the jsDelivr CDN. |
| `importKey`, `onImport(group, info, v)` | `'vz.import'` | localStorage key for the import choices; hook called after a file opens. |
| `xrayKey` | `'vz.xray'` | localStorage key for see-through measuring (V). |
| `wireColor`, `wireColorKey` | `'#00e5ff'`, `'vz.wireColor'` | Wireframe line colour, and the localStorage key that remembers the colour picked in the swatch. |
| `startLocked` | `true` | Items start locked (🔒), so they can't be dragged until unlocked. `false` starts them unlocked. |
| `transformOn` | `false` | Starts with the transform button (T) on, so the selected item can be dragged, resized and nudged at once. |
| `hoverText(pick, v)` | the part's `name` | Text shown beside the pointer for the part under it: a string, `{ title, sub }`, or `null` for nothing. Without it, the nearest named parent of the mesh is shown. |
| `gfxKey`, `trailKey` | `'vz.gfx'`, `'vz.trail'` | localStorage keys for safe graphics and the reset log kept across reloads. |
| `object` | none | A model to show right away. |
| `flat` | `false` | `true` starts the surface menu on flat shading (every facet lit on its own) instead of smooth (v1.3.0). |
| `sectionCap` | remembered, else `true` | Fill each section cut with solid faces in the part's colour (stencil caps); `false` starts on the open, hollow view. The Section cut bar's **cut faces** menu changes it (v1.3.0). |
| `capKey` | `'vz.cap'` | localStorage key for the cut faces choice. |

## Modules (`modules: { ... }`)

On by default: `views`, `ortho`, `autoRotate`, `maximize`, `zoomRegion`, `nav` (drag: orbit | pan), `zoomButtons` (zoom + / zoom −), `help` ("? how to move" list), `hint` (line under the model), `cube`, `probe`, `shading`, `wireframe`, `solid`, `grid`, `light`, `section`, `measure`, `stats`, `items` (Items and Selected tabs, click to select), `transform` (move, rotate and resize the selected item; needs `items`), `importFiles` (Import tab and dropping a file on the view), `snapshot` (save PNG in the Export tab), `health`, `panelToggle` (hide panel / show panel, P), `hoverName` (name of the part under the pointer).
Off by default: `box`, `exaggerate`, `exportStl`.

## Viewer object

| Member | What it does |
|---|---|
| `v.setObject(obj, {refit})` | Replace the model with any `THREE.Object3D` and frame it (iso). `refit: false` keeps the camera. |
| `v.add(obj)`, `v.clear()` | Add to or empty the model group. |
| `v.refresh({refit})` | Call after you move, add or change meshes yourself: rebuilds bounds, grid, section ranges, wireframe, box, stats. |
| `v.view(name)`, `v.fit()`, `v.setOrtho(bool)`, `v.setMaximized(bool)`, `v.flash()` | Camera and frame. |
| `v.setNav('orbit' \| 'pan')`, `v.nav`, `v.zoomBy(f)` | Drag choice (saved per browser), and zoom toward the orbit centre: `f < 1` zooms in, `f > 1` out (ortho changes `camera.zoom`). |
| `v.setMode(value)`, `v.setLegend(title, cssGradient, lowLabel, highLabel)` | Shading and the legend in the bottom-right corner (`setLegend()` hides it). |
| `v.pick(x, y)`, `v.toModel([x,y,z])`, `v.toWorld([x,y,z])` | Picking and model/world frame conversion. |
| `v.exportSTL(name)` | Binary STL of the visible model, Z-up, true scale. Saves it as `<name>.stl.zip` (see `zip`) and returns the bare STL Blob. |
| `v.addButton(bar, {label, key, tip:[title, body], toggle, onClick(on, v)})` | Adds a button to `'view'`, `'display'`, `'light'` or `'section'`, with house tooltip and hot key. |
| `v.addKey(key, fn)` | Extra hot key (works only while the viewer has focus). |
| `v.group(title, colour, parentBody, tip)` | Without `parentBody`: a new side-panel **tab** (chip in `colour`, else the next tab colour). With another group's body as `parentBody`: a collapsible sub-section row inside it. `tip` is what it holds, written to follow "Title: " (e.g. `'the parts the relief is built from.'`); the tab or row title shows it room-style, and "the Title tab" in any tooltip shows in the tab's colour. Returns its body element. |
| `v.setMeasure(on)`, `v.snap`, `v.setSnap(kind, on)` | Measure on or off; read or set the snap kinds (`vertex`, `midpoint`, `center`, `edge`, `face`). |
| `v.measurements`, `v.clearMeasurements()`, `v.setSeeThrough(on)` | Every kept measurement `{ a, b, dist }` (model frame, true scale); clear them; see-through snapping while measuring. |
| `v.rotateItem(deg)`, `v.moveItem(obj, dx, dy, dz)`, `v.setTransform(on)`, `v.transform` | Turn transform on or off (the T button); turn the selected item about its centre (clockwise from above), or move an item in model units; both go into undo. A locked item doesn't move. |
| `v.selection`, `v.toggleSelect(obj)`, `v.lockSelection(on)` | Every selected item (Shift / Ctrl / Cmd-click adds more), adding or removing one, and locking or unlocking them all (undoable; the 🔒 lock button, key L). |
| `v.items`, `v.selected`, `v.select(obj)`, `v.deleteItem(obj)`, `v.setItemVisible(obj, on)`, `v.setItemLocked(obj, on)`, `v.isLocked(obj)`, `v.undo()`, `v.redo()` | The model's top-level objects, the selection, and the item history (deletes, hide / show, lock / unlock, renames and opened files undo with Ctrl/Cmd + Z); option `onSelect(obj, v)` hears selection changes. |
| `v.importFile(file, {units, up, as})` | Opens a `File` as the Import tab does; resolves to the new group or `null`. |
| `v.snapshot(name)` | Saves the 3D view as `<name>-view.png` (PNG is on the claude.ai downloads allowlist, no zip needed); resolves to the PNG Blob. |
| `v.toast(text, ms)`, `v.focus(worldPoint)` | A message over the view that fades; slide the orbit centre to a point (what double-clicking the model does). |
| `v.setSafeGraphics(on)`, `v.safeGraphics` | Safe graphics (rebuilds the renderer). |
| `v.setSectionCap(on)`, `v.sectionCap` | Filled (`true`) or open (`false`) section cuts; saved per browser (v1.3.0). |
| `v.setPanelWidth(px)`, `v.log(text)` | Side panel width (240 px to 60 %); add a step to the action trail shown after a graphics reset. |
| `v.ui.row/button/range/select/tip` | The same builders the viewer uses, so added controls look identical. |
| `v.scene`, `v.root`, `v.helpers`, `v.camera`, `v.renderer`, `v.controls`, `v.bounds` | three.js handles. Put your model in `v.root` (via `setObject`/`add`), overlays in `v.helpers` (excluded from bounds, picking and export). |
| `v.dirty(n)` | Ask for `n` redraws. The viewer only draws when something changed, so call this after you change the scene from outside. |
| `v.dispose()` | Remove the viewer. |

`VZ.zip([{ name, data }])` returns a stored (uncompressed) `.zip` Blob; `data` is a `Uint8Array` or string. Use it for any other 3D export, since claude.ai will not save `.stl`, `.step`, `.glb`, `.obj` or `.3mf` directly.

`VZ.caps(text)` turns a key description such as `Shift + drag` into keycap HTML; `VZ.rich(text)` formats tooltip text. Both escape their input.

`VZ.controlsTable(modules, extraRows)` returns the HTML of the "Viewer controls and hot keys" table for the modules in use. Extra rows are `[control, what it does, hot key, group]`.

## Hot keys (only while the 3D frame has focus)

1 iso · 2 top · 3 front · 4 right · F fit · O ortho · R auto-rotate · Z zoom region (or Alt/Option + drag) · X maximize (Esc exits) · W wireframe · H solid · G grid + axes · S box · M measure · P side panel · + / − zoom (Shift fine ¼, Option/Alt fast 3×; the same modifiers work on scroll and pinch) · Home (⌂ on the view cube) · ? opens "how to move" · Esc closes the list, cancels zoom region, leaves maximize, ends measure (or click **stop ✕** on the chip over the view).

## Mouse, trackpad and touch

Left-drag on empty space orbits or pans (the drag choice); Shift-drag does the other; right-drag pans. Scroll, trackpad two-finger swipe and pinch zoom (Safari's pinch gesture events are handled too). Hold zoom + or zoom − to keep zooming. Double-click fits. On touch, one finger follows the drag choice and two fingers pinch and slide. These come from the room editor's navigation (addition_room_kit PR #17).
