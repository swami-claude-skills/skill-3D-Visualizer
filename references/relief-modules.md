# Relief-only extras

The Image to Relief Generator (https://claude.ai/artifact/F5yin5aiRLYik5QvzXFpiw) draws a heightfield with its own shader, so a few of its controls only make sense for reliefs and other height grids. The generic module covers the rest. When a page shows a relief, add these on top of it.

## Already in the module, just turn them on

| Relief control | How |
|---|---|
| Stock box (S) | `modules: { box: true }, boxLabel: 'stock box', boxTip: 'Outlines the stock block: the sign plus its margin, as thick as base plus relief.'` |
| Z exaggeration 0.5× to 3× | `modules: { exaggerate: true }`. Scales the up axis about the model's floor; readouts, measure and STL stay at true scale. |
| X/Y section cut only | `sectionAxes: 'xy'` |
| Fast probe on huge grids | Pass `pick` that ray-marches the heightfield (the relief's `pick()`), instead of three.js raycasting 2 M triangles. |

## Add with the hooks

- **Contours (C)** with 0.5, 1, 2 or 5 mm spacing, every fifth line darker. In the relief they are drawn in the fragment shader: `f = z / interval; d = abs(fract(f - .5) - .5) / fwidth(f)`, mixed toward near-black. For a standard material, patch it with `material.onBeforeCompile` (needs the world-space height as a varying) or build the lines on the CPU (marching squares, as the relief's contour export does) and add them to `v.helpers`. Register the button with `v.addButton('display', { label: 'contours', key: 'C', toggle: true, ... })`.
- **Shading presets**: maple, walnut, clay, machining wax, height bands (12 steps, turbo palette), slope map (0° to 65°+), source image, tool reach. Pass them in `shadingModes`, handle them in `onShading`, and show the legend with `v.setLegend('Height bands (12 steps)', 'linear-gradient(90deg,#30123b,#4686fb,#1ae4b6,#a2fc3c,#faba39,#e4460a,#7a0403)', 'base', 'top')`.
- **Parallel toolpath preview (T), play/scrub (Space)**: side-panel group via `v.group('Parallel toolpath preview')`, animation via `onFrame`, tool mesh and path lines in `v.helpers`.
- **Exports** (STL/OBJ zipped, 16-bit PNG heightmap, outline and contour DXF + SVG, settings JSON): these read the height grid, not the mesh, so they stay in the relief page. The module's `exportSTL` is the generic fallback.
- **Basic (Canvas 2D) viewer** when WebGL is off: heightfield-only, stays in the relief page. The module shows a clear error with a restart button instead.

## Where the source lives

Read the relief page with the Artifact tool (`action: read`) and search the saved HTML for `Image-to-Relief 3D viewer` (viewer), `rgCore` (relief engine) and `TIPS = {` (tooltip text). Take code from there, never from memory.
