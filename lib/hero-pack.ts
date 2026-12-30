import { body, flex, flow, gait, hold, restOf, WAVE, type Piece } from "@/lib/hero-run";
import sheet from "@/lib/hero-pack.json";

/**
 * The race on the home page (components/hero.tsx): Maya's round logo come alive. The animals sweep in
 * from the left, then the people, then the stallion comes through and takes the lead; they run on as
 * the logo's own group, streaks of light behind them, until he gallops out past us and the rest follow.
 * The figures are cut out of the logo (scripts/hero-pack.mjs) and laid on a fine net that
 * lib/hero-run.ts bends at the joints. Lengths are pixels of the logo doubled.
 */

/** The group in the logo: its middle, and the slice of height that fills the stage. */
const MID = 1096;
const TOP = 112;
const BOTTOM = 1208;
const FLOOR = 1168;

type Who = {
  id: string;
  /** Its pieces, back to front; "~" marks the far leg of a runner: the near one, darker. */
  parts: string[];
  /** Where its feet meet the ground, and half the width of its shadow; none in the air. */
  foot?: [number, number, number];
  depth: number;
};
// Back to front, as in the logo.
const PACK: Who[] = [
  { id: "eagle", parts: ["eagle"], depth: 0.2 },
  { id: "elephant", parts: ["~elephantFore", "~elephantHind", "elephant", "elephantHind", "elephantFore"], foot: [560, 868, 300], depth: 0.25 },
  { id: "deer", parts: ["deerFar", "deerLeg", "deerFore", "deer", "deerNear"], foot: [1140, 800, 190], depth: 0.3 },
  { id: "manD", parts: ["manDFront", "~manDLeg", "manDLeg", "manD", "manDArm"], foot: [1300, 985, 90], depth: 0.4 },
  { id: "green", parts: ["greenFront", "~greenLeg", "greenLeg", "green", "greenArm"], foot: [1010, 895, 80], depth: 0.42 },
  { id: "man", parts: ["manFront", "~manLeg", "manLeg", "man", "manArm"], foot: [395, 945, 90], depth: 0.45 },
  { id: "cap", parts: ["capFront", "~capLeg", "capLeg", "cap", "capArm"], foot: [800, 945, 90], depth: 0.5 },
  { id: "tiger", parts: ["tigerFar", "tigerFore", "tiger", "tigerNear"], foot: [520, 1030, 230], depth: 0.65 },
  { id: "turtle", parts: ["turtle"], foot: [520, 1160, 190], depth: 0.8 },
  { id: "lady", parts: ["ladyFront", "ladyFar", "ladyLeg", "lady", "ladyArm"], foot: [890, 1166, 110], depth: 0.85 },
  { id: "horse", parts: ["horseHind", "horseFore", "horse", "horseShin", "horseNear"], foot: [1500, 1166, 330], depth: 1 },
];
/*
 * Made one scene at a time, each agreed before the next.
 * Scene 1, "lights on": the stadium is dark; the floodlights come on one after another, and the
 * animals come in out of the dark, large and close together, in slow motion.
 * Scene 2, "people join": the animals run on ahead and out of the picture, and the five runners come
 * up behind them, larger.
 * Scene 3, "the stallion takes the lead": the stallion and its rider come up from behind, larger than
 * anyone, pass the runners in a storm of camera flashes and lead them.
 * Scene 4, "towards you": the animals come back and everyone runs together; then the stallion turns
 * out of the race and comes at the screen, faster and faster, and the lights go down as it reaches us.
 */
const SCENE = 28.4; // seconds, all scenes
const NEXT = 5.8; // when the second begins
const LEAD = 11; // the third
const ALL = 17.2; // the fourth
const CHARGE = 23; // and when the stallion turns to the screen
/** How fast everything moves, against real speed: the animals a little slowed down, the runners and the stallion at their own pace. */
const PACE = [0.74, 0.96, 0.84];
/** Where each one runs: how far across and down from its place in the logo, and how large. */
const CAST: Record<string, [number, number, number]> = {
  elephant: [-250, -10, 1], tiger: [150, 135, 1.22], turtle: [840, 0, 1.12], deer: [90, 0, 1.06], eagle: [410, 10, 1],
  man: [-287, 65, 1.45], cap: [-330, 65, 1.45], lady: [-70, 12, 1.5], green: [345, 115, 1.52], manD: [370, 25, 1.45],
  horse: [-100, 0, 1.5],
};
/** How far the runners fall back once the stallion has gone by. */
const FALL: Record<string, number> = { man: 1150, cap: 1150, lady: 1500, green: 960, manD: 930 };
/**
 * Everyone together, and the still picture: one tight group as in the logo, the elephant and the deer
 * at the back, the runners before them and the stallion in the lead, no one over another's face.
 * How far across and down from the logo's place, and how large.
 */
const PLACE: Record<string, [number, number, number]> = {
  elephant: [-850, 20, 1.18], tiger: [-790, 60, 1.2], turtle: [-290, 0, 1.15], deer: [-450, -95, 1.15], eagle: [-240, -14, 1],
  man: [-215, 0, 1.35], cap: [-350, 0, 1.35], lady: [-215, 0, 1.4], green: [-68, 0, 1.35], manD: [-165, 0, 1.35], horse: [0, 0, 1.3],
};
/** `near`: how far one has turned towards the screen, 0 to 1. */
type Runner = { l: Who; x: number; y: number; size: number; on: boolean; near?: number };
const PEOPLE = new Set(["man", "cap", "lady", "green", "manD"]);
const NET = 10; // size of the net's squares

const HEAD = `#version 300 es
precision highp float;precision highp int;
uniform vec2 uRes;uniform vec4 uStage,uPack;uniform float uT,uLit;
float hash(vec2 v){vec3 q=fract(vec3(v.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
`;
const FULL = `#version 300 es
in vec2 a;out vec2 p;uniform vec2 uRes;
void main(){p=vec2(a.x*.5+.5,.5-a.y*.5)*uRes;gl_Position=vec4(a,0.,1.);}`;

/* The logo's night, kept dark and quiet so that the runners stand out: a dim stand, soft floodlights,
   one pool of light around the group and a few faint streaks going past.
   uStage: left, top and scale of the group on screen. uPack: half its width, how present it is, ground covered. */
