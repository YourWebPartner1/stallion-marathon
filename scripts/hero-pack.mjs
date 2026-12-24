// Prepares the picture from Maya's round logo for the animated hero (lib/hero-pack.ts):
//   public/hero/pack-layers.webp  every figure cut out (runners' legs apart), packed on one sheet
//   public/hero/pack.webp         the whole group, shown when nothing can move
//   lib/hero-pack.json            where each piece sits, on the sheet and in the picture
// Lengths are pixels of the logo doubled (2160 wide). Run: node scripts/hero-pack.mjs
import { writeFileSync } from "node:fs";
import sharp from "sharp";
const W = 2160, H = 1230, src = "assets/hero/logo-pack.jpg";
const rgb = await sharp(src).extract({ left: 0, top: 0, width: 1080, height: H / 2 }).resize(W, H, { kernel: "lanczos3" }).sharpen({ sigma: 1.4, m1: 0.6, m2: 1.2 }).removeAlpha().raw().toBuffer();

// Outlines were drawn on five enlargements of the logo; Z turns those points into picture points.
const from = { a: [80, 90, 4], b: [80, 310, 4], c: [350, 180, 4], d: [510, 245, 3.6923], e: [470, 190, 5], o: [0, 0, 1] };
const Z = (k, s) => s.trim().split(/\s+/).map((p) => p.split(",").map((v, i) => 2 * (from[k][i] + v / from[k][2])));
const P = {
  eagle: Z("o", "578,66 625,68 690,136 735,150 800,112 814,124 776,164 768,178 705,204 650,220 622,214 622,188 650,172 600,122"),
  elephant: Z("a", "90,905 150,830 240,700 290,630 440,515 540,445 700,355 900,308 1060,240 1200,185 1260,148 1330,138 1480,146 1535,230 1592,290 1592,330 1680,385 1722,330 1695,250 1600,200 1560,130 1585,50 1655,33 1722,60 1717,128 1690,130 1650,90 1640,130 1680,170 1790,225 1828,330 1805,440 1740,505 1650,525 1732,552 1732,588 1600,590 1520,565 1510,602 1440,575 1360,565 1300,640 1285,760 1240,870 1250,1000 1100,1000 1100,930 1000,925 900,935 800,955 700,970 600,975 400,985 330,1040 230,1040 200,980 290,920 340,800 355,700 395,590 300,690 235,810 190,860"),
  deer: Z("c", "740,140 800,75 1190,140 1185,250 1265,335 1257,390 1130,405 1060,560 1060,630 1185,655 1195,700 1145,760 1060,740 1000,775 920,808 845,782 850,735 960,700 970,662 850,690 740,702 660,700 560,690 520,640 540,590 620,510 740,468 980,450 1050,370 960,310 965,285 1000,280 760,225"),
  manD: Z("c", "1298,440 1308,398 1400,376 1452,393 1458,430 1472,490 1456,538 1400,552 1442,610 1447,660 1480,682 1490,640 1462,600 1490,577 1527,610 1522,660 1482,752 1450,782 1408,762 1388,722 1362,742 1315,812 1335,845 1290,890 1180,880 1132,850 1140,795 1168,770 1200,700 1205,622 1182,604 1142,622 1132,680 1122,740 1148,780 1142,822 1100,828 1073,792 1088,720 1068,640 1083,595 1178,545 1238,520 1338,518 1350,500 1308,482"),
  green: Z("c", "556,402 600,360 650,328 690,313 742,328 755,380 752,442 716,456 713,475 746,500 750,550 752,590 790,575 783,552 805,536 829,560 822,592 782,642 745,657 723,640 714,612 700,625 690,658 694,690 700,730 640,750 540,745 535,700 550,655 582,640 556,640 508,602 468,552 474,528 560,478 620,453 665,440 640,402 590,428"),
  man: Z("a", "560,760 565,715 620,696 682,706 694,770 689,837 655,854 668,880 694,905 692,955 685,985 718,968 708,935 735,916 767,935 766,977 727,1037 690,1062 654,1047 640,1000 620,1010 590,1085 600,1120 540,1190 420,1200 383,1165 412,1085 435,1045 470,1000 478,920 450,908 405,925 390,960 387,1015 407,1060 404,1097 370,1107 333,1094 336,1040 349,1000 333,930 343,888 440,848 470,823 555,818 592,800"),
  manLeg: Z("b", "415,195 380,290 330,342 250,363 215,408 142,468 135,434 100,432 88,470 57,540 66,594 112,592 128,548 165,494 240,442 320,412 385,398 445,342 505,290 545,235 520,180 450,163"),
  cap: Z("a", "1348,790 1358,740 1400,718 1450,728 1502,745 1502,777 1472,790 1472,852 1430,858 1410,872 1457,900 1467,950 1462,985 1495,965 1483,945 1525,938 1539,975 1502,1032 1460,1063 1423,1052 1412,1002 1390,1040 1362,1100 1372,1130 1300,1195 1200,1180 1195,1165 1215,1085 1240,1040 1267,960 1262,902 1215,907 1190,940 1187,1000 1182,1030 1200,1055 1185,1075 1165,1083 1143,1062 1148,1000 1143,930 1158,888 1200,863 1290,853 1340,843 1375,838 1385,800"),
  tiger: Z("b", "98,518 170,532 300,500 400,440 480,383 620,328 700,288 780,228 860,186 960,143 1020,143 1160,163 1192,172 1197,200 1238,290 1234,340 1218,362 1182,418 1130,424 1110,440 1192,498 1224,545 1219,602 1180,628 1140,606 1080,604 1040,566 1000,533 900,543 820,574 740,564 600,556 520,590 440,624 330,646 282,722 230,758 188,742 192,695 268,660 263,618 340,588 400,520 390,500 300,552 180,574 108,552"),
  tigerFar: Z("b", "740,500 742,566 680,594 600,644 500,684 424,722 404,778 338,778 322,738 378,690 474,640 480,605 540,560 600,520"),
  lady: Z("b", "1330,375 1400,240 1480,198 1560,190 1606,200 1640,163 1700,157 1742,190 1753,250 1747,297 1702,312 1702,340 1742,360 1763,400 1757,460 1780,455 1798,420 1783,385 1815,368 1847,395 1842,432 1802,522 1760,562 1728,542 1714,492 1692,532 1667,590 1660,610 1650,690 1560,715 1480,695 1453,640 1456,600 1470,560 1548,513 1573,490 1560,402 1500,422 1442,452 1402,512 1397,570 1397,612 1355,624 1317,602 1338,510 1358,470 1388,408 1440,368 1540,333 1598,318 1636,300 1612,262 1560,300 1480,342 1440,372 1390,390"),
  ladyLeg: Z("b", "1500,520 1580,538 1702,588 1782,658 1802,710 1782,772 1682,834 1602,904 1587,922 1582,944 1566,962 1557,1012 1540,1037 1498,1012 1472,962 1463,880 1488,848 1530,858 1588,790 1618,742 1642,720 1580,712 1500,694 1452,640 1462,566"),
  ladyFar: Z("b", "1470,640 1600,640 1620,700 1545,792 1442,853 1382,872 1332,922 1252,992 1232,1022 1247,1102 1158,1102 1127,1010 1148,957 1190,950 1268,870 1288,828 1380,778 1440,738"),
  turtle: Z("b", "420,882 478,820 560,748 700,712 840,737 922,800 960,842 1000,800 1060,788 1108,808 1108,862 1072,892 985,940 1050,978 1068,1020 1088,1080 978,1077 972,1010 940,972 880,1002 800,1002 762,1032 742,1080 622,1080 638,1030 655,980 560,982 480,967 442,1042 342,1032 348,990 400,950 468,922 428,902"),
  horse: Z("d", "5,762 90,688 200,638 270,592 240,560 250,540 380,535 500,558 640,588 740,578 830,578 812,540 832,512 940,528 970,500 880,455 843,420 843,360 908,308 915,285 960,262 1050,205 910,205 895,185 990,128 1060,115 1137,145 1150,78 1240,40 1322,80 1352,150 1302,170 1293,232 1230,240 1240,300 1300,228 1350,178 1480,160 1600,165 1700,215 1757,235 1760,320 1802,420 1832,490 1858,590 1822,648 1730,643 1698,585 1650,583 1560,508 1503,565 1472,640 1482,712 1540,755 1553,800 1533,850 1442,952 1402,1002 1292,1042 1190,1062 1178,1000 1198,948 1300,930 1358,918 1398,888 1445,822 1360,850 1270,862 1180,882 980,882 860,850 740,880 640,912 502,960 442,1032 372,1082 322,1152 292,1202 242,1252 183,1252 178,1198 240,1148 328,1050 366,960 466,890 496,802 440,812 300,872 180,905 85,905 88,840"),
  horseNear: Z("d", "1185,735 1300,733 1440,740 1532,752 1556,800 1533,850 1442,952 1402,1002 1292,1042 1190,1062 1178,1000 1198,948 1300,930 1358,918 1398,888 1445,822 1360,850 1270,862 1200,850 1170,790"),
  tigerNear: Z("b", "790,430 900,398 1040,440 1110,440 1192,498 1224,545 1219,602 1180,628 1140,606 1080,604 1040,566 1000,533 900,543 830,562 785,510"),
  deerNear: Z("e", "482,712 520,690 590,684 660,698 703,722 708,752 690,785 640,832 596,880 545,920 502,936 466,918 470,876 520,862 528,836 572,830 618,792 640,764 570,772 505,768 476,742"),
  horseHind: Z("d", "990,850 975,902 882,962 792,984 682,1062 602,1132 547,1172 522,1202 482,1258 408,1254 412,1190 468,1130 518,1070 598,970 700,905 760,840 860,820"),
  horseFore: Z("d", "1440,690 1600,698 1662,750 1752,860 1742,902 1702,952 1692,1002 1642,1004 1627,1064 1556,1042 1556,958 1588,930 1636,918 1618,852 1545,790 1460,760"),
};
/** Parts whose outline is exact: nothing inside is cut away. */
const SOLID = {
  horse: Z("d", "240,1145 320,1155 250,1265 170,1265 172,1190"), horseHind: Z("d", "470,1140 540,1180 490,1265 400,1262 405,1185"),
  manLeg: Z("b", "360,150 560,150 560,370 300,370"), man: Z("a", "400,1040 640,1060 640,1220 360,1220"), cap: Z("a", "1205,1040 1400,1060 1400,1220 1170,1220"),
};
/** What a body gives up to a leg of its own. */
const OFF = {
  horse: Z("d", "1335,752 1400,744 1482,738 1500,700 1620,700 1620,1100 1150,1100 1165,900 1270,870 1335,850"),
  tiger: Z("b", "965,470 1050,452 1108,436 1140,430 1260,480 1260,660 1000,660 955,548"),
  deer: Z("e", "716,688 690,728 645,766 550,800 440,826 440,1050 1050,1050 1050,688"),
};
/** Dark night caught along an edge, eaten away from the outside in. */
const EDGE = {
  man: Z("a", "300,770 590,770 610,835 640,835 640,1030 800,1030 800,890 860,890 860,1120 300,1120"), cap: Z("a", "1100,800 1340,800 1360,835 1420,835 1420,1010 1560,900 1580,1090 1100,1090"),
  deer: Z("e", "800,300 850,240 1010,240 1010,396 978,372 930,358 870,330"),
};
/** Night showing through inside an outline. */
const HOLES = { green: Z("c", "528,556 585,505 602,560 592,612 580,640 562,612"), horse: Z("d", "0,600 78,600 86,700 60,742 0,752") };
/** Parts dressed in purple, where only the dark night may be cut away, not the colour. */
const DRESSED = {
  horse: Z("d", "812,500 860,430 843,360 905,300 1050,200 1130,150 1150,40 1330,60 1360,160 1290,240 1240,330 1320,400 1560,480 1540,300 1620,270 1800,320 1860,520 1700,590 1540,560 1480,700 1420,730 1180,900 1010,890 860,780 840,600"),
  man: Z("a", "420,1040 640,1040 640,1210 370,1210"), cap: Z("a", "1215,1040 1390,1040 1390,1210 1180,1210"), green: Z("c", "520,630 710,630 710,770 520,770"),
  manD: Z("c", "1130,510 1460,510 1460,780 1330,900 1120,860"), manLeg: Z("b", "370,150 560,150 560,350 370,350"), lady: Z("b", "1540,310 1780,310 1780,560 1660,620 1460,620 1560,500"),
};

