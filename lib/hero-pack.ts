import { body, flow, gait, hold, restOf, WAVE, type Piece } from "@/lib/hero-run";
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
  /** When it joins and leaves, in seconds of a round. */
  joins: number;
  leaves: number;
  /** Where its feet meet the ground, and half the width of its shadow; none in the air. */
  foot?: [number, number, number];
  depth: number;
};
// Back to front, as in the logo.
const PACK: Who[] = [
  { id: "eagle", parts: ["eagle"], joins: 0.1, leaves: 12.3, depth: 0.2 },
  { id: "elephant", parts: ["elephantFar", "elephant"], joins: 0.45, leaves: 12.9, foot: [560, 868, 300], depth: 0.25 },
  { id: "deer", parts: ["deerFar", "deerLeg", "deerFore", "deer", "deerNear"], joins: 0, leaves: 12.2, foot: [1140, 800, 190], depth: 0.3 },
  { id: "manD", parts: ["~manDLeg", "manDLeg", "manD"], joins: 1.25, leaves: 12.3, foot: [1300, 985, 90], depth: 0.4 },
  { id: "green", parts: ["~greenLeg", "greenLeg", "green"], joins: 1.4, leaves: 12.45, foot: [1010, 895, 80], depth: 0.42 },
  { id: "man", parts: ["~manLeg", "manLeg", "man"], joins: 1.75, leaves: 12.75, foot: [395, 945, 90], depth: 0.45 },
  { id: "cap", parts: ["~capLeg", "capLeg", "cap"], joins: 1.6, leaves: 12.65, foot: [800, 945, 90], depth: 0.5 },
  { id: "tiger", parts: ["tigerFar", "tiger", "tigerNear"], joins: 0.7, leaves: 12.85, foot: [520, 1030, 230], depth: 0.65 },
  { id: "turtle", parts: ["turtle"], joins: 0.9, leaves: 12.9, foot: [520, 1160, 190], depth: 0.8 },
  { id: "lady", parts: ["ladyFar", "lady", "ladyLeg"], joins: 1.5, leaves: 12.5, foot: [890, 1166, 110], depth: 0.85 },
  { id: "horse", parts: ["horseHind", "horseFore", "horse", "horseNear"], joins: 2.2, leaves: 11.8, foot: [1500, 1166, 330], depth: 1 },
];
const ROUND = 13.2; // seconds from one start to the next
const JOIN = 2.2; // seconds a runner takes to reach its place
const COMES = 2.7; // and the stallion, to reach the front
const NET = 10; // size of the net's squares

const HEAD = `#version 300 es
precision highp float;precision highp int;
uniform vec2 uRes;uniform vec4 uStage,uPack;uniform float uT,uLit;
float hash(vec2 v){return fract(sin(dot(v,vec2(41.3,289.1)))*43758.5453);}
float noise(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
`;
const FULL = `#version 300 es
in vec2 a;out vec2 p;uniform vec2 uRes;
void main(){p=vec2(a.x*.5+.5,.5-a.y*.5)*uRes;gl_Position=vec4(a,0.,1.);}`;

/* The logo's night: deep purple, a track you can just make out, and its streaks of light rushing past.
   uStage: left, top and scale of the group on screen. uPack: half its width, how present it is, ground covered. */
