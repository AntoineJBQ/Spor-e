// Un joueur témoin moyen contre les rivales, planètes 2 à 6 : habitants par minute, première attaque, temps passé avec tous les sorts pleins. Usage : node outils/mesures/joueur.js
globalThis.SPOREE_SMALL=globalThis.SPOREE_VAST=true;require('../../jeu/lang.js');require(process.env.SIM||'../../jeu/sim.js');const S=globalThis.Sim;
for(const m of [1,2,3,4,5]){const g=S.newGame({map:m,level:1,learn:m,spells:S.known(m,'s'),builds:S.known(m,'b'),mission:true,camp:true,seed:0,ease:[1,.6,.3][m]||0}),T=g.tribes[0],B=T.base;const P=[],R=[],A=[];let first=null,full=0,n=0;const br=()=>g.units.filter(u=>u.t===0&&u.k==='brave'&&!u.inB&&u.st==='idle');
const put=y=>{for(let k=0;k<900;k++){const a=k*2.4,r=5+Math.sqrt(k)*.6,x=B.x+Math.cos(a)*r,z=B.z+Math.sin(a)*r;if(S.canPlace(g,y,x,z,0)){S.act(g,0,{k:'place',y,x,z,u:br().slice(0,4).map(u=>u.id)});return}}};
for(let i=1;i<=480*20;i++){S.step(g,.05);g.fx.length=0;const s=T.shaman;if(first==null&&g.tribes.some(t=>t.id&&t.brain.attacking))first=g.time|0;
if(i%240===0&&g.buildings.filter(b=>b.t===0&&b.done<1).length<3)put(T.pop>T.room-8?'hut':'hut');if(i===1500||i===4800)put('war');if(s&&s.st==='idle'&&T.spells.convert.n>0&&i%40===0){const w=g.units.filter(u=>u.k==='wild'&&S.dist(u,s)<60).sort((a,b)=>S.dist(a,s)-S.dist(b,s))[0];if(w)S.act(g,0,{k:'cast',y:'convert',x:w.x,z:w.z})}
if(i%300===0){const c=g.buildings.find(b=>b.t===0&&b.type==='war'&&b.done>=1);if(c&&br().length>8)S.act(g,0,{k:'order',y:'train',u:br().slice(0,5).map(u=>u.id),o:{},r:{b:S.refOf(c)}})}
n++;if(Object.keys(T.spells).filter(k=>T.allow.has(k)).every(k=>T.spells[k].n>=S.SPELL[k].max))full++;
if(i%1200===0){P.push(T.pop);R.push(g.tribes.slice(1).map(t=>t.pop).join('/'));A.push(g.units.filter(u=>u.t===1&&!['brave','shaman'].includes(u.k)).length)}if(g.winner!=null)break}
console.log(m+1,'joueur',P.join(),'| rivales',R.join(' '),'| armee',A.join(),'| attaque',first,'gagnant',g.winner,'mana plein',(100*full/n|0)+'%')}