const BACK = `${HEAD}
in vec2 p;out vec4 o;uniform vec2 uLean;uniform float uCam,uHead,uOpen;uniform vec3 uShade[11];uniform float uFlare,uEnd;
/* one curved blade of light: x along it, y across */
vec3 blade(vec2 v,vec2 c,float L,float w,float bend,vec3 core,vec3 halo){
  float s=(v.x-c.x)/L;if(abs(s)>1.05)return vec3(0.);
  float body=pow(max(1.-s*s,0.),1.5),yy=c.y-s*L*.2+s*s*L*bend,dy=abs(v.y-yy);
  float th=w*body+.6;
  return (core*smoothstep(th,th*.2,dy)*(.35+.65*body)+halo*exp(-dy/(th*2.1))*.75)*body;
}
void main(){
  vec2 q=(p-uStage.xy)/uStage.z,v=q+uLean*vec2(10.,5.);
  float hw=uPack.x,on=uPack.y,run=uPack.z;
  /* behind the headline the lights are low, so that it reads */
  float clear=mix(.1,1.,smoothstep(uHead-24.,uHead+16.,p.y));
  vec3 col=vec3(.078,.004,.108);
  vec2 pool=(v-vec2(uCam,800.))/vec2(hw*.95,400.);float round_=exp(-dot(pool,pool));
  col+=vec3(.1,.012,.17)*round_;
  col+=vec3(.03,.0,.05)*(noise(vec2((v.x+run*.05)*.0016,v.y*.004))-.4);
  /* the stadium at night: floodlights and a full stand, going past */
  float X=(v.x+run*.16)/1500.,tid=floor(X),fx=(fract(X)-.5)*1500.,up=v.y;
  /* they come on one after another, from the left */
  float when=uOpen+.12-.2*(((v.x-fx)-uCam)/1500.+1.4),lampOn=smoothstep(0.,.1,when)*(1.-.55*smoothstep(.1,.16,when)*smoothstep(.3,.2,when));
  vec2 lamp=vec2(fx,(up-205.)*1.15);
  float near=exp(-length(lamp)/150.)*lampOn,wide=exp(-length(lamp)/520.)*lampOn;
  col+=vec3(.62,.42,.95)*near*.34*clear+vec3(.24,.09,.42)*wide*.3;
  vec2 lg=vec2(fx/34.,(up-205.)/30.),lc=fract(lg+.5)-.5;
  if(abs(fx)<84.&&abs(up-205.)<44.)col+=vec3(1.,.93,1.)*smoothstep(.42,.12,length(lc))*.72*clear*(.12+.88*lampOn);
  col=mix(col,vec3(.07,.0,.1),smoothstep(7.,4.,abs(fx))*step(250.,up)*smoothstep(520.,250.,up)*.8);
  /* its beam, falling across the track */
  float fall=clamp((up-205.)/900.,0.,1.2),bx=(fx-fall*150.)/(60.+fall*620.);
  col+=vec3(.5,.26,.85)*lampOn*exp(-bx*bx*3.2)*step(205.,up)*(1.-fall*.72)*.11*(.85+.15*noise(vec2(v.x*.004+uT*.2,up*.006)));
  /* people in the stand, and their cameras */
  float stand=smoothstep(395.,430.,up)*smoothstep(704.,680.,up),tier=smoothstep(6.,20.,abs(up-548.));
  col=mix(col,vec3(.045,.002,.068),stand*.8);
  float lit=.5+.9*exp(-fx*fx/240000.);
  for(int i=0;i<2;i++){
    float a=float(i),cell=(17.+9.*a)*clamp(.36/uStage.w,1.,1.9);
    vec2 g=vec2((v.x+run*.2)/cell,up/cell+a*.37);g.x+=hash(vec2(floor(g.y),a+3.))*7.;
    vec2 id=floor(g),f=fract(g)-.5;float h=hash(id+a*51.),h2=hash(id+7.3),h3=hash(id+19.1);
    f-=(vec2(h2,h3)-.5)*.42;f.y+=.1*sin(uT*(4.+5.*h2)+h*40.);
    vec3 who=h2>.9?vec3(.68,.9,.12):h2>.55?vec3(.74,.6,.92):vec3(.42,.16,.66);
    /* a head and shoulders, softly out of focus */
    float man=smoothstep(.27,.08,length(f+vec2(0.,.14)))+.55*smoothstep(.4,.1,length((f-vec2(0.,.24))*vec2(1.,1.25)));
    col+=who*man*stand*tier*lit*(.03+.17*h*h);
    float n=floor(uT*3.+h3*9.),snap=step(.9988-.02*uFlare,hash(vec2(h*991.,n)))*(1.-fract(uT*3.+h3*9.));
    col+=vec3(.96,.92,1.)*snap*stand*tier*(exp(-dot(f,f)*46.)*1.5+exp(-length(f)*7.)*.5);
  }
  /* the front of the stand and the rail beside the track */
  float wall=smoothstep(690.,696.,up)*smoothstep(768.,760.,up);col=mix(col,vec3(.06,.002,.092)+vec3(.5,.7,.05)*.16*step(.5,fract((v.x+run*.3)/760.))*smoothstep(12.,6.,abs(up-728.)),wall*.85);
  float post=smoothstep(26.,4.,abs(fract((v.x+run*.42)/230.)-.5)*230.)*step(706.,up)*step(up,806.);
  col=mix(col,vec3(.62,.5,.78),(smoothstep(5.,3.,abs(up-712.))*.34+post*.14)*(1.-.0*fall));
  /* the track */
  float deep=clamp((v.y-690.)/480.,0.,2.),floor_=smoothstep(640.,900.,v.y);
  float streak=noise(vec2((v.x+run*(.45+.55*deep))*.0045/(.5+deep),v.y*.11/(.5+deep)));
  col+=floor_*vec3(.12,.025,.185)*(.4+.6*streak)*(.24+.12*deep)*(.45+.75*round_);
  for(int i=0;i<4;i++){float a=float(i),ly=800.+a*70.+a*a*17.;col+=vec3(.72,.5,.9)*(.07+.025*a)*floor_*smoothstep(1.5+a*.6,.3,abs(v.y-ly));}
  for(int i=0;i<11;i++){vec3 s=uShade[i];if(s.z>0.){vec2 d=(v-s.xy)/vec2(s.z,s.z*.1+7.);col*=1.-.6*exp(-dot(d,d));}}
  /* the floodlights lying on the wet track */
  col+=floor_*vec3(.5,.34,.8)*exp(-fx*fx/(26000.+90000.*deep))*(.04+.07*streak)*(1.-.4*deep);
  /* the blades of light */
  for(int i=0;i<4;i++){
    float a=float(i),k=uT*(.3+.2*hash(vec2(a,1.)))+hash(vec2(a,2.)),n=floor(k),z=fract(k);
    vec2 r=vec2(hash(vec2(a,n)),hash(vec2(n,a+9.)));
    float lime=mod(a,2.),R=hw*3.+500.,L=(150.+210.*r.x)*(.7+.3*on),y=330.+mod(a*397.+r.y*120.,760.);
    vec3 b=blade(v,vec2(uCam+R*(.5-z),y),L,(lime>.5?7.:4.5)+5.*r.y,.05,lime>.5?vec3(.9,1.,.05):vec3(.86,.42,1.),lime>.5?vec3(.18,.62,.0):vec3(.46,.0,.85));
    col+=b*.42*clear*(.3+.7*on)*smoothstep(0.,.1,z)*smoothstep(1.,.9,z);
  }
  /* the glowing line they run on, white where the hooves strike */
  float line=${FLOOR}.+14.+10.*sin(v.x*.0021+.6)-pow((v.x-uCam)/hw,2.)*16.,dl=abs(v.y-line),span=exp(-pow((v.x-uCam)/(hw*1.05),4.))*on;
  float hot=.45+.55*noise(vec2((v.x+run)*.006,3.));
  col+=span*(vec3(.75,.15,1.)*exp(-dl/5.)*hot*.6+vec3(.5,.0,.8)*exp(-dl/34.)*.24*hot+vec3(1.,.75,1.)*exp(-dl/2.2)*pow(hot,3.)*.6);
  col+=uFlare*vec3(.3,.08,.46)*exp(-length((v-vec2(uCam+hw*.42,1000.))*vec2(.7,1.))/420.);
  col*=mix(.2,1.,uLit);
  float alpha=smoothstep(uEnd,uEnd-170.,q.y)*smoothstep(0.,.2,uT);
  o=vec4(col*alpha,alpha);
}`;

