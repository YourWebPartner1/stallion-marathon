import sheet from "@/lib/hero-layers.json";

/**
 * Brings the poster artwork to life on the home page (components/hero.tsx). Every figure is its
 * own layer, standing at its own depth in front of an empty
 * stadium, and a small WebGL shader moves each one: the stallion gallops, the eagle flaps, the
 * tiger bounds. The layers part with the mouse and the scroll.
 *
 * The opening: the stadium lights come on, the figures rush in from the far end of the track and
 * the stallion lands last in a burst of dust.
 */

const W = 1122;
const H = 1402;
/** The part of the picture that fills the stage: from just above the eagle to under the hoof. */
const TOP = 46;

type Layer = {
  id: keyof typeof sheet.layers;
  /** Where it stands: it grows and leans from this point (picture pixels). */
  foot: [number, number];
  /** 0 = far away with the stadium, 1 = nearest. */
  depth: number;
  /** Violet haze over figures further off. */
  haze: number;
  /** Seconds into the opening when it sets off. */
  enters: number;
  /** On wide screens the group spreads out: sideways shift, downward shift, size. */
  wide: [number, number, number];
  /** May step over the date band (wide screens). */
  over: boolean;
};

// Back to front; the order is also the shader's `uId`.
const LAYERS: Layer[] = [
  { id: "eagle", foot: [345, 200], depth: 0.5, haze: 0, enters: 0.2, wide: [-140, 14, 1.12], over: false },
  { id: "deer", foot: [1040, 610], depth: 0.2, haze: 0.22, enters: 0.3, wide: [48, 0, 1.12], over: false },
  { id: "elephant", foot: [130, 610], depth: 0.25, haze: 0.12, enters: 0.35, wide: [-128, 0, 1.16], over: false },
  { id: "man", foot: [265, 610], depth: 0.36, haze: 0.05, enters: 0.45, wide: [-84, 0, 1.12], over: false },
  { id: "woman", foot: [430, 820], depth: 0.5, haze: 0, enters: 0.52, wide: [-44, 0, 1.08], over: false },
  { id: "tiger", foot: [200, 1030], depth: 0.76, haze: 0, enters: 0.62, wide: [-58, 0, 1.1], over: true },
  { id: "horse", foot: [700, 1130], depth: 1, haze: 0, enters: 0.86, wide: [22, 4, 1.05], over: true },
  { id: "turtle", foot: [90, 1095], depth: 0.85, haze: 0, enters: 0.74, wide: [0, 0, 1.05], over: true },
];
const RUSH = 0.62; // seconds each figure takes to arrive
const LANDS = LAYERS[6].enters + RUSH * 0.62;

const HEAD = `#version 300 es
precision highp float;
uniform vec2 uRes;uniform vec4 uStage;uniform vec2 uBand;uniform float uT,uOver,uLit;
const vec2 S=vec2(${W}.,${H}.);
float hash(vec2 v){return fract(sin(dot(v,vec2(41.3,289.1)))*43758.5453);}
float noise(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float below(vec2 p){float l=uBand.x+uBand.y*(1.-p.x/uRes.x);return smoothstep(l-.75,l+.75,p.y);}
/* light trails sweeping round the track; side -1 = the far half, 1 = the near half */
vec3 trails(vec2 q,float side){
  vec3 c=vec3(0.);
  for(int i=0;i<3;i++){
    float fi=float(i),cy=660.+fi*55.,R=600.+fi*170.+22.*sin(uT*.7+fi*2.);
    vec2 d=(q-vec2(540.,cy))*vec2(1.,2.5+fi*.3);
    float L=length(d),head=fract(atan(d.y,d.x)/6.2832+uT*(.21+.04*fi)+fi*.37);
    float tail=pow(1.-head,6.)*smoothstep(0.,.012,head);
    float line=exp(-abs(L-R)/(2.+15.*tail))+.35*exp(-abs(L-R)/44.);
    c+=(i==1?vec3(.62,.16,1.):vec3(.8,1.,.08))*line*tail*1.5*smoothstep(-20.,20.,(q.y-cy)*side);
  }
  return c;
}
`;

