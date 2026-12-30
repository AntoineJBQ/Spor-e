"""Photographie une planète. Usage : python3 outils/ecran/photo.py <planète 0-15> [secondes simulées] [tribu à cadrer] [largeur hauteur]
Écrit photo.png dans le dossier courant. Exemple : python3 outils/ecran/photo.py 5 300 1 1500 950"""
import sys
from commun import jeu
a = [int(x) for x in sys.argv[1:]] + [None] * 5; m, s, t, w, h = a[0] or 0, a[1] or 0, a[2] or 0, a[3] or 1500, a[4] or 950
with jeu(w, h) as pg:
    pg.evaluate("m=>{SPOREE.setup.map=m;SPOREE.setup.camp=true;SPOREE.launch(false)}", m)
    pg.evaluate("([s,t])=>{const g=SPOREE.g;for(let i=0;i<s*20;i++){Sim.step(g,.05);g.fx.length=0}const b=g.tribes[t].base;View.focus(b.x,b.z);for(let i=0;i<20;i++)SPOREE.frame(.05)}", [s, t])
    print('habitants par tribu', pg.evaluate("SPOREE.g.tribes.map(t=>t.pop).join()")); pg.screenshot(path='photo.png')
