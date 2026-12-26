// Standalone drawing of a representative two-stage topology.
// PMOS symbols have a gate bubble. Bias generators and bulk pins are omitted.
const amplifier=(()=>{
 const stages=[
   ['Input pair','M1 · M2 · M5','M1 and M2 share the tail current set by M5. A small voltage difference between IN+ and IN− steers more current into one branch. I checked the input common-mode range and common-mode rejection in simulation.','#ff7047'],
   ['Current mirror','M3 · M4','M3 sets the gate voltage of both PMOS devices. M4 mirrors the left branch current into the right branch, producing a single-ended signal at Vx.','#c3a6ff'],
   ['Gain stage','M6 · M7','Vx drives the gate of M6. This common-source stage inverts and amplifies the signal, with M7 supplying the bias current. I checked DC gain and how quickly the output could drive a 2 pF load.','#83ddcd'],
   ['Compensation','Rz · Cc','I connected the Miller capacitor Cc in series with the nulling resistor Rz between Vx and OUT. The simulated phase margin was 67°. The separate 2 pF capacitor at the output represents the load.','#ffcc66']
 ];
 function fet(x,y,n,right=false,pmos=false){
   const side=right?1:-1;
   return `<g class="device" transform="translate(${x} ${y})">
    <g transform="scale(${side} 1)">
      <path d="M0 -30V-17H14V17H0V30 M20 -19V19 M${pmos?30:20} 0H40"/>
      ${pmos?'<circle cx="25" cy="0" r="5"/>':''}
    </g>
    <text x="${-side*13}" y="6" text-anchor="${right?'end':'start'}">M${n}</text>
    <rect class="hit" x="-43" y="-29" width="86" height="58"/>
   </g>`;
 }
 const dots=(...pts)=>pts.map(([x,y])=>`<circle class="node" cx="${x}" cy="${y}" r="4"/>`).join('');
 const stack=[
   `${fet(128,222,1)}${fet(282,222,2,true)}${fet(205,324,5)}
   <path d="M48 222H88"/><path d="M322 222H362"/>
   <path d="M128 192V150"/><path d="M282 192V150"/>
   <path d="M128 252V272H282V252"/><path d="M205 272V294"/><path d="M205 354V384"/>
   <path d="M112 324H165"/>${dots([205,272],[205,384])}
   <text x="24" y="205">IN−</text><text x="330" y="205">IN+</text><text x="65" y="330">Vbn</text>`,
   `${fet(128,92,3,true,true)}${fet(282,92,4,false,true)}
   <path d="M128 36V62"/><path d="M282 36V62"/>
   <path d="M168 92H242"/><path d="M205 92V150H128V122"/>
   <path d="M282 122V150"/>${dots([128,36],[282,36],[205,92],[128,150])}`,
   `${fet(492,244,6)}${fet(492,92,7,false,true)}
   <path d="M282 150H390V244H452"/><path d="M492 36V62"/><path d="M492 122V214"/>
   <path d="M492 274V384"/><path d="M414 92H452"/>
   <path class="out-wire" d="M492 150H603"/><path d="M572 150V248M553 248H591M553 259H591M572 259V384"/>
   ${dots([282,150],[492,36],[492,150],[572,150],[572,384],[492,384])}
   <text x="301" y="139">Vx</text><text x="368" y="98">Vbp</text>
   <text x="549" y="137">OUT</text><text x="561" y="289" text-anchor="end">2 pF</text>`,
   `<path d="M390 150H398L403 141L410 159L417 141L424 159L431 141L436 150H454"/>
   <path d="M454 133V167M464 133V167M464 150H492"/>${dots([390,150])}
   <text x="401" y="189">Rz</text><text x="448" y="189">Cc</text>
   <rect class="hit" x="390" y="131" width="100" height="61"/>`
 ];
 const markup=`<div class="lab">
    <div class="lab-head"><span>Interactive schematic</span><span>CMOS / 180 nm</span></div>
    <svg class="circuit" viewBox="0 0 636 420" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.4" role="img" aria-label="Representative CMOS op-amp. An NMOS input pair drives a common-source gain stage with series RC compensation. Use the controls below to explore the stages.">
      <path d="M87 36H572"/><text x="22" y="42">VDD</text>
      <path d="M87 384H572"/><text x="22" y="390">VSS</text>
      ${stack.map((body,i)=>`<g data-path="${i}" style="--net:${stages[i][3]}">${body}</g>`).join('')}
    </svg>
    <div class="lab-caption"><span>Representative topology · Bulk connections omitted</span></div>
    <div class="selector" role="group" aria-label="Highlight an op-amp stage">${stages.map(([label,,,color],i)=>`<button style="--net:${color}" data-net="${i}" aria-pressed="${!i}">${label}</button>`).join('')}</div>
  </div>`;
 const walk=`<div class="steps">${stages.map(([label,devices,copy,color],i)=>
   `<section class="step" id="stage-${i}" style="--net:${color}">
      <div class="parts">${devices}</div><h4>${label}</h4><p>${copy}</p>
   </section>`).join('')}</div>`;
 function bind(){
   const lab=document.querySelector('.lab');
   const tabs=[...lab.querySelectorAll('[data-net]')], nets=[...lab.querySelectorAll('[data-path]')];
   const steps=[...document.querySelectorAll('.step')];
   const head=document.querySelector('#header');
   let current=-1, destination=null, handle=0;
   function select(i,force=false){
     if(i===current&&!force)return;
     current=i;
     tabs.forEach((b,k)=>{
       b.setAttribute('aria-pressed',i===k);
       nets[k].classList.toggle('active',i===k);
       steps[k].classList.toggle('lit',i===k);
     });
     lab.style.setProperty('--net',stages[i][3]);
     if(force)window.dispatchEvent(new CustomEvent('probe',{detail:nets[i]}));
   }
   function getLine(){
     const bar=head.offsetHeight;
     // The diagram flows above the explanation on short screens.
     if(innerHeight<=630)return bar+28;
     return innerWidth<=820 ? bar+lab.offsetHeight+44 : bar+Math.min(177,innerHeight*.2);
   }
   function track(){
     handle=0;
     if(destination!==null||!lab.offsetHeight)return;
     const r=lab.getBoundingClientRect();
     if(r.bottom<0||r.top>innerHeight)return;
     let i=0;
     const line=getLine()+40;
     steps.forEach((e,k)=>{if(e.getBoundingClientRect().top<=line)i=k});
     select(i);
   }
   function go(i){
     select(i,true);
     const top=scrollY+steps[i].getBoundingClientRect().top-getLine();
     destination=top;
     scrollTo({top,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
   }
   const cancel=()=>{destination=null};
   for(const name of ['wheel','touchstart','pointerdown','keydown','filterchange','scrollend'])addEventListener(name,cancel,{passive:true});
   addEventListener('scroll',()=>{
     if(destination!==null&&Math.abs(scrollY-destination)<2)cancel();
     if(!handle)handle=requestAnimationFrame(track);
   },{passive:true});
   addEventListener('resize',track);
   document.querySelector('.phase-link').addEventListener('click',()=>go(3));
   tabs.forEach((b,i)=>{
     b.setAttribute('aria-controls',steps[i].id);
     b.addEventListener('click',()=>go(i));
     nets[i].addEventListener('click',()=>go(i));
     b.addEventListener('keydown',e=>{
       if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
       e.preventDefault();
       const k=(i+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;
       tabs[k].focus({preventScroll:true});go(k);
     });
   });
   select(0);
   track();
 }
 return {markup,walk,bind};
})();