const FULL = `#version 300 es
in vec2 a;out vec2 p;uniform vec2 uRes;
void main(){p=vec2(a.x*.5+.5,.5-a.y*.5)*uRes;gl_Position=vec4(a,0.,1.);}`;

/* The empty stadium. */
const BACK = `${HEAD}
in vec2 p;out vec4 o;uniform sampler2D uPlate;uniform vec2 uLean;uniform float uFlash;
void main(){
  vec2 q0=(p-uStage.xy)*(S.x/uStage.z)+vec2(0.,${TOP}.);
  vec2 v=q0+uLean*vec2(16.,10.);
  float inside=min(v.x,S.x-v.x);
  /* past the picture's sides the stadium carries on, out of focus */
  vec3 wide=mix(vec3(.07,.02,.13),vec3(.2,.055,.33),smoothstep(60.,420.,v.y));
  wide=mix(wide,vec3(.33,.09,.47),smoothstep(420.,720.,v.y)*(.55+.45*noise(v*.006+vec2(uT*.25,0.))));
  float out0=max(-v.x,v.x-S.x),stand=150.-out0*.34;
  float n=floor(v.x/46.);
  vec2 lc=vec2(mod(v.x,46.)-23.,v.y-stand-9.*sin(n*2.4));
  float on=smoothstep(hash(vec2(n,3.))*.7,hash(vec2(n,3.))*.7+.12,uLit);
  wide+=vec3(.8,.62,1.)*on*(.55+.45*noise(vec2(n*3.1,uT*1.6)))*(smoothstep(11.,4.,length(lc))*.55+.5*exp(-length(lc)/20.));
  vec2 row=vec2(v.x/15.+.5*mod(floor(v.y/13.),2.),v.y/13.),fan=fract(row)-.5;
  float seat=hash(floor(row));
  wide+=mix(vec3(.62,.3,.85),vec3(.95,.6,.9),seat)*smoothstep(.42,.1,length(fan))*seat*seat*.5*smoothstep(stand+30.,stand+90.,v.y)*smoothstep(430.,300.,v.y);
  vec3 col=mix(wide,texture(uPlate,clamp(v/S,0.,1.)).rgb,smoothstep(4.,150.,inside));
  /* the painted trails glow in turn, the lamps glitter, cameras flash in the crowd */
  vec2 e=(v-vec2(600.,700.))*vec2(1.,1.35);
  float run=pow(.5+.5*sin(atan(e.y,e.x)*2.-uT*3.4+length(e)*.004),5.);
  float hot=smoothstep(.42,.95,max(col.r,col.b));
  col+=col*hot*run*1.3+vec3(.75,1.,.05)*hot*run*smoothstep(.2,.6,col.g-col.b)*.7;
  float lamp=smoothstep(.55,.95,min(col.r,col.b))*smoothstep(290.,200.,v.y);
  col+=lamp*vec3(.9,.8,1.)*(.2+.9*pow(noise(floor(v/9.)+floor(uT*7.)),4.));
  vec2 cell=floor(v/vec2(13.,11.));
  col+=step(.996,hash(cell+floor(uT*5.)))*smoothstep(380.,330.,v.y)*smoothstep(170.,215.,v.y)*smoothstep(7.,0.,length(v-(cell+.5)*vec2(13.,11.)))*vec3(1.2,1.1,1.3)*step(330.,abs(v.x-560.));
  /* dust over the track */
  float puff=noise(vec2(q0.x*.011+uT*.9,q0.y*.013+uT*1.7))*noise(vec2(q0.x*.027-uT*1.3,q0.y*.03+uT*2.2));
  col+=smoothstep(760.,1060.,q0.y)*smoothstep(-420.,0.,q0.x)*puff*vec3(.62,.3,.78)*.8;
  /* lights out, then on, bank by bank */
  float bank=smoothstep(0.,.35,uLit*1.4-abs(v.x-560.)/1500.);
  col*=mix(.1,1.,bank*(.85+.15*step(.35,noise(vec2(uT*26.,1.)))+.15*smoothstep(.9,1.,uLit)));
  col+=trails(q0,-1.)*uLit+vec3(.75,.5,1.)*uFlash*exp(-length((q0-vec2(660.,1000.))*vec2(1.,1.5))/420.);
  float alpha=smoothstep(-6.,70.,q0.y)*(1.-below(p));
  if(uOver>.5)alpha*=smoothstep(uStage.x-uStage.z*.86,uStage.x-uStage.z*.2,p.x);
  alpha*=smoothstep(0.,.2,uT);
  o=vec4(col*alpha,alpha);
}`;

