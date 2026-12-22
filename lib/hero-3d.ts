import * as THREE from "three";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * The hero's running scene built from real 3D meshes (Three.js): the stallion and his rider,
 * the runners, the white tiger, the bearded dragon and the turtle. Cel-shaded paint with ink
 * outlines, so they sit with the illustrated skyline behind them.
 *
 * Every figure keeps the joints, swings and timings of the drawn scene (components/hero-scene.tsx):
 * a joint swings between angles a and b, one full swing every T seconds, offset by phase p.
 * Figures are modelled in the drawing's own units (y down, ground at 0, facing right), inside a
 * root that is flipped upright, so the numbers match the SVG one for one.
 */

type Paint = { light: string; mid: string; shade: string };
const INK = "#160b33";

const VERTEX = /* glsl */ `
  varying vec3 vN;
  varying vec3 vP;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vN = normalize(normalMatrix * normal);
    vec4 p = modelViewMatrix * vec4(position, 1.0);
    vP = p.xyz;
    gl_Position = projectionMatrix * p;
  }`;

// Painted light: a soft shadow ramp, a crisp lit band and a small highlight, plus the evening around
// them: warm sunset light on the edges, violet bounce from the road, and haze on the far row.
const FRAGMENT = /* glsl */ `
  uniform vec3 uLight, uMid, uShade;
  uniform float uGloss;
  uniform float uHaze;
  uniform vec2 uHazeZ;
  #ifdef USE_PATTERN
    uniform sampler2D uMap;
    uniform vec3 uMark;
  #endif
  varying vec3 vN;
  varying vec3 vP;
  varying vec2 vUv;
  const vec3 L = vec3(-0.45, 0.62, 0.64);
  float band(float e, float x) { float w = max(fwidth(x), 0.01); return smoothstep(e - w, e + w, x); }
  void main() {
    vec3 n = normalize(vN);
    if (!gl_FrontFacing) n = -n;
    float d = dot(n, normalize(L));
    float lit = band(0.42, d);
    float body = smoothstep(-0.32, -0.06, d);
    vec3 col = mix(mix(uShade, uMid, body), uLight, lit);
    // a little form inside the lit band too
    col *= mix(0.94, 1.0, smoothstep(0.42, 0.85, d) + (1.0 - lit));
    #ifdef USE_PATTERN
      float m = texture2D(uMap, vUv).a;
      col = mix(col, uMark * mix(0.7, 1.0, body), m);
    #endif
    float s = pow(max(dot(n, normalize(normalize(L) + vec3(0.0, 0.0, 1.0))), 0.0), 60.0);
    col = mix(col, vec3(1.0), band(0.55, s) * uGloss);
    float edge = 1.0 - max(n.z, 0.0);
    float sun = band(0.62, edge) * smoothstep(0.0, 0.5, dot(n.xy, normalize(vec2(-0.55, 0.6))));
    col = mix(col, vec3(1.0, 0.74, 0.5), sun * 0.42);
    float rim = band(0.72, edge) * band(0.1, dot(n, vec3(0.55, 0.3, 0.0)));
    col = mix(col, vec3(0.93, 0.86, 1.0), rim * 0.3);
    col = mix(col, vec3(0.42, 0.31, 0.84), smoothstep(0.2, 1.0, -n.y) * 0.22);
    // a fine dark line where a form turns away, so every limb and muscle reads on its own
    col = mix(col, uShade * 0.55, band(0.9, edge) * 0.75);
    col = mix(col, vec3(0.73, 0.65, 0.93), uHaze * (1.0 - smoothstep(uHazeZ.x, uHazeZ.y, vP.z)));
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }`;

/** Materials and shared pieces for one canvas. */
class Studio {
  readonly ink: THREE.ShaderMaterial;
  private paints = new Map<string, THREE.ShaderMaterial>();
  readonly px = { value: 1.4 };
  readonly res = { value: new THREE.Vector2(1, 1) };
  /** How far the back row fades into the evening air, and over which depths. */
  readonly haze = { value: 0 };
  readonly hazeZ = { value: new THREE.Vector2(-720, -600) };

  constructor() {
    // Outline: the same shape pushed out along its normals by a fixed number of screen pixels.
    this.ink = new THREE.ShaderMaterial({
      vertexShader: /* glsl */ `
        uniform float uPx;
        uniform vec2 uRes;
        void main() {
          vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          vec3 n = normalize(normalMatrix * normal);
          vec2 nc = (projectionMatrix * vec4(n, 0.0)).xy;
          float l = length(nc);
          if (l > 1e-5) clip.xy += (nc / l) * uPx * 2.0 / uRes * clip.w;
          gl_Position = clip;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uInk;
        void main() {
          gl_FragColor = vec4(uInk, 1.0);
          #include <colorspace_fragment>
        }`,
      uniforms: { uPx: this.px, uRes: this.res, uInk: { value: new THREE.Color(INK) } },
      side: THREE.BackSide,
      depthWrite: false,
    });
  }

  paint(p: Paint, gloss = 0.6, pattern?: { map: THREE.Texture; mark: string }) {
    const key = `${p.light}${p.mid}${p.shade}${gloss}${pattern ? pattern.map.uuid + pattern.mark : ""}`;
    let m = this.paints.get(key);
    if (!m) {
      m = new THREE.ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        defines: pattern ? { USE_PATTERN: "" } : {},
        uniforms: {
          uLight: { value: new THREE.Color(p.light) },
          uMid: { value: new THREE.Color(p.mid) },
          uShade: { value: new THREE.Color(p.shade) },
          uGloss: { value: gloss },
          uHaze: this.haze,
          uHazeZ: this.hazeZ,
          ...(pattern ? { uMap: { value: pattern.map }, uMark: { value: new THREE.Color(pattern.mark) } } : {}),
        },
        side: THREE.DoubleSide,
      });
      this.paints.set(key, m);
    }
    return m;
  }

  dispose() {
    this.ink.dispose();
    this.paints.forEach((m) => m.dispose());
  }
}

/* ------------------------------------------------------------------ paints */

