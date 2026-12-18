'use strict';
const render=require('./render'), make=require('./wedge'), fs=require('node:fs'),assert=require('node:assert/strict');
let state=3901,rand=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
let cases=0,err=0;
for(const degrees of [2,4,7.5,15,23,30,60])for(const inner of [0,.32,1.6,4.8]){
 const {fast,trace}=make(degrees,inner,1.8,.33);
 for(let i=0;i<10000;i++){
  let v=rand()*2-1,w=rand()*.6-.3;
  const a=fast(v,w),b=trace(v,w);cases++;
  assert.equal(a?.k,b?.k);
  if(a)err=Math.max(err,Math.abs(a.u-b.u),Math.abs(a.z-b.z))
 }
}
assert(err<1e-8);console.log({cases,err});
const W=800,H=450,buf={scan:Buffer.alloc(W*H*4),fast:Buffer.alloc(W*H*4),trace:Buffer.alloc(W*H*4)};
for(const degrees of [15,6,3,30]){
 const cfg={degrees,inner:.32,height:1.8,eye:0,pan:0,pitch:0};
 const data={trace:[],fast:[],scan:[]};let summary;
 for(let j=0;j<15;j++)for(const mode of [['fast','trace','scan'],['trace','scan','fast'],['scan','fast','trace']][j%3]){
  const t=performance.now();summary=render(cfg,mode,W,H,buf[mode]);const dt=performance.now()-t;
  if(j>=3)data[mode].push(dt)
 }
 assert(buf.scan.equals(buf.trace));let bad=0;for(let i=0;i<buf.fast.length;i+=4)if(buf.fast.readUInt32LE(i)!==buf.trace.readUInt32LE(i))bad++;
 console.log(JSON.stringify(data));for(const key in data){let a=data[key].sort((x,y)=>x-y);data[key]=(a[5]+a[6])/2}
 console.log({degrees,...data,ratio:data.trace/data.fast,bad,...summary});
 assert.equal(bad,0);
 if(process.argv.includes('--images'))fs.writeFileSync(degrees+'.rgba',buf.fast)
}
