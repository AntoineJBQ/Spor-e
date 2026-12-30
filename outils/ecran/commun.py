"""Ouvre le vrai jeu dans un Chromium sans écran, pour le tester à la souris ou le photographier.
Il faut : pip install playwright (puis playwright install chromium s'il manque) et npm.
Le jeu est construit par outils/itch.py : il tourne donc sans Internet, même là où les CDN sont bloqués."""
import contextlib, functools, http.server, os, subprocess, sys, tempfile, threading, zipfile
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-proxy-server', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--disable-features=WebRtcHideLocalIpsWithMdns']
OPTIONS = "localStorage.setItem('sporee-options',JSON.stringify({hd:false,mus:0,snd:0,tipLoad:1,skeys:{}}))"

class Muet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

@contextlib.contextmanager
def serveur():
    """Construit le jeu autonome, le sert en local et rend son adresse."""
    with tempfile.TemporaryDirectory() as d:
        subprocess.run([sys.executable, os.path.join(ROOT, 'outils', 'itch.py')], check=True, stdout=subprocess.DEVNULL)
        with zipfile.ZipFile(os.path.join(ROOT, 'sporee-itch.zip')) as z: z.extractall(d)
        s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Muet, directory=d)); threading.Thread(target=s.serve_forever, daemon=True).start()
        try: yield f'http://127.0.0.1:{s.server_port}/index.html'
        finally: s.shutdown()

def ouvrir(pg, url):
    """Charge le jeu, options légères, horloge arrêtée : c'est SPOREE.frame(dt) qui fait avancer une image."""
    pg.set_default_timeout(60000); pg.on('pageerror', lambda e: print('ERREUR PAGE', e, (e.stack or '')[:400]))
    pg.goto(url); pg.evaluate(OPTIONS); pg.reload(); pg.evaluate("SPOREE.manual=true;View.quality=0"); return pg

@contextlib.contextmanager
def jeu(w=1280, h=760):
    with serveur() as url, sync_playwright() as p:
        b = p.chromium.launch(args=ARGS)
        try: yield ouvrir(b.new_page(viewport={'width': w, 'height': h}, locale='fr-FR'), url)
        finally: b.close()