/** Mixes two #rrggbb colours as they look on screen. */
const mix = (a: string, b: string, f: number) => {
  const ch = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.round(ch(a, i) + (ch(b, i) - ch(a, i)) * f).toString(16).padStart(2, "0")).join("")}`;
};
const tone = (c: string): Paint => ({ light: mix(c, "#ffffff", 0.22), mid: c, shade: mix(c, "#1e1146", 0.5) });

const SKINS: Paint[] = [
  { light: "#d39864", mid: "#a5683c", shade: "#6a3d24" },
  { light: "#b07a4c", mid: "#84512e", shade: "#4f2e1b" },
  { light: "#e6b080", mid: "#bf8250", shade: "#82502e" },
  { light: "#c48a59", mid: "#975e37", shade: "#5e3720" },
];
const HORSE: Paint = { light: "#ffffff", mid: "#e6e8f1", shade: "#a6a9c2" };
const HORSE_FAR: Paint = { light: "#bdb4e2", mid: "#a397d0", shade: "#776aab" };
const MANE: Paint = { light: "#ffffff", mid: "#e9e2fb", shade: "#b4a6e4" };
const HOOF: Paint = { light: "#4b3d7d", mid: "#261a4c", shade: "#130a29" };
const VIOLET = tone("#4a2ba3");
const NAVY = tone("#3b1f8e");
const GOLD: Paint = { light: "#ffe07a", mid: "#f2b705", shade: "#a87400" };
const WHITE: Paint = { light: "#ffffff", mid: "#f1eff8", shade: "#b5aed0" };
const BOOT: Paint = { light: "#4d3e7c", mid: "#231945", shade: "#100a24" };
const TAN = tone("#c9925a");
const DARK: Paint = { light: "#3a2f5c", mid: "#1b1430", shade: "#0c0818" };
const FUR: Paint = { light: "#ffffff", mid: "#eeeef6", shade: "#a9a9c4" };
const PINK = tone("#d98a9e");
const BLUE = tone("#7fc3ee");
const DRAGON: Paint = { light: "#f6d796", mid: "#d79a49", shade: "#97591f" };
const DRAGON_DARK: Paint = { light: "#c98a3c", mid: "#8d5a24", shade: "#55320f" };
const TURTLE: Paint = { light: "#c3e29b", mid: "#7fae6a", shade: "#3f6b3c" };
const SHELL: Paint = { light: "#a9d277", mid: "#5f9a4f", shade: "#2b5a33" };
const CREAM = tone("#e8dca0");

type Kit = { top: string; shorts: string; shoe: string; hair: string; skin: number; bib: string; trim: string };
const KITS: Kit[] = [
  { top: "#e4572e", shorts: "#1e1146", shoe: "#ffffff", hair: "#1b1222", skin: 0, bib: "108", trim: "#ffffff" },
  { top: "#f2b705", shorts: "#3b1f8e", shoe: "#ffffff", hair: "#21140f", skin: 2, bib: "42", trim: "#1e1146" },
  { top: "#ffffff", shorts: "#4a2ba3", shoe: "#f2b705", hair: "#1b1222", skin: 1, bib: "314", trim: "#4a2ba3" },
  { top: "#1f8a9e", shorts: "#1e1146", shoe: "#f2b705", hair: "#3a2216", skin: 3, bib: "77", trim: "#ffffff" },
  { top: "#c23b8f", shorts: "#1e1146", shoe: "#ffffff", hair: "#1b1222", skin: 2, bib: "250", trim: "#f2b705" },
  { top: "#6d4bd1", shorts: "#1e1146", shoe: "#ffffff", hair: "#3a2216", skin: 0, bib: "19", trim: "#f2b705" },
];

/* --------------------------------------------------------------- textures */

function patternTexture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#000";
  c.strokeStyle = "#000";
  draw(c);
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

/** Tiger stripes for a body turned along x: u runs round the body (0 = the near side, 0.25 = the back), v along it. */
const tigerStripes = () =>
  patternTexture(512, 256, (c) => {
    const stripe = (v: number, u0: number, u1: number, w: number, wave: number) => {
      c.beginPath();
      const steps = 24;
      const pts: [number, number][] = [];
      for (let i = 0; i <= steps; i++) {
        const f = i / steps;
        const u = u0 + (u1 - u0) * f;
        const taper = Math.sin(Math.PI * Math.min(1, f * 1.15)) * w + 1.2;
        pts.push([u * 512, v * 256 + Math.sin(f * Math.PI * 2.2) * wave - taper / 2]);
      }
      for (let i = steps; i >= 0; i--) {
        const f = i / steps;
        const u = u0 + (u1 - u0) * f;
        const taper = Math.sin(Math.PI * Math.min(1, f * 1.15)) * w + 1.2;
        pts.push([u * 512, v * 256 + Math.sin(f * Math.PI * 2.2) * wave + taper / 2]);
      }
      c.moveTo(...pts[0]);
      for (const p of pts) c.lineTo(...p);
      c.fill();
    };
    const rows = [0.12, 0.2, 0.27, 0.34, 0.41, 0.48, 0.55, 0.62, 0.69, 0.76, 0.83, 0.88];
    rows.forEach((v, i) => {
      const len = i % 2 ? 0.3 : 0.38;
      // Each stripe crosses the back from the near side to the far side; the belly stays white.
      stripe(v, -0.16 + (i % 3) * 0.02, 0.25 + len * 0.6, 7 + (i % 3) * 2, 3);
      stripe(v, 1 - 0.16 + (i % 3) * 0.02, 1.25, 7 + (i % 3) * 2, 3);
    });
  });

/** Rings round a tube (u along it): tiger tail with a black tip, or leg stripes. */
const rings = (marks: [number, number][], tip = 0) =>
  patternTexture(256, 32, (c) => {
    for (const [u, w] of marks) c.fillRect(u * 256 - w / 2, 0, w, 32);
    if (tip) c.fillRect((1 - tip) * 256, 0, tip * 256, 32);
  });

/** Bands across a limb (v along it). */
const bands = (marks: [number, number][]) =>
  patternTexture(32, 256, (c) => {
    for (const [v, w] of marks) c.fillRect(0, v * 256 - w / 2, 32, w);
  });

const shellPlates = () =>
  patternTexture(512, 256, (c) => {
    c.lineWidth = 7;
    c.lineJoin = "round";
    const hex = (x: number, y: number, r: number) => {
      c.beginPath();
      for (let i = 0; i <= 6; i++) {
        const a = (Math.PI / 3) * i + Math.PI / 6;
        const px = x + Math.cos(a) * r;
        const py = y + Math.sin(a) * r * 0.85;
        if (i) c.lineTo(px, py);
        else c.moveTo(px, py);
      }
      c.stroke();
    };
    for (let row = 0; row < 4; row++) for (let col = 0; col < 9; col++) hex(col * 64 + (row % 2) * 32, 30 + row * 60, 34);
    c.lineWidth = 4;
    c.beginPath();
    for (let x = 0; x <= 512; x += 22) {
      c.moveTo(x, 200);
      c.lineTo(x, 256);
    }
    c.stroke();
  });

const dots = () =>
  patternTexture(256, 128, (c) => {
    for (let i = 0; i < 90; i++) {
      c.beginPath();
      c.arc((i * 73) % 256, (i * 37 + (i % 5) * 11) % 128, 2.2 + (i % 3), 0, Math.PI * 2);
      c.fill();
    }
  });

/* --------------------------------------------------------------- geometry */

/** A rounded limb hanging straight down (+y) from its pivot: radius r1 at the top, r2 at the bottom. */
function limb(len: number, r1: number, r2: number, bulge = 0) {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 6; i++) {
    const a = -Math.PI / 2 + (i / 6) * (Math.PI / 2);
    pts.push(new THREE.Vector2(Math.cos(a) * r1, Math.sin(a) * r1));
  }
  for (let i = 1; i < 8; i++) {
    const f = i / 8;
    pts.push(new THREE.Vector2(r1 + (r2 - r1) * f + Math.sin(f * Math.PI) * bulge, len * f));
  }
  for (let i = 0; i <= 6; i++) {
    const a = (i / 6) * (Math.PI / 2);
    pts.push(new THREE.Vector2(Math.cos(a) * r2, len + Math.sin(a) * r2));
  }
  pts[0].x = 0.001;
  pts[pts.length - 1].x = 0.001;
  return new THREE.LatheGeometry(pts, 24);
}

/** A body of revolution lying along x: [radius, position along x] pairs from back to front. */
function barrel(profile: [number, number][], segments = 28) {
  const geo = new THREE.LatheGeometry(
    profile.map(([r, t]) => new THREE.Vector2(Math.max(r, 0.001), t)),
    segments,
  );
  geo.rotateZ(-Math.PI / 2);
  return geo;
}

const ball = (w = 20, h = 14) => new THREE.SphereGeometry(1, w, h);

const svgShapes = new Map<string, THREE.Shape[]>();
function shapesOf(d: string) {
  let s = svgShapes.get(d);
  if (!s) {
    const data = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`);
    s = data.paths.flatMap((p) => SVGLoader.createShapes(p));
    svgShapes.set(d, s);
  }
  return s;
}