/* One figure: a rectangle from the sheet, placed at its depth. */
const LAYER_V = `#version 300 es
in vec2 a;out vec2 p,q;
uniform vec2 uRes,uFoot,uShift;uniform vec4 uStage,uAt;uniform float uScale;
void main(){
  q=uAt.xy-70.+(a*.5+.5)*(uAt.zw+140.);
  vec2 Q=uFoot+(q-uFoot)*uScale+uShift;
  p=uStage.xy+(Q-vec2(0.,${TOP}.))*uStage.z/${W}.;
  gl_Position=vec4(p.x/uRes.x*2.-1.,1.-p.y/uRes.y*2.,0.,1.);
}`;
const LAYER_F = `${HEAD}
in vec2 p,q;out vec4 o;
uniform sampler2D uSheet,uParts;uniform vec4 uAt;uniform vec2 uPos;uniform float uFade,uHaze,uCan;uniform int uId;
const vec2 SH=vec2(${sheet.sheet[0]}.,${sheet.sheet[1]}.);
vec2 turn(vec2 q,vec2 c,float a){return vec2(-(q.y-c.y),q.x-c.x)*a;}
/* how far a point of this figure has moved, in picture pixels */
vec2 move(vec2 q){
  vec3 b=texture(uParts,clamp(q/S,0.,1.)).rgb;
  vec2 m=vec2(0.);
  float w=q.x*.021-q.y*.012+uT*7.;
  vec2 blow=b.b*vec2(9.*sin(w*1.3),14.*sin(w)+6.*sin(w*2.1+1.));
  if(uId==6){                                             /* the stallion and his rider */
    float g=uT*8.2;
    m=vec2(5.*sin(g*.5),-22.*sin(g))+(q-vec2(760.,560.))*.045*(.5+.5*sin(g+.6))+turn(q,vec2(720.,700.),.026*sin(g+1.1));
    m+=smoothstep(420.,150.,q.y)*vec2(5.*sin(g+2.),13.*sin(g+.9));
    float l1=b.r*smoothstep(720.,1100.,q.y),l2=b.g*smoothstep(820.,1040.,q.y);
    m+=l1*(vec2(24.*sin(g+1.7),-58.*sin(g+.4))+(q-vec2(660.,1000.))*.16*sin(g+.4));
    m+=l2*vec2(-26.*sin(g+1.2),52.*sin(g+.4));
    m+=smoothstep(560.,440.,q.x)*smoothstep(820.,980.,q.y)*vec2(-26.*sin(g+2.6),-18.*sin(g+2.));
    m+=blow;
  }else if(uId==5){                                       /* the tiger */
    float t=uT*6.4+1.;
    m=vec2(7.*cos(t),-21.*sin(t))+(q-vec2(220.,740.))*.055*sin(t+.5)+turn(q,vec2(200.,800.),.02*cos(t));
    m+=smoothstep(800.,980.,q.y)*vec2(0.,38.*sin(t+mix(.3,2.6,smoothstep(262.,292.,q.x))));
  }else if(uId==7){                                       /* the tortoise, in no hurry */
    float s=uT*2.3;
    m=vec2(7.*sin(s*.5),-3.*abs(sin(s)))+smoothstep(110.,155.,q.x)*vec2(4.*sin(s*.5),5.*sin(s*.7));
    m+=smoothstep(1050.,1090.,q.y)*vec2(6.*sin(s+q.x*.06),0.);
  }else if(uId==0){                                       /* the eagle beats from the shoulders */
    float f=uT*4.2,x=q.x-375.,span=max(abs(x)-45.,0.)*sign(x);
    m=vec2(9.*sin(uT*.8),12.*sin(uT*1.1)+9.*cos(f));
    m+=vec2(-span*.09*(.5+.5*sin(f+.4)),-abs(span)*(x<0.?.2:.24)*(sin(f)*.85+.12));
  }else if(uId==1){                                       /* the deer leaps */
    float t=uT*5.;m=vec2(-7.*cos(t),-22.*sin(t))+turn(q,vec2(1040.,500.),.05*cos(t));
  }else if(uId==2){                                       /* the elephant sways, trunk high */
    float t=uT*2.6;m=vec2(6.*sin(t),-6.*abs(sin(t)))+turn(q,vec2(90.,600.),.02*sin(t))+b.b*turn(q,vec2(180.,410.),.16*sin(uT*1.9));
    m+=smoothstep(480.,600.,q.y)*vec2(0.,14.*sin(t+q.x*.03));
  }else{                                                  /* the runners */
    float r=(uId==3?uT*8.8:uT*9.4+2.)*.5;vec2 c=uId==3?vec2(260.,600.):vec2(430.,760.);
    m=vec2(6.*sin(r),-17.*abs(sin(r)))+turn(q,c,.045*sin(r))+blow*float(uId==4);
    if(uId==4)m+=smoothstep(560.,640.,q.y)*smoothstep(400.,350.,q.x)*vec2(-10.*sin(r*2.),16.*sin(r*2.));
  }
  return m;
}
vec4 pick(vec2 v,float lod){
  vec2 r=v-uAt.xy;
  if(r.x<-22.||r.y<-22.||r.x>uAt.z+22.||r.y>uAt.w+22.)return vec4(0.);
  return textureLod(uSheet,(uPos+r)/SH,lod);
}
void main(){
  vec2 m=move(q);m=move(q-m);m=move(q-m);
  vec2 v=q-m;
  vec2 r=clamp(v-uAt.xy,vec2(-22.),uAt.zw+22.);
  vec4 t=pick(v,0.);
  float k=S.x/uStage.z;if(k>1.6)t=mix(t,pick(v,1.),clamp(k-1.6,0.,1.));
  vec3 col=mix(t.rgb,vec3(.3,.1,.45)*t.a,uHaze);
  col*=mix(.16,1.,uLit)*(1.+.1*sin(uT*3.4+q.x*.006));
  /* a soft shadow on whatever stands behind */
  float sh=pick(v-vec2(-16.,18.),3.2).a*.42+pick(v-vec2(-8.,9.),2.2).a*.2;
  float a=(t.a+sh*(1.-t.a))*uFade;
  float keep=mix(1.,uCan*uOver,below(p));
  o=vec4(col*uFade,a)*keep;
}`;

