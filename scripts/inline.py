#!/usr/bin/env python3
"""Inline the 3D Visualizer into a single self-contained HTML page.

Replaces everything between <!-- VZ:INLINE ... --> and <!-- /VZ:INLINE --> (or a lone
<!-- VZ:INLINE --> marker) with inline <style>/<script> tags:
  vz-viewer.css, three.js r128, OrbitControls r128, vz-viewer.js

Usage:
  python3 inline.py page.html [-o out.html] [--no-three] [--loaders stl,obj,gltf,fbx,3mf,ply,dae]

--no-three  leave three.js out (the page already loads its own three.js, e.g. an ES-module
            build like the Room Layout 3D page; pass {THREE, OrbitControls} to VZ.create).
--loaders   also inline three r128's readers: stl, obj, gltf, fbx, 3mf, ply, dae (THREE.STLLoader etc.,
            with fflate and NURBS curves where a reader needs them). STEP / IGES need no flag: the
            OpenCascade reader (7.7 MB) loads from the CDN the first time such a file is opened.
            for pages where people drop in their own model files. Ignored with --no-three.
Without -o the page is rewritten in place.
"""
import argparse, pathlib, re, sys

HERE = pathlib.Path(__file__).resolve().parent.parent / 'assets'


def block(no_three: bool, loaders=()) -> str:
    css = (HERE / 'vz-viewer.css').read_text()
    js = (HERE / 'vz-viewer.js').read_text()
    # a literal </script> inside inlined code would end the tag early
    tag = lambda code: '<script>\n' + code.replace('</script', '<\\/script') + '\n</script>'
    parts = ['<style>\n' + css + '\n</style>']
    if not no_three:
        parts.append(tag((HERE / 'vendor/three-r128.min.js').read_text()))
        parts.append(tag((HERE / 'vendor/OrbitControls-r128.js').read_text()))
        # each format's reader, with what it needs first (fflate unzips 3MF and compressed FBX; FBX NURBS curves)
        names = {'stl': ['STLLoader'], 'obj': ['OBJLoader'], 'gltf': ['GLTFLoader'], 'glb': ['GLTFLoader'],
                 'fbx': ['fflate', 'NURBSUtils', 'NURBSCurve', 'FBXLoader'], '3mf': ['fflate', 'ThreeMFLoader'],
                 'ply': ['PLYLoader'], 'dae': ['ColladaLoader']}
        want = [n for x in loaders if x.strip() for n in names[x.strip().lower()]]
        for n in dict.fromkeys(want):
            f = HERE / ('vendor/fflate-r128.min.js' if n == 'fflate' else f'vendor/{n}-r128.js')
            parts.append(tag(f.read_text()))
    parts.append(tag(js))
    ver = re.search(r"VERSION = '([^']+)'", js).group(1)
    return '<!-- VZ:INLINE v' + ver + ' -->\n' + '\n'.join(parts) + '\n<!-- /VZ:INLINE -->'


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('page')
    ap.add_argument('-o', '--out')
    ap.add_argument('--no-three', action='store_true')
    ap.add_argument('--loaders', default='', help='comma list: stl,obj,gltf,fbx,3mf,ply,dae')
    a = ap.parse_args()
    src = pathlib.Path(a.page).read_text()
    new = block(a.no_three, a.loaders.split(','))
    pat = re.compile(r'<!-- VZ:INLINE.*?<!-- /VZ:INLINE -->', re.S)
    if pat.search(src):
        out = pat.sub(lambda m: new, src, count=1)
    elif '<!-- VZ:INLINE -->' in src:
        out = src.replace('<!-- VZ:INLINE -->', new, 1)
    else:
        sys.exit('No <!-- VZ:INLINE --> marker found. Put one in <head> where the viewer should go.')
    dest = pathlib.Path(a.out or a.page)
    dest.write_text(out)
    print(f'wrote {dest} ({len(out) / 1e6:.2f} MB)')


if __name__ == '__main__':
    main()
