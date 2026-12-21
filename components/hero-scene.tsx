"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { onIntroReady } from "@/lib/intro";

/**
 * The hero's running scene (Maya's change document, 20 December 2026): inside a wide
 * frame everyone runs left to right, the stallion and rider leading on the right, the
 * runners in the middle, then the white tiger, the bearded dragon and the turtle. Once
 * per page load the stallion gallops ahead and breaks out of the frame, then drops back
 * into the lead.
 *
 * The figures are PLACEHOLDERS until the final artwork arrives from Maya's artist: each
 * one is its own component, so a drawing can be swapped without touching the rest. They
 * are drawn with jointed limbs that swing with plain CSS animations (globals.css, "Hero
 * scene"). Figures face right; local y = 0 is the ground.
 */

const r = (n: number) => Math.round(n * 10) / 10;

/**
 * A limb segment hanging straight down from (x, y): rounded ends, widths w1 → w2,
 * with muscle bulges on the front (bf) and back (bb).
 */
const seg = (x: number, y: number, len: number, w1: number, w2: number, bf = 0, bb = 0) => {
  const a = w1 / 2;
  const b = w2 / 2;
  return (
    `M${r(x - a)} ${r(y)}A${r(a)} ${r(a)} 0 0 1 ${r(x + a)} ${r(y)}` +
    `C${r(x + a + bf)} ${r(y + len * 0.35)} ${r(x + b + bf * 0.5)} ${r(y + len * 0.72)} ${r(x + b)} ${r(y + len)}` +
    `A${r(b)} ${r(b)} 0 0 1 ${r(x - b)} ${r(y + len)}` +
    `C${r(x - b - bb * 0.5)} ${r(y + len * 0.72)} ${r(x - a - bb)} ${r(y + len * 0.35)} ${r(x - a)} ${r(y)}Z`
  );
};

const delay = (p: number, T: number) => `${r(-(((p % 1) + 1) % 1) * T * 100) / 100}s`;

/** Swings its children around (x, y) between angles a and b; one full swing takes T seconds. */
function J({ x, y, a, b, T, p = 0, children }: { x: number; y: number; a: number; b: number; T: number; p?: number; children: ReactNode }) {
  const style = { "--o": `${x}px ${y}px`, "--a": `${a}deg`, "--b": `${b}deg`, "--t": `${T / 2}s`, "--p": delay(p, T) } as CSSProperties;
  return (
    <g className="pj" style={style}>
      {children}
    </g>
  );
}

/** Moves its children up and down between y offsets a and b; one full cycle takes T seconds. */
function Bob({ a, b, T, p = 0, children }: { a: number; b: number; T: number; p?: number; children: ReactNode }) {
  const style = { "--a": `${a}px`, "--b": `${b}px`, "--t": `${T / 2}s`, "--p": delay(p, T) } as CSSProperties;
  return (
    <g className="pb" style={style}>
      {children}
    </g>
  );
}

const SILVER = "url(#pm-silver)";
const FAR = "url(#pm-far)";
const MIDNIGHT = "#1e1146";
const VIOLET = "#4a2ba3";
const GOLD = "#f2b705";
const LINE = "#b9aee0";

/* ------------------------------------------------------------------ runner */

type Kit = { top: string; shorts: string; shoe: string; hair: string };

