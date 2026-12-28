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

/** The elephant stands a little more level than in the picture. */
const level = ([x, y]: P): P => { const k = (7 * Math.PI) / 180, u = x - 760, v = y - 480; return [760 + u * Math.cos(k) - v * Math.sin(k), 480 + u * Math.sin(k) + v * Math.cos(k)]; };
const LEG = [b(470, 215), b(335, 372), b(150, 478), b(85, 585)];
const legAt = (hip: P, s = 1): Limb => ({ p: LEG.map((q): P => [hip[0] + (q[0] - b(478, 215)[0]) * s, hip[1] + (q[1] - b(478, 215)[1]) * s]) });
const HIND = [d(850, 860), d(625, 1010), d(505, 1150), d(440, 1230)];
const deerHind = (hip: P, s: number): Limb => ({ p: HIND.map((q): P => [hip[0] + (q[0] - d(880, 880)[0]) * s, hip[1] + (q[1] - d(880, 880)[1]) * s]) });

/** The stallion's near fore leg: shoulder, knee, fetlock, hoof; and its two halves. */
const NEAR = [d(1250, 785), d(1505, 795), d(1370, 945), d(1215, 1020)];
const along = (p: P, q: P, k: number): P => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
const upper = ([s, k]: P[]): P[] => [s, along(s, k, 0.4), along(s, k, 0.8), along(s, k, 1.2)];
const lower = ([, k, f, h]: P[]): P[] => [k, along(k, f, 0.5), f, h];

const DEER = [e(545, 722), e(682, 738), e(565, 852), e(488, 912)];