/** A flat drawing given thickness, its two faces softly rounded. */
function slab(d: string, depth: number, bevel = Math.min(3, depth * 0.35)) {
  const geo = new THREE.ExtrudeGeometry(shapesOf(d), {
    depth: Math.max(0.5, depth - bevel * 2),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: Math.min(bevel, 2),
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.translate(0, 0, -Math.max(0.5, depth - bevel * 2) / 2);
  return geo;
}

/** A strand that thins from r0 at its root to r1 at its tip: mane hair, tail hair. */
function strand(points: [number, number, number][], r0: number, r1: number, seg = 18) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const geo = new THREE.TubeGeometry(curve, seg, 1, 8, false);
  const pos = geo.getAttribute("position");
  const v = new THREE.Vector3();
  const c = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    const f = i / seg;
    curve.getPointAt(f, c);
    const r = r1 + (r0 - r1) * Math.pow(1 - f, 0.8);
    for (let j = 0; j <= 8; j++) {
      const k = i * 9 + j;
      v.fromBufferAttribute(pos, k).sub(c).multiplyScalar(r).add(c);
      pos.setXYZ(k, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

const bibMaps = new Map<string, THREE.Texture>();
/** The race number pinned to a runner's vest. */
function bibMap(n: string) {
  let t = bibMaps.get(n);
  if (!t) {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 112;
    const c = canvas.getContext("2d")!;
    c.fillStyle = "#ffffff";
    c.beginPath();
    c.roundRect(4, 4, 120, 104, 12);
    c.fill();
    c.fillStyle = "#f2b705";
    c.fillRect(4, 4, 120, 22);
    c.fillStyle = "#1e1146";
    c.font = `900 ${n.length > 2 ? 52 : 62}px system-ui, sans-serif`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(n, 64, 70);
    c.strokeStyle = "#1e1146";
    c.lineWidth = 5;
    c.beginPath();
    c.roundRect(4, 4, 120, 104, 12);
    c.stroke();
    t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    bibMaps.set(n, t);
  }
  return t;
}

let shadowTex: THREE.Texture | null = null;
/** A soft round shadow on the road. */
function shadowMap() {
  if (!shadowTex) {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const c = canvas.getContext("2d")!;
    const g = c.createRadialGradient(64, 64, 4, 64, 64, 64);
    g.addColorStop(0, "rgba(0,0,0,1)");
    g.addColorStop(0.55, "rgba(0,0,0,0.55)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
    shadowTex = new THREE.CanvasTexture(canvas);
  }
  return shadowTex;
}

function tube(points: [number, number, number][], r: number, closed = false) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)), closed);
  return new THREE.TubeGeometry(curve, 24, r, 8, closed);
}

/* -------------------------------------------------------------------- rig */

type Tick = (t: number) => void;

/** 0 → 1 → 0 with CSS ease-in-out, `dur` seconds each way, started `offset` seconds early. */
const wave = (t: number, dur: number, offset: number) => {
  const u = (t + offset) / dur;
  const k = Math.floor(u);
  let f = u - k;
  if (k % 2) f = 1 - f;
  return 0.5 - 0.5 * Math.cos(Math.PI * f);
};
const frac = (p: number) => ((p % 1) + 1) % 1;
const RAD = Math.PI / 180;

/** A node in drawing units: `o` is its pivot in its parent's coordinates. */
type Node = THREE.Object3D & { o: [number, number] };

class Rig {
  ticks: Tick[] = [];
  outlines: THREE.Mesh[] = [];
  /**
   * Parts in one layer share one outline round their joint silhouette (a leg is one shape, not
   * a doll's pieces); separate layers keep the line between them (an arm across the body).
   */
  layer = 0;
  constructor(readonly studio: Studio) {}

  next() {
    this.layer++;
  }

  node(parent: THREE.Object3D, x = 0, y = 0): Node {
    const n = new THREE.Object3D() as Node;
    const po = (parent as Node).o ?? [0, 0];
    n.position.set(x - po[0], y - po[1], 0);
    n.o = [x, y];
    parent.add(n);
    return n;
  }

  /** A fresh frame at (x, y): its children count from there. */
  frame(parent: THREE.Object3D, x: number, y: number): Node {
    const n = this.node(parent, x, y);
    n.o = [0, 0];
    return n;
  }

  /** Swings its children round (x, y) between a and b degrees; one full swing takes T seconds. */
  J(parent: THREE.Object3D, x: number, y: number, a: number, b: number, T: number, p = 0): Node {
    const n = this.node(parent, x, y);
    const off = frac(p) * T;
    this.ticks.push((t) => (n.rotation.z = (a + (b - a) * wave(t, T / 2, off)) * RAD));
    return n;
  }

  /** Moves its children up and down between a and b. */
  bob(parent: THREE.Object3D, a: number, b: number, T: number, p = 0): Node {
    const po = (parent as Node).o ?? [0, 0];
    const n = this.node(parent, po[0], po[1]);
    const off = frac(p) * T;
    this.ticks.push((t) => (n.position.y = a + (b - a) * wave(t, T / 2, off)));
    return n;
  }

  /** Adds a painted mesh with an ink outline at (x, y, z) in the parent's drawing coordinates. */
  add(
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    paint: Paint,
    at: [number, number, number?],
    opts: { s?: [number, number, number]; rz?: number; ry?: number; rx?: number; ink?: boolean; gloss?: number; pattern?: { map: THREE.Texture; mark: string } } = {},
  ) {
    const g = new THREE.Group();
    const po = (parent as Node).o ?? [0, 0];
    g.position.set(at[0] - po[0], at[1] - po[1], at[2] ?? 0);
    if (opts.s) g.scale.set(...opts.s);
    g.rotation.set(opts.rx ?? 0, opts.ry ?? 0, opts.rz ?? 0);
    const mesh = new THREE.Mesh(geo, this.studio.paint(paint, opts.gloss ?? 0.4, opts.pattern));
    mesh.renderOrder = this.layer * 2 + 1;
    g.add(mesh);
    if (opts.ink !== false) {
      const bare = new THREE.BufferGeometry();
      bare.setAttribute("position", geo.getAttribute("position"));
      if (geo.index) bare.setIndex(geo.index);
      const hull = mergeVertices(bare, 1e-3);
      hull.computeVertexNormals();
      const o = new THREE.Mesh(hull, this.studio.ink);
      o.renderOrder = this.layer * 2;
      g.add(o);
      this.outlines.push(o);
    }
    g.userData.part = true;
    parent.add(g);
    return g;
  }

  /** A limb from (x1, y1) to (x2, y2). */
  bone(parent: THREE.Object3D, from: [number, number], to: [number, number], r1: number, r2: number, paint: Paint, z = 0, bulge = 0, pattern?: { map: THREE.Texture; mark: string }) {
    const dx = to[0] - from[0];
    const dy = to[1] - from[1];
    return this.add(parent, limb(Math.hypot(dx, dy), r1, r2, bulge), paint, [from[0], from[1], z], { rz: Math.atan2(-dx, dy), pattern });
  }
}

/* ---------------------------------------------------------------- figures */

function runner(rig: Rig, parent: THREE.Object3D, T: number, p: number, kit: Kit, ponytail: boolean) {
  const skin = SKINS[kit.skin % SKINS.length];
  const far: Paint = { light: skin.mid, mid: skin.shade, shade: skin.shade };
  const top = tone(kit.top);
  const shorts = tone(kit.shorts);
  const hair = tone(kit.hair);
  const shoe = tone(kit.shoe);
  const root = rig.bob(parent, 0, -7, T / 2, p * 2);

  const leg = (ph: number, near: boolean) => {
    rig.next();
    const z = near ? 7 : -7;
    const sk = near ? skin : far;
    const hip = rig.J(root, 0, -86, 34, -48, T, ph);
    rig.add(hip, limb(46, 9.5, 5.6, 1.8), sk, [0, -88, z]);
    rig.add(hip, limb(19, 11.2, 10.4), near ? shorts : tone("#140b31"), [0, -95, z * 0.9]);
    const knee = rig.J(hip, 0, -43, 10, 108, T, ph + 0.25);
    rig.add(knee, limb(39, 6.4, 3.5, 2.4), sk, [0, -45, z]);
    rig.add(knee, limb(5, 4.1, 4), WHITE, [0, -13, z], { ink: false });
    const ankle = rig.J(knee, 0, -5, -8, 22, T, ph + 0.4);
    rig.add(ankle, ball(), near ? shoe : tone("#6e6890"), [7, -4, z], { s: [13.5, 5.6, 6.2] });
    rig.add(ankle, new THREE.CylinderGeometry(6.4, 6.4, 3, 16), near ? WHITE : tone("#4b4570"), [7.5, 1, z], { s: [2.2, 1, 1] });
    if (near) rig.add(ankle, tube([[1, -2, z + 5.4], [8, -4.5, z + 6.1], [16, -2.5, z + 4.6]], 1), tone(kit.shoe === "#ffffff" ? "#4a2ba3" : "#1e1146"), [0, 0, 0], { ink: false });
  };
  const arm = (ph: number, near: boolean) => {
    rig.next();
    const z = near ? 11 : -11;
    const sk = near ? skin : far;
    const sh = rig.J(root, 7, -137, 48, -42, T, ph);
    rig.add(sh, limb(28, 6, 4.4, 0.8), sk, [7, -139, z]);
    const el = rig.J(sh, 7, -110, -108, -64, T, ph);
    rig.add(el, limb(24, 4.6, 3.3), sk, [7, -111, z]);
    rig.add(el, ball(), sk, [7, -85, z], { s: [5, 5.4, 4.6] });
  };

  arm(p + 0.5, false);
  leg(p + 0.5, false);
  rig.next();
  // torso: chest forward, a singlet over it, shoulders and the bib
  rig.add(root, ball(24, 16), top, [5, -115, 0], { s: [14, 29, 11], rz: 0.17 });
  rig.add(root, ball(), skin, [8, -138, 0], { s: [9, 6, 12] });
  // vest trim round the arm hole and neck
  rig.add(root, new THREE.TorusGeometry(7.2, 1.1, 8, 24), tone(kit.trim), [9, -134, 4], { rx: 0.3, ry: 0.2, s: [1, 1.3, 1], ink: false });
  // race number pinned to the side of the vest, turned toward us
  const bib = new THREE.Mesh(new THREE.PlaneGeometry(14, 12.2), new THREE.MeshBasicMaterial({ map: bibMap(kit.bib) }));
  const bibAt = rig.node(root, 8, -112);
  bibAt.position.z = 11.2;
  bibAt.rotation.set(0, 0.35, 0.17);
  bibAt.scale.y = -1;
  bibAt.add(bib);
  rig.add(root, ball(), shorts, [1, -90, 0], { s: [13.5, 11, 11.5] });
  leg(p, true);
  rig.next();
  // neck and head
  rig.add(root, limb(13, 4.6, 5), skin, [12, -155, 0], { ink: false });
  rig.add(root, ball(24, 18), skin, [15.5, -162, 0], { s: [11.4, 12, 10.2] });
  rig.add(root, ball(), skin, [26.6, -159.4, 0], { s: [3.2, 2.6, 2.6], ink: false });
  rig.add(root, ball(), skin, [21, -153.5, 0], { s: [6, 3.2, 6], ink: false });
  rig.add(root, ball(), { ...skin, mid: skin.shade }, [11.5, -161, 9.6], { s: [2.2, 3.3, 1.4], ink: false });
  rig.add(root, ball(), WHITE, [22.4, -163, 8.4], { s: [2.5, 1.9, 1.2], ink: false, gloss: 0 });
  rig.add(root, ball(), DARK, [23.4, -163, 9.2], { s: [1.25, 1.5, 0.8], ink: false, gloss: 1 });
  rig.add(root, tube([[19.5, -167.6, 9.2], [22.5, -168.4, 9.4], [25.6, -167.6, 8.2]], 0.75), hair, [0, 0, 0], { ink: false });
  rig.add(root, tube([[22, -155.8, 8.4], [24, -156, 7.6], [25.6, -156.8, 6]], 0.55), { ...skin, mid: skin.shade, light: skin.shade }, [0, 0, 0], { ink: false });
  rig.add(root, ball(24, 16), hair, [12.6, -167, 0], { s: [12.4, 9.6, 11], rz: -0.25, gloss: 0.9 });
  if (ponytail) {
    const tail = rig.J(root, 4, -166, -10, 16, T / 2, p * 2);
    rig.bone(tail, [4, -167], [-20, -156], 4.6, 1.6, hair, 0);
    rig.add(root, new THREE.TorusGeometry(11.4, 1.4, 8, 32), tone(kit.top === "#ffffff" ? "#4a2ba3" : "#ffffff"), [14, -167, 0], { rx: Math.PI / 2, rz: -0.25, s: [1, 0.95, 1], ink: false });
  }
  arm(p, true);
}

function horse(rig: Rig, parent: THREE.Object3D) {
  const T = 0.56;
  const root = rig.frame(parent, 0, -158);
  const bob = rig.bob(root, 0, -12, T, 0.15);
  const body = rig.J(bob, 0, 10, -3, 3, T, 0.35);

  const leg = (x: number, y: number, p: number, hind: boolean, near: boolean) => {
    rig.next();
    const paint = near ? HORSE : HORSE_FAR;
    const z = near ? 19 : -19;
    const l1 = hind ? 56 : 54;
    const l2 = 50;
    const f = y + l1 + l2;
    const hip = rig.J(body, x, y, hind ? 44 : 36, hind ? -36 : -68, T, p);
    rig.add(hip, limb(l1 + 6, hind ? 19 : 15, 7.5, hind ? 3 : 2), paint, [x, y - 6, z]);
    if (hind) rig.add(hip, ball(), paint, [x - 4, y + l1 - 2, z], { s: [7.5, 7.5, 7], ink: false });
    const knee = rig.J(hip, x, y + l1, hind ? -2 : 0, hind ? -78 : 116, T, p + 0.25);
    rig.add(knee, limb(l2, 7, 5.6), paint, [x, y + l1, z]);
    rig.add(knee, ball(), paint, [x, f, z], { s: [7.6, 7.6, 7] });
    const ft = rig.J(knee, x, f, -6, hind ? 34 : 48, T, p + 0.35);
    rig.add(ft, limb(12, 6, 5.2), paint, [x + 1, f, z]);
    rig.add(ft, ball(), near ? MANE : HORSE_FAR, [x - 5, f + 7, z], { s: [5, 6.5, 7], ink: false });
    rig.add(ft, new THREE.CylinderGeometry(7.6, 10, 14, 18), HOOF, [x + 2, f + 18, z], { gloss: 0.9 });
    rig.add(ft, new THREE.CylinderGeometry(10.4, 10.4, 2.4, 18), near ? GOLD : HORSE_FAR, [x + 2, f + 25.6, z], { ink: false });
  };

  leg(-94, 18, 0.1, true, false);
  leg(80, 22, 0.55, false, false);

  // tail: streaming strands with some thickness
  rig.next();
  const tail = rig.J(body, -124, -40, -8, 8, T, 0.2);
  rig.add(tail, strand([[-112, -42, 0], [-124, -46, 0], [-136, -48, 0]], 9, 7), MANE, [0, 0, 0]);
  // long hair streaming back, each lock a beat behind the last
  const locks: [number, number, number, number][] = [
    [-6, 0, 0, 122], [0, 8, 5, 128], [5, 16, -5, 116], [10, 26, 3, 102], [-10, -6, -2, 106], [14, 34, 7, 88],
  ];
  locks.forEach(([dy, droop, z, len], i) => {
    const lock = rig.J(tail, -132, -46, -8, 8, T, 0.25 + i * 0.07);
    const x0 = -128;
    const y0 = -46 + dy * 0.25;
    const w = i % 2 ? 1 : -1;
    rig.add(
      lock,
      strand(
        [
          [x0, y0, z * 0.4],
          [x0 - len * 0.22, y0 - 9 + dy * 0.3, z * 0.8],
          [x0 - len * 0.48, y0 - 3 + dy * 0.6 + droop * 0.25 + w * 3, z],
          [x0 - len * 0.74, y0 + 2 + dy * 0.8 + droop * 0.6 - w * 4, z * 1.2],
          [x0 - len, y0 + 8 + dy + droop, z * 1.4],
        ],
        11 - (i % 3),
        1.2,
        24,
      ),
      MANE,
      [0, 0, 0],
    );
  });

  // barrel, quarters and chest
  rig.next();
  rig.add(
    body,
    barrel([
      [0, -124], [24, -119], [38, -108], [46, -92], [50, -70], [48, -46], [44, -20], [42, 6], [43, 30], [46, 54], [48, 76], [45, 96], [36, 110], [20, 119], [0, 123],
    ]),
    HORSE,
    [-12, -8, 0],
    { s: [1, 1, 0.74] },
  );
  rig.add(body, ball(28, 18), HORSE, [-98, -16, 0], { s: [43, 48, 38] });
  rig.add(body, ball(28, 18), HORSE, [80, -10, 0], { s: [35, 46, 35] });
  // muscle over the shoulder and the thigh, and the arch of the croup
  rig.add(body, ball(20, 14), HORSE, [60, -16, 4], { s: [24, 30, 32], rz: 0.4, ink: false });
  rig.add(body, ball(20, 14), HORSE, [-88, 4, 4], { s: [30, 34, 34], rz: -0.3, ink: false });
  // saddle cloth: a gold edge under navy, wrapped over the back, and the number
  // saddle cloth: wrapped round the barrel, navy over a gold edge, with the saddle on top
  const cloth = (r: number, len: number, arc: number) => {
    const g = new THREE.CylinderGeometry(r, r, len, 40, 1, true, -arc / 2, arc);
    g.rotateZ(Math.PI / 2);
    return g;
  };
  rig.add(body, cloth(49.2, 78, 3.7), GOLD, [14, -8, 0], { s: [1, 0.76, 1], ink: false, rx: Math.PI / 2, gloss: 0 });
  rig.add(body, cloth(49.8, 70, 3.45), NAVY, [14, -8, 0], { s: [1, 0.76, 1], ink: false, rx: Math.PI / 2, gloss: 0 });
  rig.add(body, ball(), tone("#2a1a12"), [24, -55, 0], { s: [22, 6, 20], gloss: 0.8 });

  // neck and head
  rig.next();
  const head = rig.J(body, 70, -42, -5, 5, T, 0.4);
  rig.bone(head, [60, -32], [126, -116], 31, 17, HORSE, 0);
  rig.add(head, ball(), HORSE, [138, -112, 0], { s: [15, 13, 13] });
  rig.bone(head, [138, -118], [176, -72], 15.5, 12.5, HORSE, 0);
  rig.add(head, ball(), HORSE, [148, -94, 0], { s: [15, 15, 14], ink: false });
  rig.add(head, ball(), HORSE, [177, -69, 0], { s: [12.5, 11.5, 11.5] });
  // ears
  for (const z of [-7, 7]) {
    rig.add(head, new THREE.ConeGeometry(5.2, 19, 12), z > 0 ? HORSE : HORSE_FAR, [131, -138, z], { rz: Math.PI - 0.18, s: [1, 1, 0.6] });
  }
  // mane: locks along the crest, lifting in the wind one after another
  rig.next();
  for (let i = 0; i < 9; i++) {
    const f = 0.1 + i * 0.1;
    const cx = 60 + 66 * f;
    const cy = -32 - 84 * f;
    const r = 31 - 14 * f;
    const x0 = cx - 0.79 * r * 0.8;
    const y0 = cy - 0.62 * r * 0.8;
    const len = 34 - i * 1.5 + (i % 2) * 5;
    const lock = rig.J(head, x0, y0, -7, 9, T, 0.3 + i * 0.06);
    // falls over the near side of the neck, its tip lifting away in the wind
    rig.add(
      lock,
      strand(
        [
          [x0 + 2, y0 - 2, r * 0.2],
          [x0 - len * 0.25, y0 + len * 0.15, r * 0.62],
          [x0 - len * 0.6, y0 + len * 0.28, r * 0.8],
          [x0 - len, y0 + len * 0.22, r * 0.75],
        ],
        7.5,
        0.8,
      ),
      MANE,
      [0, 0, 0],
    );
  }
  rig.add(head, strand([[64, -62, 0], [90, -94, 0], [120, -122, 0]], 9, 8), MANE, [0, 0, 0]);
  rig.add(head, slab("M131 -131 C138 -128 144 -122 146 -114 C141 -118 137 -120 133 -120 C136 -116 137 -112 136 -108 C132 -114 128 -120 131 -131 Z", 10), MANE, [0, 0, 6]);
  // eye, nostril, mouth
  rig.add(head, ball(), DARK, [151, -106, 12.6], { s: [4.4, 3.4, 2.4], rz: 0.5, gloss: 1 });
  rig.add(head, ball(), WHITE, [152.6, -107.6, 14.6], { s: [1.3, 1.3, 1], ink: false, gloss: 0 });
  rig.add(head, ball(), DARK, [182, -73, 8], { s: [3, 4.2, 2], rz: 0.4, ink: false, gloss: 0 });
  // bridle: browband, cheekpiece, noseband, bit ring and reins
  rig.add(head, tube([[131, -125, 11], [137, -121, 13], [143, -117, 12]], 2.1), VIOLET, [0, 0, 0]);
  rig.add(head, tube([[134, -123, 13], [149, -100, 15], [165, -76, 12.5]], 2.1), VIOLET, [0, 0, 0]);
  rig.add(head, tube([[159, -93, 0], [166, -95, 11], [176, -89, 13], [182, -80, 9], [186, -76, 0], [182, -80, -9], [176, -89, -13], [166, -95, -11], [159, -93, 0]], 2.2, true), VIOLET, [0, 0, 0]);
  rig.add(head, new THREE.TorusGeometry(3.8, 1.1, 8, 16), GOLD, [166, -72, 12], { ink: false, gloss: 1 });
  rig.add(head, tube([[104, -92, 16], [134, -82, 17], [164, -72, 13]], 1.3), tone("#2a1a12"), [0, 0, 0], { ink: false });

  // jockey: standing in the irons, crouched low over the withers
  rig.next();
  const bobJ = rig.bob(body, 0, 4, T, 0.65);
  // a touch toward us, so he reads in front of the mane
  const j = rig.node(bobJ, 0, 0);
  j.position.z = 8;
  const silk = VIOLET;
  rig.bone(j, [24, -48], [40, -27], 1.2, 1.2, tone("#2a1a12"), 30);
  rig.add(j, new THREE.TorusGeometry(5, 1.4, 8, 16), GOLD, [40, -24, 30], { s: [1.3, 0.7, 1], ink: false, gloss: 1 });
  rig.bone(j, [0, -82], [52, -66], 9.5, 7.5, WHITE, 16);
  rig.bone(j, [52, -66], [40, -28], 8.2, 6, BOOT, 24, 0.6);
  rig.add(j, limb(6, 9, 9), TAN, [52, -66, 24], { rz: Math.atan2(12, 38), ink: false });
  rig.add(j, ball(), BOOT, [43, -24, 26], { s: [9, 4.5, 6] });
  rig.next();
  rig.add(j, ball(24, 16), silk, [30, -97, 0], { s: [40, 14, 16], rz: -0.42 });
  for (const [x, y] of [[6, -86], [21, -95], [37, -102], [53, -108]]) {
    rig.add(j, new THREE.OctahedronGeometry(5, 0), GOLD, [x, y, 15], { s: [1, 1, 0.35], rz: -0.42, ink: false, gloss: 1 });
  }
  rig.next();
  rig.bone(j, [60, -112], [80, -98], 6.2, 5.2, silk, 14);
  rig.bone(j, [80, -98], [100, -93], 5, 4.2, silk, 14);
  rig.add(j, limb(4, 5, 5), GOLD, [95, -95, 14], { rz: Math.atan2(-20, 5), ink: false });
  rig.add(j, ball(), GOLD, [103, -92, 14], { s: [5.8, 5.6, 5.6] });
  rig.next();
  rig.add(j, ball(), SKINS[2], [91, -116, 0], { s: [11, 11, 10] });
  rig.add(j, ball(), DARK, [99, -117, 8], { s: [1.2, 1.3, 1], ink: false, gloss: 0 });
  rig.add(j, new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), silk, [89, -119, 0], { s: [13, 13, 12.5], rx: Math.PI, rz: 0.12 });
  rig.add(j, new THREE.BoxGeometry(12, 2.6, 16), silk, [103, -119, 0], { rz: 0.1 });
  rig.add(j, tube([[80, -131, 0], [92, -132, 2], [102, -124, 1]], 1.6), GOLD, [0, 0, 0], { ink: false });
  rig.add(j, tube([[82, -124, 12.5], [92, -127, 12], [99, -126, 9]], 1.4), DARK, [0, 0, 0], { ink: false });
  for (const z of [5, 11]) rig.add(j, ball(), BLUE, [96, -127, z], { s: [2.4, 2.4, 1.6], ink: false, gloss: 1 });

  leg(-94, 18, 0, true, true);
  leg(80, 22, 0.45, false, true);
}