function Runner({
  T = 0.7,
  p = 0,
  kit = { top: GOLD, shorts: MIDNIGHT, shoe: "#ffffff", hair: MIDNIGHT },
  ponytail = false,
  simple = false,
  tint,
}: {
  T?: number;
  p?: number;
  kit?: Kit;
  ponytail?: boolean;
  /** Distant runners: one colour, no clothing. */
  simple?: boolean;
  tint?: string;
}) {
  const skin = tint ?? SILVER;
  const far = tint ?? FAR;
  const leg = (phase: number, fill: string, near: boolean) => (
    <J x={0} y={-86} a={34} b={-48} T={T} p={phase}>
      <path d={seg(0, -88, 46, 19, 11, 4, 2)} fill={fill} />
      {!simple && <path d={seg(0, -92, 22, 23, 18, 2, 1)} fill={near ? kit.shorts : "#170d38"} />}
      <J x={0} y={-43} a={10} b={108} T={T} p={phase + 0.25}>
        <path d={seg(0, -45, 41, 12, 7, 0, 5)} fill={fill} />
        <J x={0} y={-5} a={-8} b={22} T={T} p={phase + 0.4}>
          <path d="M-6 -8 C0 -9 10 -8 15 -5 C21 -3 21 2 15 2 L-6 2 C-9 0 -9 -6 -6 -8 Z" fill={simple ? fill : near ? kit.shoe : "#8e8aa8"} />
        </J>
      </J>
    </J>
  );
  const arm = (phase: number, fill: string) => (
    <J x={7} y={-137} a={48} b={-42} T={T} p={phase}>
      <path d={seg(7, -139, 29, 12, 8, 2, 1)} fill={fill} />
      <J x={7} y={-110} a={-108} b={-64} T={T} p={phase}>
        <path d={seg(7, -111, 25, 9, 6)} fill={fill} />
        <circle cx={7} cy={-85} r={4.8} fill={fill} />
      </J>
    </J>
  );
  return (
    <Bob a={0} b={-7} T={T / 2} p={p * 2}>
      {arm(p + 0.5, far)}
      {leg(p + 0.5, far, false)}
      {/* torso: chest forward, shoulders back */}
      <path d="M-11 -88 C-14 -106 -10 -128 -4 -142 C2 -150 18 -150 22 -141 C26 -130 20 -112 16 -100 C13 -94 12 -90 11 -88 Z" fill={skin} />
      {!simple && (
        <>
          <path d="M-11 -88 C-13 -104 -10 -124 -6 -136 L4 -140 C8 -133 15 -133 19 -140 C22 -128 18 -110 14 -98 C12 -93 11 -90 11 -88 Z" fill={kit.top} />
          <rect x={-3} y={-118} width={17} height={13} rx={2} fill="#fff" transform="rotate(-6 5 -112)" />
          <path d="M1 -111 h9" stroke={MIDNIGHT} strokeWidth={2} transform="rotate(-6 5 -112)" />
        </>
      )}
      {leg(p, skin, true)}
      <path d={seg(11, -153, 13, 9, 10)} fill={skin} />
      <path d="M4 -160 C4 -168 10 -172 16 -172 C23 -172 27 -166 26 -159 C26 -154 24 -150 18 -149 C12 -149 4 -152 4 -160 Z" fill={skin} />
      {!simple && <path d="M4 -159 C3 -168 10 -174 18 -173 C24 -172 27 -168 26 -164 C20 -166 12 -166 6 -157 Z" fill={kit.hair} />}
      {ponytail && (
        <J x={6} y={-165} a={-10} b={16} T={T / 2} p={p * 2}>
          <path d="M7 -167 C-2 -172 -14 -170 -24 -160 C-16 -160 -8 -158 -2 -162 C-8 -156 -12 -152 -18 -150 C-6 -150 2 -156 6 -162 Z" fill={simple ? skin : kit.hair} />
        </J>
      )}
      {arm(p, skin)}
    </Bob>
  );
}

/* ------------------------------------------------------------- horse + rider */