const LIMBS: Partial<Record<Piece, Limb[]>> = {
  manLeg: [legAt(b(478, 215))],
  capLeg: [legAt(a(1290, 1098))],
  greenLeg: [legAt(c(622, 712), 0.88)],
  manDLeg: [legAt(c(1228, 822))],
  ladyLeg: [{ p: [b(1540, 648), b(1340, 808), b(1185, 953), b(1190, 1063)] }],
  ladyFar: [{ p: [b(1545, 670), b(1345, 830), b(1190, 975), b(1195, 1085)] }],
  manArm: [{ p: [a(495, 865), a(365, 910), a(362, 1010), a(368, 1090)] }],
  manFront: [{ p: [a(668, 910), a(680, 1040), a(735, 965), a(745, 930)] }],
  capArm: [{ p: [a(1300, 880), a(1172, 910), a(1165, 1010), a(1170, 1070)] }],
  capFront: [{ p: [a(1440, 910), a(1450, 1040), a(1508, 975), a(1512, 950)] }],
  greenArm: [{ p: [c(610, 490), c(490, 545), c(545, 615), c(575, 640)] }],
  greenFront: [{ p: [c(735, 520), c(742, 635), c(795, 580), c(806, 552)] }],
  manDArm: [{ p: [c(1220, 565), c(1095, 615), c(1100, 730), c(1110, 800)] }],
  manDFront: [{ p: [c(1420, 610), c(1440, 750), c(1492, 670), c(1498, 610)] }],
  ladyArm: [{ p: [b(1590, 360), b(1420, 420), b(1370, 520), b(1355, 595)] }],
  ladyFront: [{ p: [b(1740, 390), b(1755, 540), b(1808, 460), b(1815, 395)] }],
  horse: [
    { p: [d(620, 790), d(415, 985), d(285, 1160), d(215, 1225)], r: [70, 40, 32, 34], from: 0.12 },
  ],
  // In two, down to the knee and from it, so that it bends like a hinge.
  horseNear: [{ p: upper(NEAR) }],
  horseShin: [{ p: lower(NEAR) }],
  horseFore: [{ p: [d(1480, 720), d(1610, 750), d(1700, 890), d(1595, 1015)] }],
  horseHind: [{ p: HIND }],
  tiger: [
    { p: [b(530, 480), b(400, 600), b(285, 660), b(215, 725)], r: [56, 34, 28, 32], from: 0.2 },
  ],
  tigerNear: [{ p: [b(860, 475), b(1030, 490), b(1110, 545), b(1150, 600)] }],
  tigerFore: [{ p: [b(860, 475), b(1030, 490), b(1110, 545), b(1150, 600)].map(([x, y]): P => [622 + (x - 590) * 0.96, 852 + (y - 857) * 0.96]) }],
  tigerFar: [{ p: [b(680, 520), b(505, 630), b(395, 720), b(360, 765)] }],
  deerNear: [{ p: DEER }],
  deerFore: [{ p: DEER.map(([x, y]): P => [x + 26, y + 2]) }],
  deerLeg: [deerHind(c(610, 640), 0.56)],
  deerFar: [deerHind([c(610, 640)[0] + 26, c(610, 640)[1] + 4], 0.54)],
  elephantFore: [{ p: [[675, 470], [698, 650], [692, 796], [694, 866]] }],
  elephantHind: [{ p: [[398, 440], [412, 640], [392, 790], [394, 866]] }],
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
    { root: level(a(400, 570)), tip: level(a(110, 900)), r: 34, by: 26 },
    { root: level(a(1660, 470)), tip: level(a(1650, 40)), r: 110, by: 16 },
  ],
  eagle: [
    { root: [1335, 330], tip: [1165, 140], r: 190, by: 72 },
    { root: [1440, 310], tip: [1612, 250], r: 110, by: 46 },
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
/**
 * A heavy leg: for half the time its foot stands on the track and goes back with it, then it is lifted and
 * carried forward. Where the foot is decides where the knee must be. `w`: how far through the step, 0 to 1.
 */
function tread(p: P[], w: number, dx: number, dy: number): P[] {
  const D = 145, STAND = 0.5, lift = w < STAND ? 0 : sin(((w - STAND) / (1 - STAND)) * PI);
  const g = w < STAND ? 1 - (2 * w) / STAND : -cos(((w - STAND) / (1 - STAND)) * PI);
  const len = (i: number) => Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]), a = len(0), b = len(1), c = len(2);
  const hip: P = [p[0][0] + dx, p[0][1] + dy], toe: P = [p[3][0] + dx + g * D, p[3][1] + dy - 62 * lift];
  // The heel comes up first, and the foot hangs while it is carried.
  const tip = (16 * max(0, -g) + 34 * lift * (g < 0.4 ? 1 : max(0, (1 - g) / 0.6))) * DEG;
  const ankle: P = [toe[0] + c * sin(tip), toe[1] - c * cos(tip)];
  const x = ankle[0] - hip[0], y = ankle[1] - hip[1], far = Math.hypot(x, y), k = max(1, far / (a + b) + 0.0005), A = a * k, B = b * k;
  const open = Math.acos(max(-1, min(1, (A * A + far * far - B * B) / (2 * A * far)))), to = Math.atan2(y, x) - open;
  return [hip, [hip[0] + A * cos(to), hip[1] + A * sin(to)], ankle, toe];
}
/** Reads a repeating curve through evenly spaced values. */
function curve(v: number[], a: number) {
  const n = v.length, t = (((a / (2 * PI)) % 1) + 1) % 1 * n, i = Math.floor(t), k = t - i;
  const [p, q, r, s] = [v[(i + n - 1) % n], v[i], v[(i + 1) % n], v[(i + 2) % n]];
  return q + 0.5 * k * (r - p + k * (2 * p - 5 * q + 4 * r - s + k * (3 * (q - r) + s - p)));
}

// A person's stride in eight beats: foot lands, takes the weight, pushes off, trails, folds, comes through, knee high, reaches.
const THIGH = [70, 80, 98, 117, 114, 84, 45, 44];
const SHIN = [82, 100, 120, 142, 188, 206, 160, 96];
const FOOT = [4, 9, 26, 66, 116, 124, 80, 14];
/** How long the foot stays down, in beats; both feet are in the air for the rest of the half stride. */
const DOWN = 2.9;
/**
 * A runner's leg. While its foot is down it stays where it landed on the track and the body goes over it;
 * where the foot is decides where the knee must be. In the air it follows the curves. `up`: how low the body is.
 */