/* The near half of the light trails passes in front of everyone. */
const FRONT = `${HEAD}
in vec2 p;out vec4 o;
void main(){
  vec2 q=(p-uStage.xy)*(S.x/uStage.z)+vec2(0.,${TOP}.);
  o=vec4(trails(q,1.)*uLit*(1.-below(p))*.8*(uOver>.5?smoothstep(uStage.x-uStage.z*.6,uStage.x-uStage.z*.2,p.x):1.),0.);
}`;

const DUST_V = `#version 300 es
in vec4 s;in vec2 k;uniform vec2 uRes;uniform vec4 uStage;uniform float uT,uDpr,uBurst;out vec2 c;out float f;
void main(){
  float K=uStage.z/${W}.,a=s.x*6.2832,life,sp;vec2 from;
  if(uBurst>=0.){                                         /* the stallion lands */
    life=clamp(uBurst*(.75+s.z*.5),0.,1.);from=vec2(655.,1110.);sp=(.3+s.y)*1500.*(1.-.45*life);
  }else{life=fract(uT*s.z+s.w);from=k.y<.5?vec2(655.,1085.):k.y<1.5?vec2(170.,1015.):vec2(470.,960.);sp=(.35+s.y)*560.;}
  vec2 q=from+vec2(cos(a)*sp*life,-abs(sin(a))*sp*life*.85+640.*life*life);
  vec2 px=uStage.xy+(q-vec2(0.,${TOP}.))*K;
  gl_Position=vec4(px.x/uRes.x*2.-1.,1.-px.y/uRes.y*2.,0.,1.);
  gl_PointSize=(1.5+k.x*k.x*(uBurst>=0.?20.:9.)*(.4+life))*uDpr*clamp(K*1.9,.7,1.6);
  c=vec2(k.x,s.y);f=smoothstep(0.,.05,life)*pow(1.-life,1.3);
}`;
const DUST_F = `#version 300 es
precision mediump float;in vec2 c;in float f;out vec4 o;
void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,c.x>.75?.1:.32,d)*f*(c.x>.75?.5:.95);
vec3 t=c.y>.84?vec3(.86,1.,.12):c.y>.5?vec3(.74,.36,.95):vec3(.33,.13,.42);o=vec4(t*a,a);}`;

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