const poly = async (pts, blur, grow, bx) => {
  const [x, y, w, h] = bx, d = pts.map((p) => `${(p[0] - x).toFixed(1)},${(p[1] - y).toFixed(1)}`).join(" ");
  return sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#000"/><polygon points="${d}" fill="#fff" stroke="#fff" stroke-width="${grow}" stroke-linejoin="round"/></svg>`)).blur(blur).extractChannel(0).raw().toBuffer();
};
const soft = (buf, w, h, s) => sharp(Buffer.from(buf), { raw: { width: w, height: h, channels: 1 } }).blur(s).extractChannel(0).raw().toBuffer();
const clamp = (v) => Math.min(1, Math.max(0, v));

/** Fills what `known` leaves empty with colours spreading in from its edges (pull-push). */
function fill(col, known, w0, h0) {
  let w = w0, h = h0, cur = new Float32Array(w * h * 4);
  const lv = [];
  for (let i = 0; i < w * h; i++) { const a = known[i] / 255; for (let c = 0; c < 3; c++) cur[i * 4 + c] = col[i * 3 + c] * a; cur[i * 4 + 3] = a; }
  while (true) {
    lv.push({ w, h, d: cur });
    if (w < 3 || h < 3) break;
    const nw = Math.ceil(w / 2), nh = Math.ceil(h / 2), nx = new Float32Array(nw * nh * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 4; c++) nx[((y >> 1) * nw + (x >> 1)) * 4 + c] += cur[(y * w + x) * 4 + c];
    for (let i = 0; i < nw * nh; i++) { const a = nx[i * 4 + 3]; if (a > 1) for (let c = 0; c < 4; c++) nx[i * 4 + c] /= a; }
    cur = nx; w = nw; h = nh;
  }
  for (let l = lv.length - 2; l >= 0; l--) {
    const a = lv[l], b = lv[l + 1];
    for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) {
      const i = (y * a.w + x) * 4, need = 1 - Math.min(1, a.d[i + 3]);
      if (need <= 0) continue;
      const fx = Math.max(0, x / 2 - 0.25), fy = Math.max(0, y / 2 - 0.25), x0 = Math.min(b.w - 1, fx | 0), y0 = Math.min(b.h - 1, fy | 0), x1 = Math.min(b.w - 1, x0 + 1), y1 = Math.min(b.h - 1, y0 + 1), u = fx - x0, v = fy - y0;
      for (let c = 0; c < 4; c++) a.d[i + c] += need * ((b.d[(y0 * b.w + x0) * 4 + c] * (1 - u) + b.d[(y0 * b.w + x1) * 4 + c] * u) * (1 - v) + (b.d[(y1 * b.w + x0) * 4 + c] * (1 - u) + b.d[(y1 * b.w + x1) * 4 + c] * u) * v);
    }
  }
  return lv[0].d;
}

