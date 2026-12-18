'use strict';
// Specular transport from (6,0,eye) to an emissive cylinder, radius 8.
// Direction (-1,v,w). Panel edges are absorbing masks. No other surfaces.
function makeWedge(degrees=15,inner=.32,height=1.8,eye=0){
 if(![degrees,inner,height,eye].every(Number.isFinite)||degrees<2||degrees>60||inner<0||inner>=6||height<=0)throw RangeError('invalid geometry');
 const d=degrees*Math.PI/180,a=d/2,c=Math.cos(a),s=Math.sin(a),R=6,B=8;
 const limit=Math.ceil(Math.PI/d)+1, sin=[],cos=[];
 for(let j=0;j<limit;j++){sin.push(Math.sin(a+j*d));cos.push(Math.cos(a+j*d))}
 function hit(k,angle,z){return {k,u:Math.min(1,Math.max(0,.5+angle/d)),z}}
 function trace(v,w){
  if(v===0)return null;
  let side=v>0?1:-1,x=R,y=0,z=eye,dx=-1,dy=v;
  for(let k=0;k<=limit;k++){
   const nx=-s,ny=side*c,den=nx*dx+ny*dy;
   const t=den>0?-(nx*x+ny*y)/den:Infinity;
   const r=Number.isFinite(t)?(x+t*dx)*c+(y+t*dy)*side*s:Infinity;
   if(r>=B||r<0||t<=0){
    const dot=x*dx+y*dy, l=dx*dx+dy*dy;
    const end=(Math.sqrt(Math.max(0,dot*dot+l*(B*B-x*x-y*y)))-dot)/l;
    return hit(k,Math.atan2(y+end*dy,x+end*dx),z+w*end)
   }
   z+=w*t;
   if(r<inner-1e-10||Math.abs(z)>height+1e-10)return null;
   x+=t*dx;y+=t*dy;dx-=2*den*nx;dy-=2*den*ny;side=-side
  }
  throw Error('wedge bound exceeded')
 }
 function unfolded(v,w,scan){
  const q=Math.abs(v);if(q<1e-9)return trace(v,w);
  const l=1+q*q,b=R*q,end=(R+Math.sqrt(R*R+l*(B*B-R*R)))/l;
  const angle=Math.atan2(q*end,R-end),k=Math.floor((angle+a)/d);
  if(Math.abs(angle+a-k*d)<1e-10||Math.abs(angle-a-k*d)<1e-10)return trace(v,w);
  if(scan){
   for(let j=0;j<k;j++){
    const den=sin[j]+q*cos[j],r=b/den,z=eye+w*R*sin[j]/den;
    if(Math.abs(r-inner)<1e-8||Math.abs(Math.abs(z)-height)<1e-8)return trace(v,w);
    if(r<inner||Math.abs(z)>height)return null;
   }
  }else if(k){
   // Height is affine in travel time. Outer radius follows from convexity.
   const last=k-1,z0=eye+w*R*s/(s+q*c),zn=eye+w*R*sin[last]/(sin[last]+q*cos[last]);
   const dz=Math.max(Math.abs(z0),Math.abs(zn))-height;
   if(Math.abs(dz)<1e-8)return trace(v,w);
   if(dz>0)return null;
   // min r = R*q / max_j(sin(theta_j)+q*cos(theta_j)).
   if(b*b<=(inner+1e-8)**2*l){
    let lo=0,hi=last;
    while(hi-lo>1){
     const m=(lo+hi)>>1;
     if(cos[m]>q*sin[m])lo=m;else hi=m
    }
    const dr=b/Math.max(sin[lo]+q*cos[lo],sin[hi]+q*cos[hi])-inner;
    if(Math.abs(dr)<1e-8)return trace(v,w);
    if(dr<0)return null
   }
  }
  return hit(k,Math.sign(v)*(k%2?-1:1)*(angle-k*d),eye+w*end)
 }
 return {trace,fast:(v,w)=>unfolded(v,w,false),scan:(v,w)=>unfolded(v,w,true)}
}
if(typeof module!=='undefined')module.exports=makeWedge;
