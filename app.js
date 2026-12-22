const reduced=matchMedia('(prefers-reduced-motion: reduce)');
document.querySelectorAll('.js-only').forEach(el=>el.hidden=false);
const search=document.querySelector('#report-search'),status=document.querySelector('#search-status'),items=[...document.querySelectorAll('.searchable')];
const index=items.map(el=>({el,text:el.textContent.toLowerCase()}));
function filter(){const term=search.value.toLowerCase().trim();let count=0;for(const entry of index){const match=!term||entry.text.includes(term);entry.el.hidden=!match;if(match)count++}document.body.classList.toggle('filtered',Boolean(term));document.querySelector('#no-results').hidden=Boolean(count);status.textContent=term?`${count} matching topics`:'Search the themes, emphases and tensions.';document.querySelectorAll('.assembly-group').forEach(group=>{group.hidden=![...group.querySelectorAll('.searchable')].some(el=>!el.hidden)})}
search.addEventListener('input',filter);document.querySelector('#clear-search').addEventListener('click',()=>{search.value='';filter();search.focus()});filter();
document.querySelectorAll('.expand-button').forEach(button=>button.addEventListener('click',()=>{const rows=[...document.querySelector(`#${button.dataset.target}`).querySelectorAll('.report-detail')].filter(el=>!el.hidden);const open=rows.some(el=>!el.open);rows.forEach(el=>el.open=open);button.textContent=open?'Collapse all':'Expand all'}));
const progress=document.querySelector('#reading-progress');let ticking=false;function updateProgress(){const max=document.documentElement.scrollHeight-innerHeight;progress.style.width=(max>0?scrollY/max*100:0)+'%';ticking=false}addEventListener('scroll',()=>{if(!ticking){requestAnimationFrame(updateProgress);ticking=true}},{passive:true});updateProgress();
let printState=[];addEventListener('beforeprint',()=>{printState=[...document.querySelectorAll('details')].map(el=>[el,el.open]);printState.forEach(([el])=>el.open=true)});addEventListener('afterprint',()=>printState.forEach(([el,open])=>el.open=open));document.querySelector('#print-report').addEventListener('click',()=>window.print());
// Progressive enhancement: all content stays visible if animations are unavailable.
try{
 if(document.documentElement.classList.contains('anim')){
  const rise=el=>{el.style.opacity='1';if(el.classList.contains('signature')){el.animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0 0 0)'}],{duration:1400,delay:180,easing:'cubic-bezier(.6,.1,.3,1)',fill:'backwards'});return}el.animate([{opacity:0,transform:'translateY(18px)',filter:'blur(6px)'},{opacity:1,transform:'translateY(0)',filter:'blur(0)'}],{duration:1000,delay:Number(el.dataset.delay||0),easing:'cubic-bezier(.22,.8,.24,1)',fill:'backwards'})};
  const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){rise(e.target);observer.unobserve(e.target)}}),{rootMargin:'0px 0px -8% 0px'});
  document.querySelectorAll('.work-card').forEach((el,i)=>el.dataset.delay=String(Math.min(i*110,440)));
  document.querySelectorAll('.reveal').forEach(el=>observer.observe(el));
  document.querySelector('.letter-intro').dataset.delay='420';
  document.querySelectorAll('.line-mask>span').forEach((el,i)=>{el.style.transform='none';el.animate([{transform:'translateY(105%)'},{transform:'translateY(0)'}],{duration:1100,delay:120+i*110,easing:'cubic-bezier(.2,.75,.15,1)',fill:'backwards'})});
 }
}catch(error){document.documentElement.classList.remove('anim')}
reduced.addEventListener('change',()=>{if(reduced.matches)document.documentElement.classList.remove('anim')});
const rail=document.querySelector('.work-rail'),track=document.querySelector('.work-track'),pause=document.querySelector('#pause-slider');
let paused=false,sliding=false,railVisible=false;
if('IntersectionObserver'in window)new IntersectionObserver(entries=>{railVisible=entries[0].isIntersecting},{rootMargin:'100px'}).observe(rail);else railVisible=true;
pause.addEventListener('click',()=>{paused=!paused;pause.textContent=paused?'Play cards':'Pause cards';pause.setAttribute('aria-pressed',String(paused));rail.style.overflowX=paused?'auto':''});
setInterval(async()=>{if(reduced.matches||paused||sliding||document.hidden||!railVisible||rail.contains(document.activeElement))return;sliding=true;const first=track.firstElementChild,step=first.getBoundingClientRect().width+parseFloat(getComputedStyle(track).gap);try{const animation=track.animate([{transform:'translateX(0)'},{transform:`translateX(-${step}px)`}],{duration:900,easing:'cubic-bezier(.65,0,.35,1)'});await animation.finished;track.append(first)}catch(e){}finally{sliding=false}},2400);