function Horse() {
  const T = 0.56;
  // Leg: upper → knee/hock → cannon → fetlock → pastern + hoof, each folding a little later.
  const leg = ({
    x,
    y,
    p,
    fill,
    hind,
  }: {
    x: number;
    y: number;
    p: number;
    fill: string;
    hind?: boolean;
  }) => {
    const l1 = hind ? 56 : 54;
    const l2 = 50;
    return (
      <J x={x} y={y} a={hind ? 44 : 36} b={hind ? -36 : -68} T={T} p={p}>
        <path d={hind ? seg(x, y - 6, l1 + 6, 40, 15, 2, 9) : seg(x, y - 6, l1 + 6, 32, 15, 5, 2)} fill={fill} />
        {hind && <circle cx={x - 4} cy={y + l1 - 2} r={7} fill={fill} />}
        <J x={x} y={y + l1} a={hind ? -2 : 0} b={hind ? -78 : 116} T={T} p={p + 0.25}>
          <path d={seg(x, y + l1, l2, 14, 11, 0, 1)} fill={fill} />
          <circle cx={x} cy={y + l1 + l2} r={7.5} fill={fill} />
          <J x={x} y={y + l1 + l2} a={-6} b={hind ? 34 : 48} T={T} p={p + 0.35}>
            <path d={seg(x + 1, y + l1 + l2, 13, 12, 10)} fill={fill} />
            <path
              d={`M${x - 7} ${y + l1 + l2 + 11} L${x + 9} ${y + l1 + l2 + 11} L${x + 13} ${y + l1 + l2 + 25} L${x - 9} ${y + l1 + l2 + 25} Z`}
              fill={MIDNIGHT}
            />
          </J>
        </J>
      </J>
    );
  };
  return (
    <g transform="translate(0 -158)">
      <Bob a={0} b={-12} T={T} p={0.15}>
        <J x={0} y={10} a={-3} b={3} T={T} p={0.35}>
          {leg({ x: -94, y: 18, p: 0.1, fill: FAR, hind: true })}
          {leg({ x: 80, y: 22, p: 0.55, fill: FAR })}
          {/* tail: streaming strands */}
          <J x={-126} y={-38} a={-8} b={8} T={T} p={0.2}>
            <path
              d="M-120 -44 C-140 -58 -170 -60 -198 -54 C-214 -50 -228 -54 -240 -62 C-232 -46 -218 -40 -200 -40 C-214 -34 -230 -32 -248 -36 C-236 -22 -214 -20 -194 -24 C-206 -14 -222 -10 -236 -12 C-216 0 -186 -6 -164 -16 C-150 -22 -136 -26 -122 -24 Z"
              fill="url(#pm-mane)"
            />
            <path d="M-126 -38 C-160 -48 -196 -46 -232 -56 M-128 -32 C-170 -34 -204 -30 -238 -34 M-130 -28 C-160 -22 -196 -16 -226 -14" stroke={LINE} strokeWidth={1.4} fill="none" opacity={0.8} />
          </J>
          {/* barrel, chest and quarters */}
          <path
            d="M104 18 C112 -2 100 -36 70 -50 C58 -56 44 -56 30 -52 C6 -46 -26 -44 -58 -52 C-92 -60 -124 -48 -132 -20 C-138 4 -126 30 -106 38 C-96 42 -84 40 -74 36 C-50 42 -10 44 30 40 C60 38 92 34 104 18 Z"
            fill="url(#pm-horse)"
          />
          <path d="M60 -36 C76 -16 82 6 78 26 M-100 -36 C-84 -20 -80 4 -92 30 M-62 -12 C-40 -4 -10 0 20 -2" stroke={LINE} strokeWidth={2} fill="none" opacity={0.55} strokeLinecap="round" />
          {/* saddle cloth */}
          <path d="M-22 -46 C-8 -54 34 -56 48 -50 L44 -8 C20 -4 -8 -4 -18 -8 Z" fill="#3b1f8e" />
          <path d="M-22 -46 C-8 -54 34 -56 48 -50 L44 -8 C20 -4 -8 -4 -18 -8 Z" fill="none" stroke={GOLD} strokeWidth={3} />
          <path d="M-4 -30 h34" stroke={GOLD} strokeWidth={2} opacity={0.9} />
          {/* neck and head */}
          <J x={70} y={-42} a={-5} b={5} T={T} p={0.4}>
            <path
              d="M48 -52 C58 -70 80 -98 108 -118 C116 -124 122 -128 128 -128 L131 -147 L139 -128 C150 -122 164 -104 176 -86 C182 -78 188 -70 186 -63 C184 -57 176 -56 168 -58 C160 -62 150 -68 140 -74 L134 -78 C126 -62 118 -38 110 -12 C106 2 104 12 104 18 L60 -20 Z"
              fill="url(#pm-horse)"
            />
            <path d="M140 -74 C132 -86 130 -98 136 -108" stroke={LINE} strokeWidth={2} fill="none" opacity={0.6} />
            {/* mane flowing back */}
            <path
              d="M130 -130 C116 -136 98 -130 84 -118 C80 -118 70 -120 62 -124 C68 -114 74 -110 78 -108 C68 -104 56 -104 46 -108 C54 -96 62 -92 70 -92 C60 -86 50 -84 40 -86 C48 -72 58 -68 66 -68 C60 -62 52 -60 44 -60 C56 -50 70 -52 78 -58 C92 -82 108 -104 128 -122 Z"
              fill="url(#pm-mane)"
            />
            <path d="M126 -128 C104 -122 84 -108 62 -122 M118 -120 C96 -110 76 -96 46 -106 M106 -106 C88 -96 74 -84 42 -84 M94 -92 C80 -80 68 -70 46 -60" stroke={LINE} strokeWidth={1.3} fill="none" opacity={0.85} />
            <path d="M128 -130 C132 -124 132 -118 128 -114 C124 -118 124 -126 128 -130 Z" fill="url(#pm-mane)" />
            <ellipse cx={152} cy={-106} rx={4.2} ry={3} fill={MIDNIGHT} />
            <path d="M147 -110 q5 -3 10 0" stroke={MIDNIGHT} strokeWidth={1.4} fill="none" />
            <path d="M178 -76 q5 1 5 7" stroke={MIDNIGHT} strokeWidth={2} fill="none" strokeLinecap="round" />
            <path d="M184 -63 q-6 1 -10 -2" stroke={MIDNIGHT} strokeWidth={1.4} fill="none" />
            {/* bridle and reins */}
            <path d="M131 -122 L170 -66 M148 -96 L136 -80 M170 -66 L176 -62" stroke={VIOLET} strokeWidth={3.5} fill="none" strokeLinecap="round" />
            <path d="M107 -92 Q144 -84 172 -66" stroke={MIDNIGHT} strokeWidth={2} fill="none" />
          </J>
          {/* jockey: crouched over the withers */}
          <Bob a={0} b={4} T={T} p={0.65}>
            <path d="M2 -88 C18 -84 40 -74 54 -62 C52 -54 46 -50 40 -52 C26 -60 10 -66 -4 -72 Z" fill="#f1f2f8" />
            <path d="M40 -60 L54 -62 C50 -46 42 -32 34 -22 L22 -24 C28 -34 34 -46 40 -60 Z" fill={MIDNIGHT} />
            <path d="M19 -28 L38 -22 L36 -16 L19 -19 Z" fill={MIDNIGHT} />
            <path d="M22 -30 L20 -14 L34 -12" stroke={GOLD} strokeWidth={1.6} fill="none" />
            <path d="M-6 -80 C0 -98 28 -114 62 -116 C74 -116 78 -106 72 -99 C54 -96 28 -86 8 -72 Z" fill={VIOLET} />
            <path d="M6 -90 C24 -104 46 -110 66 -110" stroke={GOLD} strokeWidth={5} fill="none" strokeLinecap="round" />
            <path d="M62 -112 L80 -94 L106 -90" stroke={VIOLET} strokeWidth={10} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M74 -100 L80 -94" stroke={GOLD} strokeWidth={10} strokeLinecap="round" />
            <circle cx={107} cy={-90} r={5.5} fill={GOLD} />
            <path d="M74 -116 C74 -126 82 -130 88 -129 C95 -128 98 -122 97 -116 C97 -111 93 -108 88 -108 C80 -108 74 -110 74 -116 Z" fill="#c9c1e2" />
            <path d="M86 -119 h10" stroke={GOLD} strokeWidth={3} strokeLinecap="round" />
            <path d="M72 -117 C72 -128 82 -134 90 -132 C97 -130 100 -125 100 -120 L106 -117 L72 -114 Z" fill={VIOLET} />
            <path d="M84 -133 C92 -130 98 -124 100 -120" stroke={GOLD} strokeWidth={3} fill="none" strokeLinecap="round" />
          </Bob>
          {leg({ x: -94, y: 18, p: 0, fill: SILVER, hind: true })}
          {leg({ x: 80, y: 22, p: 0.45, fill: SILVER })}
        </J>
      </Bob>
    </g>
  );
}