// Front to back: what is already cut hides what comes after. `under` also paints in the hidden part.
const front = new Uint8Array(W * H), pieces = {};
const purple = (r, g, b) => ((r + b) / 2 - g) / (Math.max(r, b) + 12);
async function cut(id, o = {}) {
  const pts = P[id], xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), pad = 8;
  const x = Math.max(0, Math.floor(Math.min(...xs)) - pad), y = Math.max(0, Math.floor(Math.min(...ys)) - pad), w = Math.min(W, Math.ceil(Math.max(...xs)) + pad) - x, h = Math.min(H, Math.ceil(Math.max(...ys)) + pad) - y, bx = [x, y, w, h];
  const shape = await poly(pts, 1.4, 1, bx), rim = await poly(pts, 13, 0, bx), dress = DRESSED[id] ? await poly(DRESSED[id], 3, 0, bx) : null, sure = SOLID[id] ? await poly(SOLID[id], 3, 0, bx) : null, hole = HOLES[id] ? await poly(HOLES[id], 1.4, 0, bx) : null, lace = o.lace ? await poly(o.lace, 4, 0, bx) : null, edge = EDGE[id] ? await poly(EDGE[id], 1, 0, bx) : null, paint = o.paint ? await poly(o.paint, 1.4, 6, bx) : null;
  if (OFF[id]) { const off = await poly(OFF[id], 2, 0, bx); for (let i = 0; i < w * h; i++) shape[i] *= 1 - off[i] / 255; }
  const m = Buffer.from(shape), col = Buffer.alloc(w * h * 3);
  for (let i = 0; i < w * h; i++) {
    const j = (y + ((i / w) | 0)) * W + x + (i % w), r = rgb[j * 3], g = rgb[j * 3 + 1], b = rgb[j * 3 + 2];
    col[i * 3] = r; col[i * 3 + 1] = g; col[i * 3 + 2] = b;
    if (hole) m[i] *= 1 - hole[i] / 255;
    if (!m[i] || (o.rim && rim[i] > 236 && !(lace && lace[i] > 128))) continue;
    const p = clamp((purple(r, g, b) - 0.3) / 0.2), dark = clamp((104 - Math.max(r, b)) / 26), d = dress ? dress[i] / 255 : 0;
    // Lime light behind a grey coat.
    const lime = (o.grey && rim[i] < 220) || (lace && lace[i] > 128) ? clamp((g - Math.max(r * 0.92, b) - 26) / 24) * (g > r + 8 ? 1 : 0) : 0;
    const glow = lace && lace[i] > 128 ? Math.max(clamp((Math.min(r, g) - b - 34) / 20), clamp((g - Math.max(r, b) - 10) / 12)) : 0;
    m[i] *= 1 - Math.max(lime, glow, p * (1 - d + d * dark)) * (1 - (sure ? sure[i] / 255 : 0));
  }
  const murk = (i) => { const hi = Math.max(col[i * 3], col[i * 3 + 1], col[i * 3 + 2]), lo = Math.min(col[i * 3], col[i * 3 + 1], col[i * 3 + 2]); return hi < 74 || (hi < 112 && hi - lo < 28); };
  if (edge) for (let n = 0; n < 24; n++) {
    const was = Buffer.from(m);
    for (let i = w; i < w * (h - 1); i++) if (was[i] && edge[i] > 128 && murk(i) && Math.min(was[i - 1], was[i + 1], was[i - w], was[i + w]) < 40) m[i] = 0;
  }
  const keyed = await soft(m, w, h, 0.8), seen = Buffer.alloc(w * h), alpha = Buffer.alloc(w * h);
  for (let i = 0; i < w * h; i++) { const j = (y + ((i / w) | 0)) * W + x + (i % w); seen[i] = o.over ? keyed[i] : (keyed[i] * (255 - front[j])) / 255; alpha[i] = o.under ? Math.min(255, seen[i] + (shape[i] * front[j]) / 255) : seen[i]; }
  const solid = seen.map((v, i) => (v > 190 && !(paint && paint[i] > 20) ? 255 : 0));
  pieces[id] = { x, y, w, h, rgb: fill(col, solid, w, h), a: alpha };
  if (!o.quiet) for (let i = 0; i < w * h; i++) { const j = (y + ((i / w) | 0)) * W + x + (i % w); front[j] = Math.max(front[j], keyed[i]); }
}
const each = (p, f) => { for (let i = 0; i < p.w * p.h; i++) if (p.a[i]) f(i, p.x + (i % p.w), p.y + ((i / p.w) | 0), p); };
const fade = (id, f) => each(pieces[id], (i, x, y, p) => (p.a[i] *= clamp(f(x, y))));
/** A copy of a piece, scaled, moved and recoloured. */
function copy(id, to, { from: [fx, fy], at: [tx, ty], s = 1, sy = s, tint = (c) => c }) {
  const p = pieces[id], x = Math.floor(tx + (p.x - fx) * s), y = Math.floor(ty + (p.y - fy) * sy), w = Math.ceil(p.w * s) + 1, h = Math.ceil(p.h * sy) + 1, q = { x, y, w, h, rgb: new Float32Array(w * h * 4), a: Buffer.alloc(w * h) };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const u = (x + i - tx) / s + fx - p.x, v = (y + j - ty) / sy + fy - p.y, x0 = Math.floor(u), y0 = Math.floor(v), k = u - x0, l = v - y0, o = j * w + i;
    if (x0 < 0 || y0 < 0 || x0 > p.w - 2 || y0 > p.h - 2) continue;
    const g = (b, n, c) => (b[(y0 * p.w + x0) * n + c] * (1 - k) + b[(y0 * p.w + x0 + 1) * n + c] * k) * (1 - l) + (b[((y0 + 1) * p.w + x0) * n + c] * (1 - k) + b[((y0 + 1) * p.w + x0 + 1) * n + c] * k) * l;
    q.a[o] = g(p.a, 1, 0);
    tint([g(p.rgb, 4, 0), g(p.rgb, 4, 1), g(p.rgb, 4, 2)], x + i, y + j).forEach((c, n) => (q.rgb[o * 4 + n] = c));
  }
  pieces[to] = q;
}

