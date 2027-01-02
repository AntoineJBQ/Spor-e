"""Joue le tutoriel de bout en bout. Usage : python3 outils/ecran/tuto.py   (doit finir par [True, -1])"""
from commun import jeu
with jeu() as pg:
    ev = pg.evaluate; shot = lambda: None
    pg.click('[data-go=camp]'); pg.click('[data-map="0"]'); pg.click('[data-go=play]')
    st=lambda: ev("[SPOREE.g.tuto,SPOREE.g.time|0,document.querySelector('#tuto b').textContent]")
    fr=lambda n=1: ev("n=>{for(let i=0;i<n;i++)SPOREE.frame(.05)}",n)
    def sim(cond,mx=200): return ev("([c,m])=>{const f=eval(c);let i=0;for(;i<m*20&&!f(SPOREE.g);i++){Sim.step(SPOREE.g,.05);SPOREE.g.fx.length=0}SPOREE.frame(.03);SPOREE.frame(.03);return i/20}",["(g)=>"+cond,mx])
    def at(js): # position écran d'un objet, caméra dessus
        ev("p=>{const q=eval(p);View.focus(q.x,q.z)}",js); ev("for(let i=0;i<14;i++)View.draw(SPOREE.g,.05,{sel:SPOREE.sel,me:0})"); q=ev("p=>{const q=eval(p),s=View.toScreen(q.x,q.z,Sim.heightAt(SPOREE.g,q.x,q.z)+(q.k?.6:0));return [s.x,s.y]}",js); return q
    fr(3); print(st()); shot(); pg.keyboard.down('d'); fr(8); pg.keyboard.up('d'); fr(2); print(st())
    q=at('SPOREE.g.tribes[0].shaman'); pg.mouse.click(*q); fr(2); print(st()); shot()
    q=at("({x:SPOREE.g.units.filter(u=>u.t==9||u.k=='wild').sort((a,b)=>Sim.dist(a,SPOREE.g.tribes[0].base)-Sim.dist(b,SPOREE.g.tribes[0].base))[0].x-3,z:SPOREE.g.units.filter(u=>u.k=='wild').sort((a,b)=>Sim.dist(a,SPOREE.g.tribes[0].base)-Sim.dist(b,SPOREE.g.tribes[0].base))[0].z})"); pg.mouse.click(*q,button='right'); sim('g.tuto>3',20); fr(60); print(st())
    for _ in range(4):
        if st()[0]!=3: break
        sim('g.tribes[0].spells.convert.n>0',60); pg.keyboard.press('2'); fr(1); q=at("SPOREE.g.units.filter(u=>u.k=='wild').sort((a,b)=>Sim.dist(a,SPOREE.g.tribes[0].shaman)-Sim.dist(b,SPOREE.g.tribes[0].shaman))[0]"); pg.mouse.move(*q); pg.mouse.click(*q); sim('false',5)
    print(st()); q=at("SPOREE.g.units.find(u=>u.t==0&&u.k=='brave'&&!u.inB)"); pg.mouse.dblclick(*q); fr(2); print(st()); shot()
    pg.keyboard.press('t'); ev("()=>{const b=SPOREE.g.tribes[0].base;View.focus(b.x,b.z);for(let i=0;i<14;i++)SPOREE.frame(.05)}"); pg.keyboard.down('Shift'); 
    for X in ("-7,-5","-7,5","3,-8"):
        q=ev("s=>{const [a,c]=s.split(',').map(Number),b=SPOREE.g.tribes[0].base,x=b.x+a,z=b.z+c,p=View.toScreen(x,z,Sim.heightAt(SPOREE.g,x,z));return [p.x,p.y]}",X); pg.mouse.move(*q); fr(1); pg.mouse.click(*q); fr(1)
    pg.keyboard.up('Shift'); fr(2); print(st(),ev("SPOREE.g.buildings.filter(b=>b.t==0&&b.type=='hut').length"))
    print('huttes',sim("g.buildings.some(b=>b.t==0&&b.type=='hut'&&b.done>=1&&b.inside.length>=2)")); fr(2); print(st()); shot()
    O=lambda js: ev("js=>{const g=SPOREE.g,T=g.tribes[0],S=T.shaman,B=T.base;eval(js)}",js)
    O("Sim.order(g,[S],'pray',{t:g.totems.find(t=>t.statue&&t.left&&t.gifts.some(x=>x.id=='war'))})"); print('statue',sim("g.tribes[0].builds.includes('war')")); fr(2); print(st())
    O("let ok=0;for(let i=0;i<900&&!ok;i++){const a=i*2.4,r=5+Math.sqrt(i)*.5,x=B.x+Math.cos(a)*r,z=B.z+Math.sin(a)*r;if(Sim.canPlace(g,'war',x,z,0)){Sim.place(g,0,'war',x,z,g.units.filter(u=>u.t==0&&u.k=='brave').slice(0,5),0);ok=1}}"); print('camp',sim("g.buildings.some(b=>b.t==0&&b.type=='war'&&b.done>=1)")); fr(2); print(st())
    O("const b=g.buildings.find(b=>b.t==0&&b.type=='war');Sim.order(g,g.units.filter(u=>u.t==0&&u.k=='brave').slice(0,6),'train',{b})"); print('guerriers',sim("g.units.filter(u=>u.t==0&&u.k=='warrior').length>=5")); fr(2); print(st())
    fr(2); print('onglet Population signalé', pg.locator('#tabs .tut').count() == 1); pg.click('[data-tab=folk]'); pg.click('#folk [data-k=warrior]'); pg.keyboard.press('Shift+Z'); fr(2); print(st())
    O("Sim.order(g,[S],'pray',{t:g.totems.find(t=>t.statue&&t.left)})"); print('statue 2',sim("g.tribes[0].builds.includes('tower')")); fr(2); print(st()); fr(2); m=ev("Tuto.tick(0)"); print('repere tour',m); ev("m=>{View.focus(m.x,m.z);for(let i=0;i<14;i++)SPOREE.frame(.05)}",m); shot()
    ev("m=>{const g=SPOREE.g;console.log('tour posee',!!Sim.place(g,0,'tower',m.x,m.z,g.units.filter(u=>u.t==0&&u.k=='brave').slice(0,5),0))}",m); print('tour',sim("g.buildings.some(b=>b.t==0&&b.type=='tower'&&b.done>=1)")); fr(2); print(st())
    O("Sim.order(g,[S],'man',{b:g.buildings.find(b=>b.t==0&&b.type=='tower')})"); print(sim("g.tuto>99",25)); fr(2); print(st())
    O("Sim.order(g,g.units.filter(u=>u.t==0&&u.k=='warrior'),'attack',{target:g.buildings.find(b=>b.outpost)})"); print('avant-poste',sim("!g.buildings.some(b=>b.outpost)",90)); fr(2); print(st(),'calme',ev("SPOREE.g.calm"))
    O("Sim.order(g,[S,...g.units.filter(u=>u.t==0&&u.k=='brave').slice(0,4)],'pray',{t:g.totems.find(t=>!t.statue&&t.left)})"); sim('false',20); print(ev("(()=>{const g=SPOREE.g,t=g.totems.find(t=>!t.statue);return [t.prog,t.pray&&t.pray.length,g.tribes[0].shaman&&g.tribes[0].shaman.st,Sim.dist(g.tribes[0].shaman||t,t),g.tribes[0].respawn,g.units.filter(u=>u.t==0).map(u=>u.k[0]+':'+u.st).join(' '),g.units.filter(u=>u.t==1&&Sim.dist(u,t)<14).map(u=>u.k+':'+u.st).join(' ')]})()")); print('totem',sim("g.tribes[0].spells.lightning.n>0",150)); fr(2); print(st(),'calme',ev("SPOREE.g.calm"),'pop',ev("SPOREE.g.tribes.map(t=>t.pop)")); shot(); fr(300); print(ev("[document.getElementById('tuto').hidden,SPOREE.g.tuto]"))
