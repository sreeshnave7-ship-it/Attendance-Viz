precision highp float;
uniform vec2 resolution, centre, parallax;
uniform float time, radius, turbulence, spin, push, stacked;
uniform vec3 grade;
uniform sampler2D noiseMap;

// Compact the projected disk just outside its last lensed turn.
const float diskEnd=2.65;
// The disk normal in view space is (0, cos i, sin i).
const vec2 tilt=vec2(.990268,.139173); // 82 degrees
float bell(float x){return exp(-x*x);}
float noise(vec2 p){
  vec2 f=fract(p);
  return texture2D(noiseMap,(floor(p)+f*f*(3.-2.*f)+.5)/256.).r;
}
float fbm(vec2 p){
  float sum=0., weight=.52;
  for(int i=0;i<5;i++){
    sum+=weight*noise(p);
    p=mat2(1.64,-1.21,1.21,1.64)*p+13.7;
    weight*=.49;
  }
  return sum;
}
vec3 stars(vec2 p,float cellSize,float depth){
  vec2 grid=(p+parallax*depth)*resolution.y/cellSize;
  vec4 seed=texture2D(noiseMap,(floor(grid)+.5)/256.);
  vec2 delta=(fract(grid)-.5-(seed.xy-.5)*.70)*cellSize;
  float size=.55+1.08*seed.z*seed.z;
  float d=dot(delta,delta)/(size*size);
  float glow=exp(-d)+.055*exp(-.11*d);
  float shine=.92+.08*cos(time*(.8+seed.x)+seed.y*43.);
  return mix(vec3(.52,.72,1.),vec3(1.,.82,.65),seed.y)*glow*shine*
         smoothstep(.71,1.,seed.w)*(.35+seed.z);
}
vec3 sky(vec2 p){
  float drift=time*.018;
  vec2 q=p+parallax*.15;
  vec2 warp=vec2(fbm(q*5.+drift),fbm(q*5.-drift+17.4))-.5;
  q+=.115*warp;
  float r=length(q), n=fbm(q*6.+warp*1.7);
  float fil=fbm(q*18.+n*3.+warp*3.-drift);
  float detail=bell((fil-.52)*12.);
  float halo=bell((r-.305)/.142);
  float dust=smoothstep(.22,.71,n*.74+fil*.26);
  vec3 warm=vec3(.85,.135,.038)*bell((r-.393)/.12);
  vec3 cold=vec3(.13,.35,.88)*bell((r-.245)/.096);
  // Broken dust lanes screen distant light outside the bright disk.
  float density=smoothstep(.19,.72,fil+.19*warp.y);
  vec3 col=(warm+cold+grade*.09*halo)*(.08+.94*dust)*(.11+density*.47+detail*.24);
  float a=atan(q.y,q.x);
  col+=vec3(.24,.14,.43)*halo*(.11*bell(6.*sin(a*2.+r*14.+fil*2.-drift))
    +.08*bell(8.*sin(a*3.-r*19.+n*2.+drift)));
  return col+stars(p,16.,.32)*.48+stars(p,31.,.66)*.84+stars(p,56.,1.3)*1.6;
}

// The disk is sampled in its own plane. Two overlapping rotations limit
// shear over long sessions and keep gas continuous across the azimuth seam.
float streams(vec2 dir,float r,float phase,float footprint){
  float angle=phase*12./(r*sqrt(r));
  vec2 v=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*dir;
  // Correlated eddies stretch into the direction of flow. Attenuate only
  // frequencies finer than the projected pixel, especially on the back arc.
  float warp=noise(2.8*v+vec2(r*2.,r+spin*.065));
  float lane=r+.125*(warp-.5);
  float clumps=noise(v*4.+lane*2.);
  vec2 flow=vec2(lane*9.,warp*2.)+v*2.4;
  float coarse=noise(flow);
  float fine=noise(2.3*flow+warp);
  float gas=.9 + (clumps-.5)*.81*bell(footprint*3.)
     + (coarse-.5)*.92*bell(footprint*10.)
     + (fine-.5)*.61*bell(footprint*23.);
  return max(.16,gas);
}
vec3 emission(vec2 dir,float r,float footprint){
  float cycle=spin*.135;
  float a=fract(cycle), b=fract(cycle+.5);
  float gas=mix(streams(dir,r,a-.5,footprint),streams(dir,r,b-.5,footprint),
                smoothstep(.0,.5,abs(a-.5)));
  // Relativistic beaming favours the approaching limb. The inner edge
  // cools at the last stable orbit and the outer gas fades into copper.
  float beta=.46*inversesqrt(r);
  float doppler=sqrt(1.-beta*beta)/(1.+beta*dir.x*tilt.x);
  float heat=exp(-.92*(r-1.3));
  float edge=smoothstep(1.16,1.46,r)*(1.-smoothstep(3.6,6.8,r));
  float temp=clamp(heat*doppler,0.,1.);
  vec3 fuel=mix(vec3(1.,.155,.028),vec3(1.,.59,.245),smoothstep(.0,.48,temp));
  fuel=mix(fuel,vec3(.8,.91,1.),smoothstep(.43,1.,temp));
  fuel=mix(fuel,grade,.105*turbulence*(1.-temp));
  return fuel*edge*heat*doppler*doppler*gas*3.15;
}

