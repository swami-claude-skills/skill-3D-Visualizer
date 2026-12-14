# Room Layout 3D: how it differs (checked 2026-11-30)

The room editor (https://claude.ai/artifact/DkUakGfjRpCL1KnEbfPCxW, sources in the project's `room-kit-phase1/`, repo `swami-claude-skills/addition_room_kit`) has its own three.js scene. Since PR #3 (merged 2026-11-29) it has its own port of these viewer controls: view cube, standard views, fit, ortho, auto-rotate, zoom region, flashing Maximize, light sliders, section cut, probe readout and the 1–4/F/O/R/X/Z hot keys. PR #17 then added the navigation controls this module now shares (v1.1.0): the drag orbit/pan choice, zoom + / zoom − buttons, the "? how to move" list and a fuller hint line. The port lives in the page's own `rk-` code, not in this module, so the two can drift. Re-read the page before relying on the details below.

| Topic | Relief viewer / this module | Room editor |
|---|---|---|
| three.js | r128, inlined, global `THREE` | 0.160 ES modules, bundled by `build.py` (esbuild) |
| Up axis | Z-up | Y-up (`up: 'y'`) |
| Internal units | millimetres | inches, shown as feet-inches, in, mm, cm or m (`units.js`, `fmtLen`). Use `units: ''` and `formatLength: v => fmtLen(v, display)` |
| Class prefix | `vz-` (relief page itself uses `mv-`) | `rk-` (`rk-bar2`, `rk-bar3`, `rk-maxbtn`, `rk-zoombox`, `rk-sl`, `rk-sub`) |
| Maximize | `.vz.max`, z-index 2000, flashes 3 times on view (since 1.2.0) | `.rk-editor.max`, z-index 9000, `rk-flash` pulses 3 times |
| Side panel | 300 px, collapsible groups | 360 px tabbed panel (`rk-tabs`) with editing forms and collapsible subsections (`rk-sub`) |
| Labels | none | CSS2DRenderer labels (dimensions, walls, speakers) |
| Plan view | `top` view + `ortho` | ortho camera set from above with `up = (0,0,-1)` |
| Picking | raycast on meshes | raycast with drag-to-move objects and snapping |
| Drag choice key | `vz.nav` | `roomkit.nav` |
| Auto-rotate key | R | A (R rotates the selected item) |
| Views | 1–4 iso, top, front, right | 1–6 adds back and left; T plan, P iso, Home saved view |
| How-to-move list | built from the modules, plus `helpRows` | also lists item moves (select, drag, nudge, rotate, hide, undo) |

## Should the room editor switch to the module?

It doesn't have to: its own port already gives it the look and controls. The module is worth adopting later only to keep one viewer in sync across pages (a fix or new control lands everywhere). If that time comes, its editing (drag, snap, labels, tabs) stays its own, and it can either:

1. Create the viewer with `VZ.create(el, { THREE, OrbitControls, up: 'y', units: '', formatLength, panel: false })`, put its room group in `v.root` with `v.setObject(roomGroup, { refit: false })`, call `v.refresh()` after every edit, and add the CSS2D label renderer on top of `v.stage`. Or
2. Keep its renderer and bring its `rk-` port in line with this module when either changes (same colours, timings and hot keys; both flash 3 pulses since 1.2.0). The editor keeps its own port until the kits ship (decided 2026-12-01)..

That choice belongs to the room editor thread.