function stride(p: P[], s: number, up: number): P[] {
  const len = (i: number) => Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]), A = len(0), B = len(1), L = A + B;
  const beat = ((((s / (2 * PI)) % 1) + 1) % 1) * 8, b = beat > 6 ? beat - 8 : beat, foot = curve(FOOT, s) * DEG, floor = p[0][1] + 0.99 * L - up;
  const air = pointed(p, [curve(THIGH, s), curve(SHIN, s), foot / DEG]).map((q): P => [q[0], min(q[1], floor)]);
  const held = min(clamp((b + 0.6) / 0.6), clamp((DOWN + 0.6 - b) / 0.6)), hold = held * held * (3 - 2 * held);
  if (!hold) return air;
  const toe: P = [p[0][0] + L * (0.52 - b / DOWN), floor], ankle: P = [toe[0] - len(2) * cos(foot), toe[1] - len(2) * sin(foot)];
  const at = air.map((q, i): P => (i < 2 ? q : [q[0] + ((i === 2 ? ankle : toe)[0] - q[0]) * hold, q[1] + ((i === 2 ? ankle : toe)[1] - q[1]) * hold]));
  const x = at[2][0] - p[0][0], y = at[2][1] - p[0][1], far = Math.hypot(x, y), k = max(1, far / L + 0.0005);
  const to = Math.atan2(y, x) - Math.acos(max(-1, min(1, (A * A + far * far - B * B) / (2 * A * far * k))));
  return [p[0], [p[0][0] + A * k * cos(to), p[0][1] + A * k * sin(to)], at[2], at[3]];
}
// A gallop: fore legs reach, land, sweep back, fold; hind legs swing under, land, drive, trail.
const FORE = [[8, 40, 78, 96, 74, 34, 6, 0], [34, 52, 84, 116, 168, 176, 134, 72], [58, 74, 96, 134, 206, 214, 168, 104]];
// The tiger's paws fold under without curling up, and are set down flat.
const PAW = [[10, 42, 78, 98, 84, 48, 16, 4], [26, 48, 84, 112, 136, 120, 74, 36], [36, 46, 66, 116, 168, 158, 104, 54]];
// The stallion's far fore leg, which is short in the picture, folds less.
const EASY = [[22, 46, 78, 96, 82, 54, 30, 20], [40, 56, 84, 112, 144, 144, 112, 66], [58, 74, 96, 128, 176, 180, 142, 94]];
const BACK = [[88, 104, 126, 142, 140, 118, 92, 80], [96, 112, 126, 138, 164, 172, 142, 108], [66, 96, 124, 146, 184, 176, 132, 86]];

/** How fast each one's legs go: so that a foot on the ground goes back as fast as the ground does. */
const BEAT = { person: 8.4, horse: 9.2, tiger: 10.4, deer: 8.8, elephant: 9.6, turtle: 8.5 };
/** Everyone's own moment in the stride. */
const LAG: Record<string, number> = { man: 0, cap: 1.26, lady: 2.51, green: 3.77, manD: 5.03 };

/** The ground under each figure: a leg that would go through it is pressed together instead. */
const GROUND: Record<string, number> = { horse: 1170, tiger: 1036, deer: 815 };
const stand = (q: P[], floor: number): P[] => {
  const low = max(...q.map((p) => p[1])), y = q[0][1];
  return low <= floor ? q : q.map((p) => [p[0], y + ((p[1] - y) * (floor - y)) / (low - y)]);
};

