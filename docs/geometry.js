'use strict';
function solve(p){
 const {k,angle,inner,za,zb}=p,d=angle*Math.PI/180,L=(k-1)*d,offset=.39*d;
 const ray=(r,t,z)=>[r*Math.cos(t),r*Math.sin(t),z];
 const A=ray(8.2,offset,za),B=ray(7.5,-L-offset,zb),[x,y]=A,[u,v]=B,N=y*u-x*v;
 if(!(N>0 && L+2*offset<Math.PI))throw Error('Invalid sector');
 const hits=Array.from({length:k},(_,j)=>{
   const c=Math.cos(j*d),s=-Math.sin(j*d),a=y*c-x*s,b=u*s-v*c,t=a/(a+b);
   const r=N/(a+b),z=za+(zb-za)*t;
   const reason=r<inner-1e-10?'内缘':r>9+1e-10?'外缘':Math.abs(z)>1.8+1e-10?(z>0?'上沿':'下沿'):'';
   return {r,z,t,reason,j,point:ray(r,j%2*d,z),image:ray(r,-j*d,z)};
 });
 // For -r <= -inner the support residual is inner*(a+b)-N.
 const U=inner*(y-v),V=inner*(u-x),R=Math.hypot(U,V);
 const bracket=-V>0 && -U*Math.sin(L)-V*Math.cos(L)<0;
 const guard=1e-10;
 const bound=R<N-guard?'pass':bracket && R*Math.cos(d/2)>N+guard?'fail':'scan';
 return {A,B,end:ray(7.5,k%2?offset:d-offset,zb),hits,N,R,bound,d,L,ray,fail:hits.findIndex(h=>h.reason)};
}
if(typeof module!=='undefined')module.exports=solve;
