# 3D Visualizer changelog

## 1.2.0 (2026-12-02)
Core port of the room editor's newer work (decided 2026-12-01: core first, then the files kit, then the edit kit).
- **Keycaps.** Hot keys in tooltips, the "? how to move" list and `VZ.controlsTable` are drawn as small key boxes: Mac symbols (⇧ ⌥ ⌘) on a Mac, words elsewhere. `VZ.caps(text)` exposes the formatter.
- **Formatted tooltips.** Long tips show the first sentence bold, then one sentence per line; button names show as chips; pointer and key actions, numbers and colour words are coloured. `VZ.rich(text)` exposes it.
- **Room editor look.** Toolbar group labels are the room editor's tinted caps (View blue, Display green, Light yellow, Section cut pink, drag purple). The side panel has the room editor's coloured **tabs**, one per top-level group (Measure, Export, 3D health, then the page's own; the open tab is filled and remembered under `tabKey`, `vz.tab`). Inside a tab, sub-sections are rows with ▸, cyan titles and dividers, all closed at load; a sticky green open all / red close all works on the open tab's rows, and Alt/Option-click a row title does every row.
- **View cube from the room editor.** A shaded 3D cube drawn by the main renderer (still one WebGL context): click a face, edge or corner (the name shows under it), drag to orbit, double-click to fit, scroll to zoom, ⌂ Home, ▾ menu (perspective / orthographic, set or reset Home, fit), ↶ ↷ turn 90°. The X / Y / Z triad stays beside it. Home is remembered under `homeKey` (`vz.home`).
- **Zoom modifiers everywhere.** Scroll, trackpad swipe and pinch (Chrome and Safari) now take Shift (fine, ¼) and Option/Alt (fast, 3×), like the buttons and keys.
- **Maximize is green and flashes 3 times** (about 5 s, was 5). While maximized it turns red and reads **exit maximize**, as in the room editor.
- **Side panel.** Sticky green "open all" and red "close all" once there are two or more groups (groups still start closed). Drag the splitter to resize it (arrow keys too, Shift for bigger steps, double-click resets; 240 px to 60 %). The new **panel** button, hot key **P**, hides it. Width and hidden state are remembered per browser under `panelKey` (`vz.panel`). New module `panelToggle` (on).
- **Measure snapping.** Points snap to the triangle under the pointer: vertex, edge midpoint, face center, anywhere along an edge, else the face. Each kind can be turned off in the Measure group (remembered under `snapKey`, `vz.snap`). Markers, the line and labels are drawn as a screen-size overlay so they stay easy to see at any zoom: a ring (vertex), diamond (edge midpoint), crosshair (face center), square (along edge) or dot (face) under the pointer, a label beside it naming the snap and the running distance from the first point, a thick haloed line between the points with the distance on it, and a "Measuring: click two points · stop ✕" chip over the view while measure is on.
- **Crash hardening.** After the browser resets the 3D graphics, the viewer switches to **safe graphics** (no antialias, 1× pixels, low-power GPU), remembered under `gfxKey` (`vz.gfx`), with a toggle in 3D health. Full mode asks for the high-performance GPU. The last 6 resets and the actions before them survive a reload (`trailKey`, `vz.trail`) and show in 3D health under "before this page was loaded". The action trail keeps 24 steps. A click that moves under 5 px still counts as a click. Measure markers are no longer 3D objects, so measuring makes nothing on the GPU.
- New API: `v.setMeasure(on)`, `v.snap`, `v.setSnap(kind, on)`, `v.setSafeGraphics(on)`, `v.safeGraphics`, `v.setPanelWidth(px)`, `v.log(text)`, `v.group(title, colour, parentBody)` (nested groups: open all / close all reach them too). The zoom tooltips list Shift (fine) and Option (fast) as keycaps. New options: `panelKey`, `snapKey`, `gfxKey`, `trailKey`, `safeGraphics`, `autoSafe`.
- **Everything else generic from Room Layout 3D** (ported after Swami's review on 2026-12-02):
  - Tooltip text follows the room editor's rules: a short lead before a colon is bold ("Measure: …"), status words (green / in range, yellow, pink / cannot be undone, grey) take their colours, "3D view", "side panel", "view cube" and "view bar" get a dotted underline, and "the Measure tab" shows in that tab's colour. Tips with no title show only the formatted text, as in the room editor.
  - Every panel **tab** and **sub-section title** has a tooltip (`v.group(title, colour, parent, tip)`); sub-section tips end with "Click to open or close; Alt/Option-click opens or closes every subsection." Every bar label (View, Display, Light, Section cut, drag) has the room editor's cap tip.
  - Text cut off with … shows its full text in the tooltip.
  - **Views 1–6**: back (5) and left (6) added.
  - **Measurements are kept**, drawn with numbered distance pills and listed in a Measurements sub-section of the Measure tab (total, x / y / z parts, ✕ to remove, clear all). Esc cancels a pending first point, Esc again stops measuring. The pointer shows not-allowed where nothing snaps, and a click there explains why. Measure tab sub-sections: Snap to, Measurements, Model size.
  - **See-through (V)** while measuring: the model turns x-ray and snapping also finds points behind the front surface. Remembered under `xrayKey` (`vz.xray`).
  - **Double-click the model** centres the view on that point (double-click empty space still fits).
  - **Save PNG** in the Export tab (module `snapshot`, on): the view on its dark background.
  - **Toast** messages over the view, with ×.
  - **Hover name**: the name of the part under the pointer, beside it (module `hoverName`, option `hoverText`).
  - **Graphics paused** cover from the room editor, with a restart 3D view button, and a toast when the view is back.
  - **Import tab** (module `importFiles`, on when the three loaders are present): choose or drop an STL, OBJ, GLB or glTF file (on the box or on the 3D view). File units (from the file, else guessed from the size, or picked), up axis (by format, or Y / Z) and replace or add are remembered under `importKey` (`vz.import`). A .gltf with embedded data is repacked as GLB in memory so it opens inside an Artifact. ES-module pages pass `loaders: { STLLoader, OBJLoader, GLTFLoader }`. Nothing is uploaded.
  - The **Export tab always shows**. When the page can't save files (downloads not granted in that view), it says so under the buttons instead of hiding the tab.
  - The panel button reads **hide panel** / **show panel** (key P; the room editor uses S, which is box here).
  - Left out as room-only: items, Dolby, speaker cones, dimensions, snap step, undo/history (planned edit kit), layouts and versions, cutaway, ceiling, seat view.
- Pages built on 1.1.x need re-inlining with `scripts/inline.py`. Nothing in the API was removed.

## 1.1.1 (2026-12-01)
- **Fix: STL export failed silently on claude.ai.** claude.ai downloads accept only allowlisted types, not `.stl`. The viewer now saves `<name>.stl.zip` (new `VZ.zip` helper, `zip` option, default on), uses the downloads capability by itself inside an Artifact, hides the Export group when downloads aren't available, and shows saved / cancelled / error status under the button.
- SKILL.md step 7 and `references/api.md` updated. Pages that inline the viewer and export STL need re-inlining with `scripts/inline.py`.

## 1.1.0
- Navigation from the room editor (addition_room_kit PR #17): drag orbit/pan choice, zoom + / − buttons, "? how to move" list, hint line.
