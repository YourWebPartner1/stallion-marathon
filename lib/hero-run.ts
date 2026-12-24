import sheet from "@/lib/hero-pack.json";

/**
 * How everyone in the race runs (lib/hero-pack.ts). The figures are the side views of Maya's round
 * logo, in pixels of that picture doubled. A leg or arm is a chain of four points (say hip, knee,
 * ankle, toe); `gait` turns its three bones, and the picture around them is bent to follow. Angles are
 * in degrees, clockwise on screen: 0 points ahead, 90 down, 180 back.
 */
export type P = [number, number];
export type Piece = keyof typeof sheet.pieces;
type Limb = {
  p: P[];
  /** Reach of the limb round each point; none when the whole piece is the limb. */
  r?: number[];
  /** Where along the first bone it starts to give, 0 to 1. */
  from?: number;
};
/** Hair, tails, wings: from the root, which stays put, to the tip, which waves `by` pixels. */
type Loose = { root: P; tip: P; r: number; by: number };

// Points read off five enlargements of the logo (the same ones as in scripts/hero-pack.mjs).
const a = (x: number, y: number): P => [160 + x / 2, 180 + y / 2];
const b = (x: number, y: number): P => [160 + x / 2, 620 + y / 2];
const c = (x: number, y: number): P => [700 + x / 2, 360 + y / 2];
const d = (x: number, y: number): P => [1020 + x / 1.84615, 490 + y / 1.84615];

const e = (x: number, y: number): P => [940 + x * 0.4, 380 + y * 0.4];

const LEG = [b(470, 215), b(335, 372), b(150, 478), b(85, 585)];
const legAt = (hip: P, s = 1): Limb => ({ p: LEG.map((q): P => [hip[0] + (q[0] - b(478, 215)[0]) * s, hip[1] + (q[1] - b(478, 215)[1]) * s]) });
const HIND = [d(850, 860), d(625, 1010), d(505, 1150), d(440, 1230)];
const deerHind = (hip: P, s: number): Limb => ({ p: HIND.map((q): P => [hip[0] + (q[0] - d(880, 880)[0]) * s, hip[1] + (q[1] - d(880, 880)[1]) * s]) });

const DEER = [e(545, 722), e(682, 738), e(565, 852), e(488, 912)];

