// A small, silent, time-based animation. The markup is always readable without it.
(() => {
const pick=s=>document.querySelector(s), list=s=>[...document.querySelectorAll(s)];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const scene=pick('.scene'), home=pick('#home'), tracks=pick('.tracks');
const layers=list('.layer'), wires=list('.wires path');
const buildControl=pick('#build-control');
const clamp=v=>Math.max(0,Math.min(1,v)), mix=(a,b,k)=>a+(b-a)*k;
const smooth=t=>t*t*(3-2*t), ease=t=>1-(1-t)**3;
const frac=(v,a,b)=>clamp((v-a)/(b-a));

const paths=[];
function route(){
 // Project copper traces out of the four lead banks. All coordinates
 // share the 800 x 700 projection of the individual package layers.
 let items='';
 const routes=[
  [33,71,54,75],[55,70,47,55],[77,55,34,93],[88,47,32,95],[110,135,-58,38],
  [121,125,-56,64],[143,55,46,58],[154,48,44,91],[165,41,42,90],[187,74,0,0],[209,81,-19,66],[220,74,-23,79]
 ];
 for (let sign of [-1,1])for(let f of [-1,1]){
  for(let [idx,[u,v,w,k]] of routes.entries()){
    let x=400+(u+34)*sign, y=465+f*((256-u)*.48+31);
    if(f===-1){k*=1.26;v*=1.32;w*=1.35}
    if(sign===-1&&f===1){k*=.78;v*=.83}
    let line='M'+x+' '+y.toFixed(2);
    function step(a,b){x+=a*sign;y+=b*f;line+='L'+x.toFixed(1)+' '+y.toFixed(1)}
    step(v,v*.48);
    if(w>0)step(w*.43,w*.82);
    if(w<0)step(-w*1.8,0);
    if(k)step(k,k*.48);
    const lit=[0,3,5,7,9,11].includes(idx);
    const opacity=lit?.72:.5, stroke=lit?'#d64d22':'#935039';
    const rad=lit?3.5:2.6;
    items+='<g opacity="'+opacity+'"><path class="run" d="'+line+'" stroke="'+stroke+'" stroke-width="'+(lit?1.25:.95)+'" pathLength="1"/><circle cx="'+x+'" cy="'+y+'" r="'+rad+'" fill="#110f0e" stroke="'+stroke+'" stroke-width="1.2"/>';
    if(lit&&idx%3===0){
     items+='<path class="signal" d="'+line+'" stroke="#ff8758" stroke-width="2.8" stroke-linecap="round" pathLength="100" stroke-dasharray="3 104"/>';
     if(idx%3===0)items+='<circle fill="#ff6729" cx="'+x+'" cy="'+y+'" r="2.75"/>';
    }
    items+='</g>';
  }
 }
 tracks.innerHTML=items;
 paths.push(...list('.run'));
}
route();

// Adapted from the supplied editor animation. Layout is read once per batch.
// Agent drawing uses cached page coordinates plus one offset per sticky panel.
const root=document.documentElement, overlay=pick('#agents'), lab=pick('.lab');
// On single-column screens, the sticky schematic covers the scrolling copy.
// Keep that copy's tools in the same stacking order, even during native flings
// when the compositor can move the page ahead of the next animation frame.
const pinnedLab=matchMedia('(max-width:820px) and (min-height:631px)');
const pageLayer=overlay.cloneNode(false);
pageLayer.id='page-agents';
overlay.before(pageLayer);
const mobile=()=>innerWidth<=900, box=el=>el.getBoundingClientRect();
const point=(x,y)=>({x,y}), center=r=>point(r.left+r.width/2,r.top+r.height/2);
const curve=p=>p<.5?4*p*p*p:1-(-2*p+2)**3/2;
const spring=p=>1+2.4*(p-1)**3+1.4*(p-1)**2;
const rnd=i=>{const x=Math.sin(i*91.7)*1e4;return x-Math.floor(x)};
const mov=(e,x,y)=>e.style.transform='translate3d('+x+'px,'+y+'px,0)';
const palette=['#83DDCD','#FFB38A','#C3A6FF','#FFCC66','#9CD3FF','#F2A0C4'];
const supported=!!(window.Highlight&&window.CSS?.highlights);
const hidden=supported?new Highlight():null, marking=supported?new Highlight():null;
if(supported){CSS.highlights.set('untyped',hidden);CSS.highlights.set('marking',marking)}
function make(cls,html='',parent=overlay){
 const el=document.createElement('div');el.className=cls;
 if(html)el.innerHTML=html;
 parent.append(el);return el;
}
const tools=`<svg xmlns="http://www.w3.org/2000/svg" fill="currentColor">
 <path data-tool="arrow" d="M0 0L-19 -8L-14 0L-19 8Z" stroke="#F3F0E7"/>
 <g data-tool="cross"><path d="M-9 0H9M0 -9V9" stroke="#fff" stroke-width="5"/><path d="M-8 0H8M0 -8V8" stroke="currentColor" stroke-width="3"/></g>
 <path data-tool="beam" d="M-4 -10H4M0 -10V10M-4 10H4" fill="none" stroke="currentColor" stroke-width="2.5"/>
 <path data-tool="pen" d="M0 0L5 -13L12 -18L18 -12L13 -5Z" stroke="#F3F0E7"/>
</svg>`;
let crew=[],clock=0,last=0,frame=0,seq=0;
let topRun=false,enabled=!reduced.matches,observer,building=false;
let offset=0,labY=0,headerHeight=70;
const batches=new Map(),queue=[],ready=new Set();
function launch(intro=false){
 if(crew.length)return;
 const n=mobile()?12:30;seq=0;
 // The supplied opening starts with 26 (9 on phones) on an ellipse.
 // Extra hands stay in the wings until the detailed drawing begins.
 const ringSize=intro?(mobile()?9:26):0;
 crew=Array.from({length:n},(_,i)=>{
    const el=make('cursor','<i class="ping"></i>'+tools),color=palette[i%6];
    const entering=i<ringSize,phi=entering?i/ringSize*2*Math.PI:0;
    el.style.color=color;el.style.opacity=0;
    return {i,el,ring:el.firstElementChild,icon:el.lastElementChild,color,ang:0,idle:0,alpha:0,
      entering,right:!!(i%2),
      x:entering?innerWidth*(.5+.6*Math.cos(phi)):i%2?innerWidth+40:-40,
      y:entering?innerHeight*(.5+.7*Math.sin(phi)):rnd(i)*innerHeight};
 });
}
function show(a,p,mode='arrow',alpha=1,size=1){
 if(mode!==a.mode){a.mode=mode;a.el.dataset.mode=mode}
 a.x=p.x;a.y=p.y;
 if(a.alpha!==alpha){a.alpha=alpha;a.el.style.opacity=alpha}
 if(a.size!==size){a.size=size;a.icon.style.scale=size===1?'':size}
 const wob=a.entering?Math.sin(clock/140+a.i)*.12:0;
 // Only the parent moves in viewport space. The glyph pivots around the
 // tool tip and the ring expands locally, including during travel and scroll.
 mov(a.el,a.x,a.y);
 a.icon.style.rotate=mode==='arrow'?(a.ang+wob).toFixed(3)+'rad':'none';
 if(a.hit!==undefined){
   const t=clamp((clock-a.hit)/400);
   a.ring.style.transform='scale('+(.2+1.2*ease(t))+')';
   a.ring.style.opacity=.94*(1-t)**1.45;
   if(t===1)a.hit=undefined;
 }
}
function ripple(a){a.hit=clock}
// Quantize both edges to the same grid as the full-viewport snap lines.
const pixel=v=>Math.round(v*devicePixelRatio)/devicePixelRatio;
function select(a,x,y,w,h,label='',soft=false){
 if(!a.box)a.box=make('selection','<i></i><i></i><i></i><i></i><span></span>',a.el.parentElement);
 const b=a.box,l=pixel(x),t=pixel(y);
 mov(b,l,t);
 b.style.width=Math.max(1,pixel(x+w)-l)+'px';
 b.style.height=Math.max(1,pixel(y+h)-t)+'px';
 b.classList.toggle('soft',soft);
 b.classList.toggle('line',a.job.kind==='rule');
 if(b.lastElementChild.textContent!==label)b.lastElementChild.textContent=label;
}
// Apply translucency to the pair of axes as one sheet. Shared baselines
// stay the same shade even when several cursors snap to them at once.
const snaps=document.createElement('div');
snaps.id='snaps';snaps.setAttribute('aria-hidden','true');overlay.before(snaps);
function guide(a,x,y){
 if(!a.guide)a.guide=[make('align-x','',snaps),make('align-y','',snaps)];
 mov(a.guide[0],pixel(x),0);mov(a.guide[1],0,pixel(y));
}
function clearGuides(a){
 a.guide?.forEach(n=>n.remove());
 a.guide=null;
}
function tidy(a){
 a.box?.remove();a.ghost?.remove();clearGuides(a);
 a.box=a.ghost=null;
}
function syncBuildControl(){
 // Unseen sections wait for scroll. Floating pointers aren't building.
 const live=!!(topRun||ready.size||queue.length||crew.some(a=>a.job));
 if(live===building)return;
 building=live;
 root.classList.toggle('busy',live);
 buildControl.setAttribute('aria-label',live?'Skip build':'Replay build');
}

// Each entry is measured only as it approaches the viewport. Keep original
// DOM text in place, including link targets, copy/paste and screen readers.
function unit(anchor,build,front=false){
 if(!anchor)return;
 if(!batches.has(anchor))batches.set(anchor,{el:anchor,front,builders:[],pending:false});
 batches.get(anchor).builders.push(build);
}
const styleCache=new Map(), penPaths=new WeakMap();
const measure=document.createElement('canvas').getContext('2d');
function inkStyle(el){
 if(!styleCache.has(el)){
   const cs=getComputedStyle(el);
   const face=cs.fontFamily.split(',')[0].replace(/['"]/g,'');
   styleCache.set(el,{font:cs.fontSize+' '+cs.fontFamily,color:cs.color,weight:cs.fontWeight,
     center:cs.textAlign==='center',spacing:cs.letterSpacing,transform:cs.textTransform,
     label:({Space:'Space Grotesk',Mono:'DM Mono'}[face]||face)+' · '+Math.round(parseFloat(cs.fontSize))+'px',
     border:cs.border,radius:cs.borderRadius,background:cs.backgroundColor});
 }
 return styleCache.get(el);
}
function layer(b,kind,el,at,duration=0,extra={}){
 const r=box(el);
 const j={b,kind,el,r,front:b.front,at:clock+at,duration,scroll:scrollY,labY,
    sticky:lab.contains(el),fixed:!!el.closest('#header'),...extra};
 if(kind==='carry'){
    const m=el.getScreenCTM?.();
    j.scaleX=m?Math.hypot(m.a,m.b)||1:1;
    j.scaleY=m?Math.hypot(m.c,m.d)||1:1;
 }
 if(kind==='format'){
    measure.font=(mobile()?'14':'16')+'px Inter';
    j.draftFont=measure.font;
    j.center=j.style.center;
 }
 if(kind==='clone'&&supported){
    const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
    const chars=[];let node;
    while(node=walker.nextNode()){
       for(let end=1;end<=node.length;end++)chars.push({node,end});
    }
    if(chars.length){
       j.chars=chars;j.tail=document.createRange();j.tail.selectNodeContents(el);
       // Labels inside a control are centered on the text area, excluding icons.
       const textRun=document.createRange();
       textRun.setStart(chars[0].node,0);
       textRun.setEnd(chars.at(-1).node,chars.at(-1).end);
       const rows=[...textRun.getClientRects()].filter(r=>r.width);
       if(rows.length===1){
          j.textBox=rows[0];j.ink=inkStyle(el);
          j.wordsToType=textRun.toString().trim();
       }
    }
 }
 b.jobs.push(j);return j;
}
function textLines(b,el,at=0,interval=95){
 if(!supported){layer(b,'grow',el,at);return}
 const tw=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),range=document.createRange();
 const lines=[];let node;
 while(node=tw.nextNode()){
    if(node.parentElement.closest('svg,.redraw'))continue;
    // Measure whole words, splitting only words that actually wrap.
    for(const m of node.data.matchAll(/\S+/gu)){
      const start=m.index,end=start+m[0].length;
      range.setStart(node,start);range.setEnd(node,end);
      const rs=range.getClientRects();
      if(!rs.length)continue;
      if(rs.length===1)add(node,start,end,rs[0]);
      else for(let k=start;k<end;k++){
         range.setStart(node,k);range.setEnd(node,k+1);
         add(node,k,k+1,range.getBoundingClientRect());
      }
    }
 }
 function add(node,start,end,r){
   let line=lines.at(-1);
   if(!line||Math.abs(r.top-line.top)>r.height*.46){
     line={left:r.left,top:r.top,height:r.height,chars:[]};lines.push(line);
   }
   for(let k=start;k<end;k++){
     line.chars.push({node,end:k+1,x:r.left+r.width*(k-start+1)/(end-start)});
   }
   line.width=r.right-line.left;
 }
 const ink=inkStyle(el);
 const rowJobs=lines.map((r,i)=>{
   const v=r.chars,first=v[0],last=v.at(-1),tail=document.createRange();
   tail.setStart(first.node,first.end-1);tail.setEnd(last.node,last.end);
   const opt={r,chars:v,tail,n:0};
   if(ink.center){
      opt.center=true;opt.ink=ink;opt.textBox=r;
      opt.wordsToType=tail.toString().replace(/\s+/g,' ');
   }
   return layer(b,'type',el,at+i*interval,210+tail.toString().trim().split(/\s+/).length*41+v.length*1.3,opt);
 });
 el.querySelectorAll('strong').forEach((strong,k)=>{
    const after=rowJobs.at(-1);
    if(!after)return;
    const range=document.createRange();range.selectNodeContents(strong);
    const rects=[...range.getClientRects()];
    const chunks=strong.textContent;
    const mark=document.createRange();mark.setStart(strong.firstChild,0);mark.collapse(true);
    layer(b,'bold',strong,at+110+k*82,520,{mark,after,rects,chunks});
 });
}
function drawJob(b,el,at,opt={}){
 const length=el.getTotalLength(),m=el.getScreenCTM();
 if(!m||!length)return;
 // Store local coordinates. Reading getPointAtLength on a path after
 // changing its stroke every frame forces expensive SVG style updates.
 let samples=penPaths.get(el);
 if(!samples){
    const steps=Math.min(220,Math.max(5,Math.ceil(length/4)));
    samples=Array.from({length:steps+1},(_,i)=>el.getPointAtLength(length*i/steps));
    penPaths.set(el,samples);
 }
 const atPoint=v=>{
    const index=v*(samples.length-1),k=Math.floor(index);
    const a=samples[k],b=samples[k+1]||a;
    const q=Math.hypot(a.x-b.x,a.y-b.y)>length/(samples.length-1)*1.6?0:index-k;
    const x=mix(a.x,b.x,q),y=mix(a.y,b.y,q);
    return point(x*m.a+y*m.c+m.e,x*m.b+y*m.d+m.f);
 };
 // Use rendered distance. A short gate and a long supply rail can share
 // a viewBox, and the same path occupies fewer pixels on a phone.
 const pixels=length*(Math.hypot(m.a,m.b)+Math.hypot(m.c,m.d))*.5;
 const dur=155+Math.min(540,pixels*1.04);
 return layer(b,'draw',el,at,dur,{atPoint,length:el.hasAttribute('pathLength')?Number(el.getAttribute('pathLength')):length,...opt});
}
function cloneJob(b,el,src,at,after){
 const sr=box(src);
 if(!sr.width||(!b.front&&(sr.bottom<65||sr.top>innerHeight)))return layer(b,'grow',el,at);
 const r=box(el);
 const distance=Math.hypot(sr.left-r.left,sr.top-r.top);
 const dur=460+Math.min(185,distance*.57)+Math.min(175,el.textContent.trim().length*11);
 return layer(b,'clone',el,at,dur,{src,sr,style:inkStyle(src),after,words:src.textContent.trim()});
}
// A junction is placed by the pen passing through it. Match in the SVG's
// projection once, before animation begins, to account for nested transforms.
function connectJunctions(b,nodes){
 const wires=b.jobs.filter(j=>j.kind==='draw'&&!j.pin);
 for(const node of nodes){
    const at=center(box(node));
    let nearest,progress=0,best=Infinity;
    for(const wire of wires){
       const n=Math.max(1,Math.ceil(wire.length/6));
       for(let i=0;i<=n;i++){
          const pt=wire.atPoint(i/n);
          const dist=(pt.x-at.x)**2+(pt.y-at.y)**2;
          if(dist<best){best=dist;nearest=wire;progress=i/n}
       }
    }
    if(nearest)(nearest.junctions??=[]).push({node,progress});
 }
}
function prime(j){
 j.bus?.forEach(path=>path.parentNode.classList.add('waiting'));
 j.junctions?.forEach(dot=>dot.node.classList.add('waiting'));
 if(j.tail)hidden.add(j.tail);
 if(j.kind==='type')return;
 if(j.kind==='bold'){j.el.classList.add('unformatted');return}
 if(j.kind==='block')return;
 if(j.kind==='rule'){j.el.classList.add('inscribing');return}
 (j.group||j.el).classList.add('waiting');
}
function finish(j){
 if(j.done)return;
 j.done=true;
 const e=j.el;
 if(j.tail)hidden.delete(j.tail);
 if(j.mark)marking.delete(j.mark);
 if(j.kind==='draw'){
    for(const k of ['stroke-dasharray','stroke-dashoffset','fill-opacity','stroke','opacity'])e.style.removeProperty(k);
    j.junctions?.forEach(dot=>dot.node.classList.remove('waiting'));
    j.bus?.forEach(path=>{
       path.style.strokeDasharray=path.style.strokeDashoffset='';
       path.parentNode.classList.remove('waiting','wiring');
    });
    if(j.trace)e.remove();
 }
 if(j.wireframe)j.wireframe.style.opacity='';
 if(j.kind!=='type'){
   (j.group||e).classList.remove('waiting','wiring','scribing','inscribing','unformatted');
   for(const k of ['scale','translate','opacity','transform-origin'])e.style.removeProperty(k);
 }
 // The next job fades this outline out as the physical part settles over it.
 if(j.wire)e.style.opacity='.72';
 if(j.agent){
   const a=j.agent;tidy(a);a.job=null;a.idle=0;j.agent=null;
   if(j.front)j.artist=a.i;
 }
}
function settle(b){
 if(!b)return;
 b.pending=false;ready.delete(b);
 b.el.classList.remove('preflight');
 b.jobs?.forEach(finish);
}
function arm(b){
 settle(b);
 if(!enabled||b.el.closest('[hidden]'))return;
 b.pending=true;
 if(b.front){
    if(canMask(b.el))b.el.classList.add('preflight');
    ready.add(b);
 }else observeBatch(b);
}
function canMask(el){
 return !el.matches('.project,.step,.lab,.diagram,.navrow,article,footer,.background>div');
}
function observeBatch(b){
 if(canMask(b.el))approach.observe(b.el);
 observer.observe(b.el);
}
let approach;
function watch(){
 observer?.disconnect();
 approach?.disconnect();
 // Only hide work as it approaches the viewport. Distant text stays
 // readable without waiting for a scroll event or an animation.
 approach=new IntersectionObserver(entries=>{
    for(const r of entries){
       const b=batches.get(r.target);
       if(b?.pending)r.target.classList.toggle('preflight',r.isIntersecting);
    }
 },{rootMargin:'160px 0px'});
 observer=new IntersectionObserver(entries=>{
   for(const r of entries){
     const b=batches.get(r.target);
     if(!b?.pending)continue;
     if(r.isIntersecting){
        if(r.target.matches('.circuit,.diagram>svg')&&
          r.intersectionRect.height<Math.min(r.boundingClientRect.height*.4,innerHeight*.3)-1)continue;
        approach.unobserve(r.target);observer.unobserve(r.target);ready.add(b);
     }else if(r.boundingClientRect.bottom<0)settle(b);
   }
   schedule();
 },{threshold:[0,.15,.28,.4,.47,.55,.68,.8,1]});
}
function prepare(){
 if(!ready.size)return;
 const batch=[...ready];ready.clear();styleCache.clear();
 const fresh=[];
 for(const b of batch){
    if(!b.pending||!b.el.getClientRects().length){b.pending=false;continue;}
    b.pending=false;b.jobs=[];
    const r=box(b.el);
    if(!b.front&&r.bottom<headerHeight)continue;
    b.builders.forEach(fn=>fn(b));
    fresh.push(...b.jobs);
 }
 for(const j of fresh)if(j.kind==='probe'){
    const output=batches.get(pick('.circuit'))?.jobs?.find(t=>t.el===j.source);
    if(output)j.after=output;
 }
 if(fresh.length)launch(batch.some(b=>b.front));
 batch.forEach(b=>b.el.classList.remove('preflight'));
 fresh.forEach(prime);
 queue.push(...fresh);
 queue.sort((a,b)=>a.at-b.at);
}


// The reference schematic releases all its labels after the wiring, over
// 14 intervals of 45 ms. Map the extra transistors into the same window.
const guideStart=.55;
const labelOrder=['VDD','VSS','IN−','IN+','M3','M4','M1','M2','Vx',
  'M6','OUT','Rz','Cc','2 pF','M5','Vbn','M7','Vbp'];
function placeDeviceNames(b,names){
 const small=mobile();
 const rank=el=>labelOrder.indexOf(el.textContent.trim());
 names.sort((a,b)=>rank(a)-rank(b));
 const step=small?78:630/Math.max(1,names.length-1);
 const take=b.take||0;
 b.take=take+1;
 names.forEach((el,i)=>{
    // One cue per pickup. A fresh set of arcs on redraw keeps the rhythm
    // while the exact pickup offsets and finish order can change.
    const seed=30+i+take*names.length;
    const cue=(small?3070:1920)+i*step;
    layer(b,'carry',el,cue-(small?680:720),0,{label:true,snap:true,seed,guideAt:clock+cue});
 });
}

// Choreography. Each path, pin, label and line has its own destination.
function compose(){
 for(const svg of list('.tag svg')){
    const wave=pick('#wave path').cloneNode();
    svg.setAttribute('viewBox','0 0 40 20');svg.replaceChildren(wave);
 }
 unit(pick('#header'),b=>{
    // Keep TG in place as the fleet enters, as in the original opening.
    layer(b,'rule',pick('.navrow'),800,480,{bottom:true});
    const nav=list('nav a').filter(e=>e.getClientRects().length);
    // Build the links inward from both ends instead of waiting on one chain.
    const links=[];
    for(let i=0;i<nav.length;i++){
       const left=i%2===0,k=left?i/2:nav.length-1-(i-1)/2;
       const src=k+(left?-1:1);
       links[k]=i<2?layer(b,'grow',nav[k],920+i*120)
         :cloneJob(b,nav[k],nav[src],1100+i*120,links[src]);
    }
    list('#menu span').filter(e=>e.getClientRects().length).forEach((e,i)=>layer(b,'grow',e,1510+i*130));
 },true);
 unit(pick('.hero'),b=>{
    const small=mobile();
    // A little syncopation within each line, then a rest before the next.
    const letters=[650,806,864,1000,1130,1280,1385,1465,1620,1750];
    list('.name use').forEach((el,i)=>{
       layer(b,'grow',el,letters[i],(small?340:420)+122*rnd(i+1),{
         glyph:true,tag:i===0||i===5,travel:(small?331:388)+24*rnd(i+13)
       });
    });
    layer(b,'carry',pick('.period'),1860,405,{travel:small?337:397});
    drawJob(b,pick('.intro .tag path'),890,{duration:385});
    textLines(b,pick('.intro .tag'),995);
    textLines(b,pick('.summary'),1370,102);
    const buttons=list('.actions a');
    const first=layer(b,'grow',buttons[0],1950,small?385:0,{action:true});
    cloneJob(b,buttons[1],buttons[0],2400,first).action=true;
    // Route neighboring tracks together as a bus. The pen follows the
    // primary trace and the others draw in copper, without extra cursors.
    const lanes=small?4:2;
    for(let i=0;i<paths.length;i+=lanes){
       const index=i%12,bank=Math.floor(i/12),el=paths[i];
       const bus=paths.slice(i+1,i+lanes);
       // Corresponding pins on the two sides fan out almost together.
       // Alternate top/bottom banks, with a brief rest halfway through.
       const beat=index/lanes*2+bank%2;
       const at=1480+beat*(small?224:132)+(index>=6?80:0)+(bank>=2?18:0);
       drawJob(b,el,at,{group:el.parentNode,copper:true,bus,travel:(small?225:298)+45*rnd(beat+2)});
    }
    list('.guides path').forEach((el,i)=>{
       drawJob(b,el,(i<3?1830:1180)+(i%3===2?155:20*(i%3)),{guide:true,travel:small?245:332});
    });
    wires.forEach((el,i)=>{
       const at=920+i*645;
       const frame=drawJob(b,el,at,{wire:true,travel:355,duration:545});
       const r=box(layers[i]),s=r.width/800,w=[283,221,193][i],cy=[450,314,171][i];
       const art={left:r.left+s*(400-w),top:r.top+s*(cy-w*.48),width:s*w*2,height:s*(w*.96+30)};
       layer(b,'carry',layers[i],at+900,470,{r:art,after:frame,chip:i,travel:216,
        wireframe:el,tag:['Package','Silicon die','Lid'][i]});
    });
 },true);
 unit(pick('.social'),b=>list('.social a').forEach((el,i)=>layer(b,'grow',el,2260+i*122)),true);
 for(const el of list('.panel h2,.panel h3,.panel h4')){
    unit(el,b=>{
       const style=inkStyle(el);
       layer(b,'format',el,15,805+el.textContent.length*10,{style});
    });
 }
 list('.panel p,.date,.category,.step .parts,dt,dd,.lab-head span,.lab-caption span,figcaption,footer small').forEach((el,i)=>{
    unit(el,b=>textLines(b,el,el.matches('.date,.category,.parts')?35:85+85*rnd(i),mobile()?90:110));
 });
 unit(pick('#contact .tag'),b=>{
    drawJob(b,b.el.querySelector('path'),0,{duration:465});textLines(b,b.el,115);
 });
 for(const el of list('.project,.stats,.step,.background>div+div,.rows article+article,footer')){
    unit(el,b=>layer(b,'rule',el,0,300+Math.min(200,box(el).width*.17)));
 }
 list('.filters,.selector,.tools,footer div').forEach(group=>{
    unit(group,b=>{
       const children=[...group.children];
       const first=layer(b,'grow',children[0],65);
       children.slice(1).forEach((el,i)=>cloneJob(b,el,children[0],340+i*145,first));
    });
 });
 for(const link of list('.repo-link')){
    unit(link,b=>layer(b,'grow',link,480,335,{center:true}));
 }
 for(const el of list('.stats')){
    unit(el,b=>{
       [...el.children].forEach((e,i)=>{
          const val=e.querySelector('strong'),label=e.querySelector('span');
          const delay=140+i*120;
          const r=box(val),range=document.createRange();range.selectNodeContents(val);
          const w=range.getBoundingClientRect().width;
          const cfg={r:{left:r.left,top:r.top,width:w,height:r.height}};
          if(el.closest('#opamp')&&!i){
            const out=pick('.out-wire'),q=box(out);
            if(q.top>58&&q.top<innerHeight&&innerWidth>820){
               layer(b,'probe',val,535,740,{...cfg,source:out});
            }else layer(b,'carry',val,delay,0,{...cfg,tag:'67° · simulated'});
          }else layer(b,'carry',val,delay,0,cfg);
          textLines(b,label,delay+205);
       });
    });
 }
 for(const el of list('#message-form label,#message-form button'))unit(el,b=>layer(b,'grow',el,70,0,{center:true}));
 for(const svg of list('.diagram>svg,.circuit')){
    const amplifier=svg.classList.contains('circuit'),holder=svg.closest('.lab,.sketch');
    const button=document.createElement('button');
    button.type='button';button.className='redraw';
    button.title='Redraw '+holder.closest('.project').querySelector('h3').textContent;
    button.setAttribute('aria-label',button.title);
    button.innerHTML='<svg aria-hidden="true" class="icon"><use href="#replay-ic"/></svg>';
    holder.querySelector('.lab-caption,figcaption').append(button);
    unit(button,b=>layer(b,'grow',button,315));
    unit(svg,b=>{
       layer(b,'block',amplifier?svg:holder.querySelector('.diagram'),0,710);
       const elements=[...svg.querySelectorAll('path,circle,rect:not(.hit),text')].filter(e=>!e.hasAttribute('data-probe'));
       const pair=svg.querySelectorAll('[data-path="0"] .device path');
       b.bounds=box(svg);
       const names=[];
       let stroke=0;
       elements.forEach((el,i)=>{
          if(amplifier&&el.matches('.node'))return;
          const isPair=el===pair[0]||el===pair[1];
          // Text and junctions have their own cues. Don't leave empty
          // beats for them between the wires under the labels.
          let at=95+(amplifier?stroke*32:i*33);
          if(el.matches('.out-wire'))at=520;
          if(el.closest('.device'))at=100+Number(el.closest('[data-path]').dataset.path)*390+(i%4)*52;
          if(el.matches('text')){
             names.push(el);
          }else{
             const pin=el.matches('circle')||el.getTotalLength()<21;
             stroke++;
             const opts={pin,schematic:amplifier};
             if(isPair)Object.assign(opts,{tag:el===pair[0]?'M1':'M2',travel:620});
             drawJob(b,el,isPair?115:at,opts);
          }
       });
       if(amplifier){
          connectJunctions(b,svg.querySelectorAll('.node'));
          placeDeviceNames(b,names);
       }else{
          names.forEach((el,i)=>layer(b,'carry',el,460+i*120,0,{label:true}));
       }
    });
    button.addEventListener('click',()=>{
       enabled=true;
       const b=batches.get(svg);settle(b);b.pending=true;ready.add(b);schedule();
    });
 }
}
function retrace(elements){
 if(!enabled||topRun)return;
 labY=box(lab).top;
 const list=[];
 for(const src of elements){
    const r=box(src);
    if(!src.isConnected||r.bottom<60||r.top>innerHeight||src.classList.contains('waiting'))continue;
    const el=src.cloneNode(false);el.removeAttribute('class');el.removeAttribute('id');
    el.setAttribute('pointer-events','none');el.setAttribute('fill','none');el.setAttribute('data-probe','');
    el.setAttribute('stroke-width','3.3');src.after(el);
    const b={jobs:[],el:src,front:false};
    const j=drawJob(b,el,45*list.length,{trace:true,duration:510+rnd(list.length)*260});
    if(j){prime(j);list.push(j)}else el.remove();
 }
 if(!list.length)return;
 launch();queue.push(...list);schedule();
}


// Coordinates of a drawing stay relative to the sticky circuit sheet, even
// when the rest of the page scrolls under the pen.
// Grab labels near the lower edge so the pointer doesn't cover the value.
function grip(j,x,y){
 // Each continuous outline ends at its right corner. Pick the part up
 // there, leaving the die and the TG lettering clear.
 if(j.chip!==undefined)return point(x+j.r.width*.91,y+j.r.height*.52);
 return point(x+j.r.width*(j.label ? .63 : .5),y+j.r.height*(j.label ? .83 : .5));
}
const shift=j=>j.fixed?0:j.sticky?labY-j.labY:j.scroll-offset;
function start(j){
 const {r,kind}=j,y=shift(j);
 if(kind==='draw'){const p=j.atPoint(0);return point(p.x,p.y+y)}
 if(kind==='carry')return grip(j,r.left+j.dx,r.top+y+j.dy);
 if(kind==='clone')return point(j.sr.left+j.sr.width*.69,j.sr.top+10+y);
 if(kind==='probe')return point(j.pin.x,j.pin.y+labY-j.pinY);
 if(j.center)return point(r.left+r.width/2,r.top+y+r.height/2);
 return point(r.left,r.top+y+(kind==='type'||kind==='bold'||kind==='format'?r.height*.5:j.bottom?r.height:0));
}
// Let geometry set the pace at 1×. Keep time for grip, overshoot and
// release, even for a tiny part. Replaying uses the same timing.
function actionTime(j){
 if(j.duration)return j.duration;
 const size=Math.hypot(j.r.width,j.r.height);
 if(j.kind==='carry'){
    const distance=Math.hypot(j.dx,j.dy);
    if(j.label)return 345+Math.min(120,distance*1.25);
    return 315+Math.min(250,distance+size*.33);
 }
 return 305+Math.min(260,size*.86);
}
function dispatch(){
 if(!queue.length)return;
 const free=[],small=mobile();
 // A few hands need to be free before the pickups start, especially when
 // scrolling on a phone with text and wire jobs already in progress.
 let upcoming=0,wiring=false;
 for(const j of queue){
    if(j.done)continue;
    if(j.schematic)wiring=true;
    if(j.snap&&j.at<=clock+420)upcoming++;
 }
 // Let different parts of the page work in parallel while keeping local
 // limits on the number of labels and lines being edited together.
 let places=upcoming?crew.length:small?12:wiring?26:topRun?23:20;
 const slots={draw:small?9:12,copper:small?6:9,label:small?5:6,type:small?5:8,format:small?2:4};
 if(wiring)slots.draw=small?10:15;
 if(topRun){
    slots.draw=small?10:16;
    slots.copper=small?8:12;
 }
 // Keep capacity for the next letters on small screens. Otherwise the
 // second line queues behind wire guides and all five land at once.
 let spare=small&&topRun&&queue.some(j=>j.glyph&&!j.done)?5:places;
 function reserve(j){
    const group=j.snap?'device':j.label?'label':j.kind;
    if(!places||slots[group]===0||(j.copper&&!slots.copper))return false;
    if(j.front&&!j.glyph){
       if(!spare)return false;
       spare--;
    }
    places--;
    if(group in slots)slots[group]--;
    if(j.copper)slots.copper--;
    return true;
 }
 for(const a of crew){
    if(a.job)reserve(a.job);else free.push(a);
 }
 if(!places)return;
 // Give the writing and the die priority over repetitive copper traces.
 const due=queue.filter(j=>!j.done&&clock>=j.at&&(!j.after||j.after.done));
 function priority(j){
    if(j.schematic)return j.at-1200;
    if(j.front&&(j.chip!==undefined||j.wire||j.glyph))return j.at-900;
    if(small&&j.action)return j.at-570;
    return j.at+(j.pin?220:j.copper?650:0);
 }
 due.sort((a,b)=>Number(!!b.snap)-Number(!!a.snap)||priority(a)-priority(b));
 for(const j of due){
   if(!places||!free.length)break;
   if(!j.snap&&free.length<=upcoming)break;
   if(!reserve(j))continue;
   if(j.snap)upcoming--;
   const k=j.seed??++seq;
   if(j.kind==='carry'){
      const span=j.chip!==undefined?j.r.width*.23:small?72:160;
      j.dx=(rnd(k)-.5)*span;
      j.dy=(j.chip!==undefined?-1:1)*(30+rnd(k+1)*60);
      if(j.label){
         // Keep the pickup inside the drawing, including the lower power rail.
         const bounds=j.b.bounds;
         j.dx=Math.max(bounds.left-j.r.left+4,Math.min(bounds.right-j.r.right-4,j.dx));
         if(j.r.top+j.r.height+j.dy>bounds.bottom-4)j.dy*=-1;
      }
   }
   if(j.kind==='probe'){
      const pr=box(j.source);j.pin=point(pr.right,pr.top);j.pinY=labY;
   }
   const p=start(j);
   let winner=0,best=Infinity;
   for(let i=0;i<free.length;i++){
      const a=free[i];
      const distance=Math.hypot(a.x-p.x,a.y-p.y);
      let cost=distance+rnd(k+a.i)*65;
      if(j.front){
         // Keep a hand with its work, from outline to part or original to copy.
         if((j.chip!==undefined||j.kind==='clone')&&a.i===j.after?.artist){
            winner=i;break;
         }
         // Prefer a passer-by with a short approach over a cursor doubling
         // back as soon as it has let go. Leave space for each letter's arc.
         if(!a.alpha&&!a.entering)cost+=180;
         if(!a.entering&&a.idle<150)cost+=200;
         if(j.glyph)cost+=1.8*Math.max(0,Math.min(innerWidth*.19,250)-distance);
      }
      if(cost<best){winner=i;best=cost}
   }
   const a=free.splice(winner,1)[0];
   // Take off from the actual point on the orbit, not its starting point.
   if(a.float){
      const p=orbit(a.rest,a.float.effect.getComputedTiming().progress||0);
      a.x=p.x;a.y=p.y;a.ang=p.ang;a.alpha=p.alpha;
      a.float.cancel();a.float=null;
   }
   a.takeoff=a.rest&&a.alpha?a.ang:null;
   a.startSize=a.size||1;
   a.rest=null;
   // Reused cursors, their rings and their temporary objects move together.
   const plane=pinnedLab.matches&&!j.sticky&&!j.fixed?pageLayer:overlay;
   if(a.el.parentElement!==plane)plane.append(a.el);
   const d=Math.hypot(p.x-a.x,p.y-a.y);
   // Reference timing is distance based.
   j.go=j.travel||(j.front?160+d*.3+rnd(k)*100:110+Math.min(85,d*.3)+d*.3+rnd(k)*78);
   j.dur=actionTime(j);
   if(j.snap){
      j.dur=420+rnd(a.i)*260;
      // Vary the approach around each guide cue. Even a long approach
      // stays in the group, without shortening the drag or release.
      const approach=180+Math.min(900,d)*.3+rnd(k)*160;
      const target=j.guideAt-clock-j.dur*guideStart;
      j.go=Math.max(180,target+Math.max(-70,Math.min(70,(approach-target)*.65)));
      j.hold=110;
   }else if(j.pin||j.copper)j.hold=36;
   else if(j.kind==='draw')j.hold=55;
   else j.hold=j.kind==='carry'||j.kind==='format'?96:70;
   a.entering=false;a.idle=0;a.from=point(a.x,a.y);a.job=j;j.agent=a;
   a.bend=(rnd(k+2)-.5)*Math.min(220,d*.5);a.time=clock;
   a.initialAlpha=a.alpha;
 }
 for(let i=queue.length-1;i>=0;i--)if(queue[i].agent||queue[i].done)queue.splice(i,1);
}
function travel(a,j,t){
 const dest=start(j),v=curve(t),from=a.from;
 const dx=dest.x-from.x,dy=dest.y-from.y;
 // Match the supplied build's cubic travel, distance-scaled bend and
 // small forward sample for the direction of the arrow tip.
 const sample=u=>{
   const arc=a.bend*4*u*(1-u)/900;
   return point(from.x+dx*u-dy*arc,from.y+dy*u+dx*arc);
 };
 const tip=sample(v);
 if(t<.97){
   const next=sample(Math.min(1,v+.02));
   const heading=Math.atan2(next.y-tip.y,next.x-tip.x);
   a.ang=a.takeoff==null?heading:turn(a.takeoff,heading,smooth(clamp(t/.32)));
 }
 show(a,tip,'arrow',mix(a.initialAlpha,1,smooth(frac(t,0,.24))),mix(a.startSize,1,smooth(clamp(t/.4))));
}
function stretch(a,j,p,x,y){
 const {el,r}=j;const scale=Math.max(.045,spring(p));
 el.classList.remove('waiting');el.classList.add('scribing');
 el.style.scale=scale;
 const w=r.width*scale,h=r.height*scale;
 if(j.center){
    el.style.transformOrigin='center';
    x+=(r.width-w)/2;y+=(r.height-h)/2;
 }
 const caption=r.width>61&&(!j.glyph||j.tag)&&p>.33?Math.round(w)+' × '+Math.round(h):'';
 select(a,x,y,w,h,caption);
 show(a,point(x+w,y+h),'cross');
}
// The page retains its final line breaks. While a centered line is being
// typed, each new letter displaces the partial string equally on both sides.
function typeCentered(a,j,q,dy){
 const {ink:f,textBox:r,wordsToType:txt}=j;
 if(!a.ghost){
    a.ghost=make('center-copy','',a.el.parentElement);
    Object.assign(a.ghost.style,{font:f.font,fontWeight:f.weight,letterSpacing:f.spacing,
      textTransform:f.transform,color:f.color});
 }
 const n=Math.floor(txt.length*q);
 if(j.typed!==n){
    j.typed=n;
    const part=txt.slice(0,n);
    a.ghost.textContent=part;
    measure.font=f.weight+' '+f.font;
    j.runWidth=measure.measureText(f.transform==='uppercase'?part.toUpperCase():part).width+
      (parseFloat(f.spacing)||0)*n;
 }
 const x=r.left+r.width/2,y=r.top+r.height/2+dy;
 mov(a.ghost,x,y);
 show(a,point(x+j.runWidth/2,y),'beam');
}
function apply(a,j,p){
 const {el,r,kind}=j;
 const dy=shift(j),x=r.left,y=r.top+dy,w=r.width,h=r.height;
 a.ang=-2.2;
 if(kind==='type'){
    select(a,x-3,y-1,w+6,h+2,'',true);
    if(j.center){typeCentered(a,j,p,dy);return}
    const n=Math.min(j.chars.length,Math.floor(j.chars.length*p+.14));
    if(n!==j.n&&n){
      const c=j.chars[n-1];j.tail.setStart(c.node,c.end);j.n=n;
    }
    const here=n?j.chars[n-1].x:x;
    show(a,point(here,y+h/2),'beam');return;
 }
 if(kind==='bold'){
    const q=frac(p,0,.64);
    const n=Math.ceil(q*j.chunks.length);
    if(p<.69){
       j.mark.setEnd(el.firstChild,n);marking.add(j.mark);
    }else{
       marking.delete(j.mark);el.classList.remove('unformatted');
    }
    const u=Math.min(j.rects.length-.001,q*j.rects.length);
    const row=j.rects[Math.floor(u)]||r;
    show(a,point(row.left+row.width*(u%1),row.top+dy+row.height/2),'beam');return;
 }
 if(kind==='format'){
    if(p<.63){
       if(!a.ghost)a.ghost=make('draft','',a.el.parentElement);
       const txt=el.textContent,n=Math.ceil(txt.length*frac(p,0,.43));
       if(n!==j.typed){
          a.ghost.textContent=txt.slice(0,n);j.typed=n;
          measure.font=j.draftFont;
          const limit=j.center?innerWidth*.94:innerWidth-x-12;
          j.runWidth=Math.min(measure.measureText(a.ghost.textContent).width,limit);
          a.ghost.style.maxWidth=limit+'px';
       }
       a.ghost.classList.toggle('selected',p>.47);
       const xx=j.center?x+(w-j.runWidth)/2:x;
       mov(a.ghost,xx,y+h/2);
       const u=p<.47?1:frac(p,.47,.6);
       show(a,point(xx+j.runWidth*u,y+h/2),'beam');return;
    }
    if(a.ghost){a.ghost.remove();a.ghost=null}
    const scale=.35+.65*spring(frac(p,.63,.96));
    el.classList.remove('waiting');el.classList.add('scribing');
    el.style.transformOrigin=j.center?'center':'left center';el.style.scale=scale;
    const xx=j.center?x+w*(1-scale)*.5:x,yy=y+h*(1-scale)*.5;
    select(a,xx,yy,w*scale,h*scale,j.style.label,true);
    show(a,point(xx+w*scale,yy+h*scale),'cross');return;
 }
 if(kind==='clone'){
    const s=j.sr;
    if(p<.67){
       if(!a.ghost){
          const g=a.ghost=make('copy-item','',a.el.parentElement),f=j.style;
          g.textContent=j.words;
          Object.assign(g.style,{width:s.width+'px',height:s.height+'px',font:f.font,
            fontWeight:f.weight,color:f.color,border:f.border,borderRadius:f.radius,backgroundColor:f.background});
       }
       const q=curve(frac(p,0,.50)),snap=p>.56;
       const xx=snap?x:mix(s.left,x+12,q),yy=(snap?r.top:mix(s.top,r.top+9,q))+dy;
       // The original already sits under the pointer at pickup. Show the
       // copy as it separates so the lettering never looks doubled.
       const moved=Math.hypot(xx-s.left,yy-s.top-dy);
       a.ghost.style.opacity=.92*smooth(frac(moved,4,Math.min(56,s.width*.85)));
       mov(a.ghost,xx,yy);select(a,xx,yy,s.width,s.height,'+ copy');
       if(p>.59)a.ghost.style.backgroundColor='#2863c8';
       show(a,point(xx+s.width*.69,yy+10));return;
    }
    if(a.ghost?.classList.contains('copy-item'))tidy(a);
    el.classList.remove('waiting');
    const q=frac(p,.67,.98);
    select(a,x,y,w,h,'',true);
    if(j.textBox){typeCentered(a,j,q,dy);return}
    if(j.tail&&q<1){
       const n=Math.floor(q*j.chars.length);
       if(n>0){const c=j.chars[n-1];j.tail.setStart(c.node,c.end)}
    }
    show(a,point(x+w*q,y+h/2),'beam');return;
 }
 if(kind==='grow'){stretch(a,j,p,x,y);return}
 if(kind==='carry'){
    const q=1-spring(p);
    const dx=j.dx*q,delta=j.dy*q;
    const xx=x+dx,yy=y+delta;
    el.classList.remove('waiting');el.style.opacity=frac(p,0,.17);
    el.style.translate=dx/j.scaleX+'px '+delta/j.scaleY+'px';
    // Follow the selection through the spring's overshoot and the short
    // hold after landing. tidy() releases both guides with the cursor.
    if(j.snap&&p>guideStart)guide(a,xx-3,yy-2);
    if(j.wireframe)j.wireframe.style.opacity=.75*(1-p);
    select(a,xx-3,yy-2,w+6,h+4,j.tag||'',true);
    show(a,grip(j,xx,yy));return;
 }
 if(kind==='probe'){
    const q=curve(frac(p,0,.8));
    if(p>=.78){
       el.classList.remove('waiting');
       select(a,x-4,y-3,w+8,h+6,'67° · simulated');
    }
    show(a,point(mix(j.pin.x,x,q),mix(j.pin.y+labY-j.pinY,y+h/2,q)));return;
 }
 if(kind==='block'){
    const q=curve(frac(p,0,.67)),ww=w*q,hh=h*q;
    select(a,x,y,ww,hh,Math.round(ww)+' × '+Math.round(hh));
    a.box.style.background='#ffffff0c';a.box.style.opacity=1-frac(p,.65,1);
    show(a,point(x+ww,y+hh),'cross');return;
 }
 if(kind==='rule'){
    const yy=j.bottom?y+h:y,ww=w*curve(p);
    select(a,x,yy,ww,1,'',true);show(a,point(x+ww,yy),'cross');return;
 }
 if(kind==='draw'){
    if(!j.ink){
       j.ink=true;(j.group||el).classList.remove('waiting');
       if(j.group)j.group.classList.add('wiring');
       j.bus?.forEach(path=>{
          path.parentNode.classList.remove('waiting');
          path.parentNode.classList.add('wiring');
          path.style.strokeDasharray='1 3';
       });
       el.style.strokeDasharray=j.length+' '+(j.length+2);
       el.style.fillOpacity=0;
       if(j.trace||j.wire||j.copper||j.guide)el.style.stroke=a.color;
       if(j.wire)el.style.opacity=.91;
    }
    el.style.strokeDashoffset=j.length*(1-p);
    j.bus?.forEach(path=>path.style.strokeDashoffset=1-p);
    j.junctions?.forEach(dot=>{
       if(!dot.placed&&p>=dot.progress){
          dot.node.classList.remove('waiting');dot.placed=true;
       }
    });
    if(j.trace)el.style.opacity=1-frac(p,.68,1);
    const pt=j.atPoint(p);
    if(j.tag)select(a,x-4,y-4,w+8,h+8,j.tag);
    show(a,point(pt.x,pt.y+dy),'pen');
 }
}
function work(a){
 const j=a.job,t=clock-a.time;
 const y=j.r.top+shift(j);
 if(!j.front&&(y+(j.kind==='rule'?0:j.r.height)<headerHeight+2||y>innerHeight+135)){finish(j);return}
 if(t<j.go){travel(a,j,t/j.go);return}
 // Land as an arrow before switching tools. Reserve pulses for deliberate
 // interactions so a bank of small strokes doesn't generate a halo cloud.
 if(!j.arrived){
    j.arrived=a.time+j.go;
    const late=clock-j.arrived;
    if(!j.pin&&!j.copper&&late<160)a.hit=j.arrived;
    if(late<24){travel(a,j,1);return}
 }
 const elapsed=clock-j.arrived;
 apply(a,j,clamp(elapsed/j.dur));
 if(elapsed>=j.dur+j.hold){
    if(j.kind==='carry'||j.kind==='clone'||j.kind==='probe')ripple(a);
    finish(j);
 }
}
const turn=(from,to,t)=>from+t*Math.atan2(Math.sin(to-from),Math.cos(to-from));
function release(a){
 // Reserve a little space in the nearer gutter. Keep other releases local
 // so a burst of finished labels doesn't send a flock across the page.
 const w=innerWidth,h=innerHeight,small=mobile()||h<500;
 const right=a.x>w/2,sign=right?1:-1,k=a.i+seq+1;
 const r={x:a.x,y:a.y,ang:a.ang,alpha:a.alpha,delay:55+110*rnd(k),
   dx:(Math.min(a.x,w-a.x)<58?-sign:sign)*(14+22*rnd(k+1)),
   dy:(a.y<headerHeight+58?1:-1)*(16+22*rnd(k+2)),time:540+260*rnd(k+3)};
 if(reduced.matches||a.alpha<.8||a.x<0||a.x>w||a.y<0||a.y>h)return r;
 const span=Math.max(0,h-headerHeight-75);
 const lanes=small?[right?.69:.34]:right?[.32,.81]:[.17,.66];
 let best=Infinity;
 for(const [i,f] of lanes.entries()){
    const slot=(right?2:0)+i;
    if(crew.some(b=>b.rest?.slot===slot))continue;
    const y=headerHeight+span*f,d=Math.abs(y-a.y);
    if(d<best){best=d;r.slot=slot;r.cy=y}
 }
 if(r.slot===undefined)return r;
 // On phones even the outer rim of the sticky drawing stays unobstructed.
 const gutter=pinnedLab.matches?w*.04:w*.06;
 r.size=Math.min(1,gutter/25);
 const inset=Math.min(96,Math.max(22,w*.032),(gutter+21*r.size)/2);
 r.cx=right?w-inset:inset;
 r.rx=Math.min(inset-21*r.size,13);
 r.ry=Math.min(span*.075,54);
 r.phase=rnd(k+4)*Math.PI*2;
 r.facing=right?-2.72:-.42;
 r.opacity=small?.5:.56;
 const dest=orbit(r,0),dist=Math.hypot(dest.x-r.x,dest.y-r.y);
 r.time=930+4.8*dist;
 r.lift=Math.min(60,.15*dist);
 r.heading=Math.atan2(dest.y-r.y-Math.PI*r.lift,dest.x-r.x);
 return r;
}
function orbit(r,t){
 const u=t*2*Math.PI,v=u+r.phase;
 return {x:r.cx+r.rx*Math.sin(2*v+.6),y:r.cy+r.ry*Math.sin(v),
    ang:r.facing+.19*Math.sin(u)+.07*Math.sin(2*u),alpha:r.opacity+.085*Math.sin(2*u)};
}
function floatAtEdge(a,r){
 // Once the glide is over, let the browser animate only transforms and
 // opacity. The swarm's JS frame loop can sleep until the next job.
 const frames=Array.from({length:49},(_,i)=>{
   const p=orbit(r,i/48);
   return {transform:'translate3d('+p.x+'px,'+p.y+'px,0) rotate('+(p.ang-r.facing)+'rad)',
     opacity:p.alpha};
 });
 a.float=a.el.animate(frames,{duration:9400+4400*rnd(a.i+3),iterations:Infinity});
}
function coast(a,dt){
 if(a.float)return;
 a.idle+=dt;
 if(a.entering&&topRun){
    // Preserve the original crossing before the first pickup.
    if(a.idle>=2600&&!a.alpha)return;
    const edge=a.right?innerWidth-22-(a.i%5)*9:18+(a.i%5)*9;
    const ty=110+rnd(a.i+7)*Math.max(110,innerHeight-220);
    const k=1-Math.exp(-dt/420);
    const p=point(mix(a.x,edge+Math.sin(clock/310+a.i)*14,k),
      mix(a.y,ty+Math.cos(clock/390+a.i*2)*22,k));
    if(Math.hypot(a.x-p.x,a.y-p.y)>.6)a.ang=Math.atan2(p.y-a.y,p.x-a.x);
    show(a,p,'arrow',1-frac(a.idle,2000,2600));
    return;
 }
 if(!a.alpha)return;
 if(!a.rest){
    a.rest=release(a);
    if(pinnedLab.matches&&a.el.parentElement!==pageLayer)pageLayer.append(a.el);
 }
 const r=a.rest,t=clamp((a.idle-r.delay)/r.time),s=smooth(t);
 if(r.slot===undefined){
    a.ang=turn(r.ang,Math.atan2(r.dy,r.dx),s);
    show(a,point(r.x+s*r.dx,r.y+s*r.dy),'arrow',r.alpha*(1-s));
    return;
 }
 const dest=orbit(r,0),lift=Math.sin(s*Math.PI)*r.lift;
 a.ang=t<.45?turn(r.ang,r.heading,smooth(t/.45)):turn(r.heading,r.facing,smooth(frac(t,.45,1)));
 show(a,point(mix(r.x,dest.x,s),mix(r.y,dest.y,s)-lift),'arrow',
   mix(r.alpha,r.opacity,smooth(clamp(t*2.7))),mix(1,r.size,s));
 if(t===1)floatAtEdge(a,r);
}

function schedule(){
 if(!frame&&!document.hidden)frame=requestAnimationFrame(render);
}
function stopCrew(){
 for(const a of crew)a.float?.cancel();
 crew=[];overlay.replaceChildren();pageLayer.replaceChildren();snaps.replaceChildren();
}
function completeAll(){
 approach?.disconnect();
 observer?.disconnect();
 batches.forEach(settle);
 queue.forEach(finish);queue.length=0;
 for(const a of crew)if(a.job)finish(a.job);
 ready.clear();stopCrew();topRun=false;syncBuildControl();
}
function skipIntro(){
 if(!topRun)return;
 batches.forEach(b=>{if(b.front)settle(b)});
 // A quick scroll can interrupt the opening while the entire flock is visible.
 if(!crew.some(a=>a.job)&&!queue.some(j=>!j.done))stopCrew();
 topRun=false;
}
function displayPage(){
 completeAll();
 root.classList.remove('preparing');
}
function startPage(playTop=true){
 completeAll();watch();
 enabled=true;topRun=playTop;last=0;
 root.classList.add('motion');root.classList.remove('no-motion');
 if(playTop){clock=0;scrollTo({top:0,behavior:'instant'})}
 for(const b of batches.values())if(!b.front||playTop)arm(b);
 syncBuildControl();schedule();
}
function render(now){
 frame=0;
 if(document.hidden)return;
 // A late first paint must not skip the crossing. Use the reference's
 // frame limit for the entrance only, then return to elapsed time.
 const elapsed=last?Math.max(0,now-last):16;
 const dt=topRun&&clock<650?Math.min(elapsed,40):elapsed;
 last=now;
 const oldOffset=offset;
 offset=scrollY;
 // A stationary viewport needs no layout reads between animation frames.
 if(ready.size||offset!==oldOffset)labY=box(lab).top;
 // Advance the queue through missed frames without painting intermediate
 // states. Only work that was already queued can run during this interval.
 const end=clock+dt;
 if(dt>64&&queue.length){
    const step=Math.max(32,dt/100);
    while(clock+step<end&&queue.length){
       clock+=step;
       dispatch();
       for(const a of crew){
          const j=a.job;
          if(j&&clock-a.time>=j.go+j.dur+j.hold)finish(j);
       }
    }
 }
 clock=end;
 if(ready.size)prepare();
 dispatch();
 for(const a of crew){if(a.job)work(a);else coast(a,dt)}
 if(topRun&&!queue.some(j=>j.front)&&!crew.some(a=>a.job?.front))topRun=false;
 if(crew.length&&!queue.length&&crew.every(a=>!a.job&&!a.alpha))stopCrew();
 syncBuildControl();
 root.classList.remove('preparing');
 if(building||crew.some(a=>a.alpha&&!a.float))schedule();else last=0;
}
function controls(){
 buildControl.addEventListener('click',()=>{
    if(building)displayPage();
    else startPage();
 });
 window.addEventListener('probe',e=>retrace([...e.detail.querySelectorAll('path:not([data-probe])')].slice(0,6)));
 home.addEventListener('click',e=>{
   if(e.target.closest('a,button')||!enabled||topRun)return;
   const r=box(scene),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
   if(x<.12||x>.88||y<.06||y>.94)return;
   const nearest=paths.map(el=>{
      const p=center(box(el));return {el,d:Math.hypot(e.clientX-p.x,e.clientY-p.y)};
   }).sort((a,b)=>a.d-b.d).slice(0,6);
   retrace([wires[y<.36?2:y<.6?1:0],...nearest.map(o=>o.el)]);
 });
 addEventListener('pointerdown',e=>{
    if(!buildControl.contains(e.target)&&e.target.closest?.('a,button'))skipIntro();
 },{passive:true});
 addEventListener('keydown',e=>{
    if(e.key==='Escape')displayPage();
 });
 addEventListener('focusin',e=>{
    if(buildControl.contains(e.target))return;
    if(e.target.matches(':focus-visible'))displayPage();
    else batches.forEach(b=>{if(b.el.contains(e.target))settle(b)});
 });
 addEventListener('scroll',()=>{
    if(topRun&&scrollY>Math.max(110,home.offsetHeight-innerHeight+72))skipIntro();
 },{passive:true});
 addEventListener('filterchange',()=>{
   if(!enabled)return;
   watch();
   for(const b of batches.values()){
      if(b.el.closest('.project'))arm(b);
      else if(b.pending)observeBatch(b);
   }
   schedule();
 });
 let width=innerWidth,short=innerHeight<=630;
 addEventListener('resize',()=>{
    if(width===innerWidth&&short===(innerHeight<=630))return;
    width=innerWidth;short=innerHeight<=630;headerHeight=pick('#header').offsetHeight;const keep=enabled;
    displayPage();
    if(!keep)return;
    watch();
    for(const b of batches.values())if(!b.front&&box(b.el).top>innerHeight+14)arm(b);
 });
 document.addEventListener('visibilitychange',()=>{last=0;if(!document.hidden)schedule()});
 addEventListener('beforeprint',displayPage);
 reduced.addEventListener('change',()=>{
   displayPage();enabled=!reduced.matches;
   root.classList.toggle('no-motion',!enabled);root.classList.toggle('motion',enabled);syncBuildControl();
 });
}
function init(){
 headerHeight=pick('#header').offsetHeight;compose();controls();
 // Suspend the idle chip motion when no part of the hero is visible.
 const visibility=new IntersectionObserver(([entry])=>{
    home.classList.toggle('outside',!entry.isIntersecting);
 });
 visibility.observe(home);
 if(enabled)startPage(scrollY<45&&(!location.hash||location.hash==='#home'));
 else {root.classList.add('no-motion');root.classList.remove('preparing')}
 buildControl.hidden=false;
}
// Do not reflow mid-job while the local web fonts are loading.
Promise.race([document.fonts.ready,new Promise(ok=>setTimeout(ok,580))]).then(init);
})();
