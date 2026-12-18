'use strict';
// Stand-in DOM and canvas for the single-file script. No browser layout test.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const nodes={};let draws=0,downloads=0;
function element(){return {children:[],append(...kids){this.children.push(...kids)},replaceChildren(){this.children=[]},click(){downloads++}}}
const document={getElementById:id=>nodes[id]??=element(),createElement:element};
Object.assign(document.getElementById('screen'),{getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:f=>{assert(f.data.some(x=>x));draws++}}),toDataURL:()=>'data:',setPointerCapture(){},clientWidth:800});
const code=fs.readFileSync(__dirname+'/Wedge_Render_39.html','utf8').split('<script>')[1].split('</script>')[0];
new Function("document","requestAnimationFrame","module",code)(document,f=>f(),undefined);
(async()=>{
 const input=nodes.inputs.children[0].children[2];
 input.value='6';input.oninput();
 nodes.screen.onpointerdown({clientX:0,clientY:0,pointerId:1});
 nodes.screen.onpointermove({clientX:37,clientY:-15});
 nodes.screen.onlostpointercapture();
 for(const m of ['scan','trace','mask','fast']){nodes.mode.value=m;nodes.mode.onchange()}
 await nodes.test.onclick();console.log(nodes.result.textContent);
 assert(nodes.result.textContent.includes('差异像素 0 / 360000'));
 nodes.reset.onclick();nodes.save.onclick();assert.equal(downloads,1);assert(draws>=8);
 console.log('Single-file script smoke test passed');
})().catch(e=>{console.error(e);process.exitCode=1});
