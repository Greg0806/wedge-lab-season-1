const solve=require('./docs/geometry.js'),assert=require('node:assert/strict');
const diff=(a,b)=>a.map((x,i)=>x-b[i]),len=a=>Math.hypot(...a),unit=a=>a.map(x=>x/len(a));
let n=0,reflections=0;
for(let k=2;k<=12;k++)for(let angle=4;angle<=Math.min(26,Math.floor(162/k));angle++)
for(const inner of [.5,2,4,5.1,7])for(const [za,zb] of [[1.2,-1.2],[0,0],[3,-3],[-1,2.7],[1.8,1.8]]){
 const {hits,A,B,end,d,bound}=solve({k,angle,inner,za,zb});
 const pts=[A,...hits.map(x=>x.point),end];let sum=0;
 for(let j=0;j<k+1;j++)sum+=len(diff(pts[j+1],pts[j]));
 assert(Math.abs(sum-len(diff(B,A)))<1e-9);
 hits.forEach(({image,t},j)=>{
 assert(t>(hits[j-1]?.t||0)&&t<1);
 assert(len(diff(image,A.map((x,i)=>x+t*(B[i]-x))))<1e-9);
 const u=unit(diff(pts[j+1],pts[j])),v=unit(diff(pts[j+2],pts[j+1]));
 const normal=[-Math.sin(j%2*d),Math.cos(j%2*d),0],dot=normal.reduce((s,x,i)=>s+x*u[i],0);
 assert(len(diff(v,u.map((x,i)=>x-2*dot*normal[i])))<1e-9);reflections++;
 });
 const min=Math.min(...hits.map(h=>h.r));
 if(bound==='pass')assert(min>=inner-1e-10);
 if(bound==='fail')assert(min<inner);
 n++
}
console.log({n,reflections})
const trace=require('./docs/trace');
let trials=0;
for(let k=2;k<=64;k++)for(let a of [0.35,.7,1])for(let inner of [.5,1.6,3,4.5,7])for(let [za,zb] of [[1,-1],[2,0],[0,-2],[1.8,1.8],[-2.5,2.5]]){
 const config={k,angle:150*a/k,inner,za,zb},g=solve(config);
 for(let method=0;method<4;method++){
  const t=trace(config,g,method);
  assert.equal(t.ok,g.fail===-1);
  assert(t.left>=0&&(!t.ok||t.left===0));
  assert.equal(t.events.filter(e=>e.type==='hit'||e.type==='miss').length,t.checks);
  trials++;
 }
}
const full={k:64,angle:2.38,inner:1,za:.3,zb:-.2};
assert.deepEqual([0,1,2,3].map(i=>trace(full,solve(full),i).checks),[256,70,10,6]);
console.log({trials});
for(const k of [2,6,8,32,64])for(const inner of [1,3,5.1])for(let i=0;i<4;i++){
 const p={k,inner,angle:150/k,za:.3,zb:-.2},g=solve(p);
 const zh=trace(p,g,i,false),en=trace(p,g,i,true);
 assert(!en.events.some(e=>/[一-龥]/.test(e.msg)));
 const strip=t=>t.events.map(({msg,...other})=>other);
 assert.deepEqual(strip(zh),strip(en));
}
console.log('Bilingual trace equivalence: 60 pairs passed');