/* One piece on its net. w: how much each limb holds this knot; m: which way and how far it waves, and how late. */
const LAYER_V = `${HEAD}
in vec2 a;in vec4 w;in vec3 m;out vec2 q;
uniform vec2 uShift,uFrom,uP[16],uQ[16],uMid;uniform vec3 uNear;uniform float uSize,uTurn,uWave,uMirror;uniform vec2 uRide;uniform vec3 uArch;uniform vec4 uNod;
vec2 bone(int i,vec2 v,out float s){
  vec2 d=uP[i+1]-uP[i],e=uQ[i+1]-uQ[i];float L=dot(d,d);s=dot(v-uP[i],d)/L;
  float n=dot(v-uP[i],vec2(-d.y,d.x))/sqrt(L);
  return uQ[i]+s*e+n*vec2(-e.y,e.x)/max(length(e),1.);
}
float away(int i,vec2 v){vec2 d=uP[i+1]-uP[i];return length(v-uP[i]-d*clamp(dot(v-uP[i],d)/dot(d,d),0.,1.));}
vec2 limb(int k,vec2 v){
  /* each point goes with the bone it is nearest to, softly across the joint */
  float s0,s1,s2;vec2 a0=bone(k*4,v,s0),a1=bone(k*4+1,v,s1),a2=bone(k*4+2,v,s2);
  float d0=away(k*4,v),d1=away(k*4+1,v),d2=away(k*4+2,v);
  return mix(mix(a0,a1,smoothstep(-15.,15.,d0-min(d1,d2))),a2,smoothstep(-13.,13.,min(d0,d1)-d2));
}
void main(){
  q=a;vec2 v=a;
  for(int k=0;k<4;k++)if(w[k]>.001)v+=w[k]*(limb(k,a)-a);
  v+=m.xy*(sin(uT*uWave-m.z)+.35*sin(uT*uWave*1.9-m.z*1.7+1.));
  /* the back bends, the head or the shoulders turn, the rider gives in the saddle */
  vec2 b=a;
  v+=uRide*smoothstep(780.,630.,b.y)*smoothstep(1880.,1755.,b.x);
  if(uNod.z!=0.){
    float k=uNod.w>.5?smoothstep(uNod.y-4.,uNod.y-105.,b.y):smoothstep(-70.,95.,b.x-uNod.x)*smoothstep(150.,30.,b.y-uNod.y);
    float g=uNod.z*k*.0174533;vec2 h=v-uNod.xy;v=uNod.xy+vec2(h.x*cos(g)-h.y*sin(g),h.x*sin(g)+h.y*cos(g));
  }
  float s=clamp((b.x-uArch.x)/uArch.y,-1.35,1.35);v.y+=uArch.z*(s*s-.35);v.x-=s*abs(uArch.z)*.35;
  vec2 r=v-uMid;v=uMid+vec2(r.x*cos(uTurn)-r.y*sin(uTurn),r.x*sin(uTurn)+r.y*cos(uTurn));
  /* turned to the screen: what is ahead is nearer, so larger, and the length is seen from in front */
  if(uNear.x>0.){float s=1./(1.-uNear.x*(v.x-uNear.y)/900.);v=uNear.yz+(v-uNear.yz)*s*vec2(1.-.45*uNear.x,1.);}
  v=uFrom+(v-uFrom)*uSize*vec2(1.,uMirror>.5?-.4:1.)+uShift;
  vec2 p=uStage.xy+v*uStage.z;
  gl_Position=vec4(p.x/uRes.x*2.-1.,1.-p.y/uRes.y*2.,0.,1.);
}`;
const LAYER_F = `${HEAD}
in vec2 q;out vec4 o;
uniform sampler2D uSheet;uniform vec4 uAt;uniform vec2 uPos;uniform float uFade,uDim,uMirror,uSize;
const vec2 SH=vec2(${sheet.sheet[0]}.,${sheet.sheet[1]}.);
void main(){
  vec2 r=q-uAt.xy;
  if(r.x<-3.||r.y<-3.||r.x>uAt.z+3.||r.y>uAt.w+3.)discard;
  float k=1./(uStage.z*uSize*uPack.w);
  vec4 t=textureLod(uSheet,(uPos+r)/SH,uMirror>.5?2.6:max(log2(k)-.35,0.));
  if(uMirror>.5){o=t*vec4(.7,.4,1.,1.)*.2*uFade*mix(.2,1.,uLit);return;}
  t.rgb*=mix(.2,1.,uLit)*(1.-uDim);
  o=t*uFade;
}`;

