# 3D Visualizer changelog

## 1.2.0 (2026-12-02)
Core port of the room editor's newer work (decided 2026-12-01: core first, then the files kit, then the edit kit).
- **Keycaps.** Hot keys in tooltips, the "? how to move" list and `VZ.controlsTable` are drawn as small key boxes: Mac symbols (⇧ ⌥ ⌘) on a Mac, words elsewhere. `VZ.caps(text)` exposes the formatter.
- **Formatted tooltips.** Long tips show the first sentence bold, then one sentence per line; button names show as chips; pointer and key actions, numbers and colour words are coloured. `VZ.rich(text)` exposes it.
- **Group colours.** Bar labels and side-panel group titles use the group colours (View green, Display yellow, Light orange, Section cut pink, Measure magenta, Export blue, 3D health cyan), the same as the controls table.
- **Maximize is green and flashes 3 times** (about 5 s, was 5). While maximized it turns red and reads **exit maximize**, as in the room editor.
- **Side panel.** Sticky green "open all" and red "close all" once there are two or more groups (groups still start closed). Drag the splitter to resize it (arrow keys too, Shift for bigger steps, double-click resets; 240 px to 60 %). The new **panel** button, hot key **P**, hides it. Width and hidden state are remembered per browser under `panelKey` (`vz.panel`). New module `panelToggle` (on).
- **Measure snapping.** Points snap to the triangle under the pointer: vertex, edge midpoint, anywhere along an edge, else the face. Each kind can be turned off in the Measure group (remembered under `snapKey`, `vz.snap`). Markers, the line and labels are drawn as a screen-size overlay so they stay easy to see at any zoom: a ring (vertex), diamond (edge midpoint), square (along edge) or dot (face) under the pointer, a label beside it naming the snap and the running distance from the first point, a thick haloed line between the points with the distance on it, and a "Measuring: click two points · stop ✕" chip over the view while measure is on.
- **Crash hardening.** After the browser resets the 3D graphics, the viewer switches to **safe graphics** (no antialias, 1× pixels, low-power GPU), remembered under `gfxKey` (`vz.gfx`), with a toggle in 3D health. Full mode asks for the high-performance GPU. The last 6 resets and the actions before them survive a reload (`trailKey`, `vz.trail`) and show in 3D health under "before this page was loaded". The action trail keeps 24 steps. A click that moves under 5 px still counts as a click. Measure markers are no longer 3D objects, so measuring makes nothing on the GPU.
- New API: `v.setMeasure(on)`, `v.snap`, `v.setSnap(kind, on)`, `v.setSafeGraphics(on)`, `v.safeGraphics`, `v.setPanelWidth(px)`, `v.log(text)`, `v.group(title, colour, parentBody)` (nested groups: open all / close all reach them too). The zoom tooltips list Shift (fine) and Option (fast) as keycaps. New options: `panelKey`, `snapKey`, `gfxKey`, `trailKey`, `safeGraphics`, `autoSafe`.
- Pages built on 1.1.x need re-inlining with `scripts/inline.py`. Nothing in the API was removed.

## 1.1.1 (2026-12-01)
- **Fix: STL export failed silently on claude.ai.** claude.ai downloads accept only allowlisted types, not `.stl`. The viewer now saves `<name>.stl.zip` (new `VZ.zip` helper, `zip` option, default on), uses the downloads capability by itself inside an Artifact, hides the Export group when downloads aren't available, and shows saved / cancelled / error status under the button.
- SKILL.md step 7 and `references/api.md` updated. Pages that inline the viewer and export STL need re-inlining with `scripts/inline.py`.

## 1.1.0
- Navigation from the room editor (addition_room_kit PR #17): drag orbit/pan choice, zoom + / − buttons, "? how to move" list, hint line.