let stripeMap: THREE.Texture | null = null;
let tailMap: THREE.Texture | null = null;
let legMap: THREE.Texture | null = null;
let plates: THREE.Texture | null = null;
let scales: THREE.Texture | null = null;
let dragonBands: THREE.Texture | null = null;

function tiger(rig: Rig, parent: THREE.Object3D) {
  const T = 0.62;
  stripeMap ??= tigerStripes();
  tailMap ??= rings([[0.12, 10], [0.28, 12], [0.44, 12], [0.6, 12], [0.74, 12]], 0.14);
  legMap ??= bands([[0.3, 14], [0.48, 14], [0.66, 12]]);
  const root = rig.frame(parent, 0, -76);
  const bob = rig.bob(root, 0, -12, T, 0.2);
  const body = rig.J(bob, 0, 0, -7, 7, T, 0.25);
  const STRIPE = "#1b1430";

  const leg = (x: number, p: number, hind: boolean, near: boolean) => {
    rig.next();
    const z = near ? 17 : -17;
    const paint = near ? FUR : HORSE_FAR;
    const pattern = near ? { map: legMap!, mark: STRIPE } : undefined;
    const hip = rig.J(body, x, 8, hind ? 60 : 56, hind ? -42 : -72, T, p);
    rig.add(hip, limb(hind ? 42 : 40, hind ? 16 : 12.5, 6.8, 2), paint, [x, 2, z], { pattern });
    const knee = rig.J(hip, x, 42, hind ? -4 : 0, hind ? -70 : 84, T, p + 0.25);
    rig.add(knee, limb(26, 6.6, 5.6), paint, [x, 42, z]);
    rig.add(knee, ball(), paint, [x + 4, 69, z], { s: [10.5, 6, 7.5] });
    if (near) for (const dx of [6, 10]) rig.add(knee, ball(), DARK, [x + dx, 69, z + 5.5], { s: [0.6, 3, 0.6], ink: false });
  };
  leg(-74, 0.06, true, false);
  leg(52, 0.56, false, false);

  rig.next();
  const tail = rig.J(body, -94, -10, -12, 12, T, 0.1);
  rig.add(tail, tube([[-92, -12, 0], [-110, -13, 0], [-126, -22, 0], [-140, -31, 0], [-152, -29, 0], [-162, -24, 0]], 4.6), FUR, [0, 0, 0], { pattern: { map: tailMap, mark: STRIPE } });

  rig.next();
  rig.add(
    body,
    barrel([
      [0, -92], [15, -88], [23, -79], [27, -64], [27, -40], [24.5, -12], [24, 14], [26, 40], [28, 58], [25, 74], [15, 85], [0, 90],
    ]),
    FUR,
    [-12, -7, 0],
    { s: [1, 1, 0.82], pattern: { map: stripeMap, mark: STRIPE } },
  );
  rig.add(body, ball(24, 16), FUR, [-78, -4, 0], { s: [24, 27, 22], ink: false, pattern: { map: stripeMap, mark: STRIPE } });

  rig.next();
  const head = rig.J(body, 64, -14, 6, -6, T, 0.3);
  rig.add(head, ball(24, 18), FUR, [74, -6, 0], { s: [16, 16, 22] });
  rig.add(head, ball(28, 20), FUR, [92, -20, 0], { s: [29, 25, 24] });
  rig.add(head, ball(), WHITE, [112, -8, 0], { s: [13, 10.5, 14] });
  rig.add(head, ball(), PINK, [122, -15, 0], { s: [4.2, 3.4, 4.6], gloss: 1 });
  for (const z of [-11, 11]) {
    rig.add(head, ball(), DARK, [z > 0 ? 82 : 78, -41, z], { s: [7.4, 7.4, 3.2] });
    if (z > 0) rig.add(head, ball(), PINK, [82.5, -40, z + 1.6], { s: [4, 4, 2], ink: false });
  }
  rig.add(head, ball(), BLUE, [101, -26, 19], { s: [4.4, 3, 2.4], gloss: 1 });
  rig.add(head, ball(), DARK, [102, -26, 21], { s: [1.6, 1.8, 1], ink: false });
  // forehead and cheek stripes
  for (const [x, y, z, r] of [[84, -42, 6, -0.2], [91, -44, 4, 0], [98, -42, 3, 0.25], [72, -20, 20, 0.9], [74, -10, 21, 1.1]] as const) {
    rig.add(head, ball(), DARK, [x, y, z], { s: [1.8, 7, 2.2], rz: r, ink: false, gloss: 0 });
  }
  for (const [x, y] of [[112, -8], [111, -4]]) rig.add(head, tube([[x, y, 13], [x + 12, y + 1, 15], [x + 22, y + 4, 12]], 0.45), WHITE, [0, 0, 0], { ink: false });
  // cheek ruff: white tufts swept back, a dark brow over the eye, a white chin and the nose bridge
  for (const z of [-17, 17]) {
    for (const [x, y, r] of [[70, -12, 2.2], [72, -2, 2.5], [76, 6, 2.8]] as const) {
      rig.add(head, new THREE.ConeGeometry(4.6, 15, 10), z > 0 ? FUR : HORSE_FAR, [x, y, z], { rz: r, s: [1, 1, 0.7] });
    }
  }
  rig.add(head, tube([[95, -31, 18], [100, -33, 19.5], [106, -31, 17]], 1.1), DARK, [0, 0, 0], { ink: false });
  rig.add(head, ball(), WHITE, [104, -1, 0], { s: [11, 6, 12] });
  rig.add(head, ball(), FUR, [113, -20, 0], { s: [11, 5, 7], rz: 0.45, ink: false });
  for (const [x, y, z] of [[115, -7, 11], [118, -6, 9], [116, -3, 10]] as const) rig.add(head, ball(), DARK, [x, y, z], { s: [0.8, 0.8, 0.6], ink: false });

  leg(-74, 0, true, true);
  leg(52, 0.5, false, true);
}

