#!/usr/bin/env python3
"""Construit sporee-itch.zip : le jeu autonome, sans aucun appel à Internet, prêt à déposer sur itch.io.
Usage : python3 outils/itch.py   (il faut npm, pour récupérer three.js et les polices)"""
import glob, os, re, shutil, subprocess, tarfile, tempfile, zipfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); GAME = os.path.join(ROOT, 'jeu'); OUT = os.path.join(ROOT, 'sporee-itch.zip')
PK = {'three': 'three@0.160.0', 'caprasimo': '@fontsource/caprasimo@5.3.1', 'figtree': '@fontsource/figtree@5.3.1', 'peerjs': 'peerjs@1.5.5'}
with tempfile.TemporaryDirectory() as tmp:
    d = os.path.join(tmp, 'jeu'); os.makedirs(os.path.join(d, 'lib')); src = {}
    for k, name in PK.items():
        p = os.path.join(tmp, k); os.makedirs(p); subprocess.run(['npm', 'pack', name, '--silent'], cwd=p, check=True, stdout=subprocess.DEVNULL)
        with tarfile.open(glob.glob(p + '/*.tgz')[0]) as t: t.extractall(p, filter='data')
        src[k] = os.path.join(p, 'package')
    shutil.copytree(GAME, d, dirs_exist_ok=True)
    shutil.copy(src['three'] + '/build/three.min.js', d + '/lib/three.min.js'); shutil.copy(src['peerjs'] + '/dist/peerjs.min.js', d + '/lib/peerjs.min.js'); css = ''
    for fam, k, w in (('Caprasimo', 'caprasimo', 400), ('Figtree', 'figtree', 500), ('Figtree', 'figtree', 700)):
        f = f'{k}-latin-{w}-normal.woff2'; shutil.copy(f'{src[k]}/files/{f}', d + '/lib/' + f); css += f"@font-face{{font-family:{fam};font-weight:{w};font-display:swap;src:url(lib/{f}) format('woff2')}}\n"
    with open(d + '/lib/LICENCES.txt', 'w') as o:
        for k in PK: o.write(f'==== {PK[k]} ====\n' + open(src[k] + '/LICENSE').read() + '\n\n')
    h = open(d + '/index.html').read()
    h, a = re.subn(r'<link href="https://fonts\.googleapis\.com[^>]*>\n?', '', h); h, b = re.subn(r'https://cdn\.jsdelivr\.net/npm/three@[^"]*', 'lib/three.min.js', h); h = re.sub(r'<meta name="claude:[^>]*>\n?', '', h)
    h, c = re.subn(r'<style>\n?', lambda m: '<style>\n' + css, h, count=1); assert a == b == c == 1, (a, b, c); assert 'https://' not in h, 'il reste un lien externe'
    open(d + '/index.html', 'w').write(h)
    r = open(d + '/reseau.js').read(); r, n = re.subn(r'https://cdn\.jsdelivr\.net/npm/peerjs@[^\']*', 'lib/peerjs.min.js', r); assert n == 1; open(d + '/reseau.js', 'w').write(r)  # n'appelle Internet que si l'on joue à plusieurs
    with zipfile.ZipFile(OUT, 'w', zipfile.ZIP_DEFLATED) as z:
        for r, _, fs in os.walk(d):
            for f in sorted(fs): z.write(os.path.join(r, f), os.path.relpath(os.path.join(r, f), d))
print(OUT, os.path.getsize(OUT) // 1024, 'Ko')
