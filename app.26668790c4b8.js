(() => {
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
function bindAmplifier(){
   const lab=document.querySelector('.lab');
   lab.querySelector('.lab-head span').textContent='Interactive schematic';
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
     lab.style.setProperty('--net',tabs[i].style.getPropertyValue('--net'));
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
const phaseMargin=$('#opamp .stats>div');
const phaseLink=document.createElement('button');
phaseLink.type='button';
phaseLink.className='phase-link';
phaseLink.title='Explore Miller compensation';
phaseLink.setAttribute('aria-label','67 degrees of phase margin. Explore Miller compensation');
phaseLink.innerHTML=phaseMargin.innerHTML;
phaseMargin.replaceWith(phaseLink);
bindAmplifier();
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