function dragon(rig: Rig, parent: THREE.Object3D) {
  const T = 0.5;
  scales ??= dots();
  const bob = rig.bob(parent, 0, -3, T / 2, 0);
  const leg = (x: number, p: number, hind: boolean, near: boolean) => {
    rig.next();
    const z = near ? 15 : -15;
    const paint = near ? DRAGON : DRAGON_DARK;
    const hip = rig.J(bob, x, -15, 52, -40, T, p);
    rig.add(hip, limb(hind ? 13 : 11, hind ? 5.6 : 4.6, 3), paint, [x, -17, z]);
    const knee = rig.J(hip, x, -5, -34, 12, T, p + 0.2);
    rig.add(knee, limb(8, 3, 2.2), paint, [x, -6, z]);
    rig.add(knee, ball(), paint, [x + 3, 1, z], { s: [5.4, 1.6, 4.4] });
    for (const dz of [-2.5, 0, 2.5]) rig.add(knee, new THREE.ConeGeometry(0.8, 4, 6), tone("#3a220c"), [x + 8.5, 1.4, z + dz], { rz: -Math.PI / 2 - 0.3, ink: false });
  };
  leg(-22, 0.5, true, false);
  leg(20, 0, false, false);
  rig.next();
  const tail = rig.J(bob, -30, -17, -7, 9, T * 1.6, 0);
  const tailBands = { map: (dragonBands ??= bands([[0.18, 18], [0.42, 18], [0.66, 18], [0.88, 14]])), mark: "#8d5a24" };
  rig.bone(tail, [-26, -18], [-74, -20], 7.4, 4.2, DRAGON, 0, 0, tailBands);
  const tail2 = rig.J(tail, -74, -19, -10, 12, T * 1.6, 0.2);
  rig.bone(tail2, [-74, -20], [-124, -31], 4.2, 1, DRAGON, 0, 0, tailBands);
  rig.next();
  rig.add(bob, ball(24, 16), DRAGON, [-2, -19, 0], { s: [34, 11.5, 19], pattern: { map: scales, mark: "#8d5a24" } });
  // spikes along both flanks and the back
  for (let i = 0; i < 6; i++) {
    const x = -24 + i * 8.5;
    for (const z of [-17, 17]) rig.add(bob, new THREE.ConeGeometry(2.4, 8.5, 6), DRAGON_DARK, [x, -22, z], { rx: z > 0 ? -1.1 : 1.1, rz: Math.PI + 0.3, ink: false });
    rig.add(bob, new THREE.ConeGeometry(2.2, 8 + (i % 2) * 2, 6), DRAGON_DARK, [x - 2, -30, 0], { rz: Math.PI + 0.4 });
  }
  rig.next();
  const head = rig.J(bob, 26, -20, -6, 7, T, 0.3);
  rig.add(head, ball(), DRAGON, [43, -24, 0], { s: [17, 8.5, 11.5], rz: 0.12, pattern: { map: scales, mark: "#8d5a24" } });
  rig.add(head, tube([[38, -29, 9], [44, -31.5, 9.4], [50, -30.5, 7.6]], 1.1), DRAGON_DARK, [0, 0, 0], { ink: false });
  rig.add(head, ball(), DARK, [58.5, -25, 4], { s: [0.9, 0.9, 0.7], ink: false });
  rig.add(head, ball(), DRAGON, [41, -17.5, 0], { s: [15, 4.6, 10.5] });
  for (let i = 0; i < 6; i++) {
    rig.add(head, new THREE.ConeGeometry(1.7, 6, 6), tone("#5c3614"), [30 + i * 2.6, -12 + Math.abs(i - 2.5) * 0.6, 7 - Math.abs(i - 2.5) * 1.2], { rz: 0.15, ink: false });
  }
  for (const [x, y] of [[24, -32], [30, -37], [37, -38]]) rig.add(head, new THREE.ConeGeometry(1.8, 7, 6), DRAGON_DARK, [x, y, 8], { rz: Math.PI + 0.6, ink: false });
  rig.add(head, ball(), GOLD, [46, -27, 8], { s: [3.2, 3.2, 2.2], gloss: 1 });
  rig.add(head, ball(), DARK, [46.8, -27, 9.6], { s: [1.7, 1.7, 1], ink: false });
  leg(-22, 0, true, true);
  leg(20, 0.5, false, true);
}

