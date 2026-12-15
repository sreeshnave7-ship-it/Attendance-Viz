import '@fontsource/chakra-petch/500.css';
import '@fontsource-variable/inter';
import '@fontsource-variable/space-grotesk';
import './styles/main.css';
import { defaults, validate, calculate } from './data/model.js';
import { createSpace } from './scenes/space.js';

const key='attendance-flight-v1';
let saved; try { saved=JSON.parse(localStorage.getItem(key)); if (!saved || Object.keys(validate(saved)).length) saved=null; } catch { saved=null; }
let data=saved, simulation=0, editing=!saved;
const fields=[['held','Classes held so far','e.g. 158','Classes that have taken place, including missed classes.'],['attended','Classes attended','e.g. 57','Marked present; enter credited hours separately.'],['cocurricular','Co-curricular hours','0','Hours counted toward attendance.'],['medical','Medical hours','0','Medical hours counted toward attendance.'],['semesterTotal','Estimated semester total','430','Used to estimate classes remaining.'],['threshold','Required attendance (%)','75','Your institution’s minimum percentage.']];
const app=document.querySelector('#app');
app.innerHTML=`<div class="shell"><div class="grid" aria-hidden="true"></div><header><a class="brand" href="#" aria-label="Am I Cooked home"><span class="brand-mark">✦</span><span>AM I COOKED<span class="brand-dot">.</span></span></a><div class="header-right"><span class="header-label">ATTENDANCE FLIGHT SYSTEM <span> / </span> 01</span><button class="text-button" id="edit">EDIT DATA <span>↗</span></button></div></header><main><div id="space" class="space" aria-hidden="true"></div><section class="hero" aria-live="polite"><div class="eyebrow"><span class="status-dot"></span><span id="status">AWAITING FLIGHT DATA</span><span class="eyebrow-line"></span> <span>01 / 01</span></div><div class="ghost-number" aria-hidden="true">01</div><p class="hero-kicker">YOUR ATTENDANCE TRAJECTORY</p><h1 id="hero-title">Find your<br><strong>orbit<span class="accent">.</span></strong></h1><p id="hero-description" class="hero-description">A little perspective on where you stand. Enter your attendance to find your place in the universe.</p><div class="hero-metrics" id="metrics"></div><button class="primary-button hero-start" id="start">ENTER YOUR DATA <span>↗</span></button><div class="hero-foot"><span>✦</span> YOUR DATA STAYS ON THIS DEVICE</div></section><aside class="side"><div class="side-heading"><span>FLIGHT DATA</span><span>↗</span></div><div id="panel"></div></aside><section class="simulation glass" id="simulation" hidden aria-label="Simulate upcoming classes"><div class="sim-top"><div><span class="small-label">TRAJECTORY SIMULATOR</span><div id="sim-label" class="sim-label">Your current trajectory</div></div><button class="reset" id="reset">RESET ↺</button></div><div class="sim-control"><button type="button" class="ruler-button" id="sim-minus" aria-label="Attend one more class">−</button><input id="slider" type="range" min="-30" max="30" value="0" aria-label="Simulate attending or skipping classes"><button type="button" class="ruler-button" id="sim-plus" aria-label="Skip one more class">+</button></div><div class="sim-bottom"><span>← ATTEND NEXT CLASSES</span><span>NOW</span><span>SKIP NEXT CLASSES →</span></div><div class="precise"><label for="sim-number">PRECISE SIMULATION</label><select id="sim-direction" aria-label="Simulation action"><option value="attend">Attend</option><option value="skip">Skip</option></select><input id="sim-number" type="number" min="0" value="0" aria-label="Number of simulated classes"><span>classes</span></div></section></main><footer><span>AN ATTENDANCE EXPERIENCE</span><span>DESIGNED FOR THE SPACE BETWEEN CLASSES <span class="footer-star">✦</span></span></footer></div>`;
const $=id=>document.getElementById(id), space=createSpace($('space'));
const dialog=document.createElement('dialog');
dialog.className='panel-card glass input-modal';
dialog.setAttribute('aria-labelledby','trajectory-title');
document.body.append(dialog);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function closeForm(){
  dialog.close();
  dialog.replaceChildren();
  editing=false;
}
function cancelEdit(){
  if(data && editing)closeForm();
}
dialog.addEventListener('cancel',event=>{
  event.preventDefault();
  cancelEdit();
});
function launch(){
  const firstLaunch=$('simulation').hidden;
  // Keep the old copy visible for the first few frames while the HUD changes.
  if(!reduced.matches){
    const hero=document.querySelector('.hero');
    const bounds=hero.getBoundingClientRect();
    const previous=hero.cloneNode(true);
    previous.removeAttribute('aria-live');
    previous.inert=true;
    previous.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));
    Object.assign(previous.style,{
      position:'fixed',left:bounds.left+'px',top:bounds.top+'px',width:bounds.width+'px'
    });
    document.body.append(previous);
    previous.animate([{opacity:1},{opacity:0,transform:'translateX(-22px)'}],
      {duration:280,fill:'forwards'}).finished.then(()=>previous.remove());
  }
  editing=false;
  simulation=0;
  dialog.inert=true;
  $('panel').replaceChildren();
  render();
  space.launch(firstLaunch);
  const finish=()=>{
    closeForm();
    dialog.inert=false;
    $('slider').focus({preventScroll:true});
  };
  if(reduced.matches){finish();return;}
  const out=dialog.animate([
    {opacity:1,transform:'scale(1)'},
    {opacity:0,transform:'translate3d(0,-28px,0) scale(.86)'}
  ],{duration:410,easing:'cubic-bezier(.45,0,.65,1)',fill:'forwards'});
  out.finished.then(()=>{finish();out.cancel();});
  for(const [selector,offset,delay] of [
    ['.hero','-40px, 12px',330],
    ['.side','52px, 0',430],
    ['.simulation','0, 38px',540]
  ]){
    document.querySelector(selector).animate([
      {opacity:0,transform:'translate('+offset+')'},
      {opacity:1,transform:'none'}
    ],{duration:760,delay,fill:'backwards',easing:'cubic-bezier(.2,.8,.22,1)'});
  }
}
function form(){
 const d=data||defaults;
 dialog.innerHTML=`<div class="panel-index">01 <span>INPUT PARAMETERS</span></div><h2 id="trajectory-title">Set your <strong>trajectory.</strong></h2><p class="panel-intro">Enter your numbers to see where you stand.</p><form id="data-form" novalidate><div class="form-grid">${fields.map(([name,label,placeholder,help])=>`<div class="field ${name==='held'||name==='attended'?'field-wide':''}"><label for="${name}">${label}</label><input id="${name}" name="${name}" type="number" inputmode="${name==='threshold'?'decimal':'numeric'}" min="0" ${name==='threshold'?'step="any" max="99"':'step="1"'} placeholder="${placeholder}" value="${d[name]}" aria-describedby="${name}-help ${name}-error"><small id="${name}-help">${help}</small><span class="error" id="${name}-error"></span></div>`).join('')}</div><div class="counted">COUNTED AS ATTENDED <strong id="counted">—</strong></div><button class="primary-button submit" type="submit">${data?'SAVE CHANGES':'LAUNCH DASHBOARD'} <span>↗</span></button>${data?'<button type="button" class="cancel" id="cancel">CANCEL</button>':''}</form><p class="privacy">✦ &nbsp; YOUR DATA STAYS IN THIS BROWSER</p>`;
 dialog.showModal();
 const f=$('data-form'); function count(){let a=+f.elements.attended.value||0,c=+f.elements.cocurricular.value||0,m=+f.elements.medical.value||0;$('counted').textContent=`${a+c+m} CLASSES`; } f.addEventListener('input',count);count();f.addEventListener('submit',e=>{e.preventDefault(); const next=Object.fromEntries(fields.map(([n])=>[n,f.elements[n].value]));const errors=validate(next);fields.forEach(([n])=>{ $(n+'-error').textContent=errors[n]||'';f.elements[n].setAttribute('aria-invalid',Boolean(errors[n])); });if(Object.keys(errors).length){f.elements[Object.keys(errors)[0]].focus();return;} data=Object.fromEntries(Object.entries(next).map(([k,v])=>[k,Number(v)])); try{localStorage.setItem(key,JSON.stringify(data));}catch{} launch();}); if(data)$('cancel').onclick=cancelEdit; }