const BACK = `${HEAD}
in vec2 p;out vec4 o;uniform vec2 uLean;uniform vec3 uShade[11];uniform float uFlare,uEnd;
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
  vec3 col=vec3(.152,.0,.185);
  col+=vec3(.12,.0,.2)*exp(-dot((v-vec2(${MID}.,760.))/vec2(hw*1.25,560.),(v-vec2(${MID}.,760.))/vec2(hw*1.25,560.)));
  col+=vec3(.05,.0,.09)*(noise(vec2((v.x+run*.05)*.0016,v.y*.004))-.4);
  /* far lights of the stadium, out of focus */
  vec2 g=vec2((v.x+run*.09)/150.,(v.y+40.)/120.),id=floor(g),f=(fract(g)-.5)*vec2(150.,120.)-(vec2(hash(id),hash(id+3.))-.5)*vec2(80.,60.);
  float h=hash(id+9.),far=smoothstep(560.,60.,v.y);
  col+=step(.42,h)*mix(vec3(.5,.1,.8),vec3(.55,.75,.1),step(.9,h))*smoothstep(26.*h,10.*h,length(f))*.17*far*(.6+.4*sin(uT*(1.+h)+h*40.));
  /* the track */
  float deep=clamp((v.y-690.)/480.,0.,2.),floor_=smoothstep(640.,900.,v.y);
  float streak=noise(vec2((v.x+run*(.45+.55*deep))*.0045/(.5+deep),v.y*.11/(.5+deep)));
  col+=floor_*vec3(.16,.02,.26)*(.25+.75*streak)*(.35+.4*deep);
  for(int i=0;i<4;i++){float a=float(i),ly=800.+a*70.+a*a*17.;col+=vec3(.42,.12,.66)*.24*floor_*smoothstep(1.5+a*.6,.3,abs(v.y-ly));}
  for(int i=0;i<11;i++){vec3 s=uShade[i];if(s.z>0.){vec2 d=(v-s.xy)/vec2(s.z,s.z*.1+7.);col*=1.-.6*exp(-dot(d,d));}}
  /* the blades of light */
  for(int i=0;i<15;i++){
    float a=float(i),k=uT*(.3+.2*hash(vec2(a,1.)))+hash(vec2(a,2.)),n=floor(k),z=fract(k);
    vec2 r=vec2(hash(vec2(a,n)),hash(vec2(n,a+9.)));
    float lime=mod(a,2.),R=hw*3.+500.,L=(150.+210.*r.x)*(.7+.3*on),y=170.+mod(a*397.+r.y*120.,980.);
    vec3 b=blade(v,vec2(${MID}.+R*(.5-z),y),L,(lime>.5?7.:4.5)+5.*r.y,.05,lime>.5?vec3(.9,1.,.05):vec3(.86,.42,1.),lime>.5?vec3(.18,.62,.0):vec3(.46,.0,.85));
    col+=b*(.3+.7*on)*smoothstep(0.,.1,z)*smoothstep(1.,.9,z);
  }
  /* the glowing line they run on, white where the hooves strike */
  float line=${FLOOR}.+14.+10.*sin(v.x*.0021+.6)-pow((v.x-${MID}.)/hw,2.)*16.,dl=abs(v.y-line),span=exp(-pow((v.x-${MID}.)/(hw*1.05),4.))*on;
  float hot=.45+.55*noise(vec2((v.x+run)*.006,3.));
  col+=span*(vec3(.75,.15,1.)*exp(-dl/5.)*hot*1.1+vec3(.5,.0,.8)*exp(-dl/34.)*.55*hot+vec3(1.,.75,1.)*exp(-dl/2.2)*pow(hot,3.));
  col+=uFlare*vec3(.5,.12,.75)*exp(-length((v-vec2(1500.,1000.))*vec2(.7,1.))/420.);
  col*=mix(.2,1.,uLit);
  float alpha=smoothstep(uEnd,uEnd-170.,q.y)*smoothstep(0.,.2,uT);
  o=vec4(col*alpha,alpha);
}`;