function turtle(rig: Rig, parent: THREE.Object3D) {
  const T = 0.95;
  plates ??= shellPlates();
  const bob = rig.bob(parent, 0, -2.5, T / 2, 0);
  const foot = (x: number, p: number, near: boolean) => {
    rig.next();
    const z = near ? 20 : -20;
    const paint = near ? TURTLE : tone("#4c7a4a");
    const j = rig.J(bob, x, -10, 34, -30, T, p);
    rig.add(j, limb(9, 6, 5), paint, [x, -11, z]);
    rig.add(j, ball(), paint, [x + 3, 0, z], { s: [7.5, 3.2, 6] });
  };
  foot(-18, 0.5, false);
  foot(19, 0, false);
  rig.next();
  rig.add(bob, new THREE.ConeGeometry(4, 11, 10), TURTLE, [-35, -8, 0], { rz: Math.PI / 2 + 0.3 });
  const head = rig.J(bob, 28, -12, -9, 7, T / 2, 0.25);
  rig.bone(head, [24, -7], [40, -20], 7, 6, TURTLE, 0);
  rig.add(head, ball(), TURTLE, [47, -22, 0], { s: [11, 9, 9.5], pattern: { map: (scales ??= dots()), mark: "#4c7a4a" } });
  rig.add(head, ball(), WHITE, [50, -24, 7.4], { s: [2.6, 2.6, 1.6], ink: false });
  rig.add(head, ball(), DARK, [50.6, -24, 8.6], { s: [1.4, 1.4, 1], ink: false });
  rig.add(head, tube([[47, -16.5, 8], [51, -16, 8.6], [55, -18, 6]], 0.6), DARK, [0, 0, 0], { ink: false });
  rig.next();
  rig.add(bob, new THREE.CylinderGeometry(37, 35, 6, 32), CREAM, [0, -7, 0], { s: [1, 1, 0.9] });
  rig.add(bob, new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), SHELL, [0, -9, 0], { s: [34, 31, 30], rx: Math.PI, gloss: 0.25, pattern: { map: plates, mark: "#24452a" } });
  // the rim of the shell, scalloped, and a dark seam under it
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    rig.add(bob, ball(10, 8), SHELL, [Math.cos(a) * 33.5, -11, Math.sin(a) * 29.5], { s: [5.6, 3, 5.2], ink: false, gloss: 0.2 });
  }
  rig.add(head, tube([[46, -27.5, 7.6], [50, -29, 8.2], [53, -27.5, 6.8]], 0.7), tone("#3f6b3c"), [0, 0, 0], { ink: false });
  rig.add(head, ball(), DARK, [57, -23.5, 3.2], { s: [0.8, 0.8, 0.6], ink: false });
  foot(-14, 0, true);
  foot(23, 0.5, true);
}

