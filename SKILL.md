---
name: 3d-visualizer
description: Embed Swami's 3D visualizer (the three.js viewer from the Image to Relief Generator) in any page with the same controls and look, including view cube, views, ortho, zoom region, flashing Maximize, section cut, light and measure. Use whenever Swami wants a 3D viewer, model preview or "my 3D visualizer" in a dashboard, tool or app, even without the words three.js.
---

# 3D Visualizer

Swami's 3D visualizer is the viewer first built in the **Image to Relief Generator** (https://claude.ai/artifact/F5yin5aiRLYik5QvzXFpiw). This skill ships that viewer as one reusable module, so the relief generator, the Room Layout 3D editor and future tools all get the same controls, hot keys and look instead of hand-copied variants that drift apart.

## Getting the files

The source of truth is the GitHub repo **swami-claude-skills/skill-3D-Visualizer** (`main`; each release is noted in `CHANGELOG.md`). If the files below aren't next to this SKILL.md, attach the repo and clone it (`git clone --depth 1`), then work from the clone. Change the viewer only through a branch and a pull request there, and bump `VERSION`.

If the repo can't be reached, the live demo page **3D Visualizer** (https://claude.ai/artifact/UByySQtgtxfqAykSDzCQK7) keeps a copy under `skill/`: use the Artifact tool with `action: "read"`, that `url`, and `paths: ["skill/assets/vz-viewer.js", "skill/assets/vz-viewer.css", "skill/assets/vendor/three-r128.min.js", "skill/assets/vendor/OrbitControls-r128.js", "skill/scripts/inline.py", "skill/references/api.md"]`. Check its `VERSION` against the repo's CHANGELOG before relying on it.

## What's in this skill

| File | Use |
|---|---|
| `assets/vz-viewer.js` | The viewer (`VZ.create`). Works with three.js r128 (global `THREE`) and with modern ES-module three (tested on r170). |
| `assets/vz-viewer.css` | Its look, built on the vibe-dashboard tokens (`--bg #0d0d0f`, `--cyan #00e5ff`, JetBrains Mono + DM Sans). |
| `assets/vendor/three-r128.min.js`, `OrbitControls-r128.js` | MIT three.js r128, the same build the relief page inlines, for single-file pages. |
| `assets/vendor/*Loader-r128.js`, `fflate-r128.min.js`, `NURBS*-r128.js` | three r128 readers for STL, OBJ, glTF, FBX, 3MF, PLY and DAE (with fflate and NURBS curves), for pages where people open their own model files. STEP and IGES use OpenCascade (occt-import-js 0.0.23, 7.7 MB), loaded the first time from `vendor/` next to the page, else the jsDelivr CDN. |
| `assets/demo.html` | Two working viewers: a Z-up relief in mm and a Y-up room with no side panel. Start from it. |
| `scripts/inline.py` | Inlines CSS + three + the viewer into a page at a `<!-- VZ:INLINE -->` marker, so the page stays one self-contained file. |
| `CHANGELOG.md` | What changed in each viewer VERSION, newest first. Read it when a page needs re-inlining. |
| `references/api.md` | Every option, module, method and hot key. Read it before writing code. |
| `references/relief-modules.md` | Relief-only extras (contours, shading presets, toolpath, height-grid exports) and how to add them. |
| `references/room-editor-notes.md` | How the room editor differs (Y-up, inches, ES modules, own panel) and two ways it can adopt the module. |

## How to add the viewer to a page

1. **Pick the page.** A new dashboard or tool page starts from the vibe-dashboard skill (load it first; it owns the page shell). An existing page: read it first, and find out whether it uses global three r128 or ES modules.
2. **Place the host.** In a vibe dashboard, give the viewer its own section, the way the relief page does:
   ```html
   <div class="section cat-viewer" data-title="3D Model Viewer" data-cat="viewer">
     <div class="sec-head"><span class="sec-num">04</span><span class="sec-title">3D Model Viewer</span><span class="cat-badge">3D VIEWER</span><span class="chevron">▶</span></div>
     <div class="sec-body">
       <p>One or two sentences on what the model is and where it comes from.</p>
       <div class="subsec" data-tag="viewer" data-desc="Interactive 3D model viewer"><div id="mv"></div></div>
       <div class="table-wrap no-sort" data-desc="Viewer controls and hot keys" id="mvKeys"></div>
       <div class="callout"><span class="lbl">Hot keys</span>Click inside the 3D frame first; the keys then work only while the viewer has focus, so they never clash with the page's other shortcuts.</div>
     </div>
   </div>
   ```
   Fill the table with `document.getElementById('mvKeys').innerHTML = VZ.controlsTable(modules)` in a script that runs before the dashboard's search script, so search indexes it. Give the `viewer` category its colour from the vibe-dashboard palette like any other category.
