'use strict';
const el=id=>document.getElementById(id),canvas=el('view'),chart=el('chart'),pi=Math.PI;
const base={k:6,angle:20,inner:2,za:1.2,zb:-1.2};
let p={...base},unfold=false,chosen=2,mode='base',yaw=1.12,pitch=.58,zoom=1,data,handles=[],drag=null,scale;
const clamp=(x,l,h)=>Math.min(h,Math.max(x,l));
const fields=[['k','反射次数',2,12,1,' 次'],['angle','镜面夹角',4,26,1,'°'],['inner','镜面内缘',.5,7,.1,' m'],['za','A 高度',-3,3,.1,' m'],['zb','B 高度',-3,3,.1,' m']];
for(const [id,name,l,h,step] of fields){
 const item=document.createElement('div');
 item.innerHTML='<label for="'+id+'">'+name+'<output id="v'+id+'"></output></label><input type="range" id="'+id+'" min="'+l+'" max="'+h+'" step="'+step+'">';
 el('sliders').append(item);
 el(id).oninput=e=>{p[id]=+e.target.value;mode='';update()};
}
function camera(){yaw=unfold?pi/2-data.L/2:1.12;pitch=unfold?1.08:.58;zoom=1;draw()}
function setView(v){unfold=v;el('flat').classList.toggle('active',v);el('fold').classList.toggle('active',!v);camera()}
el('home').onclick=camera;el('flat').onclick=()=>setView(true);el('fold').onclick=()=>setView(false);
function preset(id){
 mode=id;p={...base};if(id==='middle')p.inner=5.1;if(id==='high')p.zb=2.7;
 chosen=2;update();chosen=data.fail>=0?data.fail:2;update();camera()
}
for(const id of ['base','middle','high'])el(id).onclick=()=>preset(id);
el('reset').onclick=()=>{setView(false);preset('base')};
function update(){
 el('angle').max=Math.min(26,Math.floor(162/p.k));p.angle=Math.min(p.angle,+el('angle').max);
 chosen=Math.min(p.k-1,chosen);
 for(const [id,name,l,h,step,unit] of fields){el(id).value=p[id];el('v'+id).textContent=p[id].toFixed(step==1?0:1)+(english&&id==='k'?'':unit)}
 for(const id of ['base','middle','high'])el(id).classList.toggle('active',mode===id);
 data=solve(p);
 const {hits,fail,R,N,bound}=data,h=hits[chosen];
 el('state').textContent=fail<0?'全部 '+p.k+' 个落点通过':'第 '+(fail+1)+' 次首次越界 · '+hits[fail].reason;
 if(english)el('state').textContent=fail<0?'All '+p.k+' crossings pass':'First miss at '+(fail+1)+' · '+labelEN(hits[fail].reason);
 el('state').style.color=fail<0?'#087462':'#b04626';
 el('reason').textContent='落点 '+(chosen+1)+'　r = '+h.r.toFixed(2)+' m　z = '+h.z.toFixed(2)+' m　'+(h.reason?'越过'+h.reason:'镜内');
 if(english)el('reason').textContent='Hit '+(chosen+1)+' · r = '+h.r.toFixed(2)+' m · z = '+h.z.toFixed(2)+' m · '+(h.reason?labelEN(h.reason)+' miss':'Inside');
 el('steps').replaceChildren();
 hits.forEach((a,i)=>{const b=document.createElement('button');b.textContent=i+1;b.className=(a.reason?'bad ':'')+(chosen==i?'pick':'');b.title='落点 '+(i+1)+' · '+(a.reason||'通过');if(english)b.title='Crossing '+(i+1)+' · '+(a.reason?labelEN(a.reason)+' miss':'Pass');b.onclick=()=>{chosen=i;update()};el('steps').append(b)});
 el('math').textContent='内缘判定　R / T = '+(R/N).toFixed(4)+'　'+({pass:'振幅上界足够小，整条内缘直接通过。',fail:'峰值位于采样范围内，下界超过阈值，至少一个落点越过内缘。',scan:'当前界未给出结论，逐点检查离散落点。'})[bound];
 if(english)el('math').textContent='Inner edge · R / T = '+(R/N).toFixed(4)+' · '+({pass:'The upper bound clears every inner crossing.',fail:'The peak is bracketed and the lower bound exceeds the threshold. At least one crossing misses the inner edge.',scan:'Bounds are inconclusive. Check the discrete samples.'})[bound];
 draw()
}
function surface(c){
 const w=c.clientWidth,h=c.clientHeight,dpr=Math.min(devicePixelRatio||1,2);
 if(c.width!==Math.round(w*dpr)||c.height!==Math.round(h*dpr)){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr)}
 const ctx=c.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);return [ctx,w,h]
}
function draw(){
 if(!data)return;
 const [c,w,h]=surface(canvas),{hits,A,B,end,fail,d,ray}=data;
 const angles=unfold?hits.map(x=>-x.j*d):[0,d];
 const pts=[A,...hits.map(a=>unfold?a.image:a.point),unfold?B:end];
 const rot=([x,y,z])=>[x*Math.cos(yaw)+y*Math.sin(yaw),(x*Math.sin(yaw)-y*Math.cos(yaw))*Math.sin(pitch)-z*Math.cos(pitch),(x*Math.sin(yaw)-y*Math.cos(yaw))*Math.cos(pitch)+z*Math.sin(pitch)];
 const corners=angles.map(t=>[[p.inner,-1.8],[9,-1.8],[9,1.8],[p.inner,1.8]].map(([r,z])=>ray(r,t,z)));
 const all=[...corners.flat(),...pts,[0,0,0]].map(rot);
 const ext=i=>{let v=all.map(a=>a[i]);return [Math.min(...v),Math.max(...v)]};
 const [x0,x1]=ext(0),[y0,y1]=ext(1);
 scale=zoom*Math.min((w-70)/(x1-x0),(h-145)/(y1-y0));
 const project=P=>{let [x,y]=rot(P);return [w/2+scale*(x-(x0+x1)/2),h/2+12+scale*(y-(y0+y1)/2)]};
 function line(arr,color,l=1,dash=[],fill=null){
 c.beginPath();arr.forEach((a,i)=>{let [x,y]=project(a);if(i)c.lineTo(x,y);else c.moveTo(x,y)});c.setLineDash(dash);
 if(fill){c.closePath();c.fillStyle=fill;c.fill()}c.strokeStyle=color;c.lineWidth=l;c.stroke();c.setLineDash([])}
 for(let i=-18;i<=18;i++){
 line([[i,-18,-2.1],[i,18,-2.1]],'#9bdfed11');line([[-18,i,-2.1],[18,i,-2.1]],'#9bdfed11')}
 line([[0,0,-2.4],[0,0,2.4]],'#96bfcc99',1,[5,5]);
 angles.map((t,i)=>({t,i,z:rot(ray(5,t,0))[2]})).sort((a,b)=>a.z-b.z).forEach(({t,i})=>{
 const poly=corners[i],tint=i%2?'#82b6ff':'#60e4c7';
 const grad=c.createLinearGradient(...project(poly[0]),...project(poly[2]));
 grad.addColorStop(0,tint+'08');grad.addColorStop(.55,tint+(unfold?'1a':'40'));grad.addColorStop(1,tint+'14');
 line(poly,tint+'a0',1.1,[],grad);line([[0,0,0],ray(p.inner,t,0)],tint+'70',1,[3,4]);
 line([poly[0],poly[3]],tint,2);
 for(let r=Math.ceil(p.inner);r<9;r++)line([ray(r,t,-1.8),ray(r,t,1.8)],tint+'26');
 for(let z of [-.9,0,.9])line([ray(p.inner,t,z),ray(9,t,z)],tint+'26');
 });
 for(let i=0;i<pts.length-1;i++){
 const post=fail>=0&&i>fail;
 c.shadowColor='#ff933a';c.shadowBlur=post?0:8;
 line([pts[i],pts[i+1]],post?'#ffc99999':'#ffbd76',post?1.6:2.6,post?[6,5]:[]);c.shadowBlur=0;
 }
 function dot(x,y,r,fill,stroke){c.beginPath();c.arc(x,y,r,0,pi*2);c.fillStyle=fill;c.fill();c.strokeStyle=stroke;c.lineWidth=1.6;c.stroke()}
 handles=pts.map(project);
 handles.forEach(([x,y],i)=>{
 const endpt=i===0||i===pts.length-1,bad=!endpt&&hits[i-1].reason,sel=i===chosen+1;
 if(sel||endpt)dot(x,y,12,'#10283560',endpt?'#ffb56399':'white');
 dot(x,y,endpt?6:5,bad?'#ff705c':endpt?'#ffc47d':'#82f9ce','#0b2531');
 if(bad){c.strokeStyle='white';c.beginPath();c.moveTo(x-3,y-3);c.lineTo(x+3,y+3);c.moveTo(x+3,y-3);c.lineTo(x-3,y+3);c.stroke()}
 if(endpt||sel){c.font='bold 15px monospace';c.fillStyle='white';c.textAlign='center';c.shadowColor='#071e29';c.shadowBlur=4;c.fillText(i===0?'A':endpt?(unfold?'B′':'B'):String(i),x,y+(endpt&&i>0?27:-17));c.shadowBlur=0}
 });
 const [q,W,H]=surface(chart),v=hits.map(a=>a.r-p.inner),lo=Math.min(-.25,...v),hi=Math.max(.5,...v);
 const Y=z=>23+(hi-z)/(hi-lo)*(H-49),dx=W/v.length;
 q.fillStyle='#9baea7';q.fillRect(0,Y(0),W,1);q.textAlign='center';q.font='13px monospace';
 v.forEach((z,i)=>{q.fillStyle=z<0?'#c75331':i==chosen?'#073b3a':'#26977c';q.fillRect(i*dx+3,Math.min(Y(z),Y(0)),dx-6,Math.max(1,Math.abs(Y(0)-Y(z))));
 if(dx>42||i===chosen)q.fillText(z.toFixed(2),dx*(i+.5),Y(z)+(z<0?14:-6));
 q.fillStyle='#39544f';q.fillText(i+1,dx*(i+.5),H-3)})
}
canvas.onpointerdown=e=>{
 const i=handles.findIndex(([x,y])=>Math.hypot(x-e.offsetX,y-e.offsetY)<16);
 if(i>0&&i<handles.length-1){chosen=i-1;update();return}
 const key=i===0?'za':i===handles.length-1?'zb':null;
 drag={key,x:e.clientX,y:e.clientY,v:p[key],yaw,pitch,scale};canvas.setPointerCapture(e.pointerId)
};
canvas.onpointermove=e=>{if(!drag)return;
 if(drag.key){mode='';p[drag.key]=clamp(Math.round((drag.v-(e.clientY-drag.y)/drag.scale/Math.cos(pitch))*10)/10,-3,3);update()}
 else{yaw=drag.yaw+(e.clientX-drag.x)*.008;pitch=clamp(drag.pitch+(e.clientY-drag.y)*.007,.08,1.44);draw()}};
canvas.onpointercancel=canvas.onpointerup=canvas.onlostpointercapture=()=>drag=null;
canvas.onwheel=e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.001),.65,2);draw()};
chart.onclick=e=>{chosen=clamp(Math.floor(e.offsetX/chart.clientWidth*p.k),0,p.k-1);update()};
el('save').onclick=()=>{const a=document.createElement('a');a.download='wedge-hits.csv';a.href=URL.createObjectURL(new Blob(['index,angle_deg,inner_m,A_z,B_z,t,r_m,z_m,margin_m,inside,first_miss\n'+data.hits.map(h=>[h.j+1,p.angle,p.inner,p.za,p.zb,h.t,h.r,h.z,h.r-p.inner,!h.reason,h.j===data.fail].join(',')).join('\n')],{type:'text/csv'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),800)};
update();new ResizeObserver(draw).observe(canvas);window.onresize=draw;