/* ------------------------------------------------------------------ scenes */

type Spot = { x: number; y: number; s: number; drift: number; T: number; p: number; who: "turtle" | "dragon" | "tiger" | "runner"; rT?: number; rp?: number; kit?: number; pony?: boolean };

// The same places as the drawn scene, so nothing moves when the 3D takes over.
const WIDE: Spot[] = [
  { x: 622, y: 398, s: 0.92, drift: 10, T: 6.5, p: 0.1, who: "runner", rT: 0.7, rp: 0.3, kit: 3 },
  { x: 742, y: 394, s: 0.9, drift: 10, T: 5.5, p: 0.6, who: "runner", rT: 0.66, rp: 0.8, kit: 4, pony: true },
  { x: 902, y: 396, s: 0.92, drift: 10, T: 6, p: 0.35, who: "runner", rT: 0.69, rp: 0.15, kit: 5 },
  { x: 1056, y: 396, s: 0.9, drift: 10, T: 7, p: 0.8, who: "runner", rT: 0.67, rp: 0.5, kit: 2, pony: true },
  { x: 80, y: 440, s: 1.3, drift: 6, T: 8, p: 0, who: "turtle" },
  { x: 304, y: 436, s: 1.12, drift: 8, T: 6, p: 0.4, who: "dragon" },
  { x: 524, y: 450, s: 0.94, drift: 10, T: 5, p: 0.7, who: "tiger" },
  { x: 704, y: 450, s: 1.1, drift: 10, T: 6.2, p: 0.5, who: "runner", rT: 0.7, rp: 0.55, kit: 0 },
  { x: 846, y: 452, s: 1.12, drift: 10, T: 5.4, p: 0.2, who: "runner", rT: 0.66, rp: 0.1, kit: 1, pony: true },
  { x: 988, y: 450, s: 1.1, drift: 10, T: 6.8, p: 0.9, who: "runner", rT: 0.68, rp: 0.72, kit: 2 },
];
const TALL: Spot[] = [
  { x: 74, y: 408, s: 0.92, drift: 5, T: 8, p: 0, who: "turtle" },
  { x: 262, y: 416, s: 1, drift: 10, T: 6.2, p: 0.5, who: "runner", rT: 0.7, rp: 0.55, kit: 0 },
  { x: 372, y: 412, s: 1, drift: 10, T: 5.6, p: 0.2, who: "runner", rT: 0.66, rp: 0.1, kit: 1, pony: true },
  { x: 146, y: 476, s: 0.98, drift: 8, T: 6, p: 0.4, who: "dragon" },
  { x: 156, y: 590, s: 0.8, drift: 8, T: 5, p: 0.7, who: "tiger" },
  { x: 336, y: 532, s: 1.14, drift: 10, T: 6, p: 0.7, who: "runner", rT: 0.68, rp: 0.7, kit: 3 },
];

/** Turned a little toward us, so the near side and the depth both read. */
const TURN = -0.34;

/**
 * Parts that move together are joined into one mesh per paint (and one outline per layer),
 * so a phone draws a few dozen shapes a frame instead of hundreds.
 */
function bake(root: THREE.Object3D) {
  const nodes: THREE.Object3D[] = [];
  root.traverse((o) => {
    if (!o.userData.part && o.children.some((c) => c.userData.part)) nodes.push(o);
  });
  for (const node of nodes) {
    const parts = node.children.filter((c) => c.userData.part);
    const buckets = new Map<string, { material: THREE.Material; order: number; geos: THREE.BufferGeometry[] }>();
    for (const part of parts) {
      part.updateMatrix();
      for (const m of part.children as THREE.Mesh[]) {
        m.updateMatrix();
        const material = m.material as THREE.Material;
        const key = `${material.uuid}:${m.renderOrder}`;
        let geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
        for (const name of Object.keys(geo.attributes)) if (!["position", "normal", "uv"].includes(name)) geo.deleteAttribute(name);
        if (!geo.getAttribute("normal")) geo.computeVertexNormals();
        if (!geo.getAttribute("uv")) geo.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(geo.getAttribute("position").count * 2), 2));
        geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(part.matrix, m.matrix));
        geo = geo.index ? geo.toNonIndexed() : geo;
        let b = buckets.get(key);
        if (!b) buckets.set(key, (b = { material, order: m.renderOrder, geos: [] }));
        b.geos.push(geo);
      }
      node.remove(part);
      part.traverse((o) => {
        if (o instanceof THREE.Mesh) o.geometry.dispose();
      });
    }
    for (const { material, order, geos } of buckets.values()) {
      const merged = geos.length === 1 ? geos[0] : mergeGeometries(geos, false);
      if (geos.length > 1) geos.forEach((g) => g.dispose());
      if (!merged) continue;
      const mesh = new THREE.Mesh(merged, material);
      mesh.renderOrder = order;
      mesh.frustumCulled = false;
      node.add(mesh);
    }
  }
}

class View {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.OrthographicCamera(0, 1, 0, -1, -4000, 4000);
  readonly studio = new Studio();
  readonly rig: Rig;
  readonly world = new THREE.Object3D() as Node;
  readonly shadow = new THREE.MeshBasicMaterial({ color: "#140b33", map: shadowMap(), transparent: true, opacity: 0.42, depthWrite: false });
  /** Materials of the dust puffs, each fading on its own. */
  readonly dust: THREE.MeshBasicMaterial[] = [];
  /** Lowered on a slow device: fewer pixels keep the motion smooth. */
  maxDpr = 2;

