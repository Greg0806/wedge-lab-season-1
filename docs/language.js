const translations={
  "折光 · Wedge Lab | Zixuan": "Wedge Lab | Zixuan",
  "折光 · Wedge Lab": "Wedge Lab",
  "实验台": "Lab",
  "原理": "Geometry",
  "算法": "Algorithms",
  "实验": "Results",
  "项目": "Project",
  "一条光路，两面有限的镜子": "One path, two finite mirrors",
  "上下拖动光源 A 或终点 B，观察每一次反射。切换到展开视图，看看折线如何变成直线。": "Drag A or B vertically to move the endpoints. Unfold the mirrors to see the reflected path straighten into a single segment.",
  "三维反射": "3D reflections",
  "展开视图": "Unfold",
  "视角复位": "Reset view",
  "候选光路": "Path",
  "镜内": "Inside",
  "越界": "Miss",
  "拖动空白处旋转 · 滚轮缩放": "Drag to rotate · Scroll to zoom",
  "光路参数": "Path settings",
  "重置": "Reset",
  "全部命中": "All inside",
  "中途落空": "Inner miss",
  "越过上沿": "Top miss",
  "同一条光路，需要检查几次？": "How many checks does one path need?",
  "选一个示例，再点击算法名回放。也可以把上方实验台当前的光路复制到这里。": "Pick a case, then select an algorithm to replay its decisions. You can also copy the current settings from the 3D lab.",
  "64 次全中": "64 hits",
  "中段越界": "Interior miss",
  "首点越界": "First miss",
  "复制实验台参数": "Copy lab settings",
  "内缘": "Inner",
  "外缘": "Outer",
  "上沿": "Top",
  "下沿": "Bottom",
  "未检查": "Untested",
  "通过": "Pass",
  "跳过": "Skipped",
  "搜索区间": "Search interval",
  "播放": "Play",
  "上一步": "Back",
  "下一步": "Step",
  "看结果": "Finish",
  "一次边检查指一个落点对一条边的判定。导数与振幅计算另计。灰色表示尚未执行。搜索可能先找到中间的越界点，与路径顺序的首次越界不同。回放速度不代表 GPU 耗时。": "One edge check tests one crossing against one edge. Derivatives and amplitude tests are counted separately. Grey cells remain untested. A search may find a later violation before the first miss along the path. Playback speed is illustrative.",
  "为什么 64 次全中只需要 6 次边检查？": "Why do 64 hits need just six edge checks here?",
  "一面矩形镜子有 4 条边。Plücker 逐个判定 64 × 4 = 256 项。Convex 对外缘、上沿和下沿各检查首尾，内缘仍需 64 次，共 70 次。Support 二分排除内缘的大部分落点，保留两端和峰值附近的两个点，共 10 次边检查，另有 8 次导数计算。Upper Early 先检查振幅，本例中内缘整行可以放行，因此只剩 6 次边检查和 1 次振幅判断。": "Each rectangle has four edges. Plücker checks 64 × 4 = 256 pairs. Convex tests only the endpoints for the outer, top and bottom edges, but all 64 inner crossings, for 70 checks. Support narrows the inner search to the endpoints and two samples near the peak, giving 10 checks plus eight slope evaluations. Upper Early clears the entire inner edge with one amplitude test, leaving six edge checks.",
  "只检查首尾，够吗？": "Can the endpoints tell the whole story?",
  "试试“中途落空”。两端的落点都在镜内，但光路在中间更靠近两面镜子的交轴，可能穿过镜子的内缘。柱形图显示每次穿越的余量。虚线是首次越界后的假想路径。": "Try Inner miss in the 3D lab. The first and last crossings lie inside the mirrors, but the path dips into the gap near the shared axis. Each bar shows the clearance at one crossing. The dashed line continues the hypothetical path after the first miss.",
  "R 和 T 是什么？": "What do R and T mean?",
  "把内缘约束写成正弦函数的上限问题。R 是连续函数的振幅，T 是允许的最大值。R ≤ T 时，所有方向都能通过内缘检查。若峰值落在采样范围内，最近采样点离峰值最多半个角步长，所以 R cos(δ/2) > T 时必有越界。": "The inner edge imposes a threshold T on a sinusoid of amplitude R. If R ≤ T, every sample passes. When the peak lies in the sampled arc, the nearest direction is at most half a step away. If R cos(δ/2) > T, at least one sample fails.",
  "距内缘的径向余量": "Radial clearance from the inner edge",
  "单位 · 米": "Metres",
  "负值表示落在内缘以内的空隙。高度与外缘由实验台另行检查。": "Negative bars indicate the gap inside the inner edge. The lab checks height and the outer edge separately.",
  "提前判断能省多少计算？": "How much work can an early test save?",
  "浏览器实时绘制几何关系。以下数据来自独立的 CUDA 实验，计时范围为显存常驻路径判定。": "This browser renders the geometry. The measurements below come from separate CUDA experiments with data resident on the GPU.",
  "180 组中，原支撑搜索与提前上界的耗时中位数之比，再取组间中位数。": "Median of 180 group ratios. Each ratio divides the median Support time by the median Upper Early time.",
  "提前上界比原支撑搜索更快的组数。与全部八种方法相比，它有 95 组最快。": "Groups in which Upper Early beat Support. Upper Early was fastest among all eight methods in 95 groups.",
  "自适应方案计入选型成本后，仅在这些混合组里快于固定的提前上界。": "Mixed groups in which adaptive selection beat fixed Upper Early after accounting for selection costs.",
  "为什么自动选择有时反而更慢？": "Why can choosing an algorithm cost more than it saves?",
  "选择器先抽取 256 条路径，再为整批挑选一种方法。216 组中有 176 组选中了最快的固定算法。但抽样、额外启动与统一分派也占用时间。特别是每批 4,096 条路径时，72 组都没能超过固定的提前上界。": "A probe samples 256 paths before selecting one algorithm for the batch. It matched the fastest fixed method in 176 of 216 groups. Probing, launching and dispatching also take time. At 4,096 paths, none of the 72 groups beat fixed Upper Early.",
  "从“将军饮马”到 GPU": "From a riverbank puzzle to the GPU",
  "初二时，我想知道，如果不能在河对岸画出对称点，能不能只在同一侧找到最短路径？后来我把这道题带进三维空间，开始研究给定一条反射路径，怎样快速判断它有没有落在每一面有限镜子上。": "In middle school I wondered how to construct the shortest route via a riverbank if I could draw on only one side. That question grew into a 3D problem. Given a sequence of reflections, how quickly can we check that every crossing lands inside a finite mirror?",
  "研究稿 23.1 · 演示版 26": "Research draft 23.1 · Demo 26",
  "本页用矩形镜面展示直线展开与内缘判定。论文实验采用八边形和三角形。浏览器使用双精度浮点演示，无整数回退，不处理其他物体遮挡。": "The demo uses rectangular mirrors. The GPU experiments use octagons and triangles. The browser uses double precision without an exact fallback and ignores other obstacles.",
  "英文研究稿 PDF": "Research draft PDF",
  "演示源码 ZIP": "Demo source ZIP",
  "导出交点 CSV": "Export crossings CSV",
  "回到顶部": "Back to top",
  "可旋转的双镜面三维反射路径": "Rotatable 3D reflection path",
  "选择交点编号": "Choose a crossing",
  "算法回放进度": "Replay progress",
  "反射次数": "Reflections",
  "镜面夹角": "Wedge angle",
  "镜面内缘": "Inner radius",
  "A 高度": "Height of A",
  "B 高度": "Height of B"
};
let english=false;
const tr=(zh,en)=>english?en:zh;
const labelEN=s=>translations[s]||s;
function initLanguages(){
 const nodes=[],attrs=[],walk=document.createTreeWalker(document.documentElement,NodeFilter.SHOW_TEXT);
 while(walk.nextNode()){
   const n=walk.currentNode,zh=n.nodeValue.trim();
   if(zh && Object.hasOwn(translations,zh))nodes.push([n,n.nodeValue,n.nodeValue.replace(zh,translations[zh])]);
 }
 for(const n of document.querySelectorAll('[aria-label]'))attrs.push([n,n.getAttribute('aria-label')]);
 const sw=document.getElementById('lang');
 function apply(lang){
    english=lang==='en';
    document.documentElement.lang=english?'en':'zh-CN';
    for(const [node,z,e] of nodes)node.nodeValue=english?e:z;
    for(const [node,z] of attrs)node.setAttribute('aria-label',tr(z,labelEN(z)));
    sw.textContent=tr('English','中文');
    sw.lang=english?'zh-CN':'en';
    update();
    document.dispatchEvent(new Event('wedge-language'));
 }
 const param=new URL(location.href).searchParams.get('lang');
 let pref;
 try{pref=localStorage.getItem('wedge-language')}catch{}
 apply(['en','zh'].includes(param)?param:pref||'en');
 sw.onclick=()=>{
   const lang=english?'zh':'en';
   apply(lang);
   try{localStorage.setItem('wedge-language',lang)}catch{}
   try{const url=new URL(location.href);url.searchParams.set('lang',lang);history.replaceState(null,'',url)}catch{}
 };
}
window.addEventListener('DOMContentLoaded',initLanguages);