/* A whole figure, lit: its roundness is read from its outline and its shading, and the floodlights go over it. */
const LIT_F = `${HEAD}
out vec4 o;uniform sampler2D uTex;uniform float uGlow;
vec4 at(vec2 q){return textureLod(uTex,q/uRes,0.);}
float lum(vec4 c){return dot(c.rgb,vec3(.3,.55,.15));}
void main(){
  vec2 q=gl_FragCoord.xy;vec4 c=at(q);if(c.a<.004)discard;
  float k=uStage.z*uPack.w;vec2 n=vec2(0.),m=vec2(0.);
  for(int i=0;i<3;i++){float d=k*(i==0?5.:i==1?13.:30.),w=i==0?.5:i==1?.8:1.;
    n+=w*vec2(at(q-vec2(d,0.)).a-at(q+vec2(d,0.)).a,at(q-vec2(0.,d)).a-at(q+vec2(0.,d)).a);}
  float e=max(k*3.,1.);
  m=vec2(lum(at(q-vec2(e,0.)))-lum(at(q+vec2(e,0.))),lum(at(q-vec2(0.,e)))-lum(at(q+vec2(0.,e))));
  vec3 N=normalize(vec3(n*.85-m*1.1,.75));
  float x=q.x/uPack.w-uStage.x,ph=((x/uStage.z+uPack.z*.16)/1500.-floor((x/uStage.z+uPack.z*.16)/1500.)-.5)*2.;
  /* the floodlight now overhead: comes from ahead, goes behind */
  vec3 L=normalize(vec3(-ph*1.25,.85,.55));float power=exp(-ph*ph*2.2),l=lum(c)/max(c.a,.01);
  float day=max(dot(N,L),0.),edge=clamp(length(n)*.8,0.,1.);
  vec3 t=c.rgb*(.66+.34*(1.-power)*.6+.62*day*(.35+.65*power));
  t+=c.a*(.25+.75*l)*edge*(vec3(.95,.86,1.)*pow(day,2.)*power*.42+vec3(.62,.95,.05)*max(dot(N,normalize(vec3(.95,.15,.1))),0.)*.2*step(uGlow,.01)+vec3(.6,.12,1.)*max(dot(N,normalize(vec3(-.7,-.75,.05))),0.)*.4);
  o=vec4(min(t+c.a*uGlow*vec3(.1,.03,.16),vec3(c.a)),c.a);
}`;
/* Everyone on the page; in the close shots nothing runs over the headline. */
const BLEND_F = `#version 300 es
precision highp float;out vec4 o;uniform vec2 uRes;uniform sampler2D uTex;uniform float uDp,uClear,uNear,uFoot;
void main(){vec2 p=gl_FragCoord.xy/uRes;o=textureLod(uTex,p,0.)*mix(1.,smoothstep(uClear-12.,uClear+46.,(1.-p.y)*uRes.y/uDp),uNear)*(uFoot>0.?1.-.94*smoothstep(uFoot-34.,uFoot+2.,(1.-p.y)*uRes.y/uDp):1.);}`;
/* Particles. uMode 0: sparks struck by a runner, 1: the glowing dust behind it. */
const DUST_V = `#version 300 es
in vec4 s;in vec2 k;uniform vec2 uRes;uniform vec4 uStage,uFrom;uniform float uT,uDpr,uSpeed,uMode;out vec3 c;out float f;
void main(){
  float K=uStage.z,z=uFrom.z,size,a=s.x*6.2832,life=fract(uT*s.z*(uMode>.5?.75:1.25)+s.w);vec2 q;
  if(uMode>1.5){
    /* specks in the air right before the camera, streaming past */
    float d=.35+s.y*1.5,W=uRes.x+240.,x=mod(s.x*W*7.-uT*(260.+520.*d)*max(.45,uRes.x/1500.),W)-120.;
    vec2 at=vec2(x,uRes.y*(.12+.8*s.w)+14.*sin(uT*(1.+s.z*2.)+a));
    f=(.16+.3*k.x)*smoothstep(1.9,.3,d)*uFrom.w;size=1.5+d*d*7.;
    gl_Position=vec4(at.x/uRes.x*2.-1.,1.-at.y/uRes.y*2.,0.,1.);gl_PointSize=size*uDpr;c=vec3(k.x,s.y,s.w);return;
  }
  if(uMode>.5){
    q=uFrom.xy+z*vec2((s.y-.5)*300.-life*uSpeed*.55,-8.-life*(30.+90.*s.y)+16.*sin(a));
    size=z*(60.+150.*life+50.*s.y)*K;f=smoothstep(0.,.18,life)*pow(1.-life,1.6)*.3;
  }else{
    float sp=(.25+s.y)*330.;
    q=uFrom.xy+z*vec2((s.y-.5)*340.+cos(a)*sp*life*.6-life*uSpeed*.8,-4.-abs(sin(a))*sp*life+330.*life*life);
    size=(1.6+k.x*k.x*7.)*clamp(K*2.2,.8,1.7);f=smoothstep(0.,.05,life)*pow(1.-life,1.3);
  }
  f*=uFrom.w;
  vec2 px=uStage.xy+q*K;
  gl_Position=vec4(px.x/uRes.x*2.-1.,1.-px.y/uRes.y*2.,0.,1.);
  gl_PointSize=size*uDpr;c=vec3(k.x,s.y,s.w);
}`;
const DUST_F = `#version 300 es
precision highp float;in vec3 c;in float f;out vec4 o;uniform float uMode;
void main(){
  float d=length(gl_PointCoord-.5),a;vec3 t;
  if(uMode>1.5){a=smoothstep(.5,.1,d)*f;t=c.x>.75?vec3(.85,1.,.25):vec3(.85,.6,1.);}
  else if(uMode>.5){vec2 q=gl_PointCoord*3.+c.xy*17.;float w=sin(q.x*2.1+sin(q.y*2.7+c.z*9.))*sin(q.y*2.3+sin(q.x*1.9))*.5+.5;a=smoothstep(.5,.05,d+.16*(w-.5))*(.45+.75*w)*f;t=mix(vec3(.55,.1,.9),vec3(.85,.4,1.),c.y);}
  else{a=smoothstep(.5,.2,d)*f;t=c.y>.88?vec3(.85,1.,.1):c.y>.45?vec3(.85,.45,1.):vec3(1.,.9,1.);}
  o=vec4(t*a,a*.4);
}`;

