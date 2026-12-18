// One trace event per logical operation, independent of drawing and timing.
'use strict';
function tracePath(p,g,method,en=false){
 const {A:[x,y,z],B:[u,v,w],d,N}=g,last=p.k-1,eps=1e-10;
 const edge=['Inner','Outer','Top','Bottom'];
 const edges=[[-1,0,-p.inner],[1,0,9],[0,1,1.8],[0,-1,1.8]];
 const events=[],names=['内缘','外缘','上沿','下沿'];
 let checks=0,skipped=0,slopes=0,bounds=0,ok=true;
 const add=(type,i,j,msg,lo=-1,hi=-1)=>events.push({type,i,j,msg,lo,hi,checks,skipped,slopes,bounds,ok});
 const check=(i,j)=>{
   const [P,Q,H]=edges[i],c=Math.cos(j*d),s=-Math.sin(j*d),D=(y-v)*c+(u-x)*s;
   const F=method===0?(y*w-z*v)*(Q*c)+(z*u-x*w)*(Q*s)+(x*v-y*u)*(-P)+(u-x)*(-H*s)+(v-y)*(H*c)
          :P*N+(Q*(y*w-z*v)-H*(y-v))*c+(Q*(z*u-x*w)-H*(u-x))*s;
   checks++;
   ok=F<=eps*D;
   add(ok?'hit':'miss',i,j,en?'Crossing '+(j+1)+' · '+edge[i]+' · '+(ok?'Pass':'Miss, stop here')+' · Clearance '+(-F/D).toFixed(4)+' m':'落点 '+(j+1)+' · '+names[i]+'　'+(ok?'通过':'越界，提前终止')+'　余量 '+(-F/D).toFixed(4)+' m');
   return ok;
 };
 const finish=()=>({events,checks,skipped,slopes,bounds,ok,left:p.k*4-checks-skipped});
 if(method===0){
   for(let t=0;t<p.k;t++){
     const j=t%2?last-(t>>1):t>>1;
     for(let i=0;i<4;i++)if(!check(i,j))return finish();
   }
 }else for(let i=0;i<4;i++){
   if(i===0&&method===3){
     bounds++;
     const safe=g.R<N-eps;
     if(safe)skipped+=p.k;
     add('bound',0,-1,en?'Inner R / T = '+(g.R/N).toFixed(5)+(safe?' clears the entire inner edge.':' cannot clear the edge. Continue testing.'):'内缘振幅 R / T = '+(g.R/N).toFixed(5)+(safe?'，直接放行全部内缘。':'，上界不足以放行，继续检查。'),safe?0:-1,safe?last:-1);
     if(safe)continue;
   }
   if(!check(i,0)||!check(i,last))return finish();
   if(last<2)continue;
   if(i>0){
     skipped+=last-1;
     add('skip',i,-1,en?edge[i]+' passes both endpoints. Convexity skips '+(last-1)+' interior checks.':names[i]+'满足凸性条件，首尾通过，跳过中间 '+(last-1)+' 次检查。',1,last-1);
   }else if(method===1){
     for(let j=1;j<last;j++)if(!check(i,j))return finish();
   }else{
     const U=p.inner*(y-v),V=p.inner*(u-x);
     const slope=j=>-U*Math.sin(j*d)-V*Math.cos(j*d);
     let l=0,r=last;
     const a=slope(l),b=slope(r);
     slopes+=2;
     add('search',0,-1,en?'Check the slopes at both ends for a positive-to-negative bracket.':'检查内缘两端的导数，寻找由正转负的区间。',l,r);
     let scan=Math.min(Math.abs(a),Math.abs(b))<eps;
     if(!scan&&(a<0||b>0)){
       skipped+=last-1;add('skip',0,-1,en?'No interior peak. The endpoints suffice.':'没有内部峰值，只需首尾。',1,last-1);continue;
     }
     while(!scan&&r-l>1){
       const m=(l+r)>>1,vv=slope(m);slopes++;
       if(Math.abs(vv)<eps){scan=true;break}
       if(vv>0)l=m;else r=m;
       add('search',0,m,en?'The slope at '+(m+1)+' is '+(vv>0?'positive':'negative')+'. Search interval '+(l+1)+' – '+(r+1)+'.':'第 '+(m+1)+' 点导数为'+(vv>0?'正':'负')+'，搜索区间缩小至 '+(l+1)+' – '+(r+1)+'。',l,r);
     }
     if(scan){l=1;r=last-1;add('search',0,-1,en?'The slope is near zero. Scan every interior crossing.':'导数接近零，回退到逐点检查。',l,r)}
     else{
       l=Math.max(l,1);r=Math.min(r,last-1);skipped+=last-1-(r-l+1);
       add('prune',0,-1,en?'Check the remaining candidates near the peak, '+(l+1)+' – '+(r+1)+'.':'仅检查峰值附近尚未检查的落点 '+(l+1)+' – '+(r+1)+'。',l,r);
     }
     for(let j=l;j<=r;j++)if(!check(i,j))return finish();
   }
 }
 return finish();
}
if(typeof module!=='undefined')module.exports=tracePath;