/* One piece on its net. w: how much each limb holds this knot; m: which way and how far it waves, and how late. */
const LAYER_V = `${HEAD}
in vec2 a;in vec4 w;in vec3 m;out vec2 q;
uniform vec2 uShift,uFrom,uP[16],uQ[16],uMid;uniform float uSize,uTurn,uWave,uMirror;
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
  vec2 r=v-uMid;v=uMid+vec2(r.x*cos(uTurn)-r.y*sin(uTurn),r.x*sin(uTurn)+r.y*cos(uTurn));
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

/* Particles. uMode 0: sparks struck by a runner, 1: the glowing dust behind it. */
const DUST_V = `#version 300 es
in vec4 s;in vec2 k;uniform vec2 uRes;uniform vec4 uStage,uFrom;uniform float uT,uDpr,uSpeed,uMode;out vec3 c;out float f;
void main(){
  float K=uStage.z,z=uFrom.z,size,a=s.x*6.2832,life=fract(uT*s.z*(uMode>.5?.75:1.25)+s.w);vec2 q;
  if(uMode>.5){
    q=uFrom.xy+z*vec2((s.y-.5)*300.-life*uSpeed*.55,-8.-life*(30.+90.*s.y)+16.*sin(a));
    size=z*(60.+150.*life+50.*s.y)*K;f=smoothstep(0.,.18,life)*pow(1.-life,1.6)*.17;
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
  if(uMode>.5){a=smoothstep(.5,0.,d)*f;t=mix(vec3(.55,.1,.9),vec3(.85,.4,1.),c.y);}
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
  if (!gl.getProgramParameter(p, gl.LINK_STATUS))
    throw new Error("hero shader: " + gl.getAttachedShaders(p)!.map((s) => gl.getShaderInfoLog(s)).join(" "));
  const at = new Map<string, WebGLUniformLocation | null>();
  const u = (n: string) => {
    if (!at.has(n)) at.set(n, gl.getUniformLocation(p, n));
    return at.get(n)!;
  };
  return { p, u };
}

const load = (src: string) =>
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
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: true, powerPreference: "high-performance" });
  if (!gl) return null;
  const image = await load("/hero/pack-layers.webp");
  const back = program(gl, FULL, BACK), layer = program(gl, LAYER_V, LAYER_F), dust = program(gl, DUST_V, DUST_F);

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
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

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  let w = 0, h = 0, dpr = 1, y0 = 0, frozen = false;
  let left = 0, top = 0, unit = 1; // where the logo's 0,0 is on the page, and the size of one of its pixels
  let half = 1; // half the screen's width, in the logo's pixels
  const measure = () => {
    const r = root.getBoundingClientRect(), s = stage.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = r.width;
    h = r.height;
    y0 = r.top + window.scrollY;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    // As tall as the stage, unless the screen is too narrow for the whole group.
    unit = Math.min(s.height / (BOTTOM - TOP), w / (w < 900 ? 1880 : 1960));
    left = w / 2 - MID * unit;
    top = s.top - r.top + (s.height - (BOTTOM - TOP) * unit) * 0.55 - TOP * unit;
    half = w / 2 / unit;
    if (frozen) paint();
  };

  const aim = [0, 0], lean = [0, 0];
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    aim[0] = (e.clientX / window.innerWidth) * 2 - 1;
    aim[1] = (e.clientY / window.innerHeight) * 2 - 1;
  };
  window.addEventListener("pointermove", onMove, { passive: true });

  let raf = 0, last = 0, t = 0, scroll = 0, started = false, seen = true, lost = false;
  const shade = new Float32Array(PACK.length * 3), now = new Float32Array(32);
  const SPEED = 900;

  /** Where each one is: how far from its place in the logo, how big, and whether it is there at all. */
  const race = () =>
    PACK.map((l, i) => {
      if (t < l.joins) return { l, x: 0, y: 0, size: 1, on: false };
      const c = (t - l.joins) % ROUND, off = Math.max(0, c - (l.leaves - l.joins));
      // In the group everyone gains a little ground, then loses it again.
      const sway = Math.sin(t * (0.6 + i * 0.05) + i * 1.9) * (l.id === "horse" ? 16 : 9);
      if (l.id === "horse") {
        // Through the group to the front; at the end out past us, larger and larger.
        const come = clamp(c / COMES), past = clamp(off / 1.9);
        const x = -(1 - Math.pow(come, 0.8) * (2 - come) ** 0.2) * (half + 1150);
        return { l, x: x + sway + Math.pow(past, 2.1) * (half + 1500), y: past * past * 210, size: 0.86 + 0.14 * smooth(come) + Math.pow(past, 1.5) * 1.35, on: past < 1 };
      }
      const from = Math.pow(1 - clamp(c / JOIN), 2.3) * (half + 1150);
      return { l, x: sway - from + off * (300 + half * 0.5) + off * off * (300 + half * 0.8), y: 0, size: 1, on: true };
    });

  const paint = () => {
    const lit = clamp((t - 0.05) / 0.75), at = race(), c = t % ROUND;
    const on = smooth(clamp(c / 2)) * (1 - smooth(clamp((c - 12.1) / 1.1)));
    const since = t < 2.2 ? -1 : ((t - 2.2) % ROUND) - COMES * 0.85;
    const common = (s: { p: WebGLProgram; u: (n: string) => WebGLUniformLocation | null }) => {
      gl.useProgram(s.p);
      gl.uniform2f(s.u("uRes"), w, h);
      gl.uniform4f(s.u("uStage"), left, top, unit, 0);
      gl.uniform4f(s.u("uPack"), 960, on, t * SPEED, dpr);
      gl.uniform1f(s.u("uT"), t);
      gl.uniform1f(s.u("uLit"), lit);
    };
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    const all = at.map((f, i) => {
      const { l } = f, x = f.x + lean[0] * (l.depth * 26 - 6), y = f.y + lean[1] * (l.depth * 9 - 3) + scroll * l.depth * 34;
      shade.set(f.on && l.foot ? [l.foot[0] + x, l.foot[1] + y + 6, l.foot[2] * f.size] : [0, 0, 0], i * 3);
      return { ...f, x, y };
    });
    common(back);
    gl.bindVertexArray(quad);
    gl.uniform2f(back.u("uLean"), lean[0], lean[1] - scroll * 5);
    gl.uniform3fv(back.u("uShade"), shade);
    gl.uniform1f(back.u("uFlare"), frozen || since < 0 ? 0 : Math.exp(-2.2 * since));
    gl.uniform1f(back.u("uEnd"), (h - top) / unit);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    const here = all.filter((f) => f.on && Math.abs(f.x) < half + 1600);
    const cast = (f: (typeof here)[number], mirror: boolean) => {
      const { l } = f, b = body(l.id, t), foot = l.foot ?? [1390, 330, 0];
      gl.uniform1f(layer.u("uMirror"), mirror ? 1 : 0);
      gl.uniform2f(layer.u("uFrom"), foot[0], foot[1]);
      gl.uniform2f(layer.u("uShift"), f.x, f.y + (mirror ? -b.up * 0.4 : b.up) * f.size);
      gl.uniform1f(layer.u("uSize"), f.size);
      gl.uniform1f(layer.u("uTurn"), (b.rock * Math.PI) / 180);
      gl.uniform2f(layer.u("uMid"), b.mid[0], b.mid[1]);
      gl.uniform1f(layer.u("uWave"), WAVE[l.id] ?? 8.4);
      gl.uniform1f(layer.u("uFade"), 1);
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
      if (!l.foot || l.id === "turtle") return;
      const big = (l.foot[2] / 330) * f.size;
      gl.uniform1f(dust.u("uDpr"), dpr);
      gl.uniform1f(dust.u("uSpeed"), SPEED);
      gl.uniform1f(dust.u("uMode"), mode);
      gl.uniform4f(dust.u("uFrom"), l.foot[0] + f.x - 120 * big, l.foot[1] + f.y, 0.4 + 0.75 * big, lit * (l.id === "horse" ? 1 : 0.6));
      gl.drawArrays(gl.POINTS, 0, Math.round(count * Math.min(1, 0.25 + big * 0.8)));
    };
    common(layer);
    for (const f of here) if (f.l.foot && f.l.foot[1] > 1100 && f.size < 1.1) cast(f, true);
    common(dust);
    gl.bindVertexArray(points);
    for (const f of here) kick(f, 1, 60);
    common(layer);
    for (const f of here) cast(f, false);
    common(dust);
    gl.bindVertexArray(points);
    for (const f of here) if (f.l.depth > 0.6) kick(f, 0, N);
  };

  const draw = (now: number) => {
    raf = 0;
    if (!started || !seen || lost) return;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
    last = now;
    t += dt;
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
      if (skipOpening) t = 2;
      go();
    },
    still() {
      frozen = true;
      t = 8.1; // the whole group together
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
