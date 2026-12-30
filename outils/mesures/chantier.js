// Durée d'un camp guerrier avec cinq bâtisseurs sur les six premières planètes, bois compris. Usage : node outils/mesures/chantier.js
globalThis.SPOREE_SMALL=globalThis.SPOREE_VAST=true;require("../../jeu/lang.js");require("../../jeu/sim.js");const S=globalThis.Sim;
for(const m of [0,1,2,3,4,5])for(const ty of ['war']){const g=S.newGame({map:m,level:1,learn:m,spells:S.known(m,'s'),builds:S.known(m,'b').concat('fire','war'),mission:true,camp:true,seed:0});const T=g.tribes[0],B=T.base;T.builds=[...new Set([...T.builds,'war','fire'])];let f;const u=g.units.filter(u=>u.t===0&&u.k==='brave').slice(0,5).map(u=>u.id);
for(let k=0;k<1500&&!f;k++){const a=k*2.4,r=5+Math.sqrt(k)*.55,x=B.x+Math.cos(a)*r,z=B.z+Math.sin(a)*r;if(S.canPlace(g,ty,x,z,0)){S.act(g,0,{k:'place',y:ty,x,z,u});f=g.buildings[g.buildings.length-1]}}
let tw=0,l=[];for(let i=0;i<6000&&f.done<1;i++){S.step(g,.05);g.fx.length=0;if(f.wood>=f.need&&!tw)tw=g.time|0;if(i%200===0)l.push(f.wood+'/'+f.done.toFixed(2))}
const tr=g.trees.map(t=>S.dist(t,f)).sort((a,b)=>a-b);console.log(m+1,ty,'fini',g.time|0,'bois complet',tw,'arbres <8:',tr.filter(d=>d<8).length,'<14:',tr.filter(d=>d<14).length,l.join(' '))}
