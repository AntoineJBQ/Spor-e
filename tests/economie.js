// Deux façons de jouer : dix huttes d'un coup, ou une par une. Durées de chantier et courbe de population.
require('../jeu/lang.js'); require('../jeu/sim.js'); const S=globalThis.Sim;
function run(m,mode,seed){const g=S.newGame({map:m,level:1,learn:m,spells:S.known(m,'s'),builds:S.known(m,'b'),mission:true,camp:true,seed});g.mission='conquest';for(const t of g.tribes)if(t.id){t.ai=false}const T=g.tribes[0],B=T.base;let made=0,last=-99,out={},born=new Map(),dur=[],up=[];const N=mode==='dix'?10:14;
 const put=()=>{for(let k=0;k<900;k++){const a=k*2.4,r=4+Math.sqrt(k)*.75,x=B.x+Math.cos(a)*r,z=B.z+Math.sin(a)*r;if(S.canPlace(g,'hut',x,z,0)){const b=S.place(g,0,'hut',x,z,g.units.filter(u=>u.t===0&&u.k==='brave'&&u.st==='idle').slice(0,5),0);if(b){born.set(b,g.time);made++;return 1}}}return 0};
 for(let i=0;i<20*600;i++){S.step(g,.05);g.fx.length=0;if(i%20)continue;for(const[b,t]of born)if(b.done>=1&&t>=0){dur.push(g.time-t);born.set(b,-1)}
  const open=g.buildings.filter(b=>b.t===0&&b.type==='hut'&&b.done<1).length;
  if(mode==='dix'){if(open===0||made%10)if(made<N*2&&(made%10||T.pop>=T.room-3||!made))put()}else if(open<1&&g.time>last+3&&(T.pop>=T.room-6)){last=g.time;put()}
  if(i%(20*60)===0)out[g.time/60|0]=T.pop}
 const h=g.buildings.filter(b=>b.t===0&&b.type==='hut'&&b.done>=1);return { out: Object.values(out), first: dur[0] }; return mode.padEnd(8)+' p'+m+' pop/min '+Object.values(out).join(' ')+' | chantier médian '+(dur.sort((a,b)=>a-b)[dur.length>>1]||0).toFixed(0)+' s, premier '+(dur[0]||0).toFixed(0)+' | huttes '+h.map(b=>b.lvl).sort().join('')+' bois sur pied '+g.trees.reduce((a,t)=>a+(t.size>=1?Math.floor(t.size):0),0)}
const a = run(5, 'dix', 7), b = run(5, 'une', 7); let bad = 0; const ok = (n, c, x) => { if (!c) bad++; console.log(c ? 'ok  ' : 'RATÉ', n, x); };
ok('une hutte prend entre 20 et 45 secondes', b.first > 20 && b.first < 45, b.first.toFixed(0)); ok('dix plans d’un coup : la population monte dès la quatrième minute', a.out[4] >= 11, a.out.join(' ')); ok('  sans dépasser largement une construction suivie', a.out[7] < b.out[7] * (globalThis.SPOREE_SMALL ? 1.8 : 1.4) && a.out[7] > b.out[7] * 0.55, b.out.join(' ')); process.exit(bad ? 1 : 0);
