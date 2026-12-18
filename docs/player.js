'use strict';
(()=>{
 const $=id=>document.getElementById(id);
 const names=['Plücker','Convex','Support','Upper Early'];
 const cases=[{k:64,angle:2.38,inner:1,za:.3,zb:-.2},{k:64,angle:2.38,inner:3,za:.3,zb:-.2},{k:64,angle:2.38,inner:1,za:2.3,zb:0}];
 let traces,config,method=3,pos=0,timer=null;
 function pause(){clearInterval(timer);timer=null;$('play').textContent=tr('播放','Play')}
 function select(i){
   pause();method=i;pos=0;
   [...$('methods').children].forEach((b,j)=>{b.classList.toggle('active',j===i);b.setAttribute('aria-pressed',j===i)});
   $('seek').max=traces[i].events.length;paint()
 }
 let active=0;
 function load(id,keep=false){
   active=id;const old=pos;
   if(!keep)
   config={...(id===3?p:cases[id])};
   const g=solve(config);traces=names.map((_,i)=>tracePath(config,g,i,english));
   $('caseInfo').textContent=config.k+' 次反射 · '+config.angle+'° · 内缘 '+config.inner.toFixed(1)+' m · '+(g.fail<0?'全程通过':'按路径顺序第 '+(g.fail+1)+' 次首次越界');
   if(english)$('caseInfo').textContent=config.k+' reflections · '+config.angle+'° · Inner radius '+config.inner.toFixed(1)+' m · '+(g.fail<0?'All inside':'First miss along the path at '+(g.fail+1));
   [...$('samples').children].forEach((b,j)=>b.classList.toggle('active',j===id));
   $('methods').replaceChildren();
   traces.forEach((t,i)=>{
     const b=document.createElement('button');b.innerHTML='<strong>'+names[i]+'</strong><span>'+t.checks+tr(' 次边检查',' edge checks')+'</span><i style="width:'+Math.max(1,t.checks/(4*config.k)*100)+'%"></i>';
     b.onclick=()=>select(i);$('methods').append(b);
   });
   select(method);if(keep){pos=old;paint()}
 }
 function paint(){
   const {events}=traces[method],e=events[pos-1],end=pos===events.length;
   $('seek').value=pos;$('progress').textContent=pos+' / '+events.length;
   $('prev').disabled=!pos;$('next').disabled=end;
   $('message').textContent=(end?(e.ok?'路径通过。':'路径不通过。'):'')+(e?e.msg:'点击播放或拖动进度条。每列是一个落点，每行是镜面的一条边。');
   $('counters').textContent='已检查 '+(e?.checks||0)+'　跳过 '+(e?.skipped||0)+'　导数 '+(e?.slopes||0)+'　振幅 '+(e?.bounds||0);
   if(english){
     $('message').textContent=(end?(e.ok?'Path accepted. ':'Path rejected. '):'')+(e?e.msg:'Play or scrub to explore. Columns are crossings and rows are mirror edges.');
     $('counters').textContent='Checks '+(e?.checks||0)+' · Skipped '+(e?.skipped||0)+' · Slopes '+(e?.slopes||0)+' · Amplitude '+(e?.bounds||0);
   }
   const k=config.k,colors=Array.from({length:4},()=>Array(k).fill('#375361'));
   for(const t of events.slice(0,pos)){
     if(t.type==='hit'||t.type==='miss')colors[t.i][t.j]=t.type==='hit'?'#7de3c2':'#ff7965';
     if(['skip','prune','bound'].includes(t.type))for(let j=0;j<k;j++){
       if((t.type==='prune'?(j<t.lo||j>t.hi):(j>=t.lo&&j<=t.hi))&&colors[t.i][j]==='#375361')colors[t.i][j]='#7099d6';
     }
   }
   let svg='<svg width="100%" height="100%" viewBox="0 0 800 160" preserveAspectRatio="none" aria-hidden="true">';
   const width=800/k;
   colors.forEach((row,i)=>row.forEach((col,j)=>{
     if(e?.type==='search'&&i===0&&j>=e.lo&&j<=e.hi)col='#efae66';
     svg+='<rect x="'+(j*width+1)+'" y="'+(i*40+5)+'" width="'+(width-2)+'" height="30" rx="2" fill="'+col+'" '+(e?.i===i&&e.j===j?'stroke="white" stroke-width="2"':'')+'/>';
   }));
   $('matrix').innerHTML=svg+'</svg>';
   if(end)pause()
 }
 $('play').onclick=()=>{
   if(timer)return pause();
   if(pos===traces[method].events.length)pos=0;
   $('play').textContent=tr('暂停','Pause');
   const tick=()=>{pos++;paint()};
   timer=setInterval(tick,traces[method].events.length>50?70:480);tick()
 };
 $('prev').onclick=()=>{pause();pos=Math.max(0,pos-1);paint()};
 $('next').onclick=()=>{pause();pos=Math.min(traces[method].events.length,pos+1);paint()};
 $('finish').onclick=()=>{pause();pos=traces[method].events.length;paint()};
 $('seek').oninput=e=>{pause();pos=Number(e.target.value);paint()};
 [...$('samples').children].forEach((b,i)=>b.onclick=()=>load(i));load(0)
 document.addEventListener('wedge-language',()=>load(active,true));
})();