const LIMBS: Partial<Record<Piece, Limb[]>> = {
  manLeg: [legAt(b(478, 215))],
  capLeg: [legAt(a(1290, 1098))],
  greenLeg: [legAt(c(622, 712), 0.88)],
  manDLeg: [legAt(c(1228, 822))],
  ladyLeg: [{ p: [b(1540, 612), b(1755, 690), b(1572, 885), b(1525, 1010)] }],
  ladyFar: [{ p: [b(1545, 670), b(1345, 830), b(1190, 975), b(1195, 1085)] }],
  man: [
    { p: [a(495, 865), a(365, 910), a(362, 1010), a(368, 1090)], r: [26, 26, 24, 26], from: 0.15 },
    { p: [a(668, 910), a(680, 1040), a(735, 965), a(745, 930)], r: [18, 24, 22, 24], from: 0.3 },
  ],
  cap: [
    { p: [a(1300, 880), a(1172, 910), a(1165, 1010), a(1170, 1070)], r: [24, 24, 22, 24], from: 0.15 },
    { p: [a(1440, 910), a(1450, 1040), a(1508, 975), a(1512, 950)], r: [18, 24, 22, 24], from: 0.3 },
  ],
  green: [
    { p: [c(610, 490), c(490, 545), c(545, 615), c(575, 640)], r: [20, 20, 18, 18], from: 0.2 },
    { p: [c(735, 520), c(742, 635), c(795, 580), c(806, 552)], r: [16, 22, 20, 20], from: 0.3 },
  ],
  manD: [
    { p: [c(1220, 565), c(1095, 615), c(1100, 730), c(1110, 800)], r: [28, 26, 22, 26], from: 0.2 },
    { p: [c(1420, 610), c(1440, 750), c(1492, 670), c(1498, 610)], r: [22, 26, 22, 26], from: 0.3 },
  ],
  lady: [
    { p: [b(1590, 360), b(1420, 420), b(1370, 520), b(1355, 595)], r: [24, 24, 20, 26], from: 0.15 },
    { p: [b(1740, 390), b(1755, 540), b(1808, 460), b(1815, 395)], r: [18, 24, 22, 24], from: 0.3 },
  ],
  horse: [
    { p: [d(620, 790), d(415, 985), d(285, 1160), d(215, 1225)], r: [70, 40, 32, 34], from: 0.12 },
  ],
  horseNear: [{ p: [d(1250, 785), d(1505, 795), d(1370, 945), d(1215, 1020)] }],
  horseFore: [{ p: [d(1480, 720), d(1610, 750), d(1700, 890), d(1595, 1015)] }],
  horseHind: [{ p: HIND }],
  tiger: [
    { p: [b(530, 480), b(400, 600), b(285, 660), b(215, 725)], r: [56, 34, 28, 32], from: 0.2 },
  ],
  tigerNear: [{ p: [b(860, 475), b(1030, 490), b(1110, 545), b(1150, 600)] }],
  tigerFar: [{ p: [b(680, 520), b(505, 630), b(395, 720), b(360, 765)] }],
  deerNear: [{ p: DEER }],
  deerFore: [{ p: DEER.map(([x, y]): P => [x + 26, y + 2]) }],
  deerLeg: [deerHind(c(610, 640), 0.56)],
  deerFar: [deerHind([c(610, 640)[0] + 26, c(610, 640)[1] + 4], 0.54)],
  elephant: [
    { p: [[742, 560], [766, 690], [758, 790], [752, 866]], r: [48, 50, 48, 50], from: 0.25 },
    { p: [[398, 560], [322, 690], [303, 790], [292, 866]], r: [48, 50, 48, 50], from: 0.25 },
  ],
  elephantFar: [
    { p: [[778, 560], [826, 680], [834, 770], [838, 850]], r: [90, 70, 66, 70] },
    { p: [[440, 580], [462, 700], [450, 780], [440, 854]], r: [90, 70, 66, 70] },
  ],
  turtle: [
    { p: [b(815, 900), b(770, 980), b(710, 1040), b(690, 1072)], r: [36, 32, 34, 36], from: 0.2 },
    { p: [b(480, 940), b(430, 975), b(395, 1010), b(385, 1030)], r: [26, 26, 28, 30], from: 0.2 },
    { p: [b(975, 940), b(1015, 990), b(1030, 1040), b(1040, 1070)], r: [24, 26, 28, 30], from: 0.2 },
  ],
};

const LOOSE: Partial<Record<Piece, Loose[]>> = {
  horse: [
    { root: d(620, 650), tip: d(20, 800), r: 130, by: 34 },
    { root: d(1690, 270), tip: d(1470, 160), r: 60, by: 11 },
    { root: d(1510, 330), tip: d(1290, 225), r: 64, by: 13 },
    { root: d(1420, 390), tip: d(1200, 380), r: 44, by: 11 },
    { root: d(1140, 170), tip: d(900, 200), r: 40, by: 14 },
  ],
  lady: [{ root: b(1610, 220), tip: b(1350, 370), r: 66, by: 17 }],
  green: [{ root: c(645, 350), tip: c(560, 410), r: 34, by: 11 }],
  tiger: [{ root: b(430, 470), tip: b(100, 530), r: 46, by: 34 }],
  elephant: [
    { root: a(400, 570), tip: a(110, 900), r: 34, by: 26 },
    { root: a(1660, 470), tip: a(1650, 40), r: 110, by: 16 },
  ],
  eagle: [
    { root: [1335, 330], tip: [1165, 140], r: 190, by: 46 },
    { root: [1440, 310], tip: [1612, 250], r: 110, by: 30 },
  ],
};