3. **Load the code.**
   - Classic single-file page: put `<!-- VZ:INLINE -->` in `<head>` and run `python3 scripts/inline.py page.html` (add `--loaders stl,obj,gltf,fbx,3mf,ply,dae` when the page opens model files; publish `occt-import-js.js` and `.wasm` under `vendor/` beside the page for STEP and IGES). Re-run it whenever the skill's viewer changes; it replaces the block between the markers.
   - Page that bundles its own three (ES modules, like the room editor): `python3 scripts/inline.py page.html --no-three`, then pass `{ THREE, OrbitControls }` to `VZ.create`.
4. **Create it and load a model.**
   ```js
   const v = VZ.create('#mv', { up: 'z', units: 'mm', modules: { box: true, exportStl: true } });
   v.setObject(mesh);          // any THREE.Object3D; call v.refresh() after changing it yourself
   ```
   Use `up: 'z'` for CAD, CNC, relief and STL models and `up: 'y'` for three.js or glTF scenes. For files the person drops in, parse them with the inlined loaders and pass the result to `setObject`, e.g. `new THREE.Mesh(new THREE.STLLoader().parse(arrayBuffer), new THREE.MeshStandardMaterial({ color: 0xd9b98a, roughness: .7 }))`. STL files are Z-up; glTF files are Y-up.
5. **Add page-specific controls with the hooks**, not by editing `vz-viewer.js`: `v.addButton`, `v.group`, `v.ui.*`, `shadingModes` + `onShading` + `v.setLegend`, `pick`, `formatLength`, `onFrame`. The hooks keep the look and tooltips identical. If a page needs something every viewer should have, change the module in this skill, bump `VERSION`, and say which pages need re-inlining.
6. **Test it in a real browser** before publishing (step below).
7. **Publish** following the artifact skills. Artifacts block plain download links, so with `exportStl` on, declare `capabilities: { downloads: true }`. claude.ai downloads accept only allowlisted file types (pdf, png, csv, json, zip and a few others), never `.stl`, `.step`, `.glb`, `.gltf`, `.obj` or `.3mf`, so since v1.1.1 the viewer saves every model inside `<name>.<ext>.zip` (for example `relief.stl.zip`). With no `save` option it already uses `claude.use('downloads')` inside an Artifact, keeps the Export tab with a note when that is `null` (since 1.2.0; it used to hide it), and shows "Saved", "Save cancelled" or the error code under the button. Only pass your own `save(blob, filename)` when the page needs to route files elsewhere; keep the `.zip` name it is given, and return the promise so failures show. Use `VZ.zip([{ name, data }])` for any other 3D file a page exports (3MF, STEP, GLB, OBJ). Never set `zip: false` in an Artifact. Load the artifact-capabilities skill for the details.

## The look and behaviour to keep

These are what make it Swami's visualizer. Keep them on every page.

