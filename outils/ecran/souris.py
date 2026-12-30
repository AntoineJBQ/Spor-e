"""Chaque commande du jeu, à la souris, dans le vrai jeu : l'ordre reçu vise-t-il bien ce qui a été cliqué ?
Usage : python3 outils/ecran/souris.py [court]   (« court » saute les prières des seize planètes)"""
import sys
from commun import jeu
bad = 0
def ok(n, c, x=''):
    global bad; bad += not c; print('ok  ' if c else 'RATÉ', n, x)
with jeu(900, 600) as pg:
    J=lambda js,a=None: pg.evaluate(js,a)
    def start(m,camp=True):
        J("([m,c])=>{SPOREE.setup.map=m;SPOREE.setup.camp=c;SPOREE.setup.who=[...Sim.MAPS[m].foes];SPOREE.launch(false);const g=SPOREE.g;g.tuto=null;document.getElementById('tuto').hidden=true;g.tribes.forEach(t=>t.ai=false);window.Q={mk(t,k,x,z){const u=Object.assign({},g.tribes[0].shaman,{id:g.nextId++,t,k,hp:Sim.KIND[k].hp,x,z,st:'idle',o:null,q:null,tgt:null,inv:0,think:9e9,post:null,inB:null,reveal:9});g.units.push(u);return u},bd(t,type,x,z,done=1){const B=Sim.BUILD[type],b={id:g.nextId++,type,t,x,z,r:B.r,rot:0,hp:B.hp,max:B.hp,need:B.wood,done,prep:1,wood:done?B.wood:0,lvl:1,bld:true,inside:[],pile:0,craft:0,breed:0,up:0,work:0,train:0,hitAt:-99,fetchT:0};g.buildings.push(b);g.bVer++;return b},spot(d){const B=g.tribes[0].base;for(let i=0;i<4000;i++){const a=i*2.4,r=d+i*.004,x=B.x+Math.cos(a)*r,z=B.z+Math.sin(a)*r;if(Sim.canPlace(g,'war',x,z)&&!g.trees.some(t=>Sim.dist(t,{x,z})<3.5)&&!g.units.some(u=>Sim.dist(u,{x,z})<3)&&!g.vehicles.some(v=>Sim.dist(v,{x,z})<5))return{x,z}}}}}",[m,camp]); J("for(let i=0;i<4;i++)SPOREE.frame(.03)")
    def click(expr,h=.3,btn='right',mods=[]):
        J("e=>{const q=eval(e);View.focus(q.x,q.z);for(let i=0;i<40;i++)View.draw(SPOREE.g,.05,{sel:SPOREE.sel,me:0})}",expr); s=J("([e,h])=>{const q=eval(e),s=View.toScreen(q.x,q.z,Math.max(0,Sim.heightAt(SPOREE.g,q.x,q.z))+(q.y||0)+h);return [s.x,s.y]}",[expr,h])
        for k in mods: pg.keyboard.down(k)
        pg.mouse.move(*s); pg.mouse.click(*s,button=btn)
        for k in mods: pg.keyboard.up(k)
        return s
    sel=lambda e: J("e=>{SPOREE.sel.clear();[].concat(eval(e)).forEach(u=>SPOREE.sel.add(u))}",e)
    first="[...SPOREE.sel][0]"
    start(3); J("()=>{const g=SPOREE.g;g.tribes[0].builds=[...Sim.ALLB];window.P=Q.spot(9);window.w=Q.mk(0,'warrior',P.x-4,P.z);window.br=Q.mk(0,'brave',P.x-4,P.z+1);window.f=Q.mk(0,'fire',P.x-4,P.z+2);window.sp=Q.mk(0,'spy',P.x-4,P.z-2)}")
    def cas(nom,mk,who,cond,h=.3,mods=[]):
        J("m=>{window.X=eval(m)}",mk); sel(who); click('X',h,'right',mods); r=J("c=>{const u=[...SPOREE.sel][0],X=window.X;return [!!eval(c),u&&u.st]}",cond); ok(nom,r[0],r[1]); J("()=>{const g=SPOREE.g,X=window.X;if(X&&g.buildings.includes(X))g.buildings.splice(g.buildings.indexOf(X),1);if(X&&g.units.includes(X)&&X.t)g.units.splice(g.units.indexOf(X),1);if(X&&g.vehicles.includes(X))g.vehicles.splice(g.vehicles.indexOf(X),1);g.bVer++;for(const u of[w,br,f,sp]){Sim.stop(g,[u]);u.st='idle';u.o=null;u.q=null}}")
    cas('aller',"({x:P.x,z:P.z})",'w',"u.st==='move'&&Math.hypot(u.o.x-X.x,u.o.z-X.z)<1.5",0)
    cas('attaquer une unité',"Q.mk(1,'warrior',P.x,P.z)",'w',"u.st==='attack'&&u.o.target===X",.6)
    cas('détruire un bâtiment',"Q.bd(1,'hut',P.x,P.z)",'w',"u.st==='attack'&&u.o.target===X")
    cas('construire',"Q.bd(0,'hut',P.x,P.z,0)",'br',"u.st==='build'&&u.o.b===X")
    cas('habiter',"Q.bd(0,'hut',P.x,P.z)",'br',"u.st==='enter'&&u.o.b===X")
    cas('réparer',"(b=>{b.hp=50;return b})(Q.bd(0,'hut',P.x,P.z))",'br',"u.st==='repair'&&u.o.b===X")
    cas('former',"Q.bd(0,'war',P.x,P.z)",'br',"u.st==='train'&&u.o.b===X")
    cas('travailler au chantier naval',"Q.bd(0,'port',P.x,P.z)",'br',"u.st==='enter'&&u.o.b===X")
    cas('monter dans la tour',"Q.bd(0,'tower',P.x,P.z)",'f',"u.st==='man'&&u.o.b===X")
    cas('  chamane dans la tour',"Q.bd(0,'tower',P.x,P.z)",'SPOREE.g.tribes[0].shaman',"u.st==='man'&&u.o.b===X")
    cas('  espion dans la tour',"Q.bd(0,'tower',P.x,P.z)",'sp',"u.st==='man'&&u.o.b===X")
    V="(t=>{const v={id:SPOREE.g.nextId++,type:'balloon',t,x:P.x,z:P.z,y:0,rot:0,r:.6,hp:150,max:150,inside:[],from:null,bld:true,veh:true,hitAt:-99};SPOREE.g.vehicles.push(v);return v})"
    cas('embarquer',V+'(0)','w',"u.st==='board'&&u.o.v===X",.4); cas('voler un ballon',V+'(1)','w',"u.st==='board'&&u.o.v===X",.4)
    cas('couper du bois',"SPOREE.g.trees.filter(t=>t.size>=2&&Sim.dist(t,SPOREE.g.tribes[0].base)<16)[0]",'br',"u.st==='harvest'",0); cas('brûler des arbres',"SPOREE.g.trees.filter(t=>t.size>=2&&Sim.dist(t,SPOREE.g.tribes[0].base)<16)[0]",'sp',"u.st==='torch'&&Math.hypot(u.o.x-X.x,u.o.z-X.z)<1",0)
    cas('source',"SPOREE.g.springs[0]",'w',"u.st==='move'&&Sim.dist(u.o,X)<3",.1)
    for i in range(J("SPOREE.g.totems.length")): cas('prier '+J("i=>{const t=SPOREE.g.totems[i];return t.gift||t.gifts.map(x=>x.id).join()}",i),f"SPOREE.g.totems[{i}]",'SPOREE.g.tribes[0].shaman',"u.st==='pray'&&u.o.t===X",.2)
    # file, ronde, escorte, arrêt
    sel('w'); click("({x:P.x,z:P.z})",0); click("({x:P.x+4,z:P.z})",0,'right',['Shift']); ok('Maj ajoute à la file',J("w.st==='move'&&w.q&&w.q.length===1")); pg.keyboard.press('o'); ok('Arrêter vide tout',J("w.st==='idle'&&!w.q"))
    sel('w'); pg.keyboard.press('Semicolon') if False else pg.keyboard.press('KeyM'); click("({x:P.x+3,z:P.z})",0,'left'); ok('patrouiller',J("w.st==='patrol'")); pg.keyboard.press('Period'); ok('escorter',J("w.st==='escort'")); pg.keyboard.press('KeyO')
    # tous les sorts et bâtiments
    for k in J("Sim.ALLS"):
        J("k=>{const g=SPOREE.g,T=g.tribes[0],s=T.shaman;s.st='idle';s.o=null;s.q=null;T.allow.add(k);for(const q of Sim.ALLS){T.spells[q].n=q===k?2:0}SPOREE.sel.clear();for(let i=0;i<3;i++)SPOREE.frame(.08);s.st='idle'}",k); q=pg.query_selector(f'[data-s="{k}"]'); 
        if not q: ok('bouton du sort '+k,False); continue
        J("k=>document.querySelector(`#spells [data-s=\"${k}\"]`).click()",k); click("({x:SPOREE.g.tribes[0].shaman.x+3,z:SPOREE.g.tribes[0].shaman.z+2})",0,'left'); r=J("()=>{const s=SPOREE.g.tribes[0].shaman;return [s.st,s.o&&s.o.spell]}"); ok('sort '+k,r==['cast',k],r); pg.keyboard.press('Escape') if J("document.getElementById('c').classList.contains('aim')") else None
    J("()=>{SPOREE.g.tribes[0].shaman.st='idle'}")
    for k in ['hut','tower','war','fire','temple','spy']:
        n=J("SPOREE.g.buildings.length"); J("()=>{SPOREE.sel.clear();SPOREE.sel.add(br);window.P2=Q.spot(6)}"); J("k=>document.querySelector(`#build [data-b=\"${k}\"]`).click()",k); click('P2',0,'left'); r=J("n=>{const l=SPOREE.g.buildings;return l.length>n&&[l[l.length-1].type,br.st,br.o&&br.o.b===l[l.length-1]]}",n); ok('poser '+k,bool(r) and r[0]==k and r[1]=='build' and r[2],r); J("n=>{SPOREE.g.buildings.length=n;SPOREE.g.bVer++;br.st='idle';br.o=null}",n)
        if J("document.getElementById('c').classList.contains('aim')"): pg.keyboard.press('Escape')
    # une prière par planète, à la souris
    for m in range(0 if 'court' in sys.argv else 16):
        start(m); n=J("SPOREE.g.totems.length"); r=[]
        for i in range(n):
            if not J("i=>{const g=SPOREE.g,t=g.totems[i];return !g.seen||g.seen[Math.round(t.z)*g.N+Math.round(t.x)]>0}",i): J("()=>{SPOREE.g.seen.fill(255)}")
            sel('SPOREE.g.tribes[0].shaman'); click(f"SPOREE.g.totems[{i}]",.2); r.append(J("i=>{const s=SPOREE.g.tribes[0].shaman;return s.st==='pray'&&s.o.t===SPOREE.g.totems[i]}",i)); J("()=>Sim.stop(SPOREE.g,[SPOREE.g.tribes[0].shaman])")
        ok(f'planète {m+1} : prières à la souris',all(r),r)
print(bad, 'défauts'); sys.exit(1 if bad else 0)