export type Pose = { q: P[][]; dim: number };
/** The pose of piece `id` at time `t`. `far` is the leg on the other side of a runner. */
export function gait(id: Piece, t: number, far = false): Pose {
  const pose = move(id, t, far), who = id.replace(/(Leg|Far|Hind|Fore|Near|Shin|Arm|Front)$/, ""), floor = GROUND[who];
  // Arms are left alone.
  if (floor && !/(Arm|Front)$/.test(id)) pose.q = pose.q.map((q) => stand(q, floor - body(who, t).up));
  if (id === "horseNear") pose.q = pose.q.map(upper);
  if (id === "horseShin") pose.q = pose.q.map(lower);
  return pose;
}
function move(id: Piece, t: number, far: boolean): Pose {
  const limbs = LIMBS[id] ?? [];
  const who = id.replace(/(Leg|Far|Hind|Fore|Near|Shin|Arm|Front)$/, "");
  if (who in LAG) {
    const s = t * BEAT.person + LAG[who];
    if (id === who) return { q: [], dim: 0 };
    if (/(Leg|Far)$/.test(id)) {
      const other = far || id === "ladyFar", w = s + (other ? PI : 0);
      return { q: [stride(limbs[0].p, w, body(who, t).up)], dim: far ? 0.4 : 0 };
    }
    // Arms go against the legs: the near arm is back while the near knee is high.
    const k = cos(s + 0.5);
    return { q: [id.endsWith("Arm") ? turned(limbs[0].p, [-14 - 34 * k, -18 - 46 * k, -18 - 50 * k]) : turned(limbs[0].p, [8 + 34 * k, 4 + 38 * k, 4 + 38 * k])], dim: id.endsWith("Front") ? 0.12 : 0 };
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
    case "horseNear": case "horseShin": return { q: [run(H, 0, FORE, NEAR)], dim: 0 };
    case "horseFore": {
      // It comes out from behind the chest, a little longer than the picture shows it.
      const q = run(H, 0.75, EASY, limbs[0].p), [x, y] = q[0];
      return { q: [q.map((p): P => [x - 72 + (p[0] - x) * 1.14, y + 12 + (p[1] - y) * 1.14])], dim: 0.16 };
    }
    case "horseHind": return { q: [run(H, -1.95, BACK, limbs[0].p)], dim: 0.12 };
    case "tiger": return { q: [run(T, -2.7, BACK, limbs[0].p)], dim: 0 };
    case "tigerNear": return { q: [run(T, 0.2, PAW, limbs[0].p)], dim: 0 };
    case "tigerFore": return { q: [run(T, 0.95, PAW, limbs[0].p)], dim: 0 };
    case "tigerFar": return { q: [run(T, -2.2, BACK, limbs[0].p)], dim: 0.15 };
    case "deerNear": return { q: [run(D, 0.4, FORE, limbs[0].p)], dim: 0 };
    case "deerFore": return { q: [run(D, 1.1, FORE, limbs[0].p)], dim: 0 };
    case "deerLeg": return { q: [run(D, -2.4, BACK, limbs[0].p)], dim: 0 };
    case "deerFar": return { q: [run(D, -1.8, BACK, limbs[0].p)], dim: 0 };
    case "elephantFore":
    case "elephantHind": {
      // Hind foot, then the fore foot of the same side, then the other side.
      const fore = id === "elephantFore", w = E / (2 * PI) + (fore ? 0.75 : 0) + (far ? 0.5 : 0);
      return { q: [tread(limbs[0].p, w - Math.floor(w), far ? 46 : 0, (far ? -8 : 0) - body(who, t).up)], dim: far ? 0.45 : 0 };
    }
    case "turtle": {
      const w = t * BEAT.turtle, step = (p: P[], o: number) => { const up = max(0, -sin(w + o)); return turned(p, [-19 * cos(w + o) - 8 * up, -19 * cos(w + o) + 14 * up, -19 * cos(w + o) + 22 * up]); };
      return { q: [step(limbs[0].p, 0), step(limbs[1].p, PI), step(limbs[2].p, PI * 1.1)], dim: 0 };
    }
  }
  return { q: [], dim: 0 };
}

