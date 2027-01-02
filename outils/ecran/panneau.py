"""Ergonomie du panneau de gauche, dans le vrai jeu : tout est visible sans défiler, et la souris comme le clavier répondent.
Usage : python3 outils/ecran/panneau.py [langue]   (fr-FR par défaut, ou en-US)"""
import sys
from commun import ARGS, ouvrir, serveur
from playwright.sync_api import sync_playwright
bad = 0
def ok(n, c, x=''):
    global bad; bad += not c; print('ok  ' if c else 'RATÉ', n, x)
# Planète p ; « plein » : tous les bâtiments et douze unités de chaque type
PARTIE = """([p,plein])=>{SPOREE.setup.map=p;SPOREE.setup.camp=true;SPOREE.launch(false);const g=SPOREE.g,t=g.tribes[0],s=t.shaman;g.tuto=null;document.getElementById('tuto').hidden=true;g.tribes.forEach(q=>q.ai=false);
if(plein){t.builds=[...Sim.ALLB];for(const k of ['warrior','fire','preacher','spy'])for(let i=0;i<12;i++)g.units.push(Object.assign({},s,{id:g.nextId++,k,hp:Sim.KIND[k].hp,x:s.x+i%4,z:s.z+3+(i>>2),st:'idle',o:null,q:null,tgt:null,inB:null}))}
for(let i=0;i<4;i++)SPOREE.frame(.05)}"""
CACHE = "()=>['body','spells'].map(i=>{const e=document.getElementById(i);return Math.max(0,e.scrollHeight-e.clientHeight-1)})"
with serveur() as url, sync_playwright() as p:
    b = p.chromium.launch(args=ARGS); pg = ouvrir(b.new_page(viewport={'width': 1366, 'height': 650}, locale=(sys.argv[1:] or ['fr-FR'])[0]), url); pg.set_default_timeout(8000)
    image = lambda: pg.evaluate("for(let i=0;i<4;i++)SPOREE.frame(.09)")  # le panneau se met à jour toutes les 0,15 s
    onglet = lambda: pg.evaluate("document.querySelector('#tabs [aria-selected=true]').dataset.tab"); vise = lambda: pg.evaluate("document.getElementById('c').classList.contains('aim')")
    vus = lambda: [i for i in ('build', 'spells', 'folk') if pg.locator('#' + i).is_visible()]
    for planete, plein in ((6, 0), (13, 1)):
        pg.evaluate(PARTIE, [planete, plein]); pg.click('[data-tab=build]')
        for w, h in ((1920, 1080), (1440, 780), (1366, 650), (1280, 600)):
            pg.set_viewport_size({'width': w, 'height': h}); image()
            for t in ('build', 'folk'):
                pg.click(f'[data-tab={t}]'); image(); l = vus(); ok(f'  page {t}', l == (['build', 'spells'] if t == 'build' else ['folk']), l)
                v = pg.evaluate(CACHE); ok(f'planète {planete + 1}, {w} x {h}, {t} : rien de caché', v == [0, 0], v)
    pg.click('[data-tab=build]'); l = []
    for _ in range(4): pg.keyboard.press('n'); image(); l.append(onglet())
    ok('la touche N alterne les deux onglets', l == ['folk', 'build'] * 2, l)
    pg.click("[data-tab=build]"); image()
    pg.click('#who [data-k=warrior]'); image(); ok('choisir des guerriers ne change pas de page', onglet() == 'build')
    pg.click('[data-tab=folk]'); pg.keyboard.press('1'); image(); ok('un sort se lance au clavier depuis Population', vise() and onglet() == 'folk'); pg.keyboard.press('Escape')
    pg.keyboard.press('t'); image(); ok('un bâtiment aussi', vise() and onglet() == 'folk'); pg.keyboard.press('Escape'); pg.click('[data-tab=build]'); image()
    pg.evaluate("addEventListener('contextmenu',e=>{window.menu=!e.defaultPrevented})")
    for q in ('#map', '[data-tab=build]', '#build [data-b=hut]', '#share b', '#sp'):
        pg.click(q, button='right'); ok(f'clic droit sur {q} : pas de menu du navigateur', not pg.evaluate('menu'))
    pg.click('#spells [data-s=blast]'); a = vise(); pg.keyboard.press('Enter'); ok('Entrée ne rejoue pas le dernier bouton cliqué', a and vise())
    b.close()
print('tout va bien' if not bad else f'{bad} raté(s)'); sys.exit(bad > 0)
