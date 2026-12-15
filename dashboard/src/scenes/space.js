import * as THREE from 'three';
import fragmentShader from '../shaders/hero.frag?raw';
import { sceneParams, beacon, signalColors } from './mapping.js';
import { createShip } from './ship.js';

const words = {
  safe: 'SIGNAL GREEN / ALL CLEAR', borderline: 'SIGNAL AMBER / DRIFTING',
  cooked: 'SIGNAL RED / CRITICAL', doomed: 'SIGNAL LOST / PAST THE HORIZON',
  empty: 'AWAITING FLIGHT DATA',
};
const previews = {
  safe: {state:'safe', skips:24}, borderline: {state:'borderline', skips:1},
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
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  } catch {
    container.classList.add('fallback');
    return { setState() {}, launch() {}, dispose() {} };
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio,low ? 1 : 1.5));
  renderer.domElement.className='flight-canvas';
  container.replaceChildren(renderer.domElement);
  const ship = createShip(renderer);
  const overlay = document.createElement('div');
  overlay.className = 'signal-overlay';
  overlay.innerHTML = '<div class="signal-spill"></div><div class="signal-frame"></div><div class="signal-word"></div>';
  document.querySelector('.shell').appendChild(overlay);
  const label=document.createElement('div');
  label.className='rim-label';
  label.textContent='EVENT HORIZON';
  container.append(label);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1,1,1,-1,0,10);
  camera.position.z=1;
  const uniforms = {
    time:{value:0}, resolution:{value:new THREE.Vector2()}, centre:{value:new THREE.Vector2()},
    radius:{value:.1}, turbulence:{value:.2}, spin:{value:0}, grade:{value:new THREE.Vector3()},
    parallax:{value:new THREE.Vector2()}, push:{value:0}, noiseMap:{value:noiseTexture()}
  };
  const material = new THREE.ShaderMaterial({
    uniforms, defines:{STEPS:low ? 24 : 56}, depthWrite:false, depthTest:false,
    vertexShader:'void main(){gl_Position=vec4(position,1.0);}', fragmentShader
  });
  const geometry = new THREE.PlaneGeometry(2,2);
  scene.add(new THREE.Mesh(geometry,material));
  let width,height;
  function resize(){
    width=Math.max(1,container.clientWidth);
    height=Math.max(1,container.clientHeight);
    renderer.setSize(width,height,false);
    renderer.getDrawingBufferSize(uniforms.resolution.value);
    ship.resize(width,height);
  }
  resize();
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const aim=new THREE.Vector2(), pointer=new THREE.Vector2(), grade=new THREE.Vector3();
  function move(e){
    aim.set(e.clientX/innerWidth-.5,.5-e.clientY/innerHeight);
  }
  window.addEventListener('pointermove',move,{passive:true});

  let state, target, distance, speed, scale, simulation=0, steer=0;
  let preflight=false, departing=false;
  let signalTime=0, launchStart=-Infinity, raf=0, last=performance.now();
  function setState(model, n=0, setup=false){
    preflight=setup;
    const metrics=Object.hasOwn(previews,demo) ? previews[demo] : model;
    state=metrics.state==='danger'?'cooked':metrics.state;
    target=sceneParams(metrics);
    grade.fromArray(target.gradeColor);
    simulation=Math.tanh(n/24);
    if(distance===undefined){
      distance=target.shipDistance;
      speed=target.diskSpeed;
      scale=target.timeScale;
      uniforms.turbulence.value=target.turbulence;
      uniforms.grade.value.copy(grade);
    }
    document.documentElement.style.setProperty('--status',signalColors[state]);
    overlay.lastElementChild.textContent=words[state];
    visibility();
  }
  function frame(now){
    raf=0;
    if(document.hidden)return;
    const still=motion.matches;
    const dt=Math.min((now-last)/1000,.25);
    last=now;
    const ease=still ? 1 : 1-Math.exp(-dt*2.45);
    distance+=(target.shipDistance-distance)*ease;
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
    const portrait=width/height<.93;
    const risk=(12-distance)/10.8;
    const approach=preflight ? 1 : departing ? 1-THREE.MathUtils.smoothstep(t,0,.65) : 0;
    const zoom=1+.24*push+.12*steer;
    const apparent=Math.min(.225,.35/(11.8-10.24*risk));
    const radius=THREE.MathUtils.lerp(apparent,Math.max(.094,apparent),approach)
      *zoom*Math.min(1,width/height*1.40);
    const cx=width*(portrait ? .5 : .509)+height*(pointer.x*.028+bank*.043+.016*steer);
    const cy=height*((portrait ? .526 : .428)-pointer.y*.022-.037*push-.018*steer);
    const res=uniforms.resolution.value;
    uniforms.centre.value.set(cx/width*res.x,(1-cy/height)*res.y);
    uniforms.radius.value=radius;
    uniforms.parallax.value.set(.04*pointer.x+.068*bank+.023*steer,.035*pointer.y-.045*push);
    uniforms.push.value=push;
    label.style.transform='translate3d('+Math.min(width-112,cx+radius*height*.58+30)+'px,'+
      (cy+radius*height*.815+22)+'px,0)';
    ship.update({time:signalTime,risk,intensity,color:signalColors[state],pointer,still,push,bank,steer,approach,turn:still?0:simulation-steer,cx,cy});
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
  sizeObserver.observe(container);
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