/** How the whole figure goes up and down and rocks (degrees, about its middle). `calm`: how much of it is left, up close. */
export function body(who: string, t: number, calm = 1): { up: number; rock: number; mid: P } {
  // Lowest as the feet take the weight, highest in the air between; heads stay level.
  if (who in LAG) { const s = t * BEAT.person + LAG[who]; return { up: 6.6 * cos(2 * (s - 1.14)), rock: 0, mid: [0, 0] }; }
  if (who === "horse") { const s = t * BEAT.horse; return { up: 13 * calm * cos(s - 1.97), rock: 2.3 * calm * cos(s - 0.4), mid: d(1300, 600) }; }
  if (who === "tiger") { const s = t * BEAT.tiger; return { up: 14 * cos(s - 2.4), rock: 2.4 * cos(s - 0.61), mid: b(950, 400) }; }
  if (who === "deer") { const s = t * BEAT.deer; return { up: 17 * cos(s - 1.7), rock: 2.6 * cos(s - 0.13), mid: [1200, 560] }; }
  if (who === "elephant") { const s = t * BEAT.elephant; return { up: 5 * cos(2 * s), rock: 0.35 * sin(2 * s), mid: a(1200, 600) }; }
  if (who === "eagle") return { up: 14 + 10 * sin(t * 1.2) - 8 * cos(t * 6.2), rock: 2 * sin(t * 0.9), mid: [1390, 330] };
  if (who === "turtle") { const s = t * BEAT.turtle; return { up: -3 * Math.abs(sin(s)), rock: 0.8 * sin(s), mid: b(720, 900) }; }
  return { up: 0, rock: 0, mid: [0, 0] };
}
/**
 * How the body itself gives with each stride. `arch`: the back bends, by so many pixels, about the
 * middle x over so many pixels to each side. `nod`: what lies past the pivot turns by so many degrees:
 * ahead of it (head and neck) or above it (a runner's chest and shoulders). `ride`: the rider's head and
 * shoulders, across and down: they take up most of the horse's movement, so the face stays steady.
 */
/** The rider's face. */
const HEAD: P = [1705, 575];
export type Flex = { arch: [number, number, number]; nod: [number, number, number, number]; ride: P };
const HIP: Record<string, P> = { man: b(478, 215), cap: a(1290, 1098), green: c(622, 712), manD: c(1228, 822), lady: b(1540, 612) };
export function flex(who: string, t: number, calm = 1): Flex {
  const none: Flex = { arch: [0, 1, 0], nod: [0, 0, 0, 0], ride: [0, 0] };
  if (who in HIP) { const s = t * BEAT.person + LAG[who]; return { ...none, nod: [...HIP[who], 1.4 + 0.5 * cos(s + 0.5), 1] }; }
  // Behind the shoulders the back works; the head only follows a little.
  if (who === "horse") {
    const s = t * BEAT.horse, arch = 9 * calm * sin(s + 0.5), { up, rock, mid } = body(who, t, calm);
    const [x, y] = [HEAD[0] - mid[0], HEAD[1] - mid[1]], turn = (rock * Math.PI) / 180, k = (HEAD[0] - 1560) / 520;
    return { arch: [1560, 520, arch], nod: [1860, 790, 1.1 * calm * sin(s + 2.7), 0], ride: [0.7 * (y * turn + k * Math.abs(arch) * 0.35), -0.7 * (up + x * turn + arch * (k * k - 0.35))] };
  }
  if (who === "tiger") { const s = t * BEAT.tiger; return { arch: [560, 270, 15 * sin(s + 0.5)], nod: [625, 760, 1.6 * sin(s + 2.8), 0], ride: [0, 0] }; }
  if (who === "deer") { const s = t * BEAT.deer; return { arch: [1110, 170, 7 * sin(s + 0.5)], nod: [1190, 600, 1.2 * sin(s + 2.7), 0], ride: [0, 0] }; }
  if (who === "elephant") { const s = t * BEAT.elephant; return { ...none, nod: [775, 455, 1.3 * sin(s + 0.6), 0] }; }
  if (who === "turtle") return { ...none, nod: [650, 1060, 2 * sin(t * 2.5), 0] };
  return none;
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
    const k = Math.pow(clamp(s), 1.35) * smooth(r * 1.25, r * 0.8, n) * smooth(1.5, 1.25, s) * by * (id === "horse" && root[0] > 1700 ? smooth(1755, 1830, x) : 1);
    if (k > most) { most = k; out = id === "eagle" ? [k * 0.12 * Math.sign(-dx), k, 0] : [(-dy / L) * k, (dx / L) * k, s * 3.4]; }
  }
  return out;
}