await cut("horse", { rim: 1, lace: Z("d", "0,520 640,520 640,560 440,820 300,880 0,920") });
await cut("horseNear", { rim: 1, over: 1 });
await cut("horseHind", { grey: 1, under: 1 });
await cut("horseFore", { grey: 1, under: 1 });
await cut("ladyLeg", { rim: 1 });
await cut("lady", { rim: 1 });
await cut("ladyFar", { under: 1 });
await cut("turtle", { rim: 1 });
await cut("tiger", { rim: 1 });
await cut("tigerNear", { rim: 1, over: 1 });
await cut("tigerFar", { rim: 1, under: 1 });
await cut("cap", { rim: 1, under: 1 });
await cut("man", { rim: 1, under: 1 });
await cut("manLeg", { rim: 1, under: 1 });
await cut("green", { rim: 1, under: 1 });
await cut("manD", { rim: 1, under: 1 });
await cut("deerNear", { grey: 1, rim: 1, over: 1, quiet: 1 });
// The leg is lifted off the body, and the coat closed over behind it.
await cut("deer", { grey: 1, rim: 1, under: 1, paint: P.deerNear, lace: Z("c", "700,60 1240,60 1290,250 1290,350 1240,345 1190,300 1120,262 980,285 960,300 700,250") });
await cut("elephant", { grey: 1, rim: 1, under: 1 });
await cut("eagle", { grey: 1 });