/** A picture, unpacked away from the page's own work where the browser can. */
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
/** Arrives fast, runs a little past its place and settles. */
const arrive = (x: number, over: number) => 1 + (over + 1) * Math.pow(x - 1, 3) + over * Math.pow(x - 1, 2);

const HERO_PICTURES = ["/hero/poster-plate.webp", "/hero/poster-layers.webp", "/hero/poster-parts.png"];

/**
 * Loads the scene for the hero `root`: `stage` is the box the artwork fills, `band` the date band.
 * Nothing shows until `start` is called; `start(true)` skips the opening. Null where the browser has
 * no real graphics card to draw with: the still picture stays, instead of a jerky one.
 */
export async function loadHeroPoster(root: HTMLElement, canvas: HTMLCanvasElement, stage: HTMLElement, band: HTMLElement, onGone: () => void) {
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "high-performance", failIfMajorPerformanceCaveat: true });
  if (!gl) return null;
  const pictures = Promise.all(HERO_PICTURES.map(load));
  pictures.catch(() => {});
  const back = program(gl, FULL, BACK);
  const layer = program(gl, LAYER_V, LAYER_F);
  const front = program(gl, FULL, FRONT);
  const dust = program(gl, DUST_V, DUST_F);
  await compiled(gl, [back, layer, front, dust]);
  const images = await pictures;
  // Asked last: the answer has to wait for whatever the card is still busy with.
  const card = gl.getExtension("WEBGL_debug_renderer_info");
  if (card && /swiftshader|llvmpipe|softpipe|basic render/i.test(String(gl.getParameter(card.UNMASKED_RENDERER_WEBGL)))) return null;

  images.forEach((img, i) => {
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, i === 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (i === 1) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, i === 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  });

  const quad = gl.createVertexArray();
  gl.bindVertexArray(quad);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const N = 240;
  const seeds = new Float32Array(N * 6);
  for (let i = 0; i < N; i++) seeds.set([Math.random(), Math.random(), 0.45 + Math.random() * 0.55, Math.random(), Math.random(), i % 5 < 3 ? 0 : i % 5 === 3 ? 1 : 2], i * 6);
  const points = gl.createVertexArray();
  gl.bindVertexArray(points);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);
  for (const [name, size, at] of [
    ["s", 4, 0],
    ["k", 2, 16],
  ] as const) {
    const l = gl.getAttribLocation(dust.p, name);
    gl.enableVertexAttribArray(l);
    gl.vertexAttribPointer(l, size, gl.FLOAT, false, 24, at);
  }

  gl.useProgram(back.p);
  gl.uniform1i(back.u("uPlate"), 0);
  gl.useProgram(layer.p);
  gl.uniform1i(layer.u("uSheet"), 1);
  gl.uniform1i(layer.u("uParts"), 2);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  let w = 0, h = 0, dpr = 1, over = 0, y0 = 0;
  let box = [0, 0, 1];
  let line = [0, 0];
  // How finely it is drawn. The box on the page never changes, only the dots inside it.
  let fine = 1, stale = false, resting = false;
  const measure = () => {
    stale = false;
    const r = root.getBoundingClientRect(), s = stage.getBoundingClientRect(), b = band.getBoundingClientRect();
    // At most about two and a half million dots, so very large screens stay smooth too.
    dpr = Math.min(window.devicePixelRatio || 1, 1.75, Math.sqrt(2.6e6 / Math.max(1, r.width * r.height))) * fine;
    w = r.width;
    h = r.height;
    y0 = r.top + window.scrollY;
    const cw = Math.round(w * dpr), ch = Math.round(h * dpr);
    // Setting the size wipes the picture, so only when it is a new one.
    if (canvas.width !== cw) canvas.width = cw;
    if (canvas.height !== ch) canvas.height = ch;
    box = [s.left - r.left, s.top - r.top, s.width];
    line = [b.top - r.top, parseFloat(getComputedStyle(band).getPropertyValue("--slant")) || 0];
    over = getComputedStyle(stage).getPropertyValue("--over").trim() === "1" ? 1 : 0;
  };
  measure();
  // Measured just before the next picture is drawn, so there is never an empty one in between.
  const ro = new ResizeObserver(() => {
    stale = true;
    if (resting) paint();
  });
  for (const e of [root, stage, band]) ro.observe(e);

  const aim = [0, 0], lean = [0, 0];
  let mouse = false;
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    mouse = true;
    aim[0] = (e.clientX / window.innerWidth) * 2 - 1;
    aim[1] = (e.clientY / window.innerHeight) * 2 - 1;
  };
  window.addEventListener("pointermove", onMove, { passive: true });

  const common = (s: { p: WebGLProgram; u: (n: string) => WebGLUniformLocation | null }, t: number, lit: number, sx: number, sy: number) => {
    gl.useProgram(s.p);
    gl.uniform2f(s.u("uRes"), w, h);
    gl.uniform4f(s.u("uStage"), box[0] + sx, box[1] + sy, box[2], 0);
    gl.uniform2f(s.u("uBand"), line[0], line[1]);
    gl.uniform1f(s.u("uT"), t);
    gl.uniform1f(s.u("uOver"), over);
    gl.uniform1f(s.u("uLit"), lit);
  };

  let raf = 0, last = 0, t = 0, scroll = 0, started = false, seen = true, lost = false;
  let pace = 1 / 60, frames = 0, spent = 0;
  // The pace before the last step down, and whether stepping down has been found not to help.
  let before = 0, settled = false;
  /** Too slow: draw a little less fine, step by step. Still too slow at the end: rest on the finished picture. */
  const watch = (took: number) => {
    if (!took || took > 400) return;
    spent += took;
    // About every half second, sooner where each frame takes long.
    if (++frames < 5 || (frames < 24 && spent < 450)) return;
    const mean = spent / frames;
    frames = spent = 0;
    if (before && mean > before * 0.88) {
      // The processor is the slow part, not the drawing: back to the finer picture.
      fine = Math.min(1, fine / 0.8);
      stale = settled = true;
    }
    before = 0;
    if (mean > 42 && t > 4 && (settled || fine <= 0.5)) resting = true;
    else if (mean > 25 && fine > 0.5 && !settled) {
      before = mean;
      fine = Math.max(0.5, fine * (mean > 45 ? 0.6 : 0.8));
      stale = true;
    }
  };
  const draw = (now: number) => {
    raf = 0;
    if (!started || !seen || lost || resting) return;
    const took = last ? now - last : 0;
    last = now;
    watch(took);
    // An uneven frame moves everyone nearly as far as the ones before it, so that nobody jerks.
    pace += (Math.min(0.05, took ? took / 1000 : pace) - pace) * 0.25;
    const dt = pace;
    t += dt;
    const ease = Math.min(1, dt * 4);
    // The view drifts by itself, more so where there is no mouse to lean with.
    const drift = mouse ? 0.3 : 0.75;
    lean[0] += (aim[0] + Math.sin(t * 0.55) * drift - lean[0]) * ease;
    lean[1] += (aim[1] * 0.6 + Math.sin(t * 0.41 + 1) * drift * 0.5 - lean[1]) * ease;
    scroll += (clamp((window.scrollY - y0) / Math.max(1, h)) - scroll) * Math.min(1, dt * 14);
    paint();
    raf = requestAnimationFrame(draw);
  };
  const paint = () => {
    if (stale) measure();
    const lit = clamp((t - 0.05) / 0.75);
    const since = t - LANDS;
    const hit = since > 0 ? Math.exp(-6 * since) : 0;
    const sx = Math.sin(since * 47) * hit * 5, sy = Math.cos(since * 41) * hit * 9;

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindVertexArray(quad);
    common(back, t, lit, sx * 0.4, sy * 0.4);
    gl.uniform2f(back.u("uLean"), lean[0], lean[1] - scroll * 6);
    gl.uniform1f(back.u("uFlash"), hit * 0.8);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    common(layer, t, lit, sx, sy);
    LAYERS.forEach((l, i) => {
      const x = clamp((t - l.enters) / RUSH);
      if (x <= 0) return;
      const horse = l.id === "horse";
      const e = arrive(x, horse ? 1.9 : 0.9);
      const [dx, dy, size] = over ? l.wide : [0, 0, 1];
      const near = 1 + scroll * l.depth * 0.3;
      // From the far end of the track to its own place.
      const far = 0.22, scale = (far + (1 - far) * e) * size * near;
      const tx = l.foot[0] + dx, ty = l.foot[1] + dy;
      const fx = 610 + (tx - 610) * e, fy = 520 + (ty - 520) * e;
      const { at, sheet: pos } = sheet.layers[l.id];
      gl.uniform1i(layer.u("uId"), i);
      gl.uniform2f(layer.u("uFoot"), l.foot[0], l.foot[1]);
      gl.uniform2f(layer.u("uShift"), fx - l.foot[0] + lean[0] * (l.depth * 40 - 8), fy - l.foot[1] + lean[1] * (l.depth * 18 - 4) + scroll * l.depth * 60);
      gl.uniform1f(layer.u("uScale"), scale);
      gl.uniform4f(layer.u("uAt"), at[0], at[1], at[2], at[3]);
      gl.uniform2f(layer.u("uPos"), pos[0], pos[1]);
      gl.uniform1f(layer.u("uFade"), clamp(x * 5));
      gl.uniform1f(layer.u("uHaze"), l.haze);
      gl.uniform1f(layer.u("uCan"), l.over ? 1 : 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    });

    common(front, t, lit, sx, sy);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    if (since > -0.1) {
      common(dust, t, lit, sx, sy);
      gl.bindVertexArray(points);
      gl.uniform1f(dust.u("uDpr"), dpr);
      gl.uniform1f(dust.u("uBurst"), -1);
      gl.drawArrays(gl.POINTS, 0, over ? N : N / 2);
      if (since > 0 && since < 1.4) {
        gl.uniform1f(dust.u("uBurst"), since);
        gl.drawArrays(gl.POINTS, 0, N);
      }
    }
  };
  const go = () => {
    if (raf || !started || !seen || lost || resting) return;
    last = 0;
    raf = requestAnimationFrame(draw);
  };
  // Everything is drawn once unseen, then wiped: the first picture is the slow one.
  if (!gl.isContextLost()) {
    t = LANDS + 0.2;
    paint();
    t = 0;
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.flush();
  }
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
      if (skipOpening) t = 4;
      root.setAttribute("data-live", skipOpening ? "late" : ""); // late: it fades in over the still picture
      go();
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