const { sin, cos, PI, max, min } = Math;
const clamp = (x: number) => min(1, max(0, x));
const DEG = PI / 180;
/** The chain with each bone turned by so many degrees from where it was drawn; lengths stay. */
function turned(p: P[], by: number[]): P[] {
  const q: P[] = [p[0]];
  for (let i = 0; i < 3; i++) {
    const x = p[i + 1][0] - p[i][0], y = p[i + 1][1] - p[i][1], k = by[i] * DEG;
    q.push([q[i][0] + x * cos(k) - y * sin(k), q[i][1] + x * sin(k) + y * cos(k)]);
  }
  return q;
}
/** The chain with its bones pointing at the given angles. */
const pointed = (p: P[], to: number[]) =>
  turned(p, to.map((g, i) => ((g - Math.atan2(p[i + 1][1] - p[i][1], p[i + 1][0] - p[i][0]) / DEG + 540) % 360) - 180));
/** Reads a repeating curve through evenly spaced values. */
function curve(v: number[], a: number) {
  const n = v.length, t = (((a / (2 * PI)) % 1) + 1) % 1 * n, i = Math.floor(t), k = t - i;
  const [p, q, r, s] = [v[(i + n - 1) % n], v[i], v[(i + 1) % n], v[(i + 2) % n]];
  return q + 0.5 * k * (r - p + k * (2 * p - 5 * q + 4 * r - s + k * (3 * (q - r) + s - p)));
}

// A person's stride in eight beats: foot lands, takes the weight, pushes off, trails, folds, comes through, knee high, reaches.
const THIGH = [66, 84, 108, 122, 112, 82, 52, 46];
const SHIN = [86, 104, 128, 158, 196, 184, 134, 92];
const FOOT = [2, 14, 48, 96, 122, 104, 52, 8];
// A gallop: fore legs reach, land, sweep back, fold; hind legs swing under, land, drive, trail.
const FORE = [[8, 40, 78, 96, 74, 34, 6, 0], [34, 52, 84, 116, 168, 176, 134, 72], [58, 74, 96, 134, 206, 214, 168, 104]];
const BACK = [[88, 104, 126, 142, 140, 118, 92, 80], [96, 112, 126, 138, 164, 172, 142, 108], [66, 96, 124, 146, 184, 176, 132, 86]];

const BEAT = { person: 9.6, horse: 9.2, tiger: 8.8, deer: 8.4, elephant: 6.2, turtle: 5 };
/** Everyone's own moment in the stride. */
const LAG: Record<string, number> = { man: 0, lady: 1.3, cap: 2.6, green: 4.1, manD: 5.3 };

/** The ground under each figure: a leg that would go through it is pressed together instead. */
const GROUND: Record<string, number> = { horse: 1170, lady: 1170, tiger: 1036, deer: 815, man: 968, cap: 968, green: 905, manD: 1005 };
const stand = (q: P[], floor: number): P[] => {
  const low = max(...q.map((p) => p[1])), y = q[0][1];
  return low <= floor ? q : q.map((p) => [p[0], y + ((p[1] - y) * (floor - y)) / (low - y)]);
};