/* ------------------------------------------------------------------ tiger */

function Tiger() {
  const T = 0.62;
  const leg = (x: number, p: number, fill: string, hind?: boolean) => (
    <J x={x} y={8} a={hind ? 60 : 56} b={hind ? -42 : -72} T={T} p={p}>
      <path d={hind ? seg(x, 2, 42, 34, 13, 2, 8) : seg(x, 2, 40, 26, 14, 6, 2)} fill={fill} />
      <J x={x} y={42} a={hind ? -4 : 0} b={hind ? -70 : 84} T={T} p={p + 0.25}>
        <path d={seg(x, 42, 26, 13, 11)} fill={fill} />
        <ellipse cx={x + 4} cy={70} rx={10} ry={5.5} fill={fill} />
        {!hind && <path d={`M${x - 5} ${52} l9 -2 M${x - 5} ${60} l9 -1`} stroke={MIDNIGHT} strokeWidth={2.5} strokeLinecap="round" />}
      </J>
      {hind && <path d={`M${x - 14} 14 q8 6 4 14 M${x - 4} 10 q8 8 2 18`} stroke={MIDNIGHT} strokeWidth={3.5} fill="none" strokeLinecap="round" />}
    </J>
  );
  const stripes = [
    "M-82 -18 Q-74 -6 -80 8",
    "M-68 -26 Q-60 -8 -66 12",
    "M-50 -29 Q-42 -12 -48 6",
    "M-32 -30 Q-25 -14 -30 2",
    "M-14 -30 Q-8 -16 -12 0",
    "M4 -30 Q10 -18 6 -4",
    "M22 -30 Q27 -20 24 -10",
    "M38 -30 Q42 -24 40 -16",
  ];
  return (
    <g transform="translate(0 -76)">
      <Bob a={0} b={-12} T={T} p={0.2}>
        <J x={0} y={0} a={-7} b={7} T={T} p={0.25}>
          {leg(-74, 0.06, FAR, true)}
          {leg(52, 0.56, FAR)}
          <J x={-94} y={-10} a={-12} b={12} T={T} p={0.1}>
            <path d="M-94 -12 C-118 -16 -138 -34 -162 -24" stroke={SILVER} strokeWidth={9} fill="none" strokeLinecap="round" />
            <path d="M-112 -14 l3 -8 M-128 -22 l1 -8 M-144 -28 l-2 -8" stroke={MIDNIGHT} strokeWidth={4} strokeLinecap="round" />
            <path d="M-154 -28 C-158 -27 -162 -26 -162 -24" stroke={MIDNIGHT} strokeWidth={9} fill="none" strokeLinecap="round" />
          </J>
          <path
            d="M66 -22 C54 -34 30 -34 0 -32 C-40 -30 -70 -30 -90 -18 C-100 -10 -98 8 -84 16 C-60 26 -20 20 20 18 C44 18 62 16 72 4 C76 -6 74 -16 66 -22 Z"
            fill={SILVER}
          />
          <path d="M-70 14 C-40 22 0 18 40 16" stroke="#ffffff" strokeWidth={6} fill="none" opacity={0.7} strokeLinecap="round" />
          {stripes.map((d) => (
            <path key={d} d={d} stroke={MIDNIGHT} strokeWidth={4.5} fill="none" strokeLinecap="round" />
          ))}
          <J x={64} y={-14} a={6} b={-6} T={T} p={0.3}>
            <path d="M70 -38 C70 -46 76 -50 80 -44 Z M86 -42 C88 -50 94 -52 96 -42 Z" fill={SILVER} stroke={MIDNIGHT} strokeWidth={1.5} />
            <path
              d="M60 -26 C66 -40 88 -46 104 -38 C114 -32 120 -22 122 -14 C124 -8 120 -2 114 0 L102 6 C92 10 78 8 68 2 C60 -6 58 -16 60 -26 Z"
              fill={SILVER}
            />
            <path d="M64 -4 C58 0 54 4 52 10 M66 -12 C58 -10 52 -8 48 -2" stroke="#ffffff" strokeWidth={3} fill="none" strokeLinecap="round" />
            <path d="M80 -40 L82 -31 M88 -42 L88 -33 M95 -40 L93 -33 M70 -22 L79 -19 M68 -12 L77 -11" stroke={MIDNIGHT} strokeWidth={3} strokeLinecap="round" />
            <path d="M96 -28 q5 -3 9 0" stroke={MIDNIGHT} strokeWidth={2.5} fill="none" strokeLinecap="round" />
            <circle cx={121} cy={-14} r={3.2} fill={MIDNIGHT} />
            <path d="M120 -8 C114 -2 106 0 100 -2 M112 -8 l-6 -4 M114 -10 l-4 -8" stroke={MIDNIGHT} strokeWidth={1.8} fill="none" strokeLinecap="round" />
          </J>
          {leg(-74, 0, SILVER, true)}
          {leg(52, 0.5, SILVER)}
        </J>
      </Bob>
    </g>
  );
}