const mixIn = (p, i, px, a) => {
  const have = p.a[i] / 255, all = a + have * (1 - a);
  if (all <= 0) return;
  for (let c = 0; c < 3; c++) p.rgb[i * 4 + c] = (px[c] * a + p.rgb[i * 4 + c] * have * (1 - a)) / all;
  p.a[i] = Math.round(all * 255);
};
const grow = (id, y1) => { const p = pieces[id], h = Math.max(p.h, Math.ceil(y1 - p.y)); if (h === p.h) return; const a = Buffer.alloc(p.w * h), c = new Float32Array(p.w * h * 4); p.a.copy(a); c.set(p.rgb.subarray(0, p.w * p.h * 4)); Object.assign(p, { h, a, rgb: c }); };
const at = (k, x, y) => Z(k, `${x},${y}`)[0];
const grey = (c, m = [1.0, 0.98, 1.04]) => { const l = 0.32 * c[0] + 0.45 * c[1] + 0.23 * c[2]; return m.map((v) => v * l); };

// The front legs grow out of the shoulder without a seam.
fade("horseNear", (x) => (x - at("d", 1180, 0)[0]) / 34);
fade("tigerNear", (x) => (x - at("b", 795, 0)[0]) / 30);
{ const [px, py] = at("e", 545, 722); fade("deerNear", (x, y) => (y > at("e", 0, 790)[1] ? 1 : (x - px + 22) / 24 + 0 * py)); }
// The far one is round where it turns under the chest, and in its shade.
{
  const [px, py] = at("d", 1480, 720), [qx, qy] = at("d", 1610, 750), L = Math.hypot(qx - px, qy - py);
  each(pieces.horseFore, (i, x, y, p) => {
    const s = ((x - px) * (qx - px) + (y - py) * (qy - py)) / L, n = Math.abs((x - px) * (qy - py) - (y - py) * (qx - px)) / L, k = 0.6 + 0.4 * clamp((s - 10) / 45);
    p.a[i] *= clamp((s < 0 ? 19 - Math.hypot(s, n) : 9) / 5);
    for (let c = 0; c < 3; c++) p.rgb[i * 4 + c] *= k;
  });
}