// In the plane of each ray integrate u = impact parameter / radius.
// The orbit equation is u'' = -u + 1.5 Rs/b u². Critical impact = 1.
// Interpolate u at the exact angular crossings, never sample a step endpoint.
vec2 traceDisk(vec2 dir,float impact){
  vec2 hits=vec2(7.);
  if(impact>diskEnd || (impact<=1. && (dir.y>=0. || impact<.13)))return hits;
  float first=atan(tilt.y,-tilt.x*dir.y);
  float k=.577350269/impact;
  const float stepAngle=6.30/float(STEPS);
  float u=0., du=1., theta=0., crossing=first;

  for(int i=0;i<STEPS;i++){
    float acc=u*(k*u-1.);
    float next=u+stepAngle*(du+.5*stepAngle*acc);
    du+=.5*stepAngle*(acc+next*(k*next-1.));
    if(theta+stepAngle>=crossing){
      float f=(crossing-theta)/stepAngle;
      float inv=mix(u,next,f)-.5*acc*stepAngle*stepAngle*f*(1.-f);
      float r=impact/max(inv,.001);
      if(crossing<3.14159)hits.x=r;
      else hits.y=r;
      if(impact<=1.)break;
      crossing+=3.14159265;
    }
    u=next;
    theta+=stepAngle;
    if(u<=0.||u>2.7)break;
  }
  return hits;
}

void main(){
  vec2 p=(gl_FragCoord.xy-centre)/resolution.y;
  float r=length(p), b=max(.001,r/radius);
  float px=1./resolution.y;
  float angle=.087+.016*push;
  vec2 d=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*p;
  vec2 lens=p*(1.+(.65+.34*turbulence)/(.48+b*b));
  float rim=(r-radius)/px;
  vec3 col=vec3(0.);
  if(b>1.){
    col=sky(lens/(1.+.13*push))*smoothstep(1.,2.24,b);
  }
  // Foreground gas can occult the lower shadow. Rays inside the critical
  // curve can see only the near side before they fall into the hole.
  vec2 direction=d/max(r,px*.1);
  vec2 hits=traceDisk(direction,b);
  // Estimate the footprint after tracing, outside divergent branches. This
  // removes the moiré that otherwise shimmers along the foreshortened arcs.
  vec2 footprint=fwidth(hits);
  vec2 planeDir=normalize(vec2(direction.x*tilt.y,-direction.y)+vec2(1.e-6));
  // Apply the same falloff to both arcs and the plane glow, leaving the
  // background nebula and the photon ring untouched.
  float spiral=1.-smoothstep(1.65,diskEnd,b);
  if(hits.x>1.16 && hits.x<6.8)col+=spiral*emission(planeDir,hits.x,footprint.x);
  if(hits.y>1.16 && hits.y<6.8)col+=spiral*.53*emission(-planeDir,hits.y,footprint.y);
  float beam=1.-.43*d.x/max(r,px);
  float width=max(.76,radius*resolution.y*.005);
  vec3 glow=mix(vec3(1.,.48,.17),vec3(1.,.79,.48),smoothstep(.66,1.46,beam));
  col+=glow*beam*(.46*exp(-abs(rim)/(1.7+radius*44.))+
        1.29*bell((rim-.8)/width)+.32*bell((rim-1.75*width)/(width*1.35)));
  // A diffuse halo along the disk plane, tapered before the shadow.
  float plane=bell(d.y/(.19*radius+.041*abs(d.x)));
  col+=vec3(1.,.406,.12)*.31*spiral*plane*beam*smoothstep(.86,1.4,b)*exp(-.44*b);
  col=1.-exp(-col*1.18);
  col=pow(max(col,0.),vec3(.79));
  col+=(texture2D(noiseMap,gl_FragCoord.xy/256.).r-.5)*.009*smoothstep(.0,.1,col.r);
  float x=gl_FragCoord.x/resolution.x;
  float wide=1.-stacked;
  float scrim=mix(.18,1.,smoothstep(.205,.448,x))*mix(1.,.25,smoothstep(.61,.8,x));
  float y=gl_FragCoord.y/resolution.y;
  float vertical=mix(.24,1.,smoothstep(.29,.44,y))*(1.-.83*smoothstep(.61,.73,y));
  scrim*=1.-.74*(1.-smoothstep(.225,.335,y));
  gl_FragColor=vec4(col*mix(vertical,scrim,wide),1.);
}