/* --------------------------------------------------------- bearded dragon */

function BeardedDragon() {
  const T = 0.5;
  // Sprawled legs: the elbow sticks out, the foot reaches forward and pushes back.
  const leg = (x: number, p: number, fill: string, hind?: boolean) => (
    <J x={x} y={-15} a={52} b={-40} T={T} p={p}>
      <path d={seg(x, -17, hind ? 13 : 11, hind ? 12 : 9, 6, 1, 2)} fill={fill} />
      <J x={x} y={-5} a={-34} b={12} T={T} p={p + 0.2}>
        <path d={seg(x, -6, 8, 6, 4)} fill={fill} />
        <path d={`M${x - 2} 2 l9 -2 M${x - 2} 2 l9 1.5 M${x - 2} 2 l6 4`} stroke={fill} strokeWidth={2} strokeLinecap="round" />
      </J>
    </J>
  );
  const spikes = (pts: [number, number][], dx: number, dy: number) =>
    pts.map(([x, y]) => `M${x - 2.6} ${y} L${x + dx} ${y + dy} L${x + 2.6} ${y} Z`).join("");
  return (
    <Bob a={0} b={-3} T={T / 2} p={0}>
      {leg(-22, 0.5, "#8d5a24", true)}
      {leg(20, 0, "#8d5a24")}
      {/* tail, whipping from side to side */}
      <J x={-30} y={-17} a={-7} b={9} T={T * 1.6} p={0}>
        <path d="M-28 -25 C-54 -24 -78 -18 -112 -26 C-84 -10 -54 -8 -28 -9 Z" fill="url(#pm-dragon)" />
        <J x={-74} y={-19} a={-10} b={12} T={T * 1.6} p={0.2}>
          <path d="M-70 -22 C-88 -19 -104 -24 -124 -32 C-108 -14 -88 -12 -70 -14 Z" fill="url(#pm-dragon)" />
        </J>
        <path d="M-40 -23 l-2 14 M-50 -22 l-2 13 M-60 -21 l-1 11 M-70 -20 l-1 8" stroke="#8d5a24" strokeWidth={2.4} opacity={0.55} />
      </J>
      {/* flat body with a fringe of spikes */}
      <path d={spikes([[-26, -27], [-18, -29], [-10, -30], [-2, -30], [6, -30], [14, -28]], -4, -8)} fill="#c98a3c" />
      <path d="M30 -20 C24 -32 2 -33 -14 -31 C-30 -29 -38 -22 -34 -14 C-28 -6 4 -4 24 -8 C32 -11 34 -15 30 -20 Z" fill="url(#pm-dragon)" />
      <path d="M-30 -12 C-12 -6 10 -6 26 -10" stroke="#f9e6b8" strokeWidth={3} fill="none" strokeLinecap="round" opacity={0.9} />
      <path d="M-22 -28 q4 5 2 10 M-10 -30 q4 6 2 12 M2 -30 q4 6 2 12 M14 -29 q4 5 2 10" stroke="#8d5a24" strokeWidth={2.6} fill="none" opacity={0.6} strokeLinecap="round" />
      <path d={spikes([[-28, -12], [-19, -10], [-10, -9], [-1, -9], [8, -9], [17, -10]], -6, 5)} fill="#c98a3c" />
      {/* head: wide, flat triangle with the spiky beard */}
      <J x={26} y={-20} a={-6} b={7} T={T} p={0.3}>
        <path d="M30 -14 l-4 10 l6 -5 l0 11 l6 -8 l3 9 l4 -9 l5 6 l1 -10 Z" fill="#5c3614" />
        <path d="M22 -24 C26 -36 38 -40 48 -36 C58 -32 66 -26 70 -21 C72 -17 68 -14 62 -13 L38 -10 C28 -10 20 -14 22 -24 Z" fill="url(#pm-dragon)" />
        <path d={spikes([[24, -31], [30, -36], [37, -38]], -7, -6)} fill="#c98a3c" />
        <path d="M44 -13 C54 -14 62 -15 69 -18" stroke="#5c3614" strokeWidth={1.6} fill="none" strokeLinecap="round" />
        <circle cx={49} cy={-28} r={4} fill="#f2b705" />
        <circle cx={49.6} cy={-28} r={2.1} fill={MIDNIGHT} />
        <circle cx={66} cy={-22} r={1} fill="#5c3614" />
        <ellipse cx={33} cy={-22} rx={3} ry={4} fill="#8d5a24" opacity={0.7} />
      </J>
      {leg(-22, 0, "#d79a49", true)}
      {leg(20, 0.5, "#d79a49")}
    </Bob>
  );
}