// The lady's hip stays behind when her leg swings.
{
  const [hx, hy] = at("b", 1535, 612), L = pieces.ladyLeg, p = pieces.lady;
  grow("lady", hy + 60);
  for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) {
    const X = L.x + x, Y = L.y + y, i = y * L.w + x, d = Math.hypot((X - hx) * 0.95, Y - hy), u = X - p.x, v = Y - p.y;
    if (u < 0 || v < 0 || u >= p.w || v >= p.h) continue;
    const a = (L.a[i] / 255) * clamp((44 - d) / 5);
    if (a <= 0) continue;
    // Without the stripe, which goes with the leg.
    const px = [0, 1, 2].map((c) => L.rgb[i * 4 + c]), lime = clamp((Math.min(px[0], px[1]) - px[2] - 16) / 30), l = 0.62 * px[1];
    mixIn(p, v * p.w + u, px.map((c, n) => c * (1 - lime) + [1, 0.98, 1.08][n] * l * lime), a);
  }
  // Where the near leg hid the far one: legging grey.
  each(pieces.ladyFar, (i, x, y, q) => { const k = clamp((at("b", 0, 735)[1] - y) / 22); [104, 100, 112].forEach((c, n) => (q.rgb[i * 4 + n] = q.rgb[i * 4 + n] * (1 - k) + c * k)); });
}
// Shorts: the bodies end at the hip, each leg brings its own.
const SHORTS = [66, 22, 98];
each(pieces.green, (i, x, y, p) => { const k = clamp((y - at("c", 0, 684)[1]) / 10); if (k) SHORTS.forEach((c, n) => (p.rgb[i * 4 + n] = p.rgb[i * 4 + n] * (1 - k) + c * k)); });
fade("green", (x, y) => (at("c", 0, 742)[1] - y) / 8);
for (const [id, off] of [["man", 0], ["cap", 808]]) {
  // The bare thigh goes with the leg; what stays is the pair of shorts.
  const [ax, ay] = at("a", 602 + off, 1092), [bx, by] = at("a", 512 + off, 1172), L = Math.hypot(bx - ax, by - ay);
  fade(id, (x, y) => Math.min((at("a", 0, 1162)[1] - y) / 12, y < ay ? 1 : 1 + ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / L / 5));
}
{
  // The hidden top of the leg: the same shorts, lit from the front.
  const [hx, hy] = at("b", 470, 215), [kx, ky] = at("b", 335, 372), dx = kx - hx, dy = ky - hy, L = Math.hypot(dx, dy);
  each(pieces.manLeg, (i, x, y, p) => {
    const t = ((x - hx) * dx + (y - hy) * dy) / (L * L), n = ((x - hx) * dy - (y - hy) * dx) / L, k = clamp((0.6 - t) * 14);
    if (!k) return;
    const lit = 0.62 + 0.5 * clamp(1 - Math.abs(n - 8) / 44) - 0.16 * clamp((t - 0.48) * 10);
    [72, 21, 108].forEach((c, m) => (p.rgb[i * 4 + m] = p.rgb[i * 4 + m] * (1 - k) + c * lit * k));
  });
}
fade("manD", (x, y) => (at("c", 0, 850)[1] - y) / 12);
const [mx, my] = at("b", 478, 215), hips = { man: at("b", 478, 215), cap: at("a", 1290, 1098), green: at("c", 622, 712), manD: at("c", 1228, 822) };
const cloth = { cap: null, green: null, manD: ([r, g, b]) => (b > g * 1.35 && b > r * 0.9 ? [b * 0.3 + 14, b * 0.3 + 14, b * 0.3 + 19] : [r, g, b]) };
for (const id of ["cap", "green", "manD"]) copy("manLeg", id + "Leg", { from: [mx, my], at: hips[id], s: id === "green" ? 0.88 : 1, tint: cloth[id] ?? ((c) => c) });
for (const id of ["man", "cap", "green", "manD"]) {
  const p = pieces[id + "Leg"], [hx, hy] = hips[id];
  pieces[id + "Far"] = { ...p, rgb: p.rgb.map((v, i) => (i % 4 === 3 ? v : v * 0.62)) };
  void hx; void hy;
}
pieces.ladyFar.rgb.forEach((v, i) => (pieces.ladyFar.rgb[i] = i % 4 === 3 ? v : v * 0.8));