export type Pose = { q: P[][]; dim: number };
/** The pose of piece `id` at time `t`. `far` is the leg on the other side of a runner. */
export function gait(id: Piece, t: number, far = false): Pose {
  const pose = move(id, t, far), who = id.replace(/(Leg|Far|Hind|Fore|Near)$/, ""), floor = GROUND[who];
  // Arms are left alone.
  if (floor && !(who in LAG && who === id)) pose.q = pose.q.map((q) => stand(q, floor - body(who, t).up));
  return pose;
}
function move(id: Piece, t: number, far: boolean): Pose {
  const limbs = LIMBS[id] ?? [];
  const who = id.replace(/(Leg|Far|Hind|Fore|Near)$/, "");
  if (who in LAG) {
    const s = t * BEAT.person + LAG[who];
    if (id !== who) {
      const other = far || id === "ladyFar", w = s + (other ? PI : 0);
      return { q: [pointed(limbs[0].p, [curve(THIGH, w), curve(SHIN, w), curve(FOOT, w)])], dim: far ? 0.4 : 0 };
    }
    // Arms go against the legs: the near arm is back while the near knee is high.
    const k = cos(s + 0.5);
    return { q: [turned(limbs[0].p, [-14 - 26 * k, -20 - 40 * k, -20 - 42 * k]), turned(limbs[1].p, [10 + 24 * k, 4 + 26 * k, 4 + 26 * k])], dim: 0 };
  }
  const run = (beat: number, lag: number, set: number[][], p: P[], soft = 1) => {
    const w = t * beat + lag, to = set.map((v) => curve(v, w));
    if (soft === 1) return pointed(p, to);
    const all = pointed(p, to);
    return p.map((q, i): P => [q[0] + (all[i][0] - q[0]) * soft, q[1] + (all[i][1] - q[1]) * soft]);
  };
  const H = BEAT.horse, T = BEAT.tiger, D = BEAT.deer, E = BEAT.elephant * t;
  switch (id) {
    case "horse": return { q: [run(H, -2.6, BACK, limbs[0].p)], dim: 0 };
    case "horseNear": return { q: [run(H, 0, FORE, limbs[0].p)], dim: 0 };
    case "horseFore": return { q: [run(H, 0.75, FORE, limbs[0].p)], dim: 0.12 };
    case "horseHind": return { q: [run(H, -1.95, BACK, limbs[0].p)], dim: 0.12 };
    case "tiger": return { q: [run(T, -2.7, BACK, limbs[0].p)], dim: 0 };
    case "tigerNear": return { q: [run(T, 0.2, FORE, limbs[0].p)], dim: 0 };
    case "tigerFar": return { q: [run(T, -2.2, BACK, limbs[0].p)], dim: 0.15 };
    case "deerNear": return { q: [run(D, 0.4, FORE, limbs[0].p)], dim: 0 };
    case "deerFore": return { q: [run(D, 1.1, FORE, limbs[0].p)], dim: 0 };
    case "deerLeg": return { q: [run(D, -2.4, BACK, limbs[0].p)], dim: 0 };
    case "deerFar": return { q: [run(D, -1.8, BACK, limbs[0].p)], dim: 0 };
    case "elephant":
    case "elephantFar": {
      const step = (p: P[], o: number) => { const w = E + o, up = max(0, sin(w)); return turned(p, [-20 * cos(w) - 16 * up, -20 * cos(w) + 34 * up, -20 * cos(w) + 46 * up]); };
      const o = id === "elephant" ? 0 : PI;
      return { q: [step(limbs[0].p, o), step(limbs[1].p, o + PI * 0.6)], dim: 0 };
    }
    case "turtle": {
      const w = t * BEAT.turtle, step = (p: P[], o: number) => { const up = max(0, sin(w + o)); return turned(p, [-13 * cos(w + o), -13 * cos(w + o) + 16 * up, -13 * cos(w + o) + 20 * up]); };
      return { q: [step(limbs[0].p, 0), step(limbs[1].p, PI), step(limbs[2].p, PI * 1.1)], dim: 0 };
    }
  }
  return { q: [], dim: 0 };
}

/** How the whole figure goes up and down and rocks (degrees, about its middle). */
export function body(who: string, t: number): { up: number; rock: number; mid: P } {
  if (who in LAG) { const s = t * BEAT.person + LAG[who]; return { up: -11 * (0.5 + 0.5 * cos(2 * s - 0.7)) + 3, rock: 1.2 * sin(2 * s), mid: [0, 0] }; }
  if (who === "horse") { const s = t * BEAT.horse; return { up: -15 * (0.5 + 0.5 * cos(s + 0.9)) + 5, rock: 2.6 * sin(s + 1.9), mid: d(900, 700) }; }
  if (who === "tiger") { const s = t * BEAT.tiger; return { up: -20 * (0.5 + 0.5 * cos(s + 0.9)) + 6, rock: 3.4 * sin(s + 1.9), mid: b(700, 450) }; }
  if (who === "deer") { const s = t * BEAT.deer; return { up: -22 * (0.5 + 0.5 * cos(s + 0.9)) + 6, rock: 3 * sin(s + 1.9), mid: c(800, 580) }; }
  if (who === "elephant") { const s = t * BEAT.elephant; return { up: -6 * Math.abs(sin(s)), rock: 0.8 * sin(s), mid: a(850, 700) }; }
  if (who === "eagle") return { up: 14 + 10 * sin(t * 1.2) - 8 * cos(t * 6.2), rock: 2 * sin(t * 0.9), mid: [1390, 330] };
  if (who === "turtle") { const s = t * BEAT.turtle; return { up: -3 * Math.abs(sin(s)), rock: 0.8 * sin(s), mid: b(720, 900) }; }
  return { up: 0, rock: 0, mid: [0, 0] };
}
/** How fast the loose parts of a figure wave. */
export const WAVE: Record<string, number> = { eagle: 6.2, elephant: 2.6, tiger: 5.4 };

