'use strict';
const wedgeFactory=typeof module!=='undefined'?require('./wedge.js'):makeWedge;
function shade(hit,mask){
 if(!hit)return 0x070d18;
 const {u,z,k}=hit;
 if(mask)return (k%2?0x179d94:0xe2ab62);
 const a=u-.47,h=z-.23,r=Math.sqrt(4*a*a+1.6*h*h),glow=Math.max(0,1-r);
 let R=36+194*glow,G=44+87*glow,B=98+24*glow;
 if(r<.245 && (h>0||((h+1)*46)%1>.25)){R=255;G=218+100*h;B=140+135*h}
 const m1=.13*Math.sin(12*u)+.032*Math.cos(43*u)+.022*Math.sin(87*u)-.09;
 const m2=.145*Math.cos(9*u)+.045*Math.sin(27*u)-.23;
 if(z<m1){R=97;G=56;B=101}
 if(z<m2){R=29;G=34;B=72}
 if(z<-.32){
  const ripple=Math.sin(175*z+3*Math.sin(50*u)),f=Math.max(0,1-Math.abs(a+.045*ripple)*7)*Math.max(0,1+z);
  R=27+230*f;G=43+115*f;B=85+62*f+11*ripple;
 }
 if(Math.abs(u-.12)<.012&&z<.48&&z>-.34){R=15;G=26;B=48}
 if(Math.abs(u-.12)<.023&&z>.43&&z<.48){R=255;G=189;B=92}
 const scale=Math.pow(.976,k);
 return ((R*scale|0)<<16)|((G*scale|0)<<8)|(B*scale|0)
}
function render(cfg,mode,W,H,buf,mask=false){
 const fn=wedgeFactory(cfg.degrees,cfg.inner,cfg.height,cfg.eye)[mode];
 let hits=0,bounces=0;
 for(let j=0,i=0;j<H;j++){
  const w=(H/2-j-.5)*1.32/W+cfg.pitch;
  for(let x=0;x<W;x++,i+=4){
   const p=fn((x+.5-W/2)*1.32/W+cfg.pan,w);
   if(p){hits++;bounces+=p.k}
   const rgb=shade(p,mask);
   buf[i]=rgb>>16;buf[i+1]=(rgb>>8)&255;buf[i+2]=rgb&255;buf[i+3]=255;
  }
 }
 return {hits,bounces}
}
if(typeof module!=='undefined')module.exports=render;
