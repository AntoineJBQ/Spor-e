"""Deux ou trois navigateurs jouent la même partie. Usage : python3 outils/ecran/duo.py room|peer|peer3
room : liaison de la page Claude, imitée. peer, peer3 : liaison directe ; il faut un serveur local, une fois : npm install --prefix /tmp/pair peer
Le recalage affiché (recal) vient d'un écart provoqué exprès : 1 est normal."""
import os, subprocess, sys, time
from playwright.sync_api import sync_playwright
from commun import ARGS, ouvrir, serveur
mode = sys.argv[1] if len(sys.argv) > 1 else 'room'
ROOM="""()=>{window.claude={use:async n=>n!=='room'?null:{join:async name=>{if(!/^[a-z0-9][a-z0-9_.-]{0,47}$/.test(name))throw{code:'invalid_argument'};const c=new BroadcastChannel('R'+name),L=[];let q=[];window.STAT={n:0,max:0,lost:0};c.onmessage=e=>setTimeout(()=>L.forEach(f=>f({data:e.data,sameTab:false})),60+Math.random()*60);return{emit:async(t,d)=>{const s=JSON.stringify(d),b=new Blob([s]).size,now=performance.now();q=q.filter(x=>now-x<1000);q.push(now);STAT.n++;STAT.max=Math.max(STAT.max,b);if(b>4096)throw{code:'invalid_argument'};if(q.length>40||Math.random()<.03){STAT.lost++;return}c.postMessage(JSON.parse(s))},on:(t,f)=>{L.push(f)},leave:async()=>c.close()}}}}}"""
br = None
if mode != 'room': br = subprocess.Popen(['node', '-e', "const {PeerServer}=require('/tmp/pair/node_modules/peer');PeerServer({port:9009,host:'127.0.0.1',path:'/p'})"], stdout=subprocess.DEVNULL); time.sleep(2.5)
try:
  with serveur() as url, sync_playwright() as p:
    b = p.chromium.launch(args=ARGS)
    N=3 if mode=='peer3' else 2; cx=b.new_context(viewport={'width':1000,'height':640},locale='fr-FR'); ext=[]; cx.on('request',lambda r: ext.append(r.url[:80]) if '127.0.0.1' not in r.url and not r.url.startswith(('data:','blob:')) else None); P=[]
    for i in range(N):
        pg=cx.new_page(); ouvrir(pg,url); pg.evaluate("Net.broker={host:'127.0.0.1',port:9009,path:'/p',config:{iceServers:[]}}"); 
        if mode=='room': pg.evaluate(ROOM)
        P.append(pg)
    A=P[0]; A.click('[data-go=multi]'); A.fill('#pseudo','A'); A.click('[data-net=host]'); A.wait_for_selector('#roomcode'); code=A.inner_text('#roomcode')
    for i,B in enumerate(P[1:]): B.click('[data-go=multi]'); B.fill('#pseudo','B%d'%i); B.fill('#code',code); B.click('[data-net=join]'); B.wait_for_selector('.here')
    A.wait_for_function("n=>document.querySelectorAll('.here li b').length==n",arg=N); A.wait_for_timeout(2500); A.select_option('#nmap','10'); 
    if N==3: A.click('[data-net=coop][data-v="1"]')
    A.wait_for_timeout(1500); print(mode,'latence',[round(q.evaluate('Net.rtt')*1000) for q in P[1:]],'ms'); A.click('[data-net=go]'); [q.wait_for_function('Net.live') for q in P]
    fr=lambda:[q.evaluate("SPOREE.frame(.03)") for q in P]
    import random
    for k in range(260):
        fr(); A.wait_for_timeout(25)
        if k%12==0: P[k//12%N].evaluate("()=>{const g=SPOREE.g,T=g.tribes[g.me];Net.cmd({k:'order',y:'move',u:g.units.filter(u=>u.t===g.me&&u.k==='brave'&&Math.random()<.5).map(u=>u.id),o:{x:T.base.x+Math.random()*20-10,z:T.base.z+Math.random()*20-10}})}")
        if k==120: P[1].evaluate("SPOREE.g.units[5].x+=3")
    st="()=>({tour:Net.lock.turn,retard:Net.go.delay+'x'+Net.go.ticks*50+'ms',side:SPOREE.g.side,pop:SPOREE.g.tribes.map(t=>t.pop+(t.ai?'ia':'')).join(','),recal:Net.lock.drift,attente:+Net.lock.wait.toFixed(2),stat:window.STAT})"
    for q in P: print('  ',q.evaluate(st))
    if N==3: # un invite part : l'autre continue
        P[2].close(); P.pop(); [ (fr(),A.wait_for_timeout(30)) for k in range(80)]; print('   apres depart',[q.evaluate("SPOREE.g.tribes[2].ai+' tour '+Net.lock.turn") for q in P]);
    print('   appels externes',ext); b.close()
finally:
    if br: br.terminate()