// Coats without the purple light of the picture.
const calm = (id, inside) => each(pieces[id], (i, x, y, p) => { const k = inside(x, y); if (k > 0) grey([p.rgb[i * 4], p.rgb[i * 4 + 1], p.rgb[i * 4 + 2]]).forEach((c, n) => (p.rgb[i * 4 + n] = p.rgb[i * 4 + n] * (1 - k) + c * k)); });
calm("horseHind", (x, y) => clamp((y - 1080) / 60) * 0.8);
calm("horse", (x, y) => clamp((y - 1080) / 60) * 0.8 * (x < 1250 ? 1 : 0));
calm("deerNear", () => 1);
calm("deer", (x, y) => (y > at("c", 0, 440)[1] ? 1 : 0));
calm("elephant", (x, y) => (y > at("a", 0, 600)[1] ? 1 : 0));
// The deer's rump is hidden by a runner: round it, and give it the stallion's hind legs, smaller.
each(pieces.deer, (i, x, y, p) => {
  const [rx, ry] = at("c", 760, 560), k = clamp((rx - x) / 60);
  if (!k) return;
  const v = 150 - 52 * clamp((y - ry + 40) / 90) - 26 * clamp((rx - x - 40) / 90);
  [v, v * 0.985, v * 1.05].forEach((c, n) => (p.rgb[i * 4 + n] = p.rgb[i * 4 + n] * (1 - k) + c * k));
});
{
  const [fx, fy] = at("d", 880, 880), [tx, ty] = at("c", 610, 640), tint = ([r, g, b]) => grey([r, g, b]).map((v) => Math.max(v * 0.92, 40));
  copy("horseHind", "deerLeg", { from: [fx, fy], at: [tx, ty], s: 0.56, tint });
  copy("horseHind", "deerFar", { from: [fx, fy], at: [tx + 26, ty + 4], s: 0.54, tint: (c) => tint(c).map((v) => v * 0.66) });
}

{ const [fx, fy] = at("e", 545, 722); copy("deerNear", "deerFore", { from: [fx, fy], at: [fx + 26, fy + 2], s: 0.97, tint: (c) => c.map((v) => v * 0.62) }); }

// The elephant's legs run out behind the others: finish each as a column of its own skin, with toenails.
{
  const E = pieces.elephant, skin = Float32Array.from(E.rgb), base = { ...E, rgb: skin };
  fade("elephant", (x, y) => (at("a", 0, 985)[1] - y) / 30);
  each(E, (i, x, y) => { if (x < at("a", 330, 0)[0] && y > at("a", 0, 900)[1]) E.a[i] *= clamp((at("a", 0, 950)[1] - y) / 26); });
  const leg = (to, [ax, ay], [kx, ky], [bx, by], wa, wk, wb, dim) => {
    for (let y = Math.floor(ay); y < by + 16; y++) for (let x = Math.floor(Math.min(ax, kx, bx) - 90); x < Math.max(ax, kx, bx) + 90; x++) {
      const i = (y - to.y) * to.w + x - to.x;
      if (x < to.x || x >= to.x + to.w || y < to.y || y >= to.y + to.h) continue;
      const up = y < ky, v = up ? (y - ay) / (ky - ay) : (y - ky) / (by - ky), e = v * v * (3 - 2 * v), all = (y - ay) / (by - ay);
      const cx = up ? ax + (kx - ax) * v : kx + (bx - kx) * v, hw = (up ? wa + (wk - wa) * e : wk + (wb - wk) * e) + 7 * clamp((all - 0.86) * 7);
      const u = (x + 0.5 - cx) / hw, foot = by + 10 * Math.sqrt(Math.max(0, 1 - u * u)) - 4;
      const a = clamp((1 - Math.abs(u)) * hw * 0.6) * clamp(foot - y) * clamp((y - ay) / 46);
      if (a <= 0) continue;
      const loop = ((y - ay) * 0.9) % 180, sx = at("a", 640, 0)[0] + u * 44 - base.x, sy = at("a", 0, 560)[1] + (loop < 90 ? loop : 180 - loop) - base.y, j = (Math.round(sy) * base.w + Math.round(sx)) * 4;
      const k = dim * (1.02 - 0.58 * Math.pow(Math.abs(u - 0.12), 2.4)) * (1 - 0.2 * clamp((all - 0.6) * 2)), px = grey([skin[j], skin[j + 1], skin[j + 2]]).map((c) => c * k + 8 * dim);
      for (const n of [0.1, 0.52, 0.86]) { const q = Math.hypot((u - n) / 0.19, (y - by + 7) / 9); if (q < 1) { const z = clamp((1 - q) * 3); [122, 113, 112].forEach((c, m) => (px[m] = px[m] * (1 - z) + c * dim * z)); } }
      mixIn(to, i, px, a);
    }
  };
  const blank = (x, y, w, h) => ({ x, y, w, h, a: Buffer.alloc(w * h), rgb: new Float32Array(w * h * 4) });
  grow("elephant", 900);
  leg(E, [398, 560], [322, 690], [292, 856], 50, 41, 36, 0.92);
  leg(E, [742, 590], [770, 690], [752, 862], 58, 40, 37, 1);
  const F = (pieces.elephantFar = blank(300, 520, 640, 380));
  leg(F, [440, 580], [462, 700], [440, 846], 58, 38, 34, 0.5);
  leg(F, [778, 560], [826, 680], [838, 842], 50, 37, 34, 0.55);
}