function summary(m){ $('panel').innerHTML=`<div class="panel-card summary glass"><div class="panel-index">01 <span>MISSION OVERVIEW</span></div><h2>Your flight<br><strong>data.</strong></h2><p class="panel-intro">The numbers behind your trajectory.</p><div class="summary-rows"><div><span>Classes held</span><strong>${data.held}</strong></div><div><span>Counted attended</span><strong>${+data.attended + +data.cocurricular + +data.medical}</strong></div><div><span>Semester total <small>EST.</small></span><strong>${data.semesterTotal}</strong></div><div><span>Required attendance</span><strong>${data.threshold}%</strong></div></div><button class="outline-button" id="panel-edit">EDIT FLIGHT DATA <span>↗</span></button></div><div class="info-card glass"><span>02 <span>THE EVENT HORIZON</span></span><p>Beyond this point, recovery isn’t possible within your estimated remaining classes.</p><button id="explain" class="inline-link">HOW IS THIS CALCULATED? +</button><p id="explanation" hidden>We compare the consecutive classes needed to reach your threshold with your estimated remaining classes. Your semester total is an estimate, so you can update it anytime.</p></div><p class="privacy">✦ &nbsp; YOUR DATA STAYS IN THIS BROWSER</p>`; $('panel-edit').onclick=()=>{editing=true;render();};$('explain').onclick=()=>{$('explanation').hidden=!$('explanation').hidden;}; }
function render(){const m=data?calculate(data,simulation):null;document.body.dataset.state=m?.state||'empty';space.setState(m||{state:'empty'},simulation,!data);$('edit').hidden=!data;$('start').hidden=Boolean(data);$('simulation').hidden=!data;
 if(!m){$('status').textContent='AWAITING FLIGHT DATA';$('hero-title').innerHTML='Find your<br><strong>orbit<span class="accent">.</span></strong>';$('hero-description').textContent='A little perspective on where you stand. Enter your attendance to find your place in the universe.';$('metrics').innerHTML='';}
 else {const labels={empty:'NO CLASSES RECORDED',safe:'SAFE ORBIT',borderline:'CLOSE TO THE LINE',danger:'RECOVERY POSSIBLE',doomed:'PAST THE HORIZON'};$('status').textContent=(simulation?'SIMULATION / ':'')+labels[m.state]; let title,desc;if(m.state==='empty'){title='Your journey<br><strong>begins here<span class="accent">.</span></strong>';desc='Add attendance once your semester begins.';}else if(m.state==='safe'||m.state==='borderline'){title=`<strong>${Math.min(m.skips,m.remaining)}</strong><br><span class="title-small">classes you can skip<span class="accent">.</span></span>`;desc=m.skips>m.remaining?`You can miss all ${m.remaining} estimated remaining classes and stay above ${data.threshold}%.`:m.skips===0?'Your next missed class would put you below the threshold.':`You can miss ${m.skips} more ${m.skips===1?'class':'classes'} and stay at or above ${data.threshold}%.`;}else {title=`<strong>${m.needed}</strong><br><span class="title-small">classes to attend<span class="accent">.</span></span>`;desc=m.state==='doomed'?`You need ${m.needed} consecutive classes, but only ${m.remaining} are estimated to remain.`:m.needed===m.remaining?`Attend all ${m.remaining} remaining classes to reach ${data.threshold}%.`:`Attend the next ${m.needed} classes to reach ${data.threshold}%.`;} $('hero-title').innerHTML=title;$('hero-description').textContent=desc;$('metrics').innerHTML=`<div><span>ATTENDANCE</span><strong>${m.held?(m.pct*100).toFixed(1)+'%':'—'}</strong></div><div><span>REMAINING <small>EST.</small></span><strong>${m.remaining}</strong></div>`;}
 if(editing)form();else if(!$('panel').childElementCount)summary(m);if(data){let rem=+data.semesterTotal-+data.held;$('slider').min=-Math.min(30,rem);$('slider').max=Math.min(30,rem);$('slider').value=Math.max(+$('slider').min,Math.min(+$('slider').max,simulation));$('sim-number').max=rem;$('sim-number').value=Math.abs(simulation);if(simulation)$('sim-direction').value=simulation>0?'skip':'attend';$('sim-label').textContent=simulation===0?'Your current trajectory':`${simulation<0?'Attend':'Skip'} the next ${Math.abs(simulation)} ${Math.abs(simulation)===1?'class':'classes'}`;}}
$('edit').onclick=()=>{editing=true;render();};$('start').onclick=()=>{editing=true;form();};$('sim-minus').onclick=()=>{simulation=Math.max(-(+data.semesterTotal-+data.held),simulation-1);render();};$('sim-plus').onclick=()=>{simulation=Math.min(+data.semesterTotal-+data.held,simulation+1);render();};$('slider').oninput=e=>{simulation=+e.target.value;render();};$('reset').onclick=()=>{simulation=0;render();};function precise(){const n=Math.min(+data.semesterTotal-+data.held,Math.max(0,Math.floor(+$('sim-number').value||0)));simulation=n*($('sim-direction').value==='attend'?-1:1);render();}$('sim-number').onchange=precise;$('sim-direction').onchange=precise;render();
