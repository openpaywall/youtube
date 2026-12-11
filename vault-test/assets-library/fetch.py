#!/usr/bin/env python3
"""Reusable asset library for Cinematic 3D Documentary.
python3 fetch.py            # fetch everything in manifest.json that is missing
Writes lock.json (url, licence, authors, files) and LICENSES.md. Uses curl (honours the proxy CA)."""
import json, os, subprocess, sys, zipfile, re, pathlib
R = pathlib.Path(__file__).resolve().parent
M = json.load(open(R/'manifest.json'))
lock = json.load(open(R/'lock.json')) if (R/'lock.json').exists() else {}
def curl(url, out=None):
    a = ['curl', '-sSfL', '--retry', '3', url]
    if out: subprocess.run(a + ['-o', str(out)], check=True); return
    return subprocess.run(a, check=True, capture_output=True).stdout
def jget(url): return json.loads(curl(url))
def ph(kind, id, res):
    d = R/'polyhaven'/kind/id
    key = f'polyhaven/{kind}/{id}'
    if key in lock and d.exists(): return
    d.mkdir(parents=True, exist_ok=True)
    files = jget(f'https://api.polyhaven.com/files/{id}'); info = jget(f'https://api.polyhaven.com/info/{id}')
    got = []
    if kind == 'hdri':
        u = files['hdri'][res]['hdr']['url']; curl(u, d/os.path.basename(u)); got.append(u)
        try: t = files['tonemapped']['url']; curl(t, d/'preview.jpg')
        except Exception: pass
    else:
        g = files['gltf'][res]['gltf']; curl(g['url'], d/os.path.basename(g['url'])); got.append(g['url'])
        for rel, f in g['include'].items():
            (d/rel).parent.mkdir(parents=True, exist_ok=True); curl(f['url'], d/rel)
        if kind == 'texture':   # also the displacement map for Blender (not in the glTF)
            for k in ('Displacement', 'AO'):
                if k in files and res in files[k]:
                    u = files[k][res].get('png', files[k][res].get('jpg'))['url']; curl(u, d/'textures'/os.path.basename(u)); got.append(u)
    lock[key] = dict(source='Poly Haven', page=f'https://polyhaven.com/a/{id}', files=got, license='CC0 1.0',
                     authors=list(info.get('authors', {}).keys()), name=info.get('name', id))
def acg(id, res):
    d = R/'ambientcg'/id; key = f'ambientcg/{id}'
    if key in lock and d.exists(): return
    d.mkdir(parents=True, exist_ok=True)
    u = f'https://ambientcg.com/get?file={id}_{res}-JPG.zip'; z = d/'a.zip'; curl(u, z)
    zipfile.ZipFile(z).extractall(d); z.unlink()
    lock[key] = dict(source='ambientCG', page=f'https://ambientcg.com/view?id={id}', files=[u], license='CC0 1.0', authors=['Lennart Demes (ambientCG)'], name=id)
def mh(id, url):
    d = R/'makehuman'/id; key = f'makehuman/{id}'
    if key in lock and d.exists(): return
    d.mkdir(parents=True, exist_ok=True); z = d/'a.zip'; curl(url, z); zipfile.ZipFile(z).extractall(d); z.unlink()
    lock[key] = dict(source='MakeHuman Community asset packs', page=url.rsplit('/', 1)[0] + '/', files=[url], license='CC0 1.0', authors=['MakeHuman Community'], name=id)
def ext(id, page):
    d = R/'blender_ext'; d.mkdir(exist_ok=True); key = f'blender_ext/{id}'
    if key in lock and any(d.glob(f'*{id}*.zip')): return
    html = curl(page).decode(); u = re.search(r'https://extensions\.blender\.org/download/[^"]+\.zip', html).group(0)
    f = d/os.path.basename(u); curl(u, f)
    lock[key] = dict(source='Blender Extensions', page=page, files=[u], license='GPL-3.0-or-later (code); assets it ships are CC0', authors=['MakeHuman Community'], name='MPFB 2')
jobs = [(ph, k, i, r) for k, v in M['polyhaven'].items() for i, r in v.items()] + [(acg, i, r) for i, r in M['ambientcg'].items()] \
     + [(mh, i, u) for i, u in M['makehuman'].items()] + [(ext, i, u) for i, u in M['blender_ext'].items()]
for fn, *a in jobs:
    try: fn(*a); print('ok', *a[:2])
    except Exception as e: print('FAIL', *a[:2], e, file=sys.stderr)
    json.dump(lock, open(R/'lock.json', 'w'), indent=1)
with open(R/'LICENSES.md', 'w') as f:
    f.write('# Asset library — sources and licences\n\nEvery asset here is CC0 1.0 (public domain dedication) unless the row says otherwise. Credit is not required for CC0; we credit anyway.\n\n| Asset | Source | Licence | Authors | Page |\n|---|---|---|---|---|\n')
    for k, v in sorted(lock.items()): f.write(f"| `{k}` | {v['source']} | {v['license']} | {', '.join(v['authors'])} | {v['page']} |\n")