- Bars around the stage in this order: **View** (iso 1, top 2, front 3, right 4, back 5, left 6, fit F | ortho O, auto-rotate R, zoom region Z | **drag: orbit / pan** | **zoom + / zoom −** | **? how to move**, then **hide panel P** and **maximize X** at the far right), **Display** under it; **Light** (azimuth, elevation, intensity) and **Section cut** under the stage. Bar labels are the room editor's tinted caps (View blue, Display green, Light yellow, Section cut pink). Side panel on the right in the room editor's style: coloured tabs (Measure, Export, 3D health, then the page's own via `v.group`), sub-sections inside a tab as rows with ▸ and cyan titles that start collapsed, and a sticky green **open all** / red **close all** for the open tab. 300 px by default; drag the splitter to resize, P hides it, both remembered.
- The **Maximize button is green and flashes boldly** (v1.3.0: ring, strong glow and a slight swell, 5 pulses, about 5.5 s; glow only under reduced motion) each time the viewer comes into view, so people find it. Maximized, the viewer fills the window and the button turns red and reads **exit maximize**; Esc or X leaves.
- **Visible navigation.** People shouldn't have to guess how to move: keep the drag orbit/pan choice (remembered per browser; Shift-drag does the other, right-drag pans), the zoom buttons (hold to repeat, Shift fine, Option big, + / − keys), the "? how to move" list of every mouse, trackpad, touch and key control, and the hint line at the bottom of the model. Add page-specific moves (dragging items, nudging) with `helpRows`, not a second list.
- **View cube** top-right (the room editor's shaded 3D cube) with ⌂ Home, ▾ menu and ↶ ↷ turn arrows, the hovered piece's name under it, and an X/Y/Z triad beside it; click a face, edge or corner to swing there, drag it to orbit. Perspective/orthographic badge beside it. Probe readout (X, Y, Z, slope) top-left.
- **House tooltips** (title, what it does, hot key) on every control, every panel tab and sub-section title ("Name: what it holds", pass `tip` to `v.group`) and every bar label, with the hot key drawn as keycaps (Mac symbols on a Mac) and long text set one sentence per line with the first sentence bold. Never use the browser's `title` tooltips.
- **Measure snaps** to vertices, edge midpoints, face centers and edges of the triangle under the pointer (kinds can be turned off), with a hover marker, a "Measuring · see-through V · stop ✕" chip over the view, and every measurement kept and listed in the Measure tab. Esc cancels the first point, then stops.
- **Hot keys only while the 3D frame has focus**, so they never fight the dashboard's own shortcuts.
- **Section cuts are filled by default** (v1.3.0): solid faces in the part's colour cover each cut, with a **cut faces: filled / open** menu beside reset. Meshes must be closed for the caps to be right.
- Colours: cyan `#00e5ff` for active controls, wireframe and zoom box; orange `#fa9938` for measure and box; pink `#fa3899` for section cut outlines; dark radial stage background.
- It draws only when something changes, keeps the canvas under about 2.6 megapixels, starts only when visible, and rebuilds itself after the browser resets the graphics, switching to safe graphics (logged under 3D health, kept across reloads).

## Testing

Swami checks 3D pages in **Safari** (Comet crashes WebGL on his Mac), so say what still needs a Safari check, such as trackpad pinch. Chromium and Playwright are preinstalled. Launch with `chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })` so WebGL works headless. ES-module pages need a local server (`python3 -m http.server`), not `file://`. Check at least:

- no console errors; `v.renderer` exists; the Maximize button has class `vz-flash` right after the viewer appears;
- keys 1–4, O, W, X then Escape change the view, wireframe and maximize state;
- the pan button sets `v.controls.mouseButtons.LEFT` to pan and survives a reload; zoom + / − and the + / − keys change the camera distance (or `camera.zoom` in ortho); `?` opens the list and Esc closes it;
- the probe shows numbers when the pointer is over the model; with measure on, hovering names the snap kind and two clicks give a distance;
- `loseContext()` from `WEBGL_lose_context` turns on safe graphics and logs the reset in 3D health;
- a section cut slider hides part of the model and draws the pink outline; with cut faces filled the cut shows solid faces in the part's colour (look at it from the cut side), and open shows the hollow shell;
- for exports, `v.exportSTL()` returns a non-empty Blob, and the saved file is `<name>.stl.zip` (stub `window.claude.use` in the test to check the downloads path: saved, declined and `null`);
- look at one screenshot yourself: model framed, nothing washed out, bars not wrapping badly at the page's width.

## When something looks wrong

- **Colours washed out on r128**: don't set `renderer.outputEncoding = sRGBEncoding` for ordinary materials; the module leaves r128 linear and lets r152+ manage colour itself.
- **Model tiny, huge or clipped**: call `v.refresh({ refit: true })` after changing geometry; the near/far planes, grid and slider ranges follow the model's size.
- **Export does nothing on claude.ai**: the file type isn't on the downloads allowlist, or the page didn't declare `capabilities: { downloads: true }`. Save 3D files as `.zip` (the viewer does this for STL since v1.1.1; use `VZ.zip` for other formats) and re-inline pages built on v1.1.0 or older.
- **Section cut ignored on a custom ShaderMaterial**: the material must include three's clipping chunks (`#include <clipping_planes_pars_fragment>` etc.) or handle the planes itself, as the relief shader does with its own `uClip` uniform.