/* ----------------------------------------------------------------- turtle */

function Turtle() {
  const T = 0.95;
  const foot = (x: number, p: number, fill: string) => (
    <J x={x} y={-10} a={34} b={-30} T={T} p={p}>
      <path d={seg(x, -11, 10, 11, 9, 1, 1)} fill={fill} />
      <ellipse cx={x + 3} cy={1} rx={7} ry={3} fill={fill} />
    </J>
  );
  return (
    <Bob a={0} b={-2.5} T={T / 2} p={0}>
      {foot(-18, 0.5, "#4c7a4a")}
      {foot(19, 0, "#4c7a4a")}
      <path d="M-30 -9 l-10 5 l10 1 Z" fill="#7fae6a" />
      <J x={28} y={-12} a={-9} b={7} T={T / 2} p={0.25}>
        <path d="M22 -8 C28 -12 32 -22 38 -27 C46 -32 56 -28 56 -20 C56 -14 48 -13 43 -13 C38 -9 34 -4 24 -2 Z" fill="url(#pm-turtle)" />
        <circle cx={48} cy={-22} r={2.4} fill="#fff" />
        <circle cx={48.6} cy={-22} r={1.4} fill={MIDNIGHT} />
        <path d="M47 -16 C50 -15 53 -16 55 -18" stroke={MIDNIGHT} strokeWidth={1.4} fill="none" strokeLinecap="round" />
      </J>
      <path d="M-34 -8 C-34 -44 32 -46 34 -8 Z" fill="url(#pm-shell)" />
      <path d="M-11 -35 L-7 -22 L8 -22 L12 -35 M-7 -22 L-14 -9 M8 -22 L14 -9 M-29 -22 L-7 -22 M30 -22 L8 -22" stroke="#24452a" strokeWidth={2} fill="none" opacity={0.75} strokeLinecap="round" />
      <path d="M-22 -30 C-12 -38 4 -40 16 -35" stroke="#d9efb0" strokeWidth={2.4} fill="none" opacity={0.6} strokeLinecap="round" />
      <path d="M-37 -8 C-20 -3 20 -3 37 -8" stroke="#e8dca0" strokeWidth={5} fill="none" strokeLinecap="round" />
      {foot(-14, 0, "#7fae6a")}
      {foot(23, 0.5, "#7fae6a")}
    </Bob>
  );
}

/* --------------------------------------------------------------- the scene */

/** Drifts a little ahead and back, so the field never looks like one sliding picture. */
function Place({ x, y, s, drift = 10, T = 5, p = 0, children }: { x: number; y: number; s: number; drift?: number; T?: number; p?: number; children: ReactNode }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx={0} cy={4} rx={44} ry={6} fill={MIDNIGHT} opacity={0.35} />
      <g className="hs-drift" style={{ "--a": `${-drift}px`, "--b": `${drift}px`, "--t": `${T}s`, "--p": `${-p * T}s` } as CSSProperties}>
        {children}
      </g>
    </g>
  );
}

const KITS: Kit[] = [
  { top: "#e4572e", shorts: MIDNIGHT, shoe: "#ffffff", hair: MIDNIGHT },
  { top: GOLD, shorts: "#3b1f8e", shoe: "#ffffff", hair: "#2c1670" },
  { top: "#ffffff", shorts: VIOLET, shoe: GOLD, hair: MIDNIGHT },
  { top: "#1f8a9e", shorts: MIDNIGHT, shoe: GOLD, hair: "#4a2a18" },
  { top: "#c23b8f", shorts: MIDNIGHT, shoe: "#ffffff", hair: MIDNIGHT },
  { top: "#6d4bd1", shorts: MIDNIGHT, shoe: "#ffffff", hair: "#4a2a18" },
];

