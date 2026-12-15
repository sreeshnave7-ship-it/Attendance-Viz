precision highp float;
uniform vec2 resolution, centre, parallax;
uniform float time, radius, turbulence, spin, push;
uniform vec3 grade;
uniform sampler2D noiseMap;

float sq(float x){return x*x;}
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
  float drift=time*.012;
  vec2 q=p+parallax*.15;
  vec2 warp=vec2(fbm(q*5.+drift),fbm(q*5.-drift+17.4))-.5;
  q+=.17*warp;
  float r=length(q), n=fbm(q*6.+warp*1.7);
  float fil=fbm(q*18.+n*3.+warp*3.-drift);
  float detail=bell((fil-.52)*12.);
  float halo=bell((r-.305)/.142);
  float dust=smoothstep(.22,.71,n*.74+fil*.26);
  vec3 warm=vec3(.85,.135,.038)*bell((r-.393)/.12);
  vec3 cold=vec3(.13,.35,.88)*bell((r-.245)/.096);
  vec3 col=(warm+cold+grade*.16*halo)*(.12+1.2*dust)*(.21+fil*.46+detail*.29);
  float a=atan(q.y,q.x);
  col+=vec3(.24,.14,.43)*halo*(.11*bell(6.*sin(a*2.+r*14.+fil*2.-drift))
    +.08*bell(8.*sin(a*3.-r*19.+n*2.+drift)));
  return col+stars(p,16.,.32)*.48+stars(p,31.,.66)*.84+stars(p,56.,1.3)*1.6;
}

// The disk is sampled in its own plane. Two overlapping rotations limit
// shear over long sessions and keep gas continuous across the azimuth seam.
float streams(vec2 dir,float r,float phase,float footprint){
  float angle=phase*10./(r*sqrt(r));
  vec2 v=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*dir;
  float warp=fbm(v*2.8+r*2.2);
  vec2 uv=v*2.3+vec2(r*12.+warp*2.,warp);
  float bands=fbm(uv);
  float threads=sin((r+.04*warp+.035*bands)*98.);
  return .32+1.8*bands*bands+.15*threads*exp(-sq(footprint*40.));
}
vec3 emission(vec3 hit,float footprint){
  float r=length(hit);
  vec2 dir=vec2(hit.x,dot(hit.yz,vec2(-.259,.966)))/r;
  float cycle=spin*.105;
  float a=fract(cycle), b=fract(cycle+.5);
  float gas=mix(streams(dir,r,a-.5,footprint),streams(dir,r,b-.5,footprint),
                smoothstep(.0,.5,abs(a-.5)));
  float beam=1.-.52*dir.x;
  float heat=exp(-.94*(r-1.28));
  float edge=smoothstep(1.16,1.48,r)*(1.-smoothstep(3.8,6.8,r));
  vec3 hot=mix(vec3(1.,.52,.21),vec3(.61,.84,1.),clamp(heat*.91-.32*dir.x,0.,1.));
  vec3 fuel=mix(vec3(1.,.18,.044),hot,smoothstep(.04,.68,heat));
  fuel=mix(fuel,grade,.23*turbulence);
  return fuel*beam*edge*heat*3.8*mix(.95,gas,exp(-footprint*8.));
}

// In the plane of each ray integrate u = impact parameter / radius.
// The orbit equation is u'' = -u + 1.5 Rs/b u². Critical impact = 1.
// Interpolate u at the exact angular crossings, never sample a step endpoint.
vec3 traceDisk(vec2 p,float impact){
  vec2 dir=p/impact;
  float first=atan(.259,-.966*dir.y);
  float k=.577350269/impact;
  const float stepAngle=6.30/float(STEPS);
  float u=0., du=1., theta=0., crossing=first;
  vec3 light=vec3(0.);
  for(int i=0;i<STEPS;i++){
    float acc=u*(k*u-1.);
    float next=u+stepAngle*(du+.5*stepAngle*acc);
    du+=.5*stepAngle*(acc+next*(k*next-1.));
    if(theta+stepAngle>=crossing){
      float f=(crossing-theta)/stepAngle;
      float inv=mix(u,next,f)-.5*acc*stepAngle*stepAngle*f*(1.-f);
      if(inv>impact/6.8){
        float r=impact/inv;
        vec3 hit=vec3(dir*sin(crossing),cos(crossing))*r;
        float footprint=r/(resolution.y*radius*max(.1,impact-1.));
        light+=emission(hit,footprint)*(crossing>3.14159?.74:1.);
      }
      crossing+=3.14159265;
    }
    u=next;
    theta+=stepAngle;
    if(u<=0.||u>2.7)break;
  }
  return light;
}

void main(){
  vec2 p=(gl_FragCoord.xy-centre)/resolution.y;
  float r=length(p), b=max(.001,r/radius);
  float px=1./resolution.y;
  float angle=.135+.028*push;
  vec2 d=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*p;
  vec2 lens=p*(1.+(.55+.46*turbulence)/(.7+b*b));
  vec3 col=sky(lens/(1.+.13*push));
  if(b>1. && b<7.6)col+=traceDisk(d/radius,b);
  float rim=(r-radius)/px;
  col+=mix(vec3(.65,.32,.14),grade,.25)*.55*exp(-abs(rim)/(2.+radius*60.));
  col+=vec3(1.,.84,.54)*1.65*bell((rim-3.4)/1.02);
  col=1.-exp(-col*1.25);
  col=pow(max(col,0.),vec3(.78));
  col+=(texture2D(noiseMap,gl_FragCoord.xy/256.).r-.5)*.011;
  col*=smoothstep(0.,1.,rim);
  col+=vec3(1.,.94,.86)*(1.-smoothstep(.25,1.25,abs(rim)));
  float x=gl_FragCoord.x/resolution.x;
  float wide=smoothstep(.65,1.25,resolution.x/resolution.y);
  float scrim=mix(.24,1.,smoothstep(.12,.454,x))*mix(1.,.25,smoothstep(.61,.8,x));
  float y=gl_FragCoord.y/resolution.y;
  float vertical=mix(.24,1.,smoothstep(.29,.44,y))*(1.-.83*smoothstep(.61,.73,y));
  scrim*=1.-.74*(1.-smoothstep(.225,.335,y));
  gl_FragColor=vec4(col*mix(vertical,scrim,wide),1.);
}
