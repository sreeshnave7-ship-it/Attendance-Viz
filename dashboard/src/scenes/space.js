import * as THREE from 'three';
import fragmentShader from '../shaders/hero.frag?raw';
import { sceneParams, flightPosition, projection, beacon, signalColors, flightSignal, signalWords } from './mapping.js';
import { createShip } from './ship.js';

const previews = {
  safe: {state:'safe', pct:.98, threshold:.75}, borderline: {state:'borderline', skips:1},
  cooked: {state:'cooked', needed:174, remaining:272},
  doomed: {state:'doomed', needed:174, remaining:12}
};

function noiseTexture() {
  const bytes = new Uint8Array(256*256*4);
  let seed = 7295;
  for (let i=0; i<bytes.length; i++) {
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
    bytes[i] = seed >>> 24;
  }
  const texture = new THREE.DataTexture(bytes,256,256);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function createSpace(container) {
  const query = new URLSearchParams(location.search);
  const low = query.get('q') === 'low';
  document.documentElement.dataset.quality = low ? 'low' : 'high';
  const demo = query.get('demo');
  const overlay = document.createElement('div');
  overlay.className = 'signal-overlay';
  overlay.innerHTML = '<div class="signal-spill"></div><div class="signal-frame"></div><div class="signal-word"></div>';
  document.querySelector('.shell').appendChild(overlay);
  const word=overlay.lastElementChild;
  word.setAttribute('role','status');
  function showSignal(model){
    const signal=flightSignal(model);
    document.documentElement.style.setProperty('--status',signalColors[signal]);
    if(word.textContent!==signalWords[signal])word.textContent=signalWords[signal];
    return signal;
  }
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  } catch {
    container.classList.add('fallback');
    return { setState:showSignal, launch() {}, dispose(){overlay.remove();} };
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio,low ? 1 : 1.5));
  renderer.domElement.className='flight-canvas';
  container.replaceChildren(renderer.domElement);
  const ship = createShip(renderer);
  const label=document.createElement('div');
  label.className='rim-label';
  label.textContent='EVENT HORIZON';
  container.append(label);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1,1,1,-1,0,10);
  camera.position.z=1;
  const uniforms = {
    time:{value:0}, stacked:{value:0}, resolution:{value:new THREE.Vector2()}, centre:{value:new THREE.Vector2()},
    radius:{value:.1}, turbulence:{value:.2}, spin:{value:0}, grade:{value:new THREE.Vector3()},
    parallax:{value:new THREE.Vector2()}, push:{value:0}, noiseMap:{value:noiseTexture()}
  };
  const material = new THREE.ShaderMaterial({
    uniforms, defines:{STEPS:low ? 24 : 56}, depthWrite:false, depthTest:false,
    vertexShader:'void main(){gl_Position=vec4(position,1.0);}', fragmentShader
  });
  const geometry = new THREE.PlaneGeometry(2,2);
  scene.add(new THREE.Mesh(geometry,material));
  const header=document.querySelector('header');
  const ruler=document.getElementById('simulation');
  const metrics=document.getElementById('metrics');
  let width,height,frameY,frameSize,compact;
  function resize(){
    const w=Math.max(1,container.clientWidth), h=Math.max(1,container.clientHeight);
    if(w!==width||h!==height){
      width=w; height=h;
      renderer.setSize(w,h,false);
      renderer.getDrawingBufferSize(uniforms.resolution.value);
      ship.resize(w,h);
    }

    // offsetTop ignores the HUD's animated entrance transforms. Keep the
    // optical axis locked between the header (mobile stats) and the ruler.
    compact=w<=900;
    uniforms.stacked.value=Number(compact);
    const mainY=ruler.parentElement.offsetTop;
    const top=compact ? Math.max(.34*h, mainY+metrics.parentElement.offsetTop+
      metrics.offsetTop+metrics.offsetHeight) : header.offsetHeight;
    const bottom=ruler.hidden ? (compact ? .69 : .78)*h :
      Math.min(h-12,mainY+ruler.offsetTop);
    const available=Math.max(120,bottom-top);
    frameY=top+available*.5;
    frameSize=Math.min(available*(compact ? .96 : .86),w*(compact ? .92 : .37),h*.61);
  }
  resize();
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const aim=new THREE.Vector2(), pointer=new THREE.Vector2(), grade=new THREE.Vector3();
  function move(e){
    aim.set(e.clientX/innerWidth-.5,.5-e.clientY/innerHeight);
  }
  window.addEventListener('pointermove',move,{passive:true});

  let state, target, travel, destination, speed, scale, simulation=0, steer=0;
  let preflight=false, departing=false;
  let signalTime=0, launchStart=-Infinity, raf=0, last=performance.now();
  function setState(model, n=0, setup=false){
    preflight=setup;
    state=showSignal(model);
    const metrics=setup && Object.hasOwn(previews,demo) ? previews[demo] : {...model,state};
    target=sceneParams(metrics);
    grade.fromArray(target.gradeColor);
    const range=Math.min(30,(model.remaining ?? 30)+Math.abs(n));
    simulation=Math.tanh(n/24);
    // Once inside, attending reduces needed and remaining equally. Using
    // their ratio there would pull the ship inward while attending.
    const distance=state==='doomed'
      ? 2-.8*Math.tanh((model.needed-model.remaining)/90)
      : target.shipDistance;
    destination=flightPosition(distance,n,range);
    if(travel===undefined){
      travel=destination;
      speed=target.diskSpeed;
      scale=target.timeScale;
      uniforms.turbulence.value=target.turbulence;
      uniforms.grade.value.copy(grade);
    }
    visibility();
  }
  function frame(now){
    raf=0;
    if(document.hidden)return;
    const still=motion.matches;
    const dt=Math.min((now-last)/1000,.25);
    last=now;
    const ease=still ? 1 : 1-Math.exp(-dt*2.45);
    // Smooth the path itself, so camera zoom and hull never race each other.
    travel+=(destination-travel)*(still ? 1 : 1-Math.exp(-dt*6.4));
    speed+=(target.diskSpeed-speed)*ease;
    scale+=(target.timeScale-scale)*ease;
    uniforms.turbulence.value+=(target.turbulence-uniforms.turbulence.value)*ease;
    uniforms.grade.value.lerp(grade,ease);
    steer+=(simulation-steer)*(still?1:1-Math.exp(-dt*5));
    if(still)pointer.set(0,0);
    else {
      pointer.lerp(aim,1-Math.exp(-dt*4));
      uniforms.time.value+=dt*scale;
      uniforms.spin.value+=dt*speed*scale;
      signalTime+=dt;
    }
    const t=still ? 1 : THREE.MathUtils.clamp((now-launchStart)/1650,0,1);
    const push=Math.sin(Math.PI*t)**2;
    const bank=Math.sin(2*Math.PI*t)*push;
    const intensity=beacon(signalTime,state,still);
    const approach=preflight ? 1 : departing ? 1-THREE.MathUtils.smoothstep(t,0,.65) : 0;
    const view=projection(travel);
    const span=frameSize*(1+.074*push);
    const radius=span*THREE.MathUtils.lerp(view.radius,Math.max(.175,view.radius),approach);
    const cx=width*.5;
    const cy=THREE.MathUtils.lerp(frameY,height*.5,approach);
    const res=uniforms.resolution.value;
    uniforms.centre.value.set(.5*res.x,(1-cy/height)*res.y);
    uniforms.radius.value=radius/height;
    uniforms.parallax.value.set(.04*pointer.x+.068*bank+.023*steer,.035*pointer.y-.045*push);
    uniforms.push.value=push;
    label.style.transform='translate3d('+(cx+radius*.58+30)+'px,'+(cy+radius*.815+22)+'px,0)';

    // Bank around the optical axis. Pointer and idle motion only affect
    // the angle, preserving the clearance indicated by the signal.
    const angle=.625+.075*travel+.13*bank+.035*pointer.y+.025*pointer.x+
      (still?0:Math.sin(signalTime*.57)*.014);
    const separation=span*THREE.MathUtils.lerp(view.separation,compact ? .47 : .65,approach);
    ship.update({
      time:signalTime,risk:travel,intensity,color:signalColors[state],pointer,
      still,push,bank,steer,turn:still?0:simulation-steer,
      x:cx-separation*Math.cos(angle), y:cy+separation*Math.sin(angle),
      size:span*view.shipScale*(1-.12*push)
    });
    const screen=ship.screenPosition();
    overlay.style.setProperty('--signal-strength',intensity);
    overlay.style.setProperty('--spill-x',(screen.x*.5+.5)*width+'px');
    overlay.style.setProperty('--spill-y',(-screen.y*.5+.5)*height+'px');
    renderer.autoClear=true;
    renderer.render(scene,camera);
    renderer.autoClear=false;
    renderer.clearDepth();
    renderer.render(ship.scene,ship.camera);
    if(!still)raf=requestAnimationFrame(frame);
  }
  function visibility(){
    if(!document.hidden&&!raf&&target){
      last=performance.now();
      raf=requestAnimationFrame(frame);
    }
  }
  const sizeObserver=new ResizeObserver(()=>{resize();visibility();});
  for(const el of [container,header,ruler,metrics,ruler.parentElement])sizeObserver.observe(el);
  document.addEventListener('visibilitychange',visibility);
  motion.addEventListener('change',visibility);
  return {
    setState,
    launch(firstLaunch){departing=firstLaunch;launchStart=motion.matches?-Infinity:performance.now();visibility();},
    dispose(){
      cancelAnimationFrame(raf);
      sizeObserver.disconnect();
      document.removeEventListener('visibilitychange',visibility);
      motion.removeEventListener('change',visibility);
      window.removeEventListener('pointermove',move);
      label.remove();overlay.remove();ship.dispose();renderer.domElement.remove();
      uniforms.noiseMap.value.dispose();geometry.dispose();material.dispose();renderer.dispose();
    }
  };
}
