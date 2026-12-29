(() => {
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const projects = [
  {
    name: 'Two-stage CMOS op‑amp', group:'analog', category:'Analog IC · Simulation', color:'#ff714d',
    repo:'2-Stage-OpAmp',
    body:[
      'How do I keep a two-stage amplifier stable while driving a <strong>2 pF load</strong>? I started with hand calculations, then checked the design in Cadence Virtuoso.'
    ],
    tools:'Cadence Virtuoso · GPDK · 180 nm CMOS',
    stats:[['67°','Phase margin'],['30 MHz','Unity-gain bandwidth'],['20 V/µs','Slew rate'],['0.8–1.6 V','Input common-mode range']]
  },
  {
    name:'CMOS bandgap reference',group:'analog',category:'Analog IC · Simulation',color:'#baa1ff',
    repo:'bgr-design',
    caption:'Temperature compensation · Conceptual curves',
    body:[
      'My first task was to check whether the two branches of a self-biased reference carried matching currents. I corrected the <strong>current mirror</strong> and the <strong>transistor bulk connections</strong>, then checked the branch currents again.',
      'I swept the temperature from −50 °C to 125 °C in LTspice. The output stayed close to <strong>1.09 V</strong> across that range.'
    ],stats:[['≈1.09 V','Simulated output'],['≈7 mV','Peak-to-peak variation']],
    tools:'LTspice · 180 nm MOS · 2N3904',
    graphic:`<g opacity=".35" stroke-width="1.3"><path d="M76 26v161h342M76 106h342m-171-80v161" stroke-dasharray="4 6"/><path d="M76 26v161h342"/></g><path d="M76 63Q247 55 418 63" stroke-width="3"/><path d="M76 169l342-85M76 84l342 85" stroke-width="1.5" stroke-dasharray="6 5" opacity=".85"/><circle cx="247" cy="59" r="4.5" fill="currentColor"/><g fill="currentColor" font-family="Mono, monospace" stroke="none" font-size="15"><text x="313" y="47">Vref</text><text x="83" y="155">PTAT</text><text x="84" y="112">CTAT</text><text x="403" y="206">T</text></g>`
  },
  {
    name:'Discrete ECG front end',group:'hardware',category:'Hardware · Prototype',color:'#60ddbe',
    caption:'ECG waveform · Illustration',
    body:[
      'At IIT Bombay’s FOSSEE Open-Source Hardware Hackathon in February 2026, I built a working ECG front end from discrete components.',
      'I paired the analog circuit with an <strong>Arduino Nano</strong>. The front end handles the electrical signal before it reaches the microcontroller.'
    ],
    tools:'Discrete electronics · Arduino Nano',
    graphic:`<g stroke-width=".85" opacity=".22">${Array.from({length:18},(_,i)=>'<path d="M'+(40+i*24)+' 38v144"/>').join('')}${Array.from({length:7},(_,i)=>'<path d="M40 '+(38+i*24)+'h408"/>').join('')}</g><path d="M34 122h30q12-24 24 0h24l11 16 13-100 14 127 10-43h15q19-48 38 0h53q12-24 24 0h24l11 16 13-100 14 127 10-43h15q19-48 38 0h39" stroke-width="2.65"/>`
  },
  {
    name:'STM32 IMU module',group:'hardware',category:'Hardware · PCB design',color:'#ffbf70',
    repo:'STM32-Based-IMU-with-USB-C',
    caption:'IMU board · Component placement sketch',
    stats:[['4 layers','PCB stackup'],['24 MHz','Clock frequency']],
    body:[
      'I designed a <strong>four-layer PCB</strong> around the STM32F411CEU6 and MPU-6050. The controller reads the motion sensor over I²C using <strong>interrupt-driven acquisition</strong>.',
      'The board includes 24 MHz clocking and SWD access. The USB-C interface carries power and USB 2.0 data, with ESD protection and regulation from 5 V to 3.3 V.'
    ],tools:'Altium Designer · STM32F411 · MPU-6050',
    graphic:`<g stroke-width="1.7"><rect x="110" y="31" width="270" height="156" rx="9"/><rect x="94" y="83" width="54" height="53" rx="4" fill="#24201c"/><path d="M106 84v51m30-38v25M149 99h23l13-13h27m-63 22h28l12-12h23m-63 23h30l17 17h15"/><rect x="214" y="77" width="64" height="64" rx="3"/><rect x="224" y="87" width="44" height="44" rx="2"/><circle cx="232" cy="95" r="2"/>${Array.from({length:4},(_,k)=>'<g transform="rotate('+90*k+' 246 109)">'+Array.from({length:10},(_,i)=>'<path d="M'+(219+6*i)+' 69v8"/>').join('')+'</g>').join('')}<path d="M286 94h24l13-13v-8m-37 29h28l17-17V73m-45 41h15l20 20m-35-12h11l12 12"/><rect x="308" y="42" width="33" height="31"/><rect x="308" y="134" width="26" height="24"/>${[47,171].map(y=>'<circle cx="126" cy="'+y+'" r="6"/><circle cx="364" cy="'+y+'" r="6"/>'+Array.from({length:9},(_,i)=>'<circle cx="'+(167+14*i)+'" cy="'+y+'" r="3"/>').join('')).join('')}</g>`
  }
];

function diagram(p){
 return `<figure class="sketch">
   <div class="diagram"><svg aria-hidden="true" viewBox="0 0 490 220" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${p.graphic}</svg></div>
   <figcaption>${p.caption}</figcaption>
 </figure>`;
}
function repositoryLink(p){
 if(!p.repo)return '';
 return `<a class="button repo-link" href="https://github.com/tapansgupta777/${p.repo}"
    target="_blank" rel="noopener noreferrer" aria-label="View on GitHub, ${p.name} (opens in a new tab)">
   <svg class="icon" aria-hidden="true"><use href="#github"/></svg>
   View on GitHub
   <svg class="icon outbound" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 15 15 5M5 5h10v10"/></svg>
 </a>`;
}
$('#gallery').innerHTML=projects.map((p,i)=>`<article class="project" id="${['opamp','bandgap','ecg','imu'][i]}" data-group="${p.group}" style="--color:${p.color};--wash:${p.color}13">
  <div class="writeup">
    <div class="category"><span>0${i+1}</span>${p.category}</div>
    <h3>${p.name}</h3>
    ${p.body.map(t=>'<p>'+t+'</p>').join('')}
    ${p.stats?`<div class="stats">${p.stats.map(([n,s])=>`<div><strong>${n}</strong><span>${s}</span></div>`).join('')}</div>`:''}
    <ul class="tools">${p.tools.split(' · ').map(t=>'<li>'+t+'</li>').join('')}</ul>
    ${repositoryLink(p)}
  </div>
  ${i?diagram(p):amplifier.markup+amplifier.walk}
</article>`).join('');
const phaseMargin=$('#opamp .stats>div');
const phaseLink=document.createElement('button');
phaseLink.type='button';
phaseLink.className='phase-link';
phaseLink.title='Explore Miller compensation';
phaseLink.setAttribute('aria-label','67 degrees of phase margin. Explore Miller compensation');
phaseLink.innerHTML=phaseMargin.innerHTML;
phaseMargin.replaceWith(phaseLink);
amplifier.bind();
$$('[data-show]').forEach(btn=>btn.addEventListener('click',()=>{
  const group=btn.dataset.show;
  $$('[data-show]').forEach(b=>b.setAttribute('aria-pressed',b===btn));
  $$('.project').forEach(p=>p.hidden=group!=='all'&&p.dataset.group!==group);
  window.dispatchEvent(new Event('filterchange'));
}));
const menu=$('#menu'),header=$('#header');
function setMenu(open){
  header.classList.toggle('open',open);
  menu.setAttribute('aria-expanded',open);
  menu.setAttribute('aria-label',open?'Close navigation':'Open navigation');
}
menu.addEventListener('click',()=>setMenu(!header.classList.contains('open')));
document.addEventListener('click',e=>{if(!menu.contains(e.target))setMenu(false)});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&header.classList.contains('open')){setMenu(false);menu.focus()}
});
header.addEventListener('focusout',e=>{if(!header.contains(e.relatedTarget))setMenu(false)});
const sections=$$('main > section'), links=$$('nav a');
let current='';
function locate(){
  header.classList.toggle('stuck',scrollY>8);
  let target=sections.filter(el=>el.getBoundingClientRect().top<innerHeight*.42).at(-1)?.id||'home';
  if(scrollY+innerHeight>=document.documentElement.scrollHeight-3)target='contact';
  if(target===current)return;
  current=target;
  links.forEach(a=>{if(a.hash==='#'+target)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
}
let scrollFrame=0;
addEventListener('scroll',()=>{
  if(!scrollFrame)scrollFrame=requestAnimationFrame(()=>{scrollFrame=0;locate()});
},{passive:true});
addEventListener('resize',locate);locate();

const form=$('#message-form'),send=form.querySelector('[type=submit]'),draft=$('#open-draft'),notice=$('#message-status');
const fields=$$('#message-form input,#message-form textarea');
function feedback(text,state=''){
  notice.dataset.state=state;
  notice.textContent=text;
  if(text&&send.getBoundingClientRect().bottom<=innerHeight&&notice.getBoundingClientRect().bottom>innerHeight){
    notice.scrollIntoView({block:'nearest'});
  }
}
// Start the contact service while the visitor writes. This one GET carries
// no form data, and neither sending path waits for it to finish.
function warmUp(e){
  if(!fields.includes(e.target))return;
  form.removeEventListener('focusin',warmUp);
  fetch(new URL('../',form.action),{
    credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'
  }).catch(()=>{});
}
form.addEventListener('focusin',warmUp);

// A separate, user-initiated draft never POSTs or clears the form.
draft.addEventListener('click',()=>{
  const name=form.elements.name.value.trim().replace(/[\r\n]+/g,' ');
  const email=form.elements.email.value.trim();
  const message=form.elements.message.value.trim();
  const signature=[name,email].filter(Boolean).join('\n');
  const body=[message,signature].filter(Boolean).join('\n\n').replace(/\r?\n/g,'\r\n');
  const subject=name?'Portfolio message from '+name:'Portfolio enquiry';
  const link=document.createElement('a');
  link.href='mailto:admin@tapangupta.in?cc=tapansgupta777@gmail.com'
    +'&subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
  link.hidden=true;
  form.append(link);
  link.click();
  link.remove();
  if(send.disabled){
    feedback('Your form submission is still in progress. Check here before sending the draft too.');
  }else{
    feedback('Review and send in your email app. If it didn’t open, use Message me.');
  }
});
draft.disabled=false;
form.addEventListener('input',e=>{
  e.target.setCustomValidity('');
  if(!send.disabled)feedback('');
});
form.addEventListener('submit',async e=>{
  e.preventDefault();
  if(send.disabled)return;
  const data={};
  for(const field of fields){
    const value=field.value.trim();
    if(!value){
      field.setCustomValidity('Please fill in this field.');
      field.reportValidity();
      return;
    }
    data[field.name]=value;
  }
  send.disabled=true;
  send.querySelector('span').textContent='Sending…';
  feedback('');
  const controller=new AbortController();
  const slow=setTimeout(()=>feedback('Still sending. Please wait before sending a second copy.'),6000);
  const timeout=setTimeout(()=>controller.abort(),75000);
  try{
    const response=await fetch(form.action,{
      method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},
      body:JSON.stringify(data),signal:controller.signal,credentials:'omit'
    });
    if(response.status===429){
      feedback('Please wait five minutes or open an email draft instead.','error');
    }else if(response.status===422){
      feedback('Please check your email address and try again.','error');
    }else if(response.ok&&(await response.json()).success===true){
      if(fields.every(field=>field.value.trim()===data[field.name]))form.reset();
      feedback('Thanks for getting in touch! Your message was received.','success');
    }else{
      feedback('Something went wrong. Your text is still here if you’d like to open an email draft.','error');
    }
  }catch{
    feedback('Delivery is unconfirmed. Your text is still here. Sending again may create a duplicate.','error');
  }finally{
    clearTimeout(slow);
    clearTimeout(timeout);
    send.disabled=false;
    send.querySelector('span').textContent='Message me';
  }
});
send.disabled=false;
})();