  /**
   * `box` is the drawing's viewBox (left, top, width, height). With `slice` the box covers the
   * canvas the way the field's svg does (preserveAspectRatio xMidYMax slice); otherwise it fills it.
   */
  constructor(
    readonly host: HTMLElement,
    readonly box: [number, number, number, number],
    readonly slice: boolean,
  ) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    const c = this.renderer.domElement;
    c.setAttribute("aria-hidden", "true");
    c.className = "hs-3d";
    host.appendChild(c);
    this.camera.position.z = 1000;
    this.world.scale.y = -1;
    this.world.o = [0, 0];
    this.scene.add(this.world);
    this.rig = new Rig(this.studio);
  }

  resize() {
    const c = this.renderer.domElement;
    const w = Math.max(1, c.clientWidth);
    const h = Math.max(1, c.clientHeight);
    const [l, t, bw, bh] = this.box;
    let k = w / bw;
    let left = l;
    let top = t;
    if (this.slice) {
      k = Math.max(w / bw, h / bh);
      left = l + bw / 2 - w / k / 2;
      top = t + bh - h / k;
    }
    const cam = this.camera;
    cam.left = left;
    cam.right = left + w / k;
    cam.top = -top;
    cam.bottom = -(top + h / k);
    cam.updateProjectionMatrix();
    const dpr = Math.min(Math.max(window.devicePixelRatio || 1, w < 700 ? 1 : 1.25), 2, this.maxDpr);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.studio.res.value.set(w, h);
    // About one drawing unit of ink, never thinner than a hairline or heavier than the drawn scene.
    this.studio.px.value = Math.max(1.15, Math.min(2.2, k * 1.7));
  }

  render(t: number) {
    for (const f of this.rig.ticks) f(t);
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.geometry.dispose();
      if (o.material instanceof THREE.MeshBasicMaterial) o.material.dispose();
    });
    this.studio.dispose();
    this.shadow.dispose();
    this.dust.forEach((m) => m.dispose());
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}

/** One step per figure, so a slow phone can build them between frames. */
function fieldSteps(view: View, spots: Spot[]) {
  const { rig } = view;
  return spots.map((s) => () => {
    const place = rig.frame(view.world, s.x, s.y);
    // Nearer rows (lower on screen) stand in front.
    place.position.z = (s.y - 300) * 3;
    place.scale.setScalar(s.s);
    const drift = rig.node(place, 0, 0);
    const off = frac(s.p) * s.T;
    rig.ticks.push((t) => (drift.position.x = -s.drift + 2 * s.drift * wave(t, s.T, off)));
    // a soft shadow that travels with the figure
    const [sw, sh] = s.who === "runner" ? [62, 10] : s.who === "tiger" ? [150, 14] : s.who === "dragon" ? [120, 10] : [92, 10];
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), view.shadow);
    shadow.position.set(s.who === "tiger" ? -6 : s.who === "turtle" ? 4 : 0, 3, -60);
    shadow.scale.set(sw, sh, 1);
    shadow.renderOrder = -1;
    drift.add(shadow);
    const fig = rig.node(drift, 0, 0);
    // The figures turn a little now and then, so their depth shows.
    const sway = s.x * 0.013;
    rig.ticks.push((t) => (fig.rotation.y = TURN + 0.08 * Math.sin(t * 0.42 + sway)));
    if (s.who === "runner") runner(rig, fig, s.rT!, s.rp!, KITS[s.kit!], !!s.pony);
    else if (s.who === "tiger") tiger(rig, fig);
    else if (s.who === "dragon") dragon(rig, fig);
    else turtle(rig, fig);
    bake(place);
  });
}

export type Hero3D = { dispose: () => void };

/** Which drawn field is showing: the CSS picks it (wide for laptops, tall for phones). */
function layoutOf(frame: HTMLElement) {
  const tall = frame.querySelector<SVGElement>(".hs-tall");
  return tall && getComputedStyle(tall).display !== "none" ? "tall" : "wide";
}

/**
 * Starts the 3D figures over the drawn skyline. `frame` is the hero's frame and `horseBox` the box
 * the stallion runs in. Returns null when WebGL isn't available, so the drawn figures simply stay.
 */
export function startHero3D(root: HTMLElement, frame: HTMLElement, horseBox: HTMLElement, onReady: () => void, still = false): Hero3D | null {
  let field: View | null = null;
  let stallion: View | null = null;
  let layout = "";
  let gone = false;
  try {
    // A little larger than the drawing's box, so the outline never touches the canvas edge.
    stallion = new View(horseBox, [-260 - 47, -320 - 34, 470 * 1.2, 340 * 1.2], false);
  } catch {
    return null;
  }
  const horseStep = () => {
    const v = stallion!;
    const fig = v.rig.node(v.world, 0, 0);
    v.rig.ticks.push((t) => (fig.rotation.y = TURN * 0.8 + 0.07 * Math.sin(t * 0.36)));
    horse(v.rig, fig);
    bake(v.world);
    // Dust thrown up behind his hooves: soft puffs that rise, swell and fade.
    const puff = new THREE.SphereGeometry(1, 14, 10);
    for (let i = 0; i < 8; i++) {
      const m = new THREE.MeshBasicMaterial({ color: i % 2 ? "#d8cdf6" : "#c3b4ee", transparent: true, depthWrite: false });
      v.dust.push(m);
      const mesh = new THREE.Mesh(puff, m);
      mesh.position.z = -40 + (i % 3) * 30;
      v.world.add(mesh);
      const T = 0.95;
      const lane = (i % 4) * 7;
      v.rig.ticks.push((t) => {
        const f = frac(t / T + i / 8);
        mesh.position.x = -70 - 120 * f - lane;
        mesh.position.y = -4 - 34 * f * (1.2 - f) - lane * 0.5;
        mesh.scale.setScalar(4 + 15 * f);
        m.opacity = 0.75 * (1 - f) * Math.min(1, f * 8);
      });
    }
  };

  /** Makes the field for the layout showing; returns its build steps, or runs them at once. */
  const build = (now: boolean) => {
    const next = layoutOf(frame);
    if (next === layout && field) return [];
    layout = next;
    field?.dispose();
    const keep = field?.maxDpr ?? 2;
    field = next === "tall" ? new View(frame, [0, 0, 700, 600], true) : new View(frame, [0, 0, 1600, 480], true);
    field.maxDpr = keep;
    field.studio.haze.value = 0.2;
    field.studio.hazeZ.value.set(next === "tall" ? -690 : -720, next === "tall" ? -610 : -600);
    const steps = fieldSteps(field, next === "tall" ? TALL : WIDE);
    if (!now) return steps;
    steps.forEach((f) => f());
    return [];
  };

  let dirty = true;
  const resize = () => {
    dirty = true;
    if (still && !first) raf = requestAnimationFrame(loop);
  };
  const ro = new ResizeObserver(resize);
  ro.observe(frame);
  ro.observe(horseBox);

  let raf = 0;
  let first = true;
  const t0 = performance.now();
  // Slow device: first fewer pixels, then every other frame.
  let last = 0;
  let avg = 16.7;
  let level = 0;
  let skip = false;
  const loop = () => {
    // Reduced motion: one still picture, then nothing moves.
    if (!(still && !first)) raf = requestAnimationFrame(loop);
    else if (!dirty) return;
    if (!first && (root.hasAttribute("data-paused") || document.hidden)) return;
    if (dirty) {
      dirty = false;
      build(true);
      field?.resize();
      stallion?.resize();
    }
    const now = performance.now();
    if (last && now - last < 250) avg = avg * 0.95 + (now - last) * 0.05;
    last = now;
    if (avg > 24 && level < 2 && now - t0 > 2500) {
      level++;
      avg = 16.7;
      if (level === 1) {
        for (const v of [field, stallion]) if (v) v.maxDpr = 1;
        dirty = true;
      }
    }
    if (level === 2) {
      skip = !skip;
      if (skip) return;
    }
    const t = (now - t0) / 1000 + 3;
    field?.render(t);
    stallion?.render(t);
    if (first) {
      first = false;
      onReady();
    }
  };
  // Built a few figures at a time, then the paints are readied before the first frame.
  let queue: (() => void)[];
  try {
    queue = [horseStep, ...build(false)];
  } catch {
    stallion.dispose();
    return null;
  }
  const pump = () => {
    if (gone) return;
    const start = performance.now();
    try {
      while (queue.length && performance.now() - start < 10) queue.shift()!();
    } catch {
      // Something this device can't draw: the drawn figures simply stay.
      gone = true;
      field?.dispose();
      stallion?.dispose();
      return;
    }
    if (queue.length) {
      setTimeout(pump, 0);
      return;
    }
    const views = [field, stallion].filter((v): v is View => !!v);
    Promise.all(views.map((v) => (v.resize(), v.renderer.compileAsync(v.scene, v.camera))))
      .catch(() => {})
      .then(() => {
        if (!gone) raf = requestAnimationFrame(loop);
      });
  };
  setTimeout(pump, 0);

  return {
    dispose() {
      gone = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      field?.dispose();
      stallion?.dispose();
    },
  };
}