/** One stretch of skyline, 1600 wide, drawn twice so it can roll past without a seam. */
function Skyline() {
  return (
    <g fill="#2c1670">
      <path d="M0 300 V236 h70 v-34 h54 v34 h40 v-58 h46 v58 h60 v30 h50 v34 Z" />
      {/* Charminar */}
      <path d="M380 300 V190 h10 v-58 q9 -20 18 0 v58 h22 V168 q38 -44 76 0 v22 h22 v-58 q9 -20 18 0 v58 h10 V300 h-56 v-44 q-32 -44 -64 0 v44 Z" />
      <path d="M396 120 q3 -14 3 -18 q0 4 3 18 Z M532 120 q3 -14 3 -18 q0 4 3 18 Z" />
      <path d="M620 300 v-40 h90 v-50 h40 v-26 h36 v26 h30 v50 h84 v40 Z" />
      {/* stadium bowl and floodlights */}
      <path d="M940 300 C950 232 1020 214 1130 214 C1240 214 1310 232 1320 300 Z" />
      <path d="M962 300 V150 h-18 v-26 h44 v26 h-18 V300 Z M1298 300 V150 h-18 v-26 h44 v26 h-18 V300 Z" />
      <path d="M1380 300 v-66 h50 v-44 h44 v44 h48 v28 h78 v38 Z" />
      <g fill={GOLD} opacity={0.75}>
        <path d="M948 130 h8 v6 h-8 Z M962 130 h8 v6 h-8 Z M976 130 h8 v6 h-8 Z M1284 130 h8 v6 h-8 Z M1298 130 h8 v6 h-8 Z M1312 130 h8 v6 h-8 Z" />
      </g>
    </g>
  );
}

function Ground({ w, top, h }: { w: number; top: number; h: number }) {
  return (
    <g>
      <rect x={0} y={top} width={w} height={h} fill="url(#pm-track)" />
      <path d={`M0 ${top} H${w}`} stroke={GOLD} strokeWidth={3} opacity={0.8} />
      {[0.3, 0.62].map((f, i) => (
        <path
          key={f}
          className="hs-lane"
          style={{ "--t": `${1.5 - i * 0.35}s` } as CSSProperties}
          d={`M-300 ${top + h * f} H${w}`}
          stroke="#f8f3fe"
          strokeWidth={2 + i * 2}
          strokeDasharray="130 170"
          opacity={0.45 + i * 0.15}
        />
      ))}
    </g>
  );
}

function Dust({ x, y }: { x: number; y: number }) {
  return (
    <g>
      {[0, 0.17, 0.34, 0.5, 0.67, 0.84].map((p, i) => (
        <g key={p} className="hs-dust" style={{ "--t": "0.9s", "--p": `${-p * 0.9}s` } as CSSProperties}>
          <circle cx={x + (i % 3) * 14} cy={y - (i % 2) * 6} r={4 + (i % 3) * 2} fill="#e9d7fb" />
        </g>
      ))}
    </g>
  );
}

/** Paint shared by both layouts and the stallion. */
function Paints() {
  return (
    <svg aria-hidden width={0} height={0} className="absolute">
      <defs>
        {(
          [
            ["pm-silver", "0 0 0 1", "#ffffff", "#e7e9f1", "#a9adbf", "#dcdeea"],
            ["pm-far", "0 0 0 1", "#c9c0ea", "#7d70b0"],
            ["pm-horse", "0 0 .25 1", "#ffffff", "#f0f1f7", "#bdbfd0", "#d6d8e4"],
            ["pm-mane", "1 0 0 0", "#ffffff", "#d3c7f4"],
            ["pm-dragon", "0 0 0 1", "#f0cd86", "#d79a49", "#a8692b"],
            ["pm-turtle", "0 0 0 1", "#b3d58d", "#6f9c5c"],
            ["pm-shell", "0 0 0 1", "#9cc46b", "#4f8a4d", "#2d5f38"],
            ["pm-track", "0 0 0 1", "#7a3fb8", "#4a2ba3", "#2c1670"],
          ] as string[][]
        ).map(([id, dir, ...stops]) => {
          const [x1, y1, x2, y2] = dir.split(" ");
          return (
            <linearGradient key={id} id={id} x1={x1} y1={y1} x2={x2} y2={y2}>
              {stops.map((c, i) => (
                <stop key={c} offset={i / (stops.length - 1)} stopColor={c} />
              ))}
            </linearGradient>
          );
        })}
      </defs>
    </svg>
  );
}