/** A shader program with its uniforms looked up by name. */
function program(gl: WebGL2RenderingContext, v: string, f: string) {
  const p = gl.createProgram()!;
  for (const [type, src] of [
    [gl.VERTEX_SHADER, v],
    [gl.FRAGMENT_SHADER, f],
  ] as const) {
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    gl.attachShader(p, sh);
  }
  gl.bindAttribLocation(p, 0, "a");
  gl.linkProgram(p);
  // Asked only once it is ready (`compiled`): asking earlier stops the whole page until the graphics card is done.
  const check = () => {
    if (!gl.getProgramParameter(p, gl.LINK_STATUS))
      throw new Error("hero shader: " + (gl.getAttachedShaders(p) ?? []).map((s) => gl.getShaderInfoLog(s)).join(" "));
  };
  const at = new Map<string, WebGLUniformLocation | null>();
  const u = (n: string) => {
    if (!at.has(n)) at.set(n, gl.getUniformLocation(p, n));
    return at.get(n)!;
  };
  return { p, u, check };
}

/** Waits for the graphics card to prepare the programs, while the page goes on moving. */
async function compiled(gl: WebGL2RenderingContext, all: { p: WebGLProgram; check: () => void }[]) {
  const ext = gl.getExtension("KHR_parallel_shader_compile"), until = performance.now() + 4000;
  gl.flush();
  // All of them first: a question about one waits for the others too. Never longer than 4 seconds.
  while (ext && performance.now() < until && !all.every(({ p }) => gl.getProgramParameter(p, ext.COMPLETION_STATUS_KHR))) await new Promise((r) => setTimeout(r, 24));
  for (const { check } of all) check();
}

/** The picture sheet, unpacked away from the page's own work where the browser can. */
const load = async (src: string): Promise<ImageBitmap | HTMLImageElement> => {
  try {
    const got = await fetch(src);
    if (got.ok) return await createImageBitmap(await got.blob(), { premultiplyAlpha: "premultiply", colorSpaceConversion: "none" });
  } catch {} // an older browser: the ordinary way
  return loadPlain(src);
};
const loadPlain = (src: string) =>
  new Promise<HTMLImageElement>((ok, no) => {
    const i = new Image();
    i.onload = () => i.decode().then(() => ok(i), () => ok(i));
    i.onerror = () => no(new Error(`hero picture ${src}`));
    i.src = src;
  });

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => x * x * (3 - 2 * x);

/**
 * Loads the race for the hero `root`; `stage` is the box the group fills from wing tip to hoof.
 * Nothing shows until `start` (true skips the opening) or `still` (one picture, for people who
 * asked for less motion).
 */
