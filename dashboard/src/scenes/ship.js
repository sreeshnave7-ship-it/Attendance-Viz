import * as THREE from 'three';

export function createShip(renderer) {
  const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(36,1,.1,100); camera.position.z=8; camera.updateMatrixWorld();
  const ambient=new THREE.HemisphereLight(0x9fbaff,0x200c1b,1.6); scene.add(ambient);
  const rim=new THREE.DirectionalLight(0xff8b45,3); rim.position.set(-4,3,-5); scene.add(rim);
  // A small procedural environment gives the hull a warm nebula reflected in its metal.
  const envScene=new THREE.Scene(); envScene.background=new THREE.Color(0x080914);
  for(const [color,pos,size] of [[0xff6d2b,[-4,2,-5],3],[0x6c7fff,[3,1,-4],2.8],[0x8f39ba,[0,-2,4],3]]) {
    const light=new THREE.Mesh(new THREE.SphereGeometry(size,12,8),new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide}));light.position.set(...pos);envScene.add(light);
  }
  const pmrem=new THREE.PMREMGenerator(renderer); let env;
  try{env=pmrem.fromScene(envScene,.35);scene.environment=env.texture;}catch{} finally{pmrem.dispose();envScene.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});}
  const mapSize=128, grain=new Uint8Array(mapSize*mapSize*4);
  for(let y=0;y<mapSize;y++) for(let x=0;x<mapSize;x++){const i=(y*mapSize+x)*4; const seams=(x%32<1 || y%42<1)?-35:0; const n=Math.sin(x*127.1+y*311.7)*43758.5453;const v=Math.max(0,Math.min(255,155+seams+(n-Math.floor(n)-.5)*24));grain[i]=grain[i+1]=grain[i+2]=v;grain[i+3]=255;}
  const grainMap=new THREE.DataTexture(grain,mapSize,mapSize);grainMap.wrapS=grainMap.wrapT=THREE.RepeatWrapping;grainMap.generateMipmaps=true; grainMap.minFilter=THREE.LinearMipmapLinearFilter; grainMap.magFilter=THREE.LinearFilter; grainMap.needsUpdate=true;
  const hull=new THREE.MeshStandardMaterial({color:0xe2e4ec,metalness:.34,roughness:.82,roughnessMap:grainMap,bumpMap:grainMap,bumpScale:.025});
  const dark=new THREE.MeshStandardMaterial({color:0x252d3b,metalness:.75,roughness:.48});
  const ship=new THREE.Group();scene.add(ship);
  // Cross sections run from the nose (-Z) to the exhaust deck (+Z).
  const ceramic=new THREE.MeshStandardMaterial({color:0xc0c6d1,roughness:.46,metalness:.42});
  const canopy=new THREE.MeshStandardMaterial({color:0x091928,metalness:.72,roughness:.16});
  const stripe=new THREE.MeshStandardMaterial({color:0xba552c});
  const ice=new THREE.MeshBasicMaterial({color:0xbef6ff});
  function part(geometry,material,x=0,y=0,z=0){
    const mesh=new THREE.Mesh(geometry,material);
    mesh.position.set(x,y,z);
    ship.add(mesh);
    return mesh;
  }
  function slab(mat,x,y,z,w,h,d){
    return part(new THREE.BoxGeometry(w,h,d),mat,x,y,z);
  }
  function shell(sections,material,x=0,y=0){
    const verts=[], indices=[];
    sections.forEach(([z,w,h],i)=>{
      const row=i*6;
      for(const [u,v] of [[-1,0],[-.64,1],[.64,1],[1,0],[.78,-.42],[-.78,-.42]])
        verts.push(w*u,h*v,z);
      if(i)for(let j=0;j<6;j++){
        const a=row+j,b=row+(j+1)%6;
        indices.push(a-6,a,b,b,b-6,a-6);
      }
    });
    const tail=verts.length/3-6;
    for(let i=1;i<5;i++)indices.push(0,i,i+1,tail,tail+i+1,tail+i);
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
    geo.setIndex(indices);
    const panels=geo.toNonIndexed();
    panels.computeVertexNormals();
    geo.dispose();
    return part(panels,material,x,y);
  }
  shell([[-1.93,.28,.06],[-.82,.78,.20],[.64,1.25,.22],[1.14,1.12,.16]],dark);
  shell([[-1.94,.28,.04],[-.88,.76,.185],[.6,1.245,.205],[1.08,1.1,.14]],hull,0,.048);
  shell([[-1.41,.24,.04],[-.62,.48,.27],[.26,.48,.29],[.96,.38,.1]],ceramic,0,.17);
  shell([[-1.38,.22,.025],[-.65,.455,.25],[-.29,.44,.26]],canopy,0,.209);
  slab(hull,0,.362,-.86,.043,.04,1.12).rotation.x=-.265;
  slab(dark,0,.463,.074,.49,.032,.52);
  for(let i=0;i<6;i++)slab(ceramic,0,.49,-.12+i*.074,.42,.024,.032);
  const engines=[];
  for(const side of [-1,1]){
    const x=.776*side;
    shell([[-.69,.06,.012],[.15,.297,.139],[1.06,.318,.16],[1.26,.292,.113]],ceramic,x,.142);
    slab(dark,x,.276,.66,.408,.065,.65);
    for(let i=0;i<5;i++)slab(hull,x,.316,.415+i*.114,.385,.025,.067);
    slab(stripe,x,.315,.99,.39,.018,.052);
    slab(dark,x,.113,1.261,.62,.223,.105);
    slab(ice,x,.119,1.319,.522,.058,.015);
    for(let i=-2;i<=2;i++)slab(dark,x+i*.096,.119,1.331,.013,.072,.02);
    const fin=slab(hull,side*1.11,.202,.761,.053,.27,.63);
    fin.rotation.z=-side*.32;
    fin.rotation.x=-.26;
    slab(ice,side*1.199,.378,1.023,.044,.027,.115);
    slab(dark,side*.303,.323,.683,.047,.046,.646).rotation.x=.26;
  }
  slab(dark,0,.17,1.11,.68,.19,.105);
  slab(ceramic,0,.192,1.179,.41,.115,.061);
  slab(dark,0,.482,.37,.071,.212,.15);
  const beaconMat=new THREE.MeshBasicMaterial({color:0x3dff9a});const beaconMesh=new THREE.Mesh(new THREE.SphereGeometry(.048,12,8),beaconMat);beaconMesh.position.set(0,.60,.37);ship.add(beaconMesh);
  const light=new THREE.PointLight(0x3dff9a,2,3);light.position.copy(beaconMesh.position);ship.add(light);
  const haloMat=new THREE.SpriteMaterial({color:0x3dff9a,transparent:true,opacity:.65,blending:THREE.AdditiveBlending,depthWrite:false});
  const size=64, arr=new Uint8Array(size*size*4);for(let y=0;y<size;y++)for(let x=0;x<size;x++){const d=Math.hypot((x-size/2)/(size/2),(y-size/2)/(size/2));const i=(y*size+x)*4;arr[i]=arr[i+1]=arr[i+2]=255;arr[i+3]=Math.round(255*Math.exp(-d*d*7));}const tex=new THREE.DataTexture(arr,size,size);tex.needsUpdate=true;haloMat.map=tex;
  const halo=new THREE.Sprite(haloMat);halo.scale.set(.65,.65,1);halo.position.copy(beaconMesh.position);ship.add(halo);
  const streak=new THREE.Sprite(haloMat.clone());streak.scale.set(1.15,.09,1);streak.position.copy(beaconMesh.position);ship.add(streak);
  for(const x of [-.776,.776]){
    for(const [offset,colour] of [[0,0x75dfff],[.19,0x388dff]]){
      const plume=new THREE.Sprite(new THREE.SpriteMaterial({
        map:tex,color:colour,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false
      }));
      plume.position.set(x,.12,1.36+offset);
      ship.add(plume);
      engines.push(plume);
    }
  }

  const screen=new THREE.Vector3(), white=hull.color.clone(), red=new THREE.Color(0xe98b7a);
  let width,height;
  return {
    scene,camera,
    screenPosition(){return screen.copy(ship.position).project(camera);},
    resize(w,h){
      width=w;height=h;
      camera.aspect=w/h;
      camera.updateProjectionMatrix();
    },
    update({time,risk,intensity,color,pointer,still,push,bank,steer,approach,turn,cx,cy}){
      const bob=still?0:Math.sin(time*.97);
      const sway=still?0:Math.sin(time*.68);
      const span=Math.min(width,height);
      const thrust=.42+.45*risk+.49*push+.32*Math.abs(turn);
      const entry=width>1000 ? approach : 0;
      const x=cx-span*(.193-.064*risk-.058*steer-.118*push+.045*bank-.059*pointer.x+.009*sway+.17*entry);
      const y=cy+span*(.23-.052*risk-.047*steer-.076*push-.05*bank-.062*pointer.y+.012*bob+.082*entry);
      const unit=2*camera.position.z*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))/height;
      ship.position.set((x-width/2)*unit,(height/2-y)*unit,0);
      ship.rotation.set(.51+.1*push+pointer.y*.24,-.69+.19*steer-.41*bank+pointer.x*.25,
        .11+.045*sway+.38*bank+.24*turn-.16*steer,'ZXY');
      ship.scale.setScalar(unit*span*.063*(1-.25*push-.1*steer));
      ship.scale.z*=1+.15*THREE.MathUtils.smoothstep(risk,.885,1);
      hull.color.copy(white).lerp(red,THREE.MathUtils.smoothstep(risk,.85,1));
      const flicker=still?1:.92+.08*Math.sin(time*16);
      engines.forEach((e,i)=>{
        const plume=i%2===1;
        e.scale.set(plume?1.9*thrust:1.08,plume?.58:.32,1);
        e.material.rotation=plume?.56:.28;
        e.material.opacity=(plume?.86:1.4)*thrust*flicker;
      });
      beaconMat.color.set(color).multiplyScalar(intensity);
      haloMat.color.set(color);
      streak.material.color.set(color);
      light.color.set(color);
      light.intensity=intensity*.72;
      haloMat.opacity=intensity*.94;
      streak.material.opacity=intensity*.8;
    },
    dispose(){
      const materials=new Set();
      scene.traverse(o=>{if(o.isMesh)o.geometry.dispose();if(o.material)materials.add(o.material);});
      materials.forEach(m=>m.dispose());
      tex.dispose();grainMap.dispose();env?.dispose();
    }
  };
}