/** Laptops and tablets: the whole field in one line. */
function WideField() {
  return (
    <svg className="hs-field hidden sm:block" viewBox="0 0 1600 480" preserveAspectRatio="xMidYMax slice" role="presentation">
      <g className="hs-sky">
        <g transform="translate(0 30)">
          <Skyline />
          <g transform="translate(1600 0)">
            <Skyline />
          </g>
        </g>
      </g>
      <Ground w={1600} top={328} h={152} />
      <g className="hs-enter">
        <g opacity={0.6}>
          {[560, 618, 690, 760, 834, 900, 968, 1040].map((x, i) => (
            <Place key={x} x={x} y={352} s={0.62} drift={14} T={6 + (i % 3)} p={i * 0.31}>
              <Runner simple tint="#cbbef0" T={0.72} p={i * 0.37} ponytail={i % 3 === 1} />
            </Place>
          ))}
        </g>
        <Place x={622} y={398} s={0.92} T={6.5} p={0.1}>
          <Runner T={0.7} p={0.3} kit={KITS[3]} />
        </Place>
        <Place x={742} y={394} s={0.9} T={5.5} p={0.6}>
          <Runner T={0.66} p={0.8} kit={KITS[4]} ponytail />
        </Place>
        <Place x={902} y={396} s={0.92} T={6} p={0.35}>
          <Runner T={0.69} p={0.15} kit={KITS[5]} />
        </Place>
        <Place x={1056} y={396} s={0.9} T={7} p={0.8}>
          <Runner T={0.67} p={0.5} kit={KITS[2]} ponytail />
        </Place>
        <Dust x={60} y={436} />
        <Place x={96} y={440} s={1.3} drift={6} T={8}>
          <Turtle />
        </Place>
        <Place x={270} y={436} s={1.12} drift={10} T={6} p={0.4}>
          <BeardedDragon />
        </Place>
        <Place x={474} y={450} s={0.94} drift={16} T={5} p={0.7}>
          <Tiger />
        </Place>
        <Place x={704} y={450} s={1.1} T={6.2} p={0.5}>
          <Runner T={0.7} p={0.55} kit={KITS[0]} />
        </Place>
        <Place x={846} y={452} s={1.12} T={5.4} p={0.2}>
          <Runner T={0.66} p={0.1} kit={KITS[1]} ponytail />
        </Place>
        <Place x={988} y={450} s={1.1} T={6.8} p={0.9}>
          <Runner T={0.68} p={0.72} kit={KITS[2]} />
        </Place>
      </g>
    </svg>
  );
}

/** Phones: the same order with fewer runners, standing in depth so each stays clear. */
function PhoneField() {
  return (
    <svg className="hs-field sm:hidden" viewBox="0 0 700 600" preserveAspectRatio="xMidYMax slice" role="presentation">
      <g className="hs-sky">
        <g transform="translate(0 60)">
          <Skyline />
          <g transform="translate(1600 0)">
            <Skyline />
          </g>
        </g>
      </g>
      <Ground w={700} top={358} h={242} />
      <g className="hs-enter">
        <Place x={62} y={400} s={1} drift={5} T={8}>
          <Turtle />
        </Place>
        <Place x={142} y={478} s={1.02} drift={8} T={6} p={0.4}>
          <BeardedDragon />
        </Place>
        <Place x={262} y={416} s={1} T={6.2} p={0.5}>
          <Runner T={0.7} p={0.55} kit={KITS[0]} />
        </Place>
        <Place x={372} y={412} s={1} T={5.6} p={0.2}>
          <Runner T={0.66} p={0.1} kit={KITS[1]} ponytail />
        </Place>
        <Place x={136} y={582} s={0.86} drift={10} T={5} p={0.7}>
          <Tiger />
        </Place>
        <Place x={330} y={530} s={1.16} T={6} p={0.7}>
          <Runner T={0.68} p={0.7} kit={KITS[3]} />
        </Place>
      </g>
    </svg>
  );
}

// The pop-out plays once per page load, not again when the visitor comes back to Home.
let popped = false;

export function HeroScene() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Once the opening crest has lifted, the stallion makes his run.
    const off = onIntroReady(() => {
      if (popped) return;
      popped = true;
      el.setAttribute("data-pop", "");
    });
    // Nothing moves while the hero is scrolled away.
    const io =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(([e]) => (e.isIntersecting ? el.removeAttribute("data-paused") : el.setAttribute("data-paused", "")));
    io?.observe(el);
    return () => {
      off();
      io?.disconnect();
    };
  }, []);

  return (
    <div
      ref={ref}
      className="hs"
      role="img"
      aria-label="A stallion and his rider lead marathon runners, a white tiger, a bearded dragon and a turtle past the Hyderabad skyline."
    >
      <Paints />
      <div className="hs-frame">
        <p aria-hidden className="caps hs-word">
          Stallion
        </p>
        <WideField />
        <PhoneField />
      </div>
      <div aria-hidden className="hs-burst">
        {Array.from({ length: 10 }, (_, i) => (
          <i key={i} style={{ "--i": i } as CSSProperties} />
        ))}
      </div>
      {/* Outside the frame's clipping, so only he can leave it. */}
      <div aria-hidden className="hs-horse">
        <svg viewBox="-260 -320 470 340" role="presentation">
          <ellipse className="hs-shadow" cx={-10} cy={8} rx={170} ry={10} fill={MIDNIGHT} />
          <Dust x={-120} y={2} />
          <Horse />
        </svg>
      </div>
    </div>
  );
}