export const restOf = (id: Piece) => (LIMBS[id] ?? []).map((l) => l.p);

const smooth = (lo: number, hi: number, x: number) => { const k = clamp((x - lo) / (hi - lo)); return k * k * (3 - 2 * k); };

/** How much each limb of piece `id` holds the point (x, y): four numbers, 1 together at most. */
export function hold(id: Piece, x: number, y: number): number[] {
  const w = [0, 0, 0, 0];
  (LIMBS[id] ?? []).forEach((l, k) => {
    if (!l.r) return void (w[k] = 1);
    let best = -1e9;
    for (let i = 0; i < 3; i++) {
      const [ax, ay] = l.p[i], dx = l.p[i + 1][0] - ax, dy = l.p[i + 1][1] - ay;
      const s = max(0, min(i === 2 ? 1.7 : 1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
      best = max(best, l.r[i] + (l.r[i + 1] - l.r[i]) * min(1, s) - Math.hypot(x - ax - dx * s, y - ay - dy * s));
    }
    const [ax, ay] = l.p[0], dx = l.p[1][0] - ax, dy = l.p[1][1] - ay, along = ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy);
    const soft = l.r[1] * 0.4, from = l.from ?? 0;
    // Past the first joint the limb is all its own.
    const [bx, by] = l.p[1], free = Math.hypot(x - bx, y - by) < l.r[1] || along > 0.9 ? 1 : 0;
    let low = 0;
    for (let i = 1; i < 3; i++) { const [px, py] = l.p[i], ex = l.p[i + 1][0] - px, ey = l.p[i + 1][1] - py, s = ((x - px) * ex + (y - py) * ey) / (ex * ex + ey * ey), n = Math.hypot(x - px - ex * max(0, min(1.7, s)), y - py - ey * max(0, min(1.7, s))); if (s > 0.12 && n < l.r[i] * 1.15) low = 1; }
    w[k] = smooth(-soft, soft * 0.3, best) * max(low, free * smooth(from - 0.1, from + 0.75, along), smooth(from - 0.1, from + 0.75, along));
  });
  const all = w[0] + w[1] + w[2] + w[3];
  return all > 1 ? w.map((v) => v / all) : w;
}

/** How the point (x, y) waves: which way and how far, and how late. */
export function flow(id: Piece, x: number, y: number): [number, number, number] {
  let out: [number, number, number] = [0, 0, 0], most = 0;
  for (const { root, tip, r, by } of LOOSE[id] ?? []) {
    const dx = tip[0] - root[0], dy = tip[1] - root[1], L = Math.hypot(dx, dy), s = ((x - root[0]) * dx + (y - root[1]) * dy) / (L * L), n = Math.abs((x - root[0]) * dy - (y - root[1]) * dx) / L;
    const k = Math.pow(clamp(s), 1.35) * smooth(r * 1.25, r * 0.8, n) * smooth(1.5, 1.25, s) * by;
    if (k > most) { most = k; out = id === "eagle" ? [k * 0.12 * Math.sign(-dx), k, 0] : [(-dy / L) * k, (dx / L) * k, s * 3.4]; }
  }
  return out;
}