export async function loadHeroPack(root: HTMLElement, canvas: HTMLCanvasElement, stage: HTMLElement, onGone: () => void) {
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "high-performance" });
  if (!gl) return null;
  const picture = load("/hero/pack-layers.webp"); // on its way while the graphics card gets ready
  picture.catch(() => {}); // reported by the await below
  const back = program(gl, FULL, BACK), layer = program(gl, LAYER_V, LAYER_F), dust = program(gl, DUST_V, DUST_F), light = program(gl, FULL, LIT_F), blend = program(gl, FULL, BLEND_F);
  await compiled(gl, [back, layer, dust, light, blend]);
  const image = await picture;

  const art = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, art);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);

  /** A buffer of numbers, read by the attributes named, each so many at a time. */
  const buffer = (p: WebGLProgram, data: Float32Array, parts: [string, number][]) => {
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const stride = parts.reduce((n, [, k]) => n + k, 0) * 4;
    let at = 0;
    for (const [name, size] of parts) {
      const l = gl.getAttribLocation(p, name);
      gl.enableVertexAttribArray(l);
      gl.vertexAttribPointer(l, size, gl.FLOAT, false, stride, at);
      at += size * 4;
    }
    return vao;
  };
  const quad = buffer(back.p, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), [["a", 2]]);

  // Every piece's net: its knots, how much each limb holds them, and how they wave.
  const nets = new Map<Piece, { vao: WebGLVertexArrayObject; count: number; rest: Float32Array }>();
  for (const id of Object.keys(sheet.pieces) as Piece[]) {
    const [x, y, wd, ht] = sheet.pieces[id].at, nx = Math.ceil((wd + 8) / NET), ny = Math.ceil((ht + 8) / NET);
    const knots = new Float32Array((nx + 1) * (ny + 1) * 9), faces = new Uint16Array(nx * ny * 6);
    for (let j = 0, n = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++, n += 9) {
        const X = x - 4 + (i * (wd + 8)) / nx, Y = y - 4 + (j * (ht + 8)) / ny;
        knots.set([X, Y, ...hold(id, X, Y), ...flow(id, X, Y)], n);
      }
    for (let j = 0, n = 0; j < ny; j++)
      for (let i = 0; i < nx; i++, n += 6) {
        const k = j * (nx + 1) + i;
        faces.set([k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1], n);
      }
    const vao = buffer(layer.p, knots, [["a", 2], ["w", 4], ["m", 3]]);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, faces, gl.STATIC_DRAW);
    const rest = new Float32Array(32);
    restOf(id).forEach((p, k) => rest.set(p.flat(), k * 8));
    nets.set(id, { vao, count: faces.length, rest });
  }

  const N = 200, seeds = new Float32Array(N * 6);
  for (let i = 0; i < N; i++) seeds.set([Math.random(), Math.random(), 0.45 + Math.random() * 0.55, Math.random(), Math.random(), 0], i * 6);
  const points = buffer(dust.p, seeds, [["s", 4], ["k", 2]]);

  // Pictures drawn on the way: one figure, and all of them.
  const pages = [0, 1].map(() => {
    const tex = gl.createTexture()!, fb = gl.createFramebuffer()!;
    return { tex, fb };
  });
  const sizePages = () => {
    for (const { tex, fb } of pages) {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, canvas.width, canvas.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, art);
  };
  // The box round each figure, with room for its legs and hair.
  const boxes = PACK.map((l) => {
    const at = l.parts.map((p) => sheet.pieces[p.replace("~", "") as Piece].at), M = 130;
    return [Math.min(...at.map((a) => a[0])) - M, Math.min(...at.map((a) => a[1])) - M, Math.max(...at.map((a) => a[0] + a[2])) + M, Math.max(...at.map((a) => a[1] + a[3])) + M];
  });
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  let fine = 1; // lowered when this computer cannot keep up
  let w = 0, h = 0, dpr = 1, y0 = 0, frozen = false;
  let U0 = 1, stageTop = 0, stageH = 1; // standing back: the whole group
  let left = 0, top = 0, unit = 1; // where the logo's 0,0 is on the page, and the size of one of its pixels
  let half = 1; // half the screen's width, in the logo's pixels
  const measure = () => {
    const r = root.getBoundingClientRect(), s = stage.getBoundingClientRect();
    w = r.width;
    dpr = Math.min(window.devicePixelRatio || 1, 2, Math.max(1, 2600 / w));
    dpr = Math.max(Math.min(1, dpr), dpr * fine);
    h = r.height;
    y0 = r.top + window.scrollY;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    sizePages();
    // As tall as the stage, unless the screen is too narrow for the whole group.
    stageTop = s.top - r.top;
    stageH = s.height;
    U0 = Math.min(stageH / (BOTTOM - TOP), w / (w < 900 ? 1880 : 1960));
    half = w / 2 / U0;
    look();
    if (frozen) paint();
  };

  const aim = [0, 0], lean = [0, 0];
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    aim[0] = (e.clientX / window.innerWidth) * 2 - 1;
    aim[1] = (e.clientY / window.innerHeight) * 2 - 1;
  };
  window.addEventListener("pointermove", onMove, { passive: true });

  let raf = 0, last = 0, t = 0, clock = 0, ran = 9000, scroll = 0, started = false, seen = true, lost = false;
  const shade = new Float32Array(PACK.length * 3), now = new Float32Array(32);
  const SPEED = [900, 1300, 1750]; // of the ground, as fast as the feet on it: the animals', the runners', the stallion's

  /** Where each one is: how far from its place in the logo, how big, and whether it is there at all. */
  const race = (): Runner[] => {
    // The runners are so far behind the animals that the two are never cut off at the edges.
    const behind = Math.max(2300, 1560 + w / 2 / unit), pass = behind * smooth(clamp((clock - NEXT) / 3.2));
    return PACK.map((l, i) => {
      if (frozen) return { l, x: PLACE[l.id][0], y: PLACE[l.id][1], size: PLACE[l.id][2], on: true };
      const [x, y, size] = CAST[l.id] ?? [0, 0, 0];
      // Out of the dark from behind, fast and then easing into the pace of the camera.
      const from = Math.pow(1 - clamp((clock + 0.25) / 2.9), 2.6) * (half + 1300);
      const person = PEOPLE.has(l.id);
      // As the stallion comes forward the others drop behind it, all by the same, so the gaps between them stay.
      const drop = l.id === "horse" ? 0 : 720 * smooth(clamp((clock - CHARGE + 0.4) / 3.4));
      const together = smooth(clamp((clock - ALL) / 3.4)), px = PLACE[l.id][0] - drop, py = PLACE[l.id][1], scale = PLACE[l.id][2];
      const join = (x0: number, y0: number, s0: number) => ({ l, x: x0 + (px - x0) * together, y: y0 + (py - y0) * together, size: s0 + (scale - s0) * together, on: true });
      if (clock > ALL && !PEOPLE.has(l.id) && l.id !== "horse")
        return { l, x: px - Math.pow(1 - clamp((clock - ALL) / 4), 2.4) * (w / 2 / unit + 1500) + Math.sin(t * (0.5 + i * 0.03) + i * 1.9) * 9, y: py, size: scale, on: true };
      if (l.id === "horse") {
        // Up from behind, past everyone, and easing in ahead of them.
        const gone = Math.pow(1 - clamp((clock - LEAD) / 4.4), 2.3) * (1700 + w / 2 / unit);
        // Its nose a little way from the right edge, however wide the screen.
        const at = (w < 900 ? x : Math.min(140, lead - 1435)) - gone + Math.sin(t * 0.7) * 14, big = w < 900 ? 1.2 : size;
        if (clock < ALL) return { l, x: at, y, size: big, on: clock > LEAD };
        const near = smooth(clamp((clock - CHARGE) / 3.6)), f = join(at, y, big);
        // Its head ends in the middle of the stage, a little to the right.
        const grow = Math.pow(near, 1.5), endX = cam.x + (w < 900 ? 40 : 170) - 2151;
        const nx = f.x + (endX - f.x) * near, ny = f.y + (470 - f.y) * grow, foot = l.foot!;
        // And it does not stop there: it keeps coming, straight at us, and a little to the right, so its tail stays clear of the date.
        const rush = 1 + (w < 900 ? 0.5 : 0.75) * Math.pow(clamp((clock - CHARGE - 2.2) / 3.2), w < 900 ? 1.8 : 2.6), ex = cam.x + (w < 900 ? 260 : -200), ey = 600;
        return { ...f, x: ex + (foot[0] + nx - ex) * rush - foot[0], y: ey + (foot[1] + ny - ey) * rush - foot[1], size: (f.size + (2 - f.size) * grow) * rush, near };
      }
      // The one in front stays in view where there is room for her, and is gone where she would be cut off.
      const back = (l.id === "lady" && w / 2 / unit > 1400 ? 980 : (FALL[l.id] ?? 0)) * smooth(clamp((clock - LEAD - 1.5) / 3.6));
      const now = { l, x: x - from - back + pass - (person ? behind : 0) + Math.sin(t * (0.5 + i * 0.03) + i * 1.9) * 9, y, size, on: size > 0 };
      return clock > ALL ? join(now.x, now.y, now.size) : now;
    });
  };

  let lead = 1435; // half the width of the view while the stallion leads
  const cam = { x: MID, ground: MID }; // and where the stadium is, which never goes backwards
  /** Where the camera is: it comes a little closer all the time; on a phone it goes from one to the next. */
  function look() {
    const was = cam.x;
    const narrow = w < 900, go = smooth(clamp((clock - 1.9) / 3.9));
    let u = Math.min(U0, w / 2420) * (0.95 + 0.08 * smooth(clamp(clock / ALL)));
    lead = w / 2 / u;
    // Back, until everyone is in the picture; and in again with the stallion.
    const wide = smooth(clamp((clock - ALL) / 3.4)), near = smooth(clamp((clock - CHARGE) / 3.6));
    u += (Math.min(U0, w / 3100) * (1 + 0.05 * near) - u) * wide;
    cam.x = 1000 - 262 * wide;
    if (frozen) {
      const across = narrow ? 2100 : 3100;
      u = Math.min(U0, w / across);
      cam.x = narrow ? 2260 - across / 2 : 738;
    } else if (narrow) {
      u = Math.min(stageH / 1040, w / 1330);
      cam.x = 560 + 870 * go - 810 * smooth(clamp((clock - NEXT) / 3.2)) + 880 * smooth(clamp((clock - NEXT - 2.6) / 3.2)) - 75 * smooth(clamp((clock - LEAD - 1) / 3));
      // The whole race goes by, from the animals to the stallion.
      cam.x += -1485 * smooth(clamp((clock - ALL) / 2.6)) + 1570 * smooth(clamp((clock - ALL - 2.8) / 3.6));
    }
    cam.ground += Math.max(0, cam.x - was);
    unit = u;
    left = w / 2 - cam.x * unit;
    top = stageTop + stageH / 2 - ((TOP + BOTTOM) / 2 + (frozen || !narrow ? 0 : 15)) * unit;
  }
  const paint = () => {
    const at = race(), view = w / 2 / unit, down = 1 - smooth(clamp((clock - SCENE + 1) / 0.8));
    const lit = frozen ? 1 : smooth(clamp((clock + 0.1) / 0.75)) * down, on = frozen ? 1 : smooth(clamp((clock - 0.3) / 1)) * down;
    const since = clock > CHARGE + 1 ? (clock - CHARGE - 1) * 0.4 : clock > LEAD + 1.7 ? (clock - LEAD - 1.7) * 0.45 : clock > NEXT + 2.2 ? clock - NEXT - 2.2 : clock - 0.7;
    const common = (s: { p: WebGLProgram; u: (n: string) => WebGLUniformLocation | null }) => {
      gl.useProgram(s.p);
      gl.uniform2f(s.u("uRes"), w, h);
      gl.uniform4f(s.u("uStage"), left, top, unit, U0);
      gl.uniform4f(s.u("uPack"), Math.max(960, view * 0.85), on, ran, dpr);
      gl.uniform1f(s.u("uT"), t);
      gl.uniform1f(s.u("uLit"), lit);
    };
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    const all = at.map((f, i) => {
      const { l } = f, x = f.x + lean[0] * (l.depth * 26 - 6), y = f.y + lean[1] * (l.depth * 9 - 3) + scroll * l.depth * 34;
      shade.set(f.on && l.foot ? [l.foot[0] + x - cam.x + cam.ground, l.foot[1] + y + 6, l.foot[2] * f.size] : [0, 0, 0], i * 3);
      return { ...f, x, y };
    });
    common(back);
    gl.uniform4f(back.u("uStage"), w / 2 - cam.ground * unit, top, unit, U0);
    gl.uniform1f(back.u("uCam"), cam.ground);
    gl.uniform1f(back.u("uOpen"), frozen ? 9 : clock);
    gl.uniform1f(back.u("uHead"), stageTop);
    gl.bindVertexArray(quad);
    gl.uniform2f(back.u("uLean"), lean[0], lean[1] - scroll * 5);
    gl.uniform3fv(back.u("uShade"), shade);
    gl.uniform1f(back.u("uFlare"), frozen || since < 0 ? 0 : Math.exp(-2.2 * since));
    gl.uniform1f(back.u("uEnd"), (h - top) / unit);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    const here = all.filter((f) => f.on && Math.abs((f.l.foot?.[0] ?? 1390) + f.x - cam.x) < view + 700 * f.size);
    const cast = (f: (typeof here)[number], mirror: boolean) => {
      const { l } = f, calm = 1 - 0.5 * (f.near ?? 0), b = body(l.id, t, calm), foot = l.foot ?? [1390, 330, 0];
      gl.uniform1f(layer.u("uMirror"), mirror ? 1 : 0);
      gl.uniform2f(layer.u("uFrom"), foot[0], foot[1]);
      gl.uniform2f(layer.u("uShift"), f.x, f.y + (mirror ? -b.up * 0.4 : b.up) * f.size);
      gl.uniform1f(layer.u("uSize"), f.size);
      gl.uniform3f(layer.u("uNear"), 0.75 * (f.near ?? 0), foot[0], 800);
      gl.uniform1f(layer.u("uTurn"), (b.rock * Math.PI) / 180);
      gl.uniform2f(layer.u("uMid"), b.mid[0], b.mid[1]);
      gl.uniform1f(layer.u("uWave"), WAVE[l.id] ?? 8.4);
      gl.uniform1f(layer.u("uFade"), 1);
      const give = flex(l.id, t, calm);
      gl.uniform3f(layer.u("uArch"), ...give.arch);
      gl.uniform4f(layer.u("uNod"), ...give.nod);
      gl.uniform2f(layer.u("uRide"), give.ride[0], give.ride[1]);
      for (const part of l.parts) {
        const far = part[0] === "~", id = (far ? part.slice(1) : part) as Piece, net = nets.get(id)!, pose = gait(id, t, far), piece = sheet.pieces[id];
        pose.q.forEach((q, k) => now.set(q.flat(), k * 8));
        gl.uniform2fv(layer.u("uP"), net.rest);
        gl.uniform2fv(layer.u("uQ"), now);
        gl.uniform1f(layer.u("uDim"), pose.dim);
        gl.uniform4f(layer.u("uAt"), piece.at[0], piece.at[1], piece.at[2], piece.at[3]);
        gl.uniform2f(layer.u("uPos"), piece.sheet[0], piece.sheet[1]);
        gl.bindVertexArray(net.vao);
        gl.drawElements(gl.TRIANGLES, net.count, gl.UNSIGNED_SHORT, 0);
      }
    };
    /** Sparks (0) or glowing dust (1) at a runner's feet. */
    const kick = (f: (typeof here)[number], mode: number, count: number) => {
      const { l } = f;
      if (!l.foot || l.id === "turtle" || (f.near ?? 0) > 0.35) return;
      const big = (l.foot[2] / 330) * f.size;
      gl.uniform1f(dust.u("uDpr"), dpr);
      gl.uniform1f(dust.u("uSpeed"), SPEED[0]);
      gl.uniform1f(dust.u("uMode"), mode);
      gl.uniform4f(dust.u("uFrom"), l.foot[0] + f.x - 120 * big, l.foot[1] + f.y, 0.4 + 0.75 * big, lit * (l.id === "horse" ? 1 : 0.6));
      gl.drawArrays(gl.POINTS, 0, Math.round(count * Math.min(1, 0.25 + big * 0.8)));
    };
    common(layer);
    for (const f of here) if (f.l.foot && f.l.foot[1] > 1100 && f.size < 1.13 && !f.near) cast(f, true);
    common(dust);
    gl.bindVertexArray(points);
    for (const f of here) kick(f, 1, 60);
    common(layer);
    const tex = (t: WebGLTexture | null) => gl.bindTexture(gl.TEXTURE_2D, t);
    const onto = (fb: WebGLFramebuffer | null) => gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    const pixels = (s: { p: WebGLProgram; u: (n: string) => WebGLUniformLocation | null }) => {
      common(s);
      gl.uniform4f(s.u("uStage"), w / 2 - cam.ground * unit, top, unit, U0);
      gl.uniform2f(s.u("uRes"), canvas.width, canvas.height);
    };
    onto(pages[1].fb);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.SCISSOR_TEST);
    for (const f of here) {
      const b = boxes[PACK.indexOf(f.l)], foot = f.l.foot ?? [1390, 330, 0];
      const px = (x: number) => (left + (foot[0] + (x - foot[0]) * f.size + f.x) * unit) * dpr, py = (y: number) => (top + (foot[1] + (y - foot[1]) * f.size + f.y) * unit) * dpr;
      const x0 = Math.max(0, Math.floor(px(b[0]))), x1 = Math.min(canvas.width, Math.ceil(px(b[2]))), y0 = Math.max(0, Math.floor(py(b[1]))), y1 = Math.min(canvas.height, Math.ceil(py(b[3])));
      if (f.near) gl.scissor(0, 0, canvas.width, canvas.height);
      else if (x1 <= x0 || y1 <= y0) continue;
      else gl.scissor(x0, canvas.height - y1, x1 - x0, y1 - y0);
      onto(pages[0].fb);
      gl.clear(gl.COLOR_BUFFER_BIT);
      common(layer);
      tex(art);
      cast(f, false);
      onto(pages[1].fb);
      pixels(light);
      gl.uniform1f(light.u("uGlow"), f.l.id === "elephant" ? 0.15 : 0);
      tex(pages[0].tex);
      gl.bindVertexArray(quad);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.disable(gl.SCISSOR_TEST);
    onto(null);
    pixels(blend);
    gl.uniform1f(blend.u("uDp"), dpr);
    gl.uniform1f(blend.u("uClear"), stageTop);
    gl.uniform1f(blend.u("uNear"), frozen ? 0 : 1);
    // On a phone the date is under the stage: the stallion melts into the track above it.
    gl.uniform1f(blend.u("uFoot"), w < 900 && !frozen && clock > CHARGE ? stageTop + stageH : 0);
    tex(pages[1].tex);
    gl.bindVertexArray(quad);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    tex(art);
    common(dust);
    gl.bindVertexArray(points);
    for (const f of here) if (f.l.depth > 0.6) kick(f, 0, N);
    gl.uniform1f(dust.u("uDpr"), dpr);
    gl.uniform1f(dust.u("uMode"), 2);
    gl.uniform4f(dust.u("uFrom"), 0, 0, 1, lit);
    gl.drawArrays(gl.POINTS, 0, w < 900 ? 28 : 60);
  };

  let pace = 1 / 60, slow = 0, frames = 0;
  /** Too many slow frames: draw a little less fine, in at most three steps. */
  const watch = (took: number) => {
    if (!took || took > 250) return;
    if (took > 24) slow++;
    if (++frames < 75) return;
    if (slow > 25 && fine > 0.55 && dpr > 1) {
      fine *= 0.8;
      measure();
    }
    slow = frames = 0;
  };
  const draw = (now: number) => {
    raf = 0;
    if (!started || !seen || lost) return;
    const took = last ? now - last : 0;
    // An uneven frame moves everyone nearly as far as the ones before it, so that nobody jerks.
    pace += (Math.min(0.05, took ? took / 1000 : pace) - pace) * 0.25;
    const dt = pace;
    last = now;
    watch(took);
    clock = (clock + dt) % SCENE;
    const step = dt * (PACE[0] + (PACE[1] - PACE[0]) * smooth(clamp((clock - NEXT) / 2)) + (PACE[2] - PACE[1]) * smooth(clamp((clock - ALL) / 2)));
    t += step;
    ran += step * (SPEED[0] + (SPEED[1] - SPEED[0]) * smooth(clamp((clock - NEXT) / 3.2)) + (SPEED[2] - SPEED[1]) * smooth(clamp((clock - LEAD) / 3)) - 700 * smooth(clamp((clock - ALL) / 3)));
    look();
    const ease = Math.min(1, dt * 4);
    lean[0] += (aim[0] - lean[0]) * ease;
    lean[1] += (aim[1] * 0.6 - lean[1]) * ease;
    scroll += (clamp((window.scrollY - y0) / Math.max(1, h)) - scroll) * Math.min(1, dt * 14);
    paint();
    if (!root.hasAttribute("data-live")) root.setAttribute("data-live", ""); // only once there is a picture
    raf = requestAnimationFrame(draw);
  };
  const go = () => {
    if (raf || !started || !seen || lost) return;
    last = 0;
    raf = requestAnimationFrame(draw);
  };
  measure();
  // Everything is drawn once unseen: the first picture is the slow one.
  if (!gl.isContextLost()) {
    look();
    paint();
    gl.flush();
  }
  const ro = new ResizeObserver(measure);
  for (const e of [root, stage]) ro.observe(e);
  // Rests while the hero is scrolled away.
  const io = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    go();
  });
  io.observe(root);
  const onLost = () => {
    lost = true;
    root.removeAttribute("data-live"); // the still picture shows again
    onGone();
  };
  canvas.addEventListener("webglcontextlost", onLost);

  return {
    start(skipOpening = false) {
      if (started) return;
      started = true;
      if (skipOpening) clock = 0.3;
      look();
      go();
    },
    still() {
      frozen = true;
      t = 10.5; // the whole group together
      look();
      root.setAttribute("data-live", "");
      paint();
    },
    dispose() {
      cancelAnimationFrame(raf);
      raf = 0;
      started = false;
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("webglcontextlost", onLost);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
