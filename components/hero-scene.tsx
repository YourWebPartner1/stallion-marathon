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

const FAR = "#a89ed4";
const MIDNIGHT = "#1e1146";
const VIOLET = "#4a2ba3";
const GOLD = "#f2b705";
const LINE = "#b9aee0";

/* ------------------------------------------------------------------ runner */

/** Skin tones: shade, base and light, also used as a rounded gradient (pm-sk0 … pm-sk3). */
const SKIN = [
  ["#6f4126", "#a5683c", "#c98c5a"],
  ["#55311c", "#84512e", "#a87347"],
  ["#87532f", "#bf8250", "#dfa878"],
  ["#633a22", "#975e37", "#bb8052"],
];
const INK = "#160b33";
const ink = { stroke: INK, strokeWidth: 1.2, strokeLinejoin: "round" as const, strokeOpacity: 0.7 };

type Kit = { top: string; shorts: string; shoe: string; hair: string; skin: number; trim: string; bib: string };

function Runner({
  T = 0.7,
  p = 0,
  kit = { top: GOLD, shorts: MIDNIGHT, shoe: "#ffffff", hair: MIDNIGHT, skin: 0, trim: "#ffffff", bib: "21" },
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
  const tone = SKIN[kit.skin % SKIN.length];
  const skin = tint ?? `url(#pm-sk${kit.skin % SKIN.length})`;
  const far = tint ?? tone[0];
  const line = simple ? {} : ink;
  const leg = (phase: number, fill: string, near: boolean) => (
    <J x={0} y={-86} a={34} b={-48} T={T} p={phase}>
      {/* thigh: quad bulge in front */}
      <path d={seg(0, -88, 46, 20, 11, 5, 2)} fill={fill} />
      {!simple && (
        <>
          <path d="M-11.5 -97 C-4 -100 6 -100 12.5 -97 L13 -70 C8 -67 2 -67 -2 -70 L-6 -66 C-9 -67 -11 -68 -12 -70 Z" fill={near ? kit.shorts : "#140b31"} {...ink} />
          {near && <path d="M-11.6 -72 C-6 -69 6 -69 12.8 -72.5" stroke={kit.trim} strokeWidth={1.6} fill="none" />}
        </>
      )}
      <J x={0} y={-43} a={10} b={108} T={T} p={phase + 0.25}>
        {/* shin: calf bulge behind */}
        <path d={seg(0, -45, 41, 12, 7, 0, 5.5)} fill={fill} />
        {!simple && near && <path d="M-4.4 -9 H4.4 V-14 H-4.6 Z" fill="#f5f2fb" />}
        <J x={0} y={-5} a={-8} b={22} T={T} p={phase + 0.4}>
          {simple ? (
            <path d="M-6 -8 C0 -9 10 -8 15 -5 C21 -3 21 2 15 2 L-6 2 C-9 0 -9 -6 -6 -8 Z" fill={fill} />
          ) : (
            <>
              <path d="M-6.5 -9 C-2 -11 5 -10 10 -7 C16 -5 21 -3.5 21.5 -0.5 L21.5 1 L-7.5 1 C-9 -2 -9 -7 -6.5 -9 Z" fill={near ? kit.shoe : "#6e6890"} {...ink} />
              <path d="M-7.6 0 H21.6 V3 C12 3.6 0 3.6 -7.2 3 Z" fill={near ? "#f3efe6" : "#4b4570"} {...ink} />
              {near && <path d="M0 -8 L9 -2.5 M4 -9 L12 -4" stroke={kit.trim} strokeWidth={1.4} strokeLinecap="round" />}
            </>
          )}
        </J>
      </J>
    </J>
  );
  const arm = (phase: number, fill: string) => (
    <J x={7} y={-137} a={48} b={-42} T={T} p={phase}>
      <path d={seg(7, -139, 29, 13, 8, 2.5, 1.5)} fill={fill} />
      <J x={7} y={-110} a={-108} b={-64} T={T} p={phase}>
        <path d={seg(7, -111, 25, 9.5, 6.5, 1.5, 0)} fill={fill} />
        <path d="M2.2 -88 C2 -84 4 -80.5 7.5 -80.5 C11 -80.5 12.6 -84 12 -88 C11 -90.5 3.5 -90.5 2.2 -88 Z" fill={fill} />
      </J>
    </J>
  );
  return (
    <Bob a={0} b={-7} T={T / 2} p={p * 2}>
      {arm(p + 0.5, far)}
      {leg(p + 0.5, far, false)}
      {/* torso: chest forward, shoulders back */}
      <path d="M-11 -88 C-14 -106 -10 -128 -4 -142 C2 -150 18 -150 22 -141 C26 -130 20 -112 16 -100 C13 -94 12 -90 11 -88 Z" fill={skin} {...line} />
      {!simple && (
        <>
          {/* singlet with a racing stripe and the bib */}
          <path d="M-11 -88 C-13 -104 -10 -124 -6 -136 L3 -141 C7 -134 14 -134 18 -141 L21 -138 C22 -126 18 -110 14 -98 C12 -93 11 -90 11 -88 Z" fill={kit.top} {...ink} />
          <path d="M-8.5 -130 C-10 -116 -11 -102 -9.5 -90" stroke={kit.trim} strokeWidth={2.4} fill="none" opacity={0.9} />
          <path d="M3 -141 C7 -134 14 -134 18 -141" stroke={kit.trim} strokeWidth={1.6} fill="none" />
          <path d="M-6 -100 C-2 -96 6 -95 12 -97" stroke={INK} strokeWidth={1} fill="none" opacity={0.35} />
          <g transform="rotate(-6 6 -112)">
            <rect x={-3.5} y={-120} width={19} height={14} rx={1.8} fill="#ffffff" {...ink} strokeOpacity={0.5} />
            <rect x={-3.5} y={-120} width={19} height={3.2} rx={1} fill={GOLD} />
            <text x={6} y={-108.6} textAnchor="middle" fontSize={8} fontWeight={800} fill={MIDNIGHT} fontFamily="system-ui, sans-serif">
              {kit.bib}
            </text>
          </g>
        </>
      )}
      {leg(p, skin, true)}
      {/* neck */}
      <path d={seg(12, -154, 14, 9, 10)} fill={simple ? skin : tone[1]} />
      {/* head in profile: brow, nose, lips, chin */}
      <path
        d="M3.5 -161 C3.5 -170 9.5 -175.5 16.5 -175.5 C23.5 -175.5 27.5 -170.5 27.2 -165 L27.6 -162.5 L29.6 -159.4 L27.4 -158.2 L27.8 -156.2 L26.6 -154.6 C26 -151.6 23.4 -149.6 19.6 -149.4 L13.6 -149.8 C8 -151.6 3.5 -155 3.5 -161 Z"
        fill={simple ? skin : tone[1]}
        {...line}
      />
      {!simple && (
        <>
          <path d="M5 -156 C8 -151 13 -150 18 -150" stroke={tone[0]} strokeWidth={2.4} fill="none" opacity={0.55} strokeLinecap="round" />
          <ellipse cx={12.2} cy={-161} rx={2.4} ry={3.4} fill={tone[0]} />
          <path d="M20.6 -165.8 L25 -166.2" stroke={kit.hair} strokeWidth={1.4} strokeLinecap="round" />
          <circle cx={23.2} cy={-162.8} r={1.2} fill={INK} />
          <path d="M26.2 -155.8 L24 -155.6" stroke={tone[0]} strokeWidth={1} strokeLinecap="round" />
          {/* hair */}
          <path
            d={
              ponytail
                ? "M2.5 -160 C1.5 -171 9 -177.5 17.5 -177 C24.5 -176.5 28.6 -171.5 27.6 -166 C24 -169.5 18 -170 13.5 -167.5 C11.2 -165.6 10.4 -162.6 9.8 -158.6 C6.4 -156.8 3.6 -157.6 2.5 -160 Z"
                : "M3 -161.5 C2 -171 9 -177 17 -176.6 C24 -176.2 28 -171.6 27.4 -166.4 C25 -168.8 20 -169.6 15 -168.4 C12.2 -167.4 10.6 -164.6 10 -161 C7.4 -160 4.6 -160.2 3 -161.5 Z"
            }
            fill={kit.hair}
            {...ink}
          />
          <path d="M8 -172 C12 -175 18 -176 23 -174" stroke="#ffffff" strokeWidth={1.2} fill="none" opacity={0.25} strokeLinecap="round" />
          {ponytail && <path d="M3.8 -167.5 C11 -170.6 20 -171.4 27.4 -168.6" stroke={kit.trim} strokeWidth={2.6} fill="none" strokeLinecap="round" />}
        </>
      )}
      {ponytail && (
        <J x={4} y={-166} a={-10} b={16} T={T / 2} p={p * 2}>
          <path
            d="M5 -168 C-4 -173 -15 -171 -25 -161 C-17 -161.5 -9 -159 -3 -163 C-8 -157 -12 -153 -19 -150 C-7 -149.5 1 -155.5 4.6 -162 Z"
            fill={simple ? skin : kit.hair}
            {...line}
          />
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
    near,
  }: {
    x: number;
    y: number;
    p: number;
    fill: string;
    hind?: boolean;
    near?: boolean;
  }) => {
    const l1 = hind ? 56 : 54;
    const l2 = 50;
    const f = y + l1 + l2;
    return (
      <J x={x} y={y} a={hind ? 44 : 36} b={hind ? -36 : -68} T={T} p={p}>
        <path d={hind ? seg(x, y - 6, l1 + 6, 40, 15, 2, 9) : seg(x, y - 6, l1 + 6, 32, 15, 5, 2)} fill={fill} />
        {hind && <circle cx={x - 4} cy={y + l1 - 2} r={7} fill={fill} />}
        {near && !hind && <path d={`M${x - 9} ${y + 4} C${x - 6} ${y + 22} ${x - 6} ${y + 36} ${x - 4} ${y + 48}`} stroke="#a7aac0" strokeWidth={2} fill="none" opacity={0.7} strokeLinecap="round" />}
        <J x={x} y={y + l1} a={hind ? -2 : 0} b={hind ? -78 : 116} T={T} p={p + 0.25}>
          <path d={seg(x, y + l1, l2, 14, 11, 0, 1)} fill={fill} />
          {near && <path d={`M${x + 3.5} ${y + l1 + 6} V${f - 8}`} stroke="#ffffff" strokeWidth={2.2} opacity={0.75} strokeLinecap="round" />}
          <circle cx={x} cy={f} r={7.5} fill={fill} />
          <J x={x} y={f} a={-6} b={hind ? 34 : 48} T={T} p={p + 0.35}>
            <path d={seg(x + 1, f, 13, 12, 10)} fill={fill} />
            {/* feathering at the fetlock */}
            <path d={`M${x - 8} ${f + 2} C${x - 12} ${f + 8} ${x - 9} ${f + 12} ${x - 4} ${f + 12} C${x - 8} ${f + 8} ${x - 6} ${f + 5} ${x - 8} ${f + 2} Z`} fill={near ? "#e2e3ee" : "#8f84c0"} />
            <path d={`M${x - 7} ${f + 11} L${x + 9} ${f + 11} L${x + 13} ${f + 25} L${x - 9} ${f + 25} Z`} fill={MIDNIGHT} />
            <path d={`M${x + 8} ${f + 13} L${x + 11} ${f + 23}`} stroke="#6d5fb0" strokeWidth={2} strokeLinecap="round" />
            <path d={`M${x - 9.5} ${f + 25} H${x + 13.5}`} stroke={near ? GOLD : "#6d5fb0"} strokeWidth={2.4} strokeLinecap="round" />
          </J>
        </J>
      </J>
    );
  };
  const hl = { stroke: INK, strokeWidth: 1.6, strokeLinejoin: "round" as const, strokeOpacity: 0.55 };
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
              {...hl}
              strokeOpacity={0.3}
            />
            <path d="M-126 -38 C-160 -48 -196 -46 -232 -56 M-128 -32 C-170 -34 -204 -30 -238 -34 M-130 -28 C-160 -22 -196 -16 -226 -14 M-124 -42 C-150 -52 -176 -54 -206 -50" stroke={LINE} strokeWidth={1.4} fill="none" opacity={0.85} />
          </J>
          {/* barrel, chest and quarters */}
          <path
            d="M104 18 C112 -2 100 -36 70 -50 C58 -56 44 -56 30 -52 C6 -46 -26 -44 -58 -52 C-92 -60 -124 -48 -132 -20 C-138 4 -126 30 -106 38 C-96 42 -84 40 -74 36 C-50 42 -10 44 30 40 C60 38 92 34 104 18 Z"
            fill="url(#pm-horse)"
            {...hl}
          />
          {/* shading: belly, quarters, shoulder; light along the back */}
          <path d="M-104 34 C-70 40 -10 44 40 38 C70 35 94 30 104 18 C92 34 60 40 28 42 C-14 45 -60 42 -86 38 C-92 39 -98 38 -104 34 Z" fill="#9fa3bd" opacity={0.7} />
          <path d="M-132 -20 C-130 4 -120 26 -104 36 C-116 20 -122 0 -118 -22 C-114 -40 -100 -52 -84 -56 C-108 -54 -128 -42 -132 -20 Z" fill="#a8abc3" opacity={0.6} />
          <path d="M-56 -50 C-24 -42 6 -44 30 -50" stroke="#ffffff" strokeWidth={5} fill="none" opacity={0.8} strokeLinecap="round" />
          <path d="M60 -36 C76 -16 82 6 78 26 M-100 -36 C-84 -20 -80 4 -92 30 M-62 -12 C-40 -4 -10 0 20 -2 M-40 6 C-20 12 4 12 24 8" stroke="#9fa3bd" strokeWidth={2} fill="none" opacity={0.65} strokeLinecap="round" />
          <ellipse cx={-98} cy={-28} rx={14} ry={9} fill="#ffffff" opacity={0.55} transform="rotate(-20 -98 -28)" />
          {/* saddle cloth with a gold border and number */}
          <path d="M-22 -46 C-8 -54 34 -56 48 -50 L44 -6 C20 -2 -8 -2 -18 -6 Z" fill="#3b1f8e" {...hl} />
          <path d="M-17 -42 C-4 -48 32 -50 43 -45 L40 -10 C18 -7 -6 -7 -14 -10 Z" fill="none" stroke={GOLD} strokeWidth={2.4} />
          <text x={14} y={-20} textAnchor="middle" fontSize={15} fontWeight={800} fill={GOLD} fontFamily="system-ui, sans-serif">
            1
          </text>
          <path d="M6 -52 C16 -60 34 -60 42 -54 L40 -48 C30 -52 16 -52 8 -48 Z" fill="#2a1a12" />
          {/* neck and head */}
          <J x={70} y={-42} a={-5} b={5} T={T} p={0.4}>
            {/* far ear */}
            <path d="M122 -126 L119 -147 L131 -131 Z" fill="#c7c9d8" {...hl} />
            <path
              d="M48 -52 C58 -70 80 -98 108 -118 C116 -124 122 -128 128 -128 L131 -147 L139 -128 C150 -122 164 -104 176 -86 C182 -78 188 -70 186 -63 C184 -57 176 -56 168 -58 C160 -62 150 -68 140 -74 L134 -78 C126 -62 118 -38 110 -12 C106 2 104 12 104 18 L60 -20 Z"
              fill="url(#pm-horse)"
              {...hl}
            />
            <path d="M132.5 -143 L134 -130 L137 -129 Z" fill="#cdbfe6" />
            {/* cheek, jaw and throat */}
            <path d="M140 -74 C130 -84 128 -100 138 -108 C146 -100 148 -86 140 -74 Z" fill="#b8bbcf" opacity={0.6} />
            <path d="M104 18 C108 -10 120 -46 134 -78" stroke="#a8abc3" strokeWidth={6} fill="none" opacity={0.5} strokeLinecap="round" />
            <path d="M100 -100 C112 -112 124 -122 132 -126" stroke="#ffffff" strokeWidth={4} fill="none" opacity={0.85} strokeLinecap="round" />
            {/* mane flowing back */}
            <path
              d="M130 -130 C116 -136 98 -130 84 -118 C80 -118 70 -120 62 -124 C68 -114 74 -110 78 -108 C68 -104 56 -104 46 -108 C54 -96 62 -92 70 -92 C60 -86 50 -84 40 -86 C48 -72 58 -68 66 -68 C60 -62 52 -60 44 -60 C56 -50 70 -52 78 -58 C92 -82 108 -104 128 -122 Z"
              fill="url(#pm-mane)"
              {...hl}
              strokeOpacity={0.3}
            />
            <path d="M126 -128 C104 -122 84 -108 62 -122 M118 -120 C96 -110 76 -96 46 -106 M106 -106 C88 -96 74 -84 42 -84 M94 -92 C80 -80 68 -70 46 -60" stroke={LINE} strokeWidth={1.3} fill="none" opacity={0.85} />
            {/* forelock */}
            <path d="M131 -131 C138 -128 144 -122 146 -114 C141 -118 137 -120 133 -120 C136 -116 137 -112 136 -108 C132 -114 128 -120 131 -131 Z" fill="url(#pm-mane)" {...hl} strokeOpacity={0.3} />
            {/* eye, nostril and mouth */}
            <ellipse cx={152} cy={-106} rx={4.6} ry={3.4} fill={MIDNIGHT} transform="rotate(30 152 -106)" />
            <circle cx={153.6} cy={-107.4} r={1.3} fill="#ffffff" />
            <path d="M146 -111 q6 -4 12 0" stroke={MIDNIGHT} strokeWidth={1.4} fill="none" strokeLinecap="round" />
            <path d="M177 -77 C181 -77 184 -73 183 -69 C180 -71 178 -73 177 -77 Z" fill={MIDNIGHT} />
            <path d="M185 -63 C181 -62 176 -63 172 -64" stroke={MIDNIGHT} strokeWidth={1.4} fill="none" strokeLinecap="round" />
            <path d="M170 -70 C174 -66 178 -62 184 -61" stroke="#a8abc3" strokeWidth={3} fill="none" opacity={0.6} />
            {/* bridle: browband, cheekpiece, noseband, bit and reins */}
            <path d="M131 -124 L142 -117" stroke={VIOLET} strokeWidth={3.5} strokeLinecap="round" />
            <path d="M135 -122 L164 -76" stroke={VIOLET} strokeWidth={3.5} strokeLinecap="round" />
            <path d="M157 -90 C165 -94 175 -90 179 -82" stroke={VIOLET} strokeWidth={4} fill="none" strokeLinecap="round" />
            <path d="M131 -124 L142 -117 M157 -90 C165 -94 175 -90 179 -82" stroke={GOLD} strokeWidth={1} fill="none" opacity={0.9} />
            <circle cx={166} cy={-72} r={3.6} fill="none" stroke={GOLD} strokeWidth={2} />
            <path d="M104 -92 Q140 -80 164 -72" stroke="#2a1a12" strokeWidth={2.2} fill="none" />
          </J>
          {/* jockey: standing in the irons, crouched low over the withers */}
          <Bob a={0} b={4} T={T} p={0.65}>
            {/* stirrup leather and iron */}
            <path d="M18 -48 L38 -26" stroke="#2a1a12" strokeWidth={2.4} />
            <path d="M30 -23 L46 -21 M33 -23 L36 -29 M44 -21 L42 -27" stroke={GOLD} strokeWidth={2.4} strokeLinecap="round" />
            {/* breeches */}
            <path d="M-4 -86 C2 -96 16 -94 30 -86 C42 -80 52 -76 58 -70 C61 -63 56 -57 49 -58 C36 -62 20 -68 6 -72 C-1 -74 -6 -80 -4 -86 Z" fill="#f3f1fa" {...ink} strokeOpacity={0.9} />
            <path d="M6 -74 C22 -68 38 -62 50 -60" stroke="#b3abd0" strokeWidth={4} fill="none" strokeLinecap="round" />
            {/* boot with a tan cuff */}
            <path d="M46 -68 L59 -66 C57 -52 51 -38 45 -25 L32 -27 C38 -38 42 -52 46 -68 Z" fill="#1a1030" {...ink} />
            <path d="M45.5 -66 L59 -64 L58 -58 L44.4 -60 Z" fill="#c9925a" />
            <path d="M32 -27 L46 -25 C48 -23 47 -21 44 -21 L30 -22 C29 -24 30 -26 32 -27 Z" fill="#1a1030" />
            <path d="M52 -52 L47 -36" stroke="#ffffff" strokeWidth={1.4} opacity={0.35} strokeLinecap="round" />
            {/* silks: violet with gold diamonds */}
            <path d="M-8 -82 C-8 -96 10 -110 34 -116 C48 -119 62 -118 70 -112 C74 -106 70 -98 62 -96 C46 -92 26 -84 8 -74 C0 -71 -8 -75 -8 -82 Z" fill={VIOLET} {...ink} />
            {[[6, -88], [21, -97], [37, -104], [53, -108]].map(([cx, cy]) => (
              <path key={cx} d={`M${cx} ${cy - 5} L${cx + 5} ${cy} L${cx} ${cy + 5} L${cx - 5} ${cy} Z`} fill={GOLD} />
            ))}
            <path d="M-6 -78 C8 -84 30 -96 62 -100" stroke="#2c1670" strokeWidth={2} fill="none" opacity={0.5} />
            {/* far arm hidden; near arm reaches down the neck to the reins */}
            <path d="M58 -114 C66 -110 74 -104 80 -98" stroke={VIOLET} strokeWidth={10} fill="none" strokeLinecap="round" />
            <path d="M58 -114 C66 -110 74 -104 80 -98" stroke={GOLD} strokeWidth={2} fill="none" opacity={0.8} />
            <path d="M80 -98 L98 -93" stroke={VIOLET} strokeWidth={8} fill="none" strokeLinecap="round" />
            <path d="M93 -96.5 L96 -90" stroke={GOLD} strokeWidth={3} strokeLinecap="round" />
            <circle cx={103} cy={-92} r={5.5} fill={GOLD} {...ink} />
            {/* head: face under the helmet peak, goggles up */}
            <path d="M80 -118 C80 -126 88 -130 95 -128 C101 -126 103 -120 102 -116 L104.5 -112.5 L101.4 -111.2 C100.4 -107.4 96.6 -105.4 92.4 -106 C86 -107 80 -111 80 -118 Z" fill={SKIN[2][1]} {...ink} />
            <path d="M84 -112 C88 -108 93 -107 97 -107" stroke={SKIN[2][0]} strokeWidth={2} fill="none" opacity={0.6} />
            <circle cx={98.6} cy={-117.2} r={1.1} fill={INK} />
            <path d="M88 -110 L84 -124" stroke="#1a1030" strokeWidth={1} opacity={0.7} />
            <path d="M77 -118 C76 -130 86 -137 96 -135 C103 -133 106 -127 105 -121 L112 -119.5 C108 -117.4 100 -117.2 78 -116 Z" fill={VIOLET} {...ink} />
            <path d="M84 -135 C94 -134 102 -128 104.5 -121" stroke={GOLD} strokeWidth={3.4} fill="none" strokeLinecap="round" />
            <path d="M84 -127 C88 -129 96 -129 100 -126" stroke="#1a1030" strokeWidth={3} fill="none" strokeLinecap="round" />
            <circle cx={96} cy={-127} r={2.2} fill="#9fd7ff" />
            <circle cx={90} cy={-128} r={2.2} fill="#9fd7ff" />
          </Bob>
          {leg({ x: -94, y: 18, p: 0, fill: "#e8eaf2", hind: true, near: true })}
          {leg({ x: 80, y: 22, p: 0.45, fill: "#e8eaf2", near: true })}
        </J>
      </Bob>
    </g>
  );
}

/* ------------------------------------------------------------------ tiger */

/** A tapered tiger stripe hanging from (x, y): w wide at the top, l long, bending k to the side. */
const stripe = (x: number, y: number, l: number, w: number, k = 0) =>
  `M${r(x - w)} ${r(y)} C${r(x - w + k)} ${r(y + l * 0.35)} ${r(x - k)} ${r(y + l * 0.65)} ${r(x + k * 0.2)} ${r(y + l)} C${r(x + w * 0.4 - k)} ${r(y + l * 0.65)} ${r(x + w + k)} ${r(y + l * 0.35)} ${r(x + w)} ${r(y)} Z`;

function Tiger() {
  const T = 0.62;
  const FUR = "#f4f4fa";
  const STRIPE = "#1b1430";
  const leg = (x: number, p: number, fill: string, hind?: boolean) => {
    const near = fill !== FAR;
    return (
      <J x={x} y={8} a={hind ? 60 : 56} b={hind ? -42 : -72} T={T} p={p}>
        <path d={hind ? seg(x, 2, 42, 34, 13, 2, 8) : seg(x, 2, 40, 26, 14, 6, 2)} fill={fill} />
        {near && (
          <path
            d={hind ? `${stripe(x - 12, 10, 14, 2.6, -2)}${stripe(x - 4, 16, 14, 2.6, -2)}${stripe(x + 6, 22, 12, 2.4, -1)}` : `${stripe(x - 10, 14, 10, 2.4, 2)}${stripe(x - 8, 26, 10, 2.2, 2)}`}
            fill={STRIPE}
          />
        )}
        <J x={x} y={42} a={hind ? -4 : 0} b={hind ? -70 : 84} T={T} p={p + 0.25}>
          <path d={seg(x, 42, 26, 13, 11)} fill={fill} />
          {near && <path d={`M${x - 6} ${50} l8 -2 M${x - 6} ${57} l8 -1`} stroke={STRIPE} strokeWidth={2.6} strokeLinecap="round" />}
          {/* paw with toes */}
          <path d={`M${x - 6} ${64} C${x - 8} ${70} ${x - 4} ${75} ${x + 4} ${75} C${x + 12} ${75} ${x + 16} ${71} ${x + 14} ${66} C${x + 10} ${62} ${x - 2} ${61} ${x - 6} ${64} Z`} fill={fill} {...(near ? ink : {})} strokeOpacity={0.4} />
          {near && <path d={`M${x + 4} ${75} v-4 M${x + 9} ${74} v-4`} stroke="#9a96b0" strokeWidth={1.2} strokeLinecap="round" />}
        </J>
      </J>
    );
  };
  return (
    <g transform="translate(0 -76)">
      <Bob a={0} b={-12} T={T} p={0.2}>
        <J x={0} y={0} a={-7} b={7} T={T} p={0.25}>
          {leg(-74, 0.06, FAR, true)}
          {leg(52, 0.56, FAR)}
          {/* tail with dark rings and a black tip */}
          <J x={-94} y={-10} a={-12} b={12} T={T} p={0.1}>
            <path d="M-94 -12 C-118 -16 -138 -34 -162 -24" stroke={INK} strokeWidth={11} strokeOpacity={0.45} fill="none" strokeLinecap="round" />
            <path d="M-94 -12 C-118 -16 -138 -34 -162 -24" stroke={FUR} strokeWidth={9} fill="none" strokeLinecap="round" />
            <path d="M-106 -13 l2 -9 M-118 -18 l1 -9 M-130 -25 l-1 -9 M-141 -29 l-3 -8" stroke={STRIPE} strokeWidth={3.6} strokeLinecap="round" />
            <path d="M-151 -28 C-156 -27 -160 -26 -162 -24" stroke={STRIPE} strokeWidth={9.5} fill="none" strokeLinecap="round" />
          </J>
          {/* body */}
          <path
            d="M66 -22 C54 -34 30 -34 0 -32 C-40 -30 -70 -30 -90 -18 C-100 -10 -98 8 -84 16 C-60 26 -20 20 20 18 C44 18 62 16 72 4 C76 -6 74 -16 66 -22 Z"
            fill={FUR}
            {...ink}
            strokeOpacity={0.5}
          />
          {/* belly and haunch shade, light along the back */}
          <path d="M-84 16 C-60 26 -20 20 20 18 C44 18 62 16 72 4 C60 12 40 12 18 12 C-18 14 -56 16 -84 10 Z" fill="#c9c9da" opacity={0.75} />
          <path d="M-90 -18 C-100 -6 -96 8 -84 16 C-88 4 -86 -10 -76 -20 Z" fill="#c9c9da" opacity={0.7} />
          <path d="M-62 -28 C-30 -32 10 -33 40 -31" stroke="#ffffff" strokeWidth={4} fill="none" strokeLinecap="round" />
          <path d="M-86 0 C-78 -14 -64 -20 -52 -18 M44 -24 C52 -14 54 -2 48 10" stroke="#b8b8cc" strokeWidth={2} fill="none" opacity={0.8} strokeLinecap="round" />
          <path
            d={[
              stripe(-86, -14, 18, 2.4, -2),
              stripe(-76, -22, 28, 2.6, 3),
              stripe(-66, -27, 20, 2.2, -2),
              stripe(-56, -29, 32, 2.8, 3),
              stripe(-45, -30, 18, 2.2, -2),
              stripe(-34, -31, 30, 2.8, 3),
              stripe(-22, -31, 22, 2.4, -3),
              stripe(-10, -32, 30, 2.8, 3),
              stripe(2, -32, 18, 2.2, -2),
              stripe(14, -32, 26, 2.6, 3),
              stripe(26, -32, 16, 2.2, -2),
              stripe(38, -30, 20, 2.4, 3),
              stripe(-52, 19, -9, 2, 2),
              stripe(-26, 20, -10, 2, -2),
              stripe(2, 19, -8, 1.8, 2),
            ].join("")}
            fill={STRIPE}
          />
          {/* head */}
          <J x={64} y={-14} a={6} b={-6} T={T} p={0.3}>
            {/* ears: dark backs with a white spot */}
            <path d="M68 -34 C66 -46 74 -52 82 -42 Z" fill={STRIPE} />
            <circle cx={73} cy={-41} r={2.2} fill={FUR} />
            <path d="M84 -40 C86 -52 96 -52 98 -40 Z" fill={STRIPE} />
            <path d="M88 -41 C89 -47 94 -47 95 -41 Z" fill="#e8c6d4" />
            <path
              d="M60 -26 C66 -40 88 -46 104 -38 C114 -32 120 -22 122 -14 C124 -8 120 -2 114 0 L102 6 C92 10 78 8 68 2 C60 -6 58 -16 60 -26 Z"
              fill={FUR}
              {...ink}
              strokeOpacity={0.5}
            />
            {/* cheek ruff */}
            <path d="M68 2 C60 0 54 4 50 10 C58 8 62 10 66 8 C60 14 58 18 58 22 C66 16 72 12 76 6 Z" fill={FUR} {...ink} strokeOpacity={0.35} />
            {/* white muzzle, pink nose, mouth and whiskers */}
            <path d="M104 -12 C110 -20 122 -18 123 -10 C124 -2 118 2 110 2 C104 2 100 -4 104 -12 Z" fill="#ffffff" />
            <path d="M118 -18 L125 -15.5 C125 -12 122 -10.5 120 -10 C118 -12 117 -15 118 -18 Z" fill="#d98a9e" {...ink} strokeOpacity={0.5} />
            <path d="M121 -10 C120 -6 116 -4 112 -4 M121 -10 C122 -6 121 -3 119 -2" stroke={STRIPE} strokeWidth={1.4} fill="none" strokeLinecap="round" />
            <path d="M112 -8 C118 -9 128 -6 134 -2 M111 -5 C118 -4 126 0 131 5 M110 -11 C116 -14 126 -14 133 -12" stroke="#ffffff" strokeWidth={0.9} fill="none" opacity={0.9} />
            {/* eye: blue, with a dark rim */}
            <path d="M94 -26 C97 -30 103 -30 106 -26 C103 -23 97 -23 94 -26 Z" fill="#7fc3ee" stroke={STRIPE} strokeWidth={1.4} />
            <circle cx={101} cy={-26} r={1.5} fill={STRIPE} />
            <path d="M106 -26 L110 -22" stroke={STRIPE} strokeWidth={1.4} strokeLinecap="round" />
            {/* face stripes */}
            <path
              d={[stripe(84, -44, 9, 2, 0), stripe(90, -44, 10, 1.8, 1), stripe(96, -42, 8, 1.6, 2), stripe(64, -20, 8, 2, 4), stripe(66, -12, 8, 2, 5), stripe(76, -4, 7, 1.8, 4)].join("")}
              fill={STRIPE}
            />
            <path d="M84 -18 C90 -14 96 -14 100 -16" stroke="#b8b8cc" strokeWidth={2} fill="none" opacity={0.8} strokeLinecap="round" />
          </J>
          {leg(-74, 0, FUR, true)}
          {leg(52, 0.5, FUR)}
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
      <path d="M30 -20 C24 -32 2 -33 -14 -31 C-30 -29 -38 -22 -34 -14 C-28 -6 4 -4 24 -8 C32 -11 34 -15 30 -20 Z" fill="url(#pm-dragon)" {...ink} strokeOpacity={0.5} />
      <g fill="#8d5a24" opacity={0.45}>
        {[[-26, -22], [-18, -25], [-10, -21], [-2, -25], [6, -21], [14, -24], [20, -19], [-20, -16], [-6, -15], [8, -14]].map(([cx, cy]) => (
          <circle key={`${cx}${cy}`} cx={cx} cy={cy} r={1.6} />
        ))}
      </g>
      <g fill="#f7dfa4" opacity={0.7}>
        {[[-22, -20], [-14, -18], [-2, -19], [10, -18], [18, -22]].map(([cx, cy]) => (
          <circle key={`${cx}${cy}`} cx={cx} cy={cy} r={1.1} />
        ))}
      </g>
      <path d="M-30 -12 C-12 -6 10 -6 26 -10" stroke="#f9e6b8" strokeWidth={3} fill="none" strokeLinecap="round" opacity={0.9} />
      <path d="M-22 -28 q4 5 2 10 M-10 -30 q4 6 2 12 M2 -30 q4 6 2 12 M14 -29 q4 5 2 10" stroke="#8d5a24" strokeWidth={2.6} fill="none" opacity={0.6} strokeLinecap="round" />
      <path d={spikes([[-28, -12], [-19, -10], [-10, -9], [-1, -9], [8, -9], [17, -10]], -6, 5)} fill="#c98a3c" />
      {/* head: wide, flat triangle with the spiky beard */}
      <J x={26} y={-20} a={-6} b={7} T={T} p={0.3}>
        <path d="M30 -14 l-4 10 l6 -5 l0 11 l6 -8 l3 9 l4 -9 l5 6 l1 -10 Z" fill="#5c3614" />
        <path d="M22 -24 C26 -36 38 -40 48 -36 C58 -32 66 -26 70 -21 C72 -17 68 -14 62 -13 L38 -10 C28 -10 20 -14 22 -24 Z" fill="url(#pm-dragon)" {...ink} strokeOpacity={0.5} />
        <path d="M42 -33 C46 -36 52 -36 56 -32" stroke="#8d5a24" strokeWidth={2} fill="none" strokeLinecap="round" />
        <path d="M30 -16 C36 -13 44 -12 52 -13" stroke="#f7dfa4" strokeWidth={1.6} fill="none" opacity={0.8} strokeLinecap="round" />
        <path d={spikes([[24, -31], [30, -36], [37, -38]], -7, -6)} fill="#c98a3c" />
        <path d="M44 -13 C54 -14 62 -15 69 -18" stroke="#5c3614" strokeWidth={1.6} fill="none" strokeLinecap="round" />
        <circle cx={49} cy={-28} r={4} fill="#f2b705" />
        <circle cx={49.6} cy={-28} r={2.1} fill={MIDNIGHT} />
        <circle cx={66} cy={-22} r={1.2} fill="#5c3614" />
        <circle cx={50.4} cy={-28.8} r={0.8} fill="#ffffff" />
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
        <path d="M22 -8 C28 -12 32 -22 38 -27 C46 -32 56 -28 56 -20 C56 -14 48 -13 43 -13 C38 -9 34 -4 24 -2 Z" fill="url(#pm-turtle)" {...ink} strokeOpacity={0.6} />
        <path d="M28 -10 C32 -14 36 -16 40 -16" stroke="#4c7a4a" strokeWidth={1.4} fill="none" opacity={0.7} />
        <circle cx={34} cy={-19} r={1.3} fill="#4c7a4a" />
        <circle cx={39} cy={-23} r={1.1} fill="#4c7a4a" />
        <circle cx={48} cy={-22} r={2.4} fill="#fff" />
        <circle cx={48.6} cy={-22} r={1.4} fill={MIDNIGHT} />
        <path d="M47 -16 C50 -15 53 -16 55 -18" stroke={MIDNIGHT} strokeWidth={1.4} fill="none" strokeLinecap="round" />
      </J>
      <path d="M-34 -8 C-34 -44 32 -46 34 -8 Z" fill="url(#pm-shell)" {...ink} strokeOpacity={0.6} />
      {/* plates: three down the middle, the side ones and a scalloped rim */}
      <g fill="#6fa25a" stroke="#24452a" strokeWidth={1.4} strokeLinejoin="round">
        <path d="M-14 -33 L-6 -37 L5 -37 L12 -33 L9 -24 L-10 -24 Z" />
        <path d="M-25 -20 L-14 -33 L-10 -24 L-14 -14 L-27 -13 Z" />
        <path d="M24 -20 L12 -33 L9 -24 L13 -14 L27 -13 Z" />
        <path d="M-10 -24 L9 -24 L13 -14 L-14 -14 Z" />
      </g>
      <path d="M-34 -8 q4 -6 8 0 q4 -6 8 0 q4 -6 8 0 q4 -6 8 0 q4 -6 8 0 q4 -6 8 0 q4 -6 8 0 q4 -6 8 0 q2 -3 4 0" stroke="#24452a" strokeWidth={1.3} fill="none" opacity={0.8} />
      <path d="M-4 -33 C0 -34 4 -34 6 -33 M-20 -22 C-18 -25 -16 -27 -14 -28" stroke="#d9efb0" strokeWidth={1.4} fill="none" opacity={0.7} strokeLinecap="round" />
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
  { top: "#e4572e", shorts: MIDNIGHT, shoe: "#ffffff", hair: "#1b1222", skin: 0, trim: "#ffffff", bib: "108" },
  { top: GOLD, shorts: "#3b1f8e", shoe: "#ffffff", hair: "#21140f", skin: 2, trim: MIDNIGHT, bib: "42" },
  { top: "#ffffff", shorts: VIOLET, shoe: GOLD, hair: "#1b1222", skin: 1, trim: VIOLET, bib: "314" },
  { top: "#1f8a9e", shorts: MIDNIGHT, shoe: GOLD, hair: "#3a2216", skin: 3, trim: "#ffffff", bib: "77" },
  { top: "#c23b8f", shorts: MIDNIGHT, shoe: "#ffffff", hair: "#1b1222", skin: 2, trim: GOLD, bib: "250" },
  { top: "#6d4bd1", shorts: MIDNIGHT, shoe: "#ffffff", hair: "#3a2216", skin: 0, trim: GOLD, bib: "19" },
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
            ...SKIN.map(([d, m, l], i) => [`pm-sk${i}`, "0 0 1 0", d, m, l, m]),
          ] as string[][]
        ).map(([id, dir, ...stops]) => {
          const [x1, y1, x2, y2] = dir.split(" ");
          return (
            <linearGradient key={id} id={id} x1={x1} y1={y1} x2={x2} y2={y2}>
              {stops.map((c, i) => (
                <stop key={i} offset={i / (stops.length - 1)} stopColor={c} />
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
    <svg className="hs-field hs-wide" viewBox="0 0 1600 480" preserveAspectRatio="xMidYMax slice" role="presentation">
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
        <g className="hs-cast">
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
        </g>
        <Dust x={44} y={436} />
        <g className="hs-cast">
        <Place x={80} y={440} s={1.3} drift={6} T={8}>
          <Turtle />
        </Place>
        <Place x={304} y={436} s={1.12} drift={8} T={6} p={0.4}>
          <BeardedDragon />
        </Place>
        <Place x={524} y={450} s={0.94} drift={10} T={5} p={0.7}>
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
      </g>
    </svg>
  );
}

/** Phones: the same order with fewer runners, standing in depth so each stays clear. */
function PhoneField() {
  return (
    <svg className="hs-field hs-tall" viewBox="0 0 700 600" preserveAspectRatio="xMidYMax slice" role="presentation">
      <g className="hs-sky">
        <g transform="translate(0 60)">
          <Skyline />
          <g transform="translate(1600 0)">
            <Skyline />
          </g>
        </g>
      </g>
      <Ground w={700} top={358} h={242} />
      <g className="hs-enter hs-cast">
        <Place x={74} y={408} s={0.92} drift={5} T={8}>
          <Turtle />
        </Place>
        <Place x={262} y={416} s={1} T={6.2} p={0.5}>
          <Runner T={0.7} p={0.55} kit={KITS[0]} />
        </Place>
        <Place x={372} y={412} s={1} T={5.6} p={0.2}>
          <Runner T={0.66} p={0.1} kit={KITS[1]} ponytail />
        </Place>
        <Place x={146} y={476} s={0.98} drift={8} T={6} p={0.4}>
          <BeardedDragon />
        </Place>
        <Place x={156} y={590} s={0.8} drift={8} T={5} p={0.7}>
          <Tiger />
        </Place>
        <Place x={336} y={532} s={1.14} T={6} p={0.7}>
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
    // The figures as real 3D meshes, once the page has settled; the drawn ones stay until then.
    let hero3d: { dispose: () => void } | null = null;
    let gone = false;
    const frame = el.querySelector<HTMLElement>(".hs-frame");
    const box = el.querySelector<HTMLElement>(".hs-horse");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (frame && box) {
      import("@/lib/hero-3d")
        .then(({ startHero3D }) => {
          if (gone) return;
          hero3d = startHero3D(el, frame, box, () => el.setAttribute("data-3d", ""), still);
        })
        .catch(() => {});
    }
    return () => {
      gone = true;
      off();
      io?.disconnect();
      hero3d?.dispose();
      el.removeAttribute("data-3d");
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
          <g className="hs-cast">
            <Dust x={-120} y={2} />
            <Horse />
          </g>
        </svg>
      </div>
    </div>
  );
}