// Same pieces, back to front, for whoever puts them together.
const ORDER = ["eagle", "elephantFar", "elephant", "deerFar", "deerLeg", "deerFore", "deer", "deerNear", "manDFar", "manDLeg", "manD", "greenFar", "greenLeg", "green", "manFar", "manLeg", "man", "capFar", "capLeg", "cap", "tigerFar", "tiger", "tigerNear", "turtle", "ladyFar", "lady", "ladyLeg", "horseHind", "horseFore", "horse", "horseNear"];

export { pieces, P, Z, W, H, copy, fade, each, clamp, rgb, ORDER };
if (process.argv[2] === "look") {
  const ids = Object.keys(pieces), cw = 560, ch = 420, cols = 5, comp = [];
  for (const [n, id] of ids.entries()) {
    const p = pieces[id], b = Buffer.alloc(p.w * p.h * 4);
    for (let i = 0; i < p.w * p.h; i++) { for (let c = 0; c < 3; c++) b[i * 4 + c] = Math.min(255, Math.max(0, p.rgb[i * 4 + c])); b[i * 4 + 3] = p.a[i]; }
    comp.push({ input: await sharp(b, { raw: { width: p.w, height: p.h, channels: 4 } }).resize(cw - 10, ch - 10, { fit: "inside" }).png().toBuffer(), left: (n % cols) * cw + 5, top: Math.floor(n / cols) * ch + 5 });
  }
  await sharp({ create: { width: cw * cols, height: ch * Math.ceil(ids.length / cols), channels: 3, background: "#5a8a8a" } }).composite(comp).jpeg({ quality: 88 }).toFile(process.argv[3]);
}
const whole = () => {
  const comp = ORDER.filter((id) => pieces[id]).map((id) => {
    const p = pieces[id], b = Buffer.alloc(p.w * p.h * 4);
    for (let i = 0; i < p.w * p.h; i++) { for (let c = 0; c < 3; c++) b[i * 4 + c] = Math.min(255, Math.max(0, p.rgb[i * 4 + c])); b[i * 4 + 3] = p.a[i]; }
    return { input: b, raw: { width: p.w, height: p.h, channels: 4 }, left: p.x, top: p.y };
  });
  return sharp({ create: { width: W, height: H, channels: 4, background: "#0000" } }).composite(comp).png().toBuffer().then((b) => sharp(b).extract({ left: 146, top: 112, width: 1900, height: 1096 }));
};
if (process.argv[2] === "group") await (await whole()).flatten({ background: "#2a0030" }).jpeg({ quality: 90 }).toFile(process.argv[3]);

if (!process.argv[2]) {
  // The whole group, for when nothing can move.
  await (await whole()).resize(1400).webp({ quality: 80 }).toFile("public/hero/pack.webp");
  // Far legs of the runners are the near ones, darkened when drawn.
  for (const id of Object.keys(pieces)) if (/^(man|cap|green|manD)Far$/.test(id)) delete pieces[id];
  const PAD = 6, SHEET = 2048, info = {}, sky = new Array(SHEET).fill(0), list = Object.entries(pieces);
  for (const [, p] of list) {
    let x0 = p.w, y0 = p.h, x1 = 0, y1 = 0;
    for (let i = 0; i < p.w * p.h; i++) if (p.a[i] > 6) { const x = i % p.w, y = (i / p.w) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    Object.assign(p, { x0, y0, cw: x1 - x0 + 1, ch: y1 - y0 + 1 });
  }
  // Tallest first; each goes in the lowest free spot.
  for (const [, p] of list.sort((a, b) => b[1].ch - a[1].ch)) {
    const w = p.cw + PAD * 2; let best = [1e9, 0];
    for (let x = 0; x + w <= SHEET; x += 4) { let top = 0; for (let k = x; k < x + w; k++) top = Math.max(top, sky[k]); if (top < best[0]) best = [top, x]; }
    p.sy = best[0] + PAD; p.sx = best[1] + PAD;
    for (let x = best[1]; x < best[1] + w; x++) sky[x] = best[0] + p.ch + PAD * 2;
  }
  const SH = Math.max(...sky), sheet = Buffer.alloc(SHEET * SH * 4);
  for (const [id, p] of list) {
    for (let y = 0; y < p.ch; y++) for (let x = 0; x < p.cw; x++) {
      const i = (y + p.y0) * p.w + x + p.x0, o = ((y + p.sy) * SHEET + x + p.sx) * 4;
      for (let c = 0; c < 3; c++) sheet[o + c] = Math.min(255, Math.max(0, p.rgb[i * 4 + c]));
      sheet[o + 3] = p.a[i];
    }
    info[id] = { at: [p.x + p.x0, p.y + p.y0, p.cw, p.ch], sheet: [p.sx, p.sy] };
  }
  await sharp(sheet, { raw: { width: SHEET, height: SH, channels: 4 } }).webp({ quality: 82, alphaQuality: 88, smartSubsample: true }).toFile("public/hero/pack-layers.webp");
  writeFileSync("lib/hero-pack.json", JSON.stringify({ sheet: [SHEET, SH], pieces: info }, null, 1) + "\n");
  console.log("sheet", SHEET, SH);
}
