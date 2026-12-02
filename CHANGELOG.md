# 3D Visualizer changelog

## 1.1.1 (2026-12-01)
- **Fix: STL export failed silently on claude.ai.** claude.ai downloads accept only allowlisted types, not `.stl`. The viewer now saves `<name>.stl.zip` (new `VZ.zip` helper, `zip` option, default on), uses the downloads capability by itself inside an Artifact, hides the Export group when downloads aren't available, and shows saved / cancelled / error status under the button.
- SKILL.md step 7 and `references/api.md` updated. Pages that inline the viewer and export STL need re-inlining with `scripts/inline.py`.

## 1.1.0
- Navigation from the room editor (addition_room_kit PR #17): drag orbit/pan choice, zoom + / − buttons, "? how to move" list, hint line.
