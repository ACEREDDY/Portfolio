/* Studio Planner · reading the light in a reference photo.
   Everything runs in the browser: the photo never leaves the device.
   Portraits: Google's MediaPipe face finder (downloaded from Google's servers the first time it's used) places 478 points on the face.
   From those points we know which way each patch of skin faces, so the brightness of the skin tells us where the key light is,
   how soft it is (how far the light wraps round the face) and how strong the fill is. The catchlights in the eyes give the key's
   direction again, more precisely, and its shape. Products (no face): the highlights and the edges of the product are read instead. */

const MP = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
const MODEL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
let finder = null, FL = null;
export function loadFaceFinder() {
  return finder || (finder = (async () => {
    const v = await import(`${MP}/vision_bundle.mjs`);
    FL = v.FaceLandmarker;
    const files = await v.FilesetResolver.forVisionTasks(`${MP}/wasm`);
    let last;
    for (const delegate of ["GPU", "CPU"]) {
      try { return await FL.createFromOptions(files, { baseOptions: { modelAssetPath: MODEL, delegate }, runningMode: "IMAGE", numFaces: 1 }); } catch (e) { last = e; }
    }
    throw last;
  })().catch(e => { finder = null; throw e; }));
}

/* the body finder: only fetched when the face finder isn't enough to go on, or to match the pose */
const BODY = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";
let bodyP = null;
export function loadBodyFinder() {
  return bodyP || (bodyP = (async () => {
    const v = await import(`${MP}/vision_bundle.mjs`), files = await v.FilesetResolver.forVisionTasks(`${MP}/wasm`);
    let last;
    for (const delegate of ["GPU", "CPU"]) {
      try { return await v.PoseLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: BODY, delegate }, runningMode: "IMAGE", numPoses: 1, outputSegmentationMasks: true }); } catch (e) { last = e; }
    }
    throw last;
  })().catch(e => { bodyP = null; throw e; }));
}

/* ---------- pixels ---------- */
import { GELS } from "./gels.js";
const LIN = new Float32Array(256).map((_, i) => { const v = i / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
const toSrgb = v => Math.round(255 * (v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const SHARP = { hard: .67, medium: .545, soft: .41 };   // 95th-percentile shadow-edge gradient on a 220 px face with the skin texture blurred away (tuned on test renders with known modifiers)
const deg = r => r * 180 / Math.PI, rad = d => d * Math.PI / 180;
function prep(img, max = 960) {
  const w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height, s = Math.min(1, max / Math.max(w0, h0));
  const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w0 * s)); c.height = Math.max(1, Math.round(h0 * s));
  const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(img, 0, 0, c.width, c.height);
  const data = x.getImageData(0, 0, c.width, c.height).data, W = c.width, H = c.height, Y = new Float32Array(W * H), R = new Float32Array(W * H);
  for (let i = 0, j = 0; i < Y.length; i++, j += 4) R[i] = LIN[data[j]], Y[i] = .2126 * LIN[data[j]] + .7152 * LIN[data[j + 1]] + .0722 * LIN[data[j + 2]];
  return { c, W, H, data, Y, R, scale: s, img, w0, h0 };
}
function boxMean(P, cx, cy, r) {
  const { W, H, Y } = P; let s = 0, n = 0;
  const x0 = clamp(Math.round(cx - r), 0, W - 1), x1 = clamp(Math.round(cx + r), 0, W - 1), y0 = clamp(Math.round(cy - r), 0, H - 1), y1 = clamp(Math.round(cy + r), 0, H - 1);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { s += Y[y * W + x]; n++; }
  return n ? s / n : 0;
}
function rectStats(P, x0, y0, x1, y1) {
  const { W, H, data, Y } = P; let r = 0, g = 0, b = 0, l = 0, n = 0;
  x0 = clamp(Math.round(x0), 0, W - 1); x1 = clamp(Math.round(x1), 0, W - 1); y0 = clamp(Math.round(y0), 0, H - 1); y1 = clamp(Math.round(y1), 0, H - 1);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * W + x, j = i * 4; r += LIN[data[j]]; g += LIN[data[j + 1]]; b += LIN[data[j + 2]]; l += Y[i]; n++; }
  if (!n) return null;
  return { lin: [r / n, g / n, b / n], Y: l / n, n };
}
const median = a => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; };
const nearestFormat = ar => [["9:16", 9 / 16], ["4:5", .8], ["2:3", 2 / 3], ["3:2", 1.5], ["1:1", 1], ["16:9", 16 / 9]].sort((a, b) => Math.abs(Math.log(a[1] / ar)) - Math.abs(Math.log(b[1] / ar)))[0][0];
const sideWord = az => Math.abs(az) < 12 ? "in front, by the camera" : `${Math.round(Math.abs(az))}° camera ${az < 0 ? "left" : "right"}`;
const elevWord = el => Math.abs(el) < 8 ? "at eye level" : `${Math.round(Math.abs(el))}° ${el > 0 ? "above" : "below"} the eyes`;

/* ---------- small linear algebra ---------- */
function smallestEigvec(C) {   // C: symmetric 3×3 as [[..],[..],[..]], Jacobi rotations
  const A = C.map(r => r.slice()), V = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let sweep = 0; sweep < 16; sweep++) {
    for (const [p, q] of [[0, 1], [0, 2], [1, 2]]) {
      if (Math.abs(A[p][q]) < 1e-12) continue;
      const th = (A[q][q] - A[p][p]) / (2 * A[p][q]), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < 3; k++) { const akp = A[k][p], akq = A[k][q]; A[k][p] = c * akp - s * akq; A[k][q] = s * akp + c * akq; }
      for (let k = 0; k < 3; k++) { const apk = A[p][k], aqk = A[q][k]; A[p][k] = c * apk - s * aqk; A[q][k] = s * apk + c * aqk; }
      for (let k = 0; k < 3; k++) { const vkp = V[k][p], vkq = V[k][q]; V[k][p] = c * vkp - s * vkq; V[k][q] = s * vkp + c * vkq; }
    }
  }
  let m = 0; for (let i = 1; i < 3; i++) if (A[i][i] < A[m][m]) m = i;
  return [V[0][m], V[1][m], V[2][m]];
}
const dirOf = (az, el) => [Math.sin(rad(az)) * Math.cos(rad(el)), Math.sin(rad(el)), Math.cos(rad(az)) * Math.cos(rad(el))];   // camera space: x right, y up, z towards the camera

/* key + ambient model: L = a + k · max(0, (n·l + w) / (1 + w)); w is the wrap (how far round the face a big source reaches) */
function fitOne(N, L, Wt, az, el, wrap) {
  const l = dirOf(az, el); let Sw = 0, Ss = 0, Sss = 0, SL = 0, SsL = 0;
  const s = new Float32Array(N.length);
  for (let i = 0; i < N.length; i++) {
    if (!Wt[i]) continue;
    const c = N[i][0] * l[0] + N[i][1] * l[1] + N[i][2] * l[2], v = Math.max(0, (c + wrap) / (1 + wrap)); s[i] = v;
    const w = Wt[i]; Sw += w; Ss += w * v; Sss += w * v * v; SL += w * L[i]; SsL += w * v * L[i];
  }
  const det = Sw * Sss - Ss * Ss; if (det < 1e-9) return null;
  let k = (Sw * SsL - Ss * SL) / det, a = (SL - k * Ss) / Sw;
  if (k < 0) { k = 0; a = SL / Sw; }
  if (a < 0) { a = 0; k = SsL / Math.max(1e-9, Sss); }
  let err = 0; for (let i = 0; i < N.length; i++) if (Wt[i]) { const r = L[i] - a - k * s[i]; err += Wt[i] * r * r; }
  return { az, el, wrap, a, k, err: err / Sw, s };
}
function fitKey(N, L, Wt, lim = 180) {
  let best = null;
  for (let el = -45; el <= 85; el += 5) for (let az = -180; az < 180; az += 6) for (const wrap of [0, .2, .4, .65]) {
    if (Math.abs(az) > lim) continue;
    const f = fitOne(N, L, Wt, az, el, wrap); if (f && (!best || f.err < best.err)) best = f;
  }
  if (!best) return null;
  for (let el = best.el - 5; el <= best.el + 5; el += 1) for (let az = best.az - 6; az <= best.az + 6; az += 1.5) for (const wrap of [best.wrap - .1, best.wrap, best.wrap + .1].filter(w => w >= 0)) {
    if (Math.abs(az) > lim) continue;
    const f = fitOne(N, L, Wt, az, el, wrap); if (f && f.err < best.err) best = f;
  }
  return best;
}
/* a second light on top of the key: where does the shadow side get its light from? */
function fitFill(N, L, Wt, key) {
  let best = null;
  for (let el = -50; el <= 60; el += 10) for (let az = -150; az <= 150; az += 10) {
    const l = dirOf(az, el); let A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], b = [0, 0, 0];
    const t = new Float32Array(N.length);
    for (let i = 0; i < N.length; i++) {
      if (!Wt[i]) continue;
      t[i] = Math.max(0, N[i][0] * l[0] + N[i][1] * l[1] + N[i][2] * l[2]);
      const x = [1, key.s[i], t[i]], w = Wt[i];
      for (let p = 0; p < 3; p++) { b[p] += w * x[p] * L[i]; for (let q = 0; q < 3; q++) A[p][q] += w * x[p] * x[q]; }
    }
    const sol = solve3(A, b); if (!sol || sol[2] <= 0 || sol[1] <= 0) continue;
    let err = 0, sw = 0; for (let i = 0; i < N.length; i++) if (Wt[i]) { const r = L[i] - sol[0] - sol[1] * key.s[i] - sol[2] * t[i]; err += Wt[i] * r * r; sw += Wt[i]; }
    err /= sw;
    if (!best || err < best.err) best = { az, el, a: Math.max(0, sol[0]), k: sol[1], k2: sol[2], err };
  }
  return best;
}
/* two lights at once: every pair of directions, solved for ambient + light 1 + light 2 */
function fitPair(N, L, Wt) {
  const idx = []; for (let i = 0; i < N.length; i++) if (Wt[i]) idx.push(i);
  const n = idx.length, D = []; if (n < 40) return null;
  for (let el = -40; el <= 70; el += 10) for (let az = -160; az <= 180; az += 10) for (const wrap of [0, .3]) {
    const l = dirOf(az, el), v = new Float32Array(n); let s1 = 0, sL = 0;
    for (let j = 0; j < n; j++) { const q = N[idx[j]]; v[j] = Math.max(0, (q[0] * l[0] + q[1] * l[1] + q[2] * l[2] + wrap) / (1 + wrap)); s1 += v[j]; sL += v[j] * L[idx[j]]; }
    if (s1 / n > .02) D.push({ az, el, wrap, l, v, s1, sL });
  }
  let S1 = 0, S2 = 0; for (const i of idx) { S1 += L[i]; S2 += L[i] * L[i]; }
  const M = D.length, sq = D.map(d => d.v.reduce((s, x) => s + x * x, 0));
  let best = null;
  for (let p = 0; p < M; p++) for (let q = p + 1; q < M; q++) {
    const a = D[p], b = D[q]; if (a.l[0] * b.l[0] + a.l[1] * b.l[1] + a.l[2] * b.l[2] > .64) continue;   // at least 50° apart
    let ab = 0; for (let j = 0; j < n; j++) ab += a.v[j] * b.v[j];
    let sol = solve3([[n, a.s1, b.s1], [a.s1, sq[p], ab], [b.s1, ab, sq[q]]], [S1, a.sL, b.sL]);
    if (!sol) continue;
    if (sol[0] < 0) { const det = sq[p] * sq[q] - ab * ab; if (det < 1e-6) continue; sol = [0, (a.sL * sq[q] - b.sL * ab) / det, (b.sL * sq[p] - a.sL * ab) / det]; }
    if (sol[1] <= 0 || sol[2] <= 0) continue;
    const err = (S2 - 2 * (sol[0] * S1 + sol[1] * a.sL + sol[2] * b.sL) + sol[0] * sol[0] * n + sol[1] * sol[1] * sq[p] + sol[2] * sol[2] * sq[q] + 2 * (sol[0] * sol[1] * a.s1 + sol[0] * sol[2] * b.s1 + sol[1] * sol[2] * ab)) / n;
    if (!best || err < best.err) best = { err, a: sol[0], one: { az: a.az, el: a.el, wrap: a.wrap, k: sol[1], mean: sol[1] * a.s1 / n }, two: { az: b.az, el: b.el, wrap: b.wrap, k: sol[2], mean: sol[2] * b.s1 / n } };
  }
  return best;
}
function solve3(A, b) {
  const M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < 3; c++) {
    let p = c; for (let r = c + 1; r < 3; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-10) return null;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < 3; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k < 4; k++) M[r][k] -= f * M[c][k]; }
  }
  return [M[0][3] / M[0][0], M[1][3] / M[1][1], M[2][3] / M[2][2]];
}

/* ---------- coloured light (gels) ----------
   Skin under white light is always some shade of orange-brown. Divide that out and what's left is the colour of the light. */
const SKIN = [.55, .265, .196], LUM = [.2126, .7152, .0722];
const satOf = c => { const mx = Math.max(...c); return mx > 0 ? (mx - Math.min(...c)) / mx : 0; };
const hueOf = c => { const [r, g, b] = c, mx = Math.max(r, g, b), d = mx - Math.min(r, g, b) || 1e-9; return (mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60; };
const oneHue = (a, b) => satOf(a) > .5 && satOf(b) > .5 && Math.abs(((hueOf(a) - hueOf(b) + 540) % 360) - 180) < 38;   // light and dark parts of the same colour, not two lights
// warm shadows beside neutral highlights are what skin and a warm edit look like, not an orange light
const warmSkin = (a, g1, b, g2) => { const c = g1 === "none" ? b : g2 === "none" ? a : null; if (!c) return false; const h = hueOf(c); return h < 55 || h > 350; };
function nearestGel(inc) {   // inc: colour of the light, any scale
  if (satOf(inc) < .5) return "none";
  const mx = Math.max(...inc), v = inc.map(x => Math.sqrt(Math.max(0, x) / mx)); let best = "none", bd = 1e9;
  for (const [k, g] of Object.entries(GELS)) if (g.rgb && satOf(g.rgb) > .5) { const m = Math.max(...g.rgb), d = g.rgb.reduce((s, x, i) => s + (Math.sqrt(x / m) - v[i]) ** 2, 0); if (d < bd) { bd = d; best = k; } }
  return best;
}
function lightColours(P, lm, N, Wt, r) {
  const { W, H } = P, idx = [], C = [];
  for (let i = 0; i < N.length; i++) if (Wt[i]) { const q = rectStats(P, lm[i].x * W - r, lm[i].y * H - r, lm[i].x * W + r, lm[i].y * H + r); if (q) { idx.push(i); C.push(q.lin); } }
  if (idx.length < 60) return null;
  const top = C.map(c => Math.max(...c)).sort((a, b) => a - b)[Math.floor(C.length * .9)];
  const use = C.map((c, j) => j).filter(j => Math.max(...C[j]) > top * .08 && Math.max(...C[j]) > .004);
  if (use.length < 40 || median(use.map(j => satOf(C[j]))) < .12) return null;   // too dark to tell, or black and white
  const pt = C.map(c => { const q = c.map((v, k) => v / SKIN[k]), s = q[0] + q[1] + q[2] || 1; return q.map(v => v / s); });
  const D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), avg = (js, wt) => { let s = 0; const o = [0, 0, 0]; for (const j of js) { const w = wt ? wt(j) : 1; s += w; for (let k = 0; k < 3; k++) o[k] += w * pt[j][k]; } return o.map(v => v / (s || 1)); };
  const far = (c) => use.slice().sort((a, b) => D(pt[b], c) - D(pt[a], c)).slice(0, Math.max(5, Math.round(use.length * .05)));
  const mean = avg(use, j => Math.max(...C[j]));
  let a = avg(far(mean)), b = avg(far(a)), ga = [], gb = [];
  for (let it = 0; it < 12; it++) { ga = use.filter(j => D(pt[j], a) <= D(pt[j], b)); gb = use.filter(j => D(pt[j], a) > D(pt[j], b)); if (!ga.length || !gb.length) break; a = avg(ga); b = avg(gb); }
  const share = Math.min(ga.length, gb.length) / use.length;
  if (share > .08) {   // the purest third of each group: the rest is where the two lights mix
    const pure = (g, o) => avg(g.slice().sort((x, y) => D(pt[y], o) - D(pt[x], o)).slice(0, Math.max(4, Math.round(g.length * .33))));
    const pa = pure(ga, b), pb = pure(gb, a), g1 = nearestGel(pa), g2 = nearestGel(pb);
    if (D(pa, pb) > .32 && g1 !== g2 && !oneHue(pa, pb) && !warmSkin(pa, g1, pb, g2) && Math.max(satOf(pa), satOf(pb)) > .62) {
      // every point on the face = some of light 1 + some of light 2
      const ca = pa.map((v, k) => v * SKIN[k]), cb = pb.map((v, k) => v * SKIN[k]), dot = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
      const aa = dot(ca, ca), bb = dot(cb, cb), ab = dot(ca, cb), det = aa * bb - ab * ab, A = new Float32Array(N.length), B = new Float32Array(N.length);
      idx.forEach((i, j) => { const x = dot(C[j], ca), y = dot(C[j], cb); let u = (x * bb - y * ab) / det, v = (y * aa - x * ab) / det; if (u < 0) { u = 0; v = y / bb; } if (v < 0) { v = 0; u = Math.max(0, x / aa); } A[i] = u; B[i] = Math.max(0, v); });
      const one = { inc: pa, gel: g1, L: A, pix: Math.max(...ca) }, two = { inc: pb, gel: g2, L: B, pix: Math.max(...cb) };
      for (const o of [one, two]) { o.f = fitKey(N, o.L, Wt, 130); o.lum = o.inc[0] * LUM[0] + o.inc[1] * LUM[1] + o.inc[2] * LUM[2]; const m = [...o.L].filter((_, i) => Wt[i]); o.fit = o.f ? 1 - o.f.err / Math.max(1e-12, variance(o.L, Wt)) : 0; o.seen = o.pix * m.reduce((s, v) => s + v, 0) / m.length; }
      if (one.f && two.f && one.f.k > 0 && two.f.k > 0) return { pair: [one, two].sort((x, y) => y.seen - x.seen) };
    }
  }
  const deep = avg(use.slice().sort((x, y) => satOf(pt[y]) - satOf(pt[x])).slice(0, Math.max(8, Math.round(use.length * .33))));   // bright spots wash out, so take the colour from the purest third
  const h = hueOf(deep), warm = h < 55 || h > 350, gel = satOf(deep) > .7 && satOf(mean) > (warm ? (h < 14 || h > 350 ? .66 : .8) : .6) ? nearestGel(deep) : "none";   // one tint all over: only a strong colour is a gel, a mild one is just a warm or cool edit
  return gel === "none" ? null : { one: { gel, inc: mean, ch: [0, 1, 2].sort((x, y) => mean[y] * SKIN[y] - mean[x] * SKIN[x])[0] } };
}

/* ---------- catchlights: the cornea is a small curved mirror, so each bright spot is a light seen from the subject ---------- */
function catchlights(P, lm, centerIdx, ringIdx) {
  const W0 = P.w0, H0 = P.h0, c = lm[centerIdx];
  const rI = ringIdx.reduce((s, i) => s + Math.hypot((lm[i].x - c.x) * W0, (lm[i].y - c.y) * H0), 0) / ringIdx.length;   // iris radius, full-res pixels
  if (!(rI > 2.5)) return { rI, blobs: [] };
  const R = rI * 1.25, S = 72, cv = document.createElement("canvas"); cv.width = cv.height = S;
  const x = cv.getContext("2d", { willReadFrequently: true }); x.imageSmoothingQuality = "high";
  x.drawImage(P.img, c.x * W0 - R, c.y * H0 - R, 2 * R, 2 * R, 0, 0, S, S);
  const d = x.getImageData(0, 0, S, S).data, Y = new Float32Array(S * S), inside = new Uint8Array(S * S);
  const pr = S / (2 * R);   // patch pixels per full-res pixel
  const irisVals = [];
  for (let i = 0; i < S * S; i++) {
    Y[i] = .2126 * LIN[d[i * 4]] + .7152 * LIN[d[i * 4 + 1]] + .0722 * LIN[d[i * 4 + 2]];
    const px = (i % S) + .5 - S / 2, py = Math.floor(i / S) + .5 - S / 2, rr = Math.hypot(px, py) / pr;
    if (rr <= rI * 1.02) { inside[i] = 1; if (rr <= rI * .95) irisVals.push(Y[i]); }
  }
  const med = median(irisVals), max = Math.max(...irisVals, 0);
  if (max < med * 3.5 || max < .08) return { rI, blobs: [] };
  const thr = Math.max(med * 3, max * .45), seen = new Uint8Array(S * S), blobs = [];
  for (let i = 0; i < S * S; i++) {
    if (seen[i] || !inside[i] || Y[i] < thr) continue;
    const stack = [i]; seen[i] = 1; let n = 0, sx = 0, sy = 0, sum = 0, x0 = S, x1 = 0, y0 = S, y1 = 0;
    while (stack.length) {
      const j = stack.pop(), jx = j % S, jy = (j / S) | 0, w = Y[j];
      n++; sx += jx * w; sy += jy * w; sum += w; x0 = Math.min(x0, jx); x1 = Math.max(x1, jx); y0 = Math.min(y0, jy); y1 = Math.max(y1, jy);
      for (const k of [j - 1, j + 1, j - S, j + S]) if (k >= 0 && k < S * S && !seen[k] && inside[k] && Y[k] >= thr && Math.abs((k % S) - jx) <= 1) { seen[k] = 1; stack.push(k); }
    }
    const bw = (x1 - x0 + 1) / pr, bh = (y1 - y0 + 1) / pr;
    blobs.push({ dx: (sx / sum + .5 - S / 2) / pr / rI, dy: (sy / sum + .5 - S / 2) / pr / rI, area: n / (pr * pr) / (rI * rI), bw: bw / rI, bh: bh / rI, fill: n / ((x1 - x0 + 1) * (y1 - y0 + 1)), power: sum / (pr * pr) / (rI * rI) });
  }
  blobs.sort((a, b) => b.power - a.power);
  return { rI, blobs: blobs.filter(b => b.power > blobs[0].power * .08).slice(0, 4) };
}
// cornea: radius ≈ 1.32 × the visible iris radius; a spot at offset p (in cornea radii) means the surface normal there is n = (p, √(1−p²))
function catchDir(b) {
  const nx = b.dx / 1.32, ny = -b.dy / 1.32, r2 = nx * nx + ny * ny; if (r2 >= .98) return null;
  const nz = Math.sqrt(1 - r2), l = [2 * nz * nx, 2 * nz * ny, 2 * nz * nz - 1];
  return { az: deg(Math.atan2(l[0], l[2])), el: deg(Math.asin(clamp(l[1], -1, 1))) };
}

/* ---------- background ---------- */
function background(P, box) {
  const { W, H } = P, m = Math.max(3, Math.round(Math.min(W, H) * .04));
  const strips = [rectStats(P, 0, 0, m, H * .7), rectStats(P, W - 1 - m, 0, W - 1, H * .7), rectStats(P, 0, 0, W - 1, m)].filter(Boolean);
  const corners = [rectStats(P, 0, 0, W * .12, H * .12), rectStats(P, W * .88, 0, W - 1, H * .12)].filter(Boolean);
  let near = [];
  if (box) {   // either side of the head, a little way out
    const y = box.cy, gap = box.w * .85;
    for (const x of [box.x0 - gap, box.x1 + gap]) if (x > m && x < W - m) near.push(rectStats(P, x - box.w * .15, y - box.h * .2, x + box.w * .15, y + box.h * .2));
    near = near.filter(Boolean);
  }
  const Ys = strips.map(s => s.Y), Yb = median(Ys);
  const lin = [0, 1, 2].map(i => strips.reduce((s, t) => s + t.lin[i], 0) / strips.length);
  const nearY = near.length ? near.reduce((s, t) => s + t.Y, 0) / near.length : Yb, cornerY = corners.length ? corners.reduce((s, t) => s + t.Y, 0) / corners.length : Yb;
  const mx = Math.max(...lin, 1e-6), chroma = (mx - Math.min(...lin)) / mx;
  return { Y: Yb, lin, chroma, nearY, cornerY, spot: nearY / Math.max(1e-5, cornerY), even: Math.max(...Ys) / Math.max(1e-5, Math.min(...Ys)) };
}
function paperHex(bg, level, tint) {   // the backdrop colour: the photo's hue at a sensible paper brightness
  const mx = Math.max(...bg.lin, 1e-6), useHue = tint || bg.chroma > .18;
  const rgb = useHue ? bg.lin.map(v => v / mx * level) : [level, level, level * .985];
  return "#" + rgb.map(v => toSrgb(clamp(v, 0, 1)).toString(16).padStart(2, "0")).join("");
}

/* how crisp are the shadow edges on the face? hard light = sharp nose and cheek shadows, soft light = slow gradients */
function boxBlur(A, w, h, r) {
  const B = new Float32Array(A.length), C = new Float32Array(A.length);
  for (let y = 0; y < h; y++) { let s = 0, n = 0; for (let x = -r; x < w + r; x++) { if (x + r < w && x + r >= 0) { s += A[y * w + x + r]; n++; } if (x - r - 1 >= 0) { s -= A[y * w + x - r - 1]; n--; } if (x >= 0 && x < w) B[y * w + x] = s / n; } }
  for (let x = 0; x < w; x++) { let s = 0, n = 0; for (let y = -r; y < h + r; y++) { if (y + r < h && y + r >= 0) { s += B[(y + r) * w + x]; n++; } if (y - r - 1 >= 0) { s -= B[(y - r - 1) * w + x]; n--; } if (y >= 0 && y < h) C[y * w + x] = s / n; } }
  return C;
}
const FEATURES = [33, 133, 159, 145, 263, 362, 386, 374, 70, 105, 107, 300, 334, 336, 61, 291, 13, 14, 0, 17];   // eyes, brows, lips: edges that aren't shadows
function sharpness(P, lm) {
  const xs = [], ys = []; for (let i = 0; i < 468; i++) { xs.push(lm[i].x * P.w0); ys.push(lm[i].y * P.h0); }
  const x0 = Math.min(...xs), y0 = Math.min(...ys), fw = Math.max(...xs) - x0, fh = Math.max(...ys) - y0; if (fw < 60) return null;
  const S = 220 / fw, w = 220, h = Math.round(fh * S), c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d", { willReadFrequently: true }); g.imageSmoothingQuality = "high"; g.drawImage(P.img, x0, y0, fw, fh, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data; let A = new Float32Array(w * h); for (let i = 0; i < A.length; i++) A[i] = LIN[d[i * 4]];
  for (let k = 0; k < 3; k++) A = boxBlur(A, w, h, 3);   // ≈ a 3.3 px gaussian: pores, stubble and stray hairs go, shadow edges stay
  for (let i = 0; i < A.length; i++) A[i] = Math.log(A[i] + 4e-3);
  const av = FEATURES.map(i => [xs[i] - x0, ys[i] - y0].map(v => v * S)), vals = [];
  for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
    const ex = (x - w / 2) / (w * .42), ey = (y - h / 2) / (h * .46); if (ex * ex + ey * ey > 1 || av.some(p => Math.abs(p[0] - x) < 16 && Math.abs(p[1] - y) < 16)) continue;
    vals.push(Math.hypot(A[y * w + x + 1] - A[y * w + x - 1], A[(y + 1) * w + x] - A[(y - 1) * w + x]) * 1.1);
  }
  if (vals.length < 200) return null;
  vals.sort((a, b) => a - b); return { edge: vals[Math.floor(vals.length * .95)] };
}
const variance = (L, Wt) => { let s = 0, q = 0, n = 0; for (let i = 0; i < L.length; i++) if (Wt[i]) { s += L[i]; q += L[i] * L[i]; n++; } return n ? q / n - (s / n) ** 2 : 0; };

function modFor(soft, shape, size) {
  let mod;
  if (shape === "strip") mod = "strip";
  else if (soft === "very soft") mod = shape === "rect" ? "softbox" : "octa";
  else if (soft === "soft") mod = shape === "round" ? "octa" : "softbox";
  else if (soft === "medium") mod = shape === "rect" ? "softbox" : "dish";
  else mod = "standard";
  if (size != null && soft !== "hard") { if (size > 1.0 && mod === "softbox" && shape !== "rect") mod = "octa"; if (size < .45 && (mod === "octa" || mod === "softbox")) mod = "dish"; }
  return mod;
}
/* camera: the same crop, lens distance and head height as the photo. headH = how much of the picture's height the head takes (brows-to-chin box ≈ 19 cm) */
function cameraFor(W, H, faceFrac, cy) {
  const format = nearestFormat(W / H), sensorH = H > W ? 36 : 36 * H / W, frameH = .19 / Math.max(.02, faceFrac);
  let focal = faceFrac > .3 ? 135 : 85, z = frameH * focal / sensorH;
  if (z > 5.5) { focal = 50; z = frameH * focal / sensorH; }
  return { format, focal, z: clamp(z, .9, 7.5), rise: 0, tilt: clamp(-(.5 - cy / H) * frameH, -.8, .3) };
}

/* ---------- portraits ---------- */
function connIdx(list) { const s = new Set(); for (const c of list || []) { s.add(c.start); s.add(c.end); } return s; }
function portrait(P, lm) {
  const { W, H } = P;
  const pts = lm.map(p => [p.x * W, -p.y * H, -p.z * W]);
  const oval = connIdx(FL.FACE_LANDMARKS_FACE_OVAL);
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const i of oval) { const p = lm[i]; x0 = Math.min(x0, p.x * W); x1 = Math.max(x1, p.x * W); y0 = Math.min(y0, p.y * H); y1 = Math.max(y1, p.y * H); }
  const box = { x0, x1, y0, y1, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
  const n468 = 468;
  const adj = Array.from({ length: n468 }, () => new Set());
  for (const { start, end } of FL.FACE_LANDMARKS_TESSELATION) if (start < n468 && end < n468) { adj[start].add(end); adj[end].add(start); }
  const ctr = [0, 0, 0]; for (let i = 0; i < n468; i++) for (let k = 0; k < 3; k++) ctr[k] += pts[i][k] / n468;
  ctr[2] -= box.w * .7;   // the middle of the head sits behind the face
  const N = [];
  for (let i = 0; i < n468; i++) {
    const ring = new Set([i, ...adj[i]]); for (const j of adj[i]) for (const k of adj[j]) ring.add(k);
    const m = [0, 0, 0]; for (const j of ring) for (let k = 0; k < 3; k++) m[k] += pts[j][k] / ring.size;
    const C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (const j of ring) { const d = [0, 1, 2].map(k => pts[j][k] - m[k]); for (let p = 0; p < 3; p++) for (let q = 0; q < 3; q++) C[p][q] += d[p] * d[q]; }
    let n = smallestEigvec(C); const out = [0, 1, 2].map(k => pts[i][k] - ctr[k]);
    if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) n = n.map(v => -v);
    const len = Math.hypot(...n) || 1; N.push(n.map(v => v / len));
  }
  // skin only: no eyes, brows, lips, or the outline (which can catch the background)
  const skip = new Set();
  for (const key of ["FACE_LANDMARKS_LEFT_EYE", "FACE_LANDMARKS_RIGHT_EYE", "FACE_LANDMARKS_LEFT_EYEBROW", "FACE_LANDMARKS_RIGHT_EYEBROW", "FACE_LANDMARKS_LIPS"])
    for (const i of connIdx(FL[key])) { skip.add(i); for (const j of adj[i] || []) skip.add(j); }
  for (const i of oval) skip.add(i);
  // skin is read in red light: blush, bronzer, redness and freckles hardly show there, so what's left is the lighting
  const SK = { W, H, Y: P.R };
  const r = Math.max(1.5, box.w * .012), L = new Float32Array(n468), Wt = new Float32Array(n468);
  for (let i = 0; i < n468; i++) { L[i] = boxMean(SK, lm[i].x * W, lm[i].y * H, r); Wt[i] = skip.has(i) ? 0 : 1; }
  // a fringe over the forehead is dark and streaky: it isn't skin, and would make the light look lower or further round than it is
  const tex = new Float32Array(n468), tr = Math.max(2, Math.round(box.w * .03));
  for (let i = 0; i < n468; i++) if (Wt[i]) {
    const cx = Math.round(lm[i].x * W), cy = Math.round(lm[i].y * H); let s1 = 0, s2 = 0, n = 0;
    for (let y = Math.max(0, cy - tr); y <= Math.min(H - 1, cy + tr); y++) for (let x = Math.max(0, cx - tr); x <= Math.min(W - 1, cx + tr); x++) { const v = Math.log(P.Y[y * W + x] + 2e-3); s1 += v; s2 += v * v; n++; }
    tex[i] = n ? Math.sqrt(Math.max(0, s2 / n - (s1 / n) ** 2)) : 0;
  }
  const up = [0, 1].map(k => lm[10][k ? "y" : "x"] - lm[152][k ? "y" : "x"]), upLen = Math.hypot(up[0] * W, up[1] * H) || 1;
  const along = i => ((lm[i].x - lm[152].x) * W * up[0] * W + (lm[i].y - lm[152].y) * H * up[1] * H) / (upLen * upLen);   // 0 = chin, 1 = top of the forehead, also when the head is tilted
  const cheekTex = median([...tex].filter((_, i) => Wt[i] && along(i) < .6));
  let foreN = 0, foreHair = 0;
  for (let i = 0; i < n468; i++) if (Wt[i] && along(i) > .74) { foreN++; if (tex[i] > Math.max(.16, cheekTex * 1.8)) foreHair++; }
  const fringe = foreN > 0 && foreHair / foreN > .35;
  for (let i = 0; i < n468; i++) if (Wt[i] && along(i) > .74 && (fringe || tex[i] > Math.max(.2, cheekTex * 2.2))) Wt[i] = 0;
  const col = lightColours(P, lm, N, Wt, r);
  if (col && col.one && col.one.ch) {   // lit in blue or green only: red light says nothing about this face, so read the colour that's there
    SK.Y = Float32Array.from({ length: W * H }, (_, i) => LIN[P.data[i * 4 + col.one.ch]]);
    for (let i = 0; i < n468; i++) L[i] = boxMean(SK, lm[i].x * W, lm[i].y * H, r);
  }
  const Wt0 = Wt.slice();
  // shiny skin and stray hair: drop the brightest 3% and refit without the worst outliers
  const vals = [...L].filter((_, i) => Wt[i]).sort((a, b) => a - b), hot = vals[Math.floor(vals.length * .97)] || 1e9;
  for (let i = 0; i < n468; i++) if (L[i] > hot) Wt[i] = 0;
  // skin that faces the camera can't be lit from behind: only believe a light behind the subject when it explains the face much better
  const bestKey = () => { const any = fitKey(N, L, Wt); if (!any || Math.abs(any.az) <= 100) return any; const front = fitKey(N, L, Wt, 95); return front && front.k > 1e-5 && front.err < any.err * 1.6 ? front : any; };
  let key = bestKey();
  if (!key || key.k <= 1e-5) return { kind: "person", fail: "The face is evenly lit, so there's no clear key light to read.", box };
  const res = [...L].map((v, i) => Wt[i] ? Math.abs(v - key.a - key.k * key.s[i]) : 0).filter((v, i) => Wt[i]), mad = median(res) || 1e-6;
  for (let i = 0; i < n468; i++) if (Wt[i] && Math.abs(L[i] - key.a - key.k * key.s[i]) > 3.5 * mad) Wt[i] = 0;
  key = bestKey() || key;
  // one light or two? two only when they explain the face clearly better than one
  const pair = fitPair(N, L, Wt), vr = variance(L, Wt);
  let edge = null, fillDir = null, fit = 1 - key.err / Math.max(1e-9, vr), kFill = 0;
  if (pair && pair.err < key.err * .86) {
    const [p, q] = [pair.one, pair.two].sort((x, y) => y.k - x.k), back = o => Math.abs(o.az) > 100;
    if (Math.min(p.mean, q.mean) > .1 * Math.max(p.mean, q.mean) && !(back(p) && back(q))) {
      fit = 1 - pair.err / Math.max(1e-9, vr);
      const f = fitOne(N, L, Wt, p.az, p.el, p.wrap);
      key = { ...p, a: pair.a, err: pair.err, s: f ? f.s : key.s };
      if (back(p)) edge = { az: p.az, el: p.el, front: { az: q.az, el: q.el, k: q.k } };
      else if (!back(q)) fillDir = { az: q.az, el: q.el, k: q.k };
      kFill = back(q) ? 0 : q.k;
    }
  }
  let two = null;
  if (col && col.pair) {   // two colours: each light was separated by its colour, which beats guessing from brightness
    const [p, q] = col.pair; Wt.set(Wt0);
    key = { ...p.f, a: 0 }; edge = fillDir = null; kFill = 0; fit = (p.fit + q.fit) / 2;
    two = { az: q.f.az, el: q.f.el, gel: q.gel, ratio: clamp(q.f.k * q.lum / Math.max(1e-9, p.f.k * p.lum), .02, 40) };
    for (let i = 0; i < n468; i++) L[i] = p.pix * p.L[i] + q.pix * q.L[i];
    key.k *= p.pix; two.k = q.f.k * q.pix;
  }
  const shading = { az: key.az, el: key.el };
  if (!edge && !kFill && !col) {   // direction from red light, but the key-to-fill contrast from normal brightness (skin looks flatter in red)
    const Ly = new Float32Array(n468); for (let i = 0; i < n468; i++) Ly[i] = boxMean(P, lm[i].x * W, lm[i].y * H, r);
    const f = fitOne(N, Ly, Wt, key.az, key.el, key.wrap); if (f && f.k > 1e-6) key = { ...key, a: f.a * key.k / f.k };
  }
  if (!edge && !fillDir && !two) {
    const fill2 = fitFill(N, L, Wt, key);
    if (fill2 && fill2.k2 > key.k * .12 && fill2.err < key.err * .85) fillDir = { az: fill2.az, el: fill2.el, k: fill2.k2 };
  }

  // catchlights in both eyes (in the image the subject's right eye is on the left)
  const eyes = [catchlights(P, lm, 468, [469, 470, 471, 472]), catchlights(P, lm, 473, [474, 475, 476, 477])];
  const spots = eyes.flatMap((e, ei) => e.blobs.map(b => ({ ...b, ei, dir: catchDir(b), rI: e.rI })));
  // a catchlight only counts as the key's if it agrees with the shading (reflections of the backdrop or a fill can be brighter)
  const ang = (a, b) => { const p = dirOf(a.az, a.el), q = dirOf(b.az, b.el); return deg(Math.acos(clamp(p[0] * q[0] + p[1] * q[1] + p[2] * q[2], -1, 1))); };
  let keySpot = null;
  for (const s of spots) if (s.dir && Math.hypot(s.dx, s.dy) < .85 && ang(s.dir, key) < 40 && (!keySpot || s.power > keySpot.power)) keySpot = s;
  let kAz = key.az, kEl = key.el, via = "shading";
  if (keySpot) { kAz = key.az * .5 + keySpot.dir.az * .5; kEl = key.el * .5 + keySpot.dir.el * .5; via = "both"; }
  // other distinct catchlights (fill, under-fill) — matched per eye
  const others = spots.filter(s => s !== keySpot && s.dir && s.ei === (keySpot ? keySpot.ei : 0) && Math.hypot(s.dx - (keySpot ? keySpot.dx : 9), s.dy - (keySpot ? keySpot.dy : 9)) > .25);

  // how big and what shape is the key? catchlight size first, otherwise the wrap of the shading
  let shape = null, size = null;
  if (keySpot) {
    const ang = 2 * Math.atan(Math.max(keySpot.bw, keySpot.bh) / 1.32 / 2) * 2;   // angular size of the source, radians (a curved mirror halves it)
    size = 2 * 1.3 * Math.tan(ang / 2);   // metres at a typical 1.3 m
    const ar = Math.max(keySpot.bw, keySpot.bh) / Math.max(.01, Math.min(keySpot.bw, keySpot.bh));
    const px = Math.max(keySpot.bw, keySpot.bh) * keySpot.rI;   // its size in full-resolution pixels: too small to judge the shape below ~4 px
    shape = px < 4 ? null : ar > 2.3 ? "strip" : keySpot.fill > .86 ? "rect" : "round";
  }
  const sh = sharpness(P, lm);
  const soft = sh ? (sh.edge > SHARP.hard ? "hard" : sh.edge > SHARP.medium ? "medium" : sh.edge > SHARP.soft ? "soft" : "very soft")
                  : key.wrap >= .5 ? "very soft" : key.wrap >= .25 ? "soft" : key.wrap >= .1 ? "medium" : "hard";
  const mod = modFor(soft, shape, size);

  // rims: the edge of the face brighter than the key alone explains, on the side the key doesn't reach
  const inward = (i, f) => { const p = lm[i]; return [p.x * W + (box.cx - p.x * W) * f, p.y * H + (box.cy - p.y * H) * f]; };
  const rim = { L: [], R: [] };
  for (const i of oval) {
    if (lm[i].y * H < box.y0 + box.h * .2 || lm[i].y * H > box.y0 + box.h * .85) continue;
    const [x, y] = inward(i, .06), v = boxMean(SK, x, y, r);
    const l = dirOf(key.az, key.el), s = Math.max(0, (N[i][0] * l[0] + N[i][1] * l[1] + N[i][2] * l[2] + key.wrap) / (1 + key.wrap));
    (lm[i].x * W < box.cx ? rim.L : rim.R).push((v - key.a - key.k * s) / key.k);
  }
  const rimL = rim.L.length && !two ? median(rim.L) : 0, rimR = rim.R.length && !two ? median(rim.R) : 0;
  // hair light: the top of the head against the hair at the temples
  const top = lm[10], hy = top.y * H - box.h * .08;
  const hairTop = boxMean(P, top.x * W, hy, box.w * .1), hairSide = (boxMean(P, box.x0 + box.w * .06, box.y0 + box.h * .12, box.w * .05) + boxMean(P, box.x1 - box.w * .06, box.y0 + box.h * .12, box.w * .05)) / 2;
  const bgNear = background(P, box);
  const hairLight = !two && hy > 2 && hairTop > hairSide * 2.2 && hairTop > key.a * 2 && Math.abs(Math.log2((hairTop + 1e-4) / (bgNear.nearY + 1e-4))) > 1;

  // face turn and framing
  const mid = [0, 1, 2].map(k => (pts[234][k] + pts[454][k]) / 2), fwd = [0, 1, 2].map(k => pts[1][k] - mid[k]);
  const turn = clamp(deg(Math.atan2(fwd[0], fwd[2])), -80, 80);
  const faceFrac = box.h / H;
  const framing = faceFrac > .3 ? "headshot" : faceFrac > .14 ? "head and shoulders" : faceFrac > .07 ? "half length" : "full length";
  const cam = cameraFor(W, H, faceFrac, box.cy);

  let yy = 0, rr = 0; for (let i = 0; i < n468; i++) if (Wt[i]) { yy += boxMean(P, lm[i].x * W, lm[i].y * H, r); rr += L[i]; }
  const bg = bgNear, lit = (key.a + key.k) * yy / Math.max(1e-9, rr);
  const gel = col ? (col.pair ? col.pair[0].gel : col.one.gel) : "none", inks = col ? (col.pair ? col.pair.map(o => o.gel) : [gel]) : [];
  return { kind: "person", box, sharp: sh, two, inks, key: { gel, az: kAz, el: kEl, wrap: key.wrap, soft, mod, shape, size, via, shading, a: key.a, k: key.k },
           fill: { ratio: Math.max(key.a + kFill * .8, 0) / key.k, dir: fillDir }, edge, how: "face", spots, keySpot, others, rimL, rimR, hairLight, turn, framing, cam, bg, bgRel: bg.Y / lit, lit,
           fringe, fit, marks: { lm, eyes } };
}

/* ---------- people without a readable face: treat the head or body as a rounded shape and see which side is lit ---------- */
function bodyLight(P, mask, o) {   // mask: 1 where the person is, same size as P. o: { box, profile, floor, pose }
  const { W, H } = P, b = o.box, G = 90, st = Math.max(1, Math.max(b.w, b.h) / G), gw = Math.max(8, Math.round(b.w / st)), gh = Math.max(8, Math.round(b.h / st));
  const M = new Float32Array(gw * gh), V = new Float32Array(gw * gh);
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
    const px = clamp(Math.round(b.x0 + (x + .5) * st), 0, W - 1), py = clamp(Math.round(b.y0 + (y + .5) * st), 0, H - 1);
    M[y * gw + x] = mask[py * W + px] ? 1 : 0; V[y * gw + x] = boxMean({ W, H, Y: P.R }, px, py, st * .7);
  }
  const r = Math.max(2, Math.round(Math.min(gw, gh) * .14)); let S = boxBlur(boxBlur(M, gw, gh, r), gw, gh, r);   // a soft bump: high in the middle, falling away at the outline
  const N = [], L = [], Wt = [];
  for (let y = 1; y < gh - 1; y++) for (let x = 1; x < gw - 1; x++) {
    const i = y * gw + x; if (!M[i] || !M[i - 1] || !M[i + 1] || !M[i - gw] || !M[i + gw]) continue;
    const k = r * 2.2, nx = -(S[i + 1] - S[i - 1]) / 2 * k, ny = (S[i + gw] - S[i - gw]) / 2 * k, l = Math.hypot(nx, ny, .55);
    N.push([nx / l, ny / l, .55 / l]); L.push(V[i]); Wt.push(1);
  }
  if (N.length < 60) return null;
  const sorted = L.slice().sort((p, q) => p - q), hot = sorted[Math.floor(sorted.length * .97)]; L.forEach((v, i) => { if (v > hot) Wt[i] = 0; });
  let key = fitKey(N, L, Wt); if (!key || key.k <= 1e-6) return null;
  // which side is brighter, and which way does the shadow fall on the ground or wall next to them?
  let sL = 0, nL = 0, sR = 0, nR = 0; N.forEach((n, i) => { if (n[0] < -.25) { sL += L[i]; nL++; } else if (n[0] > .25) { sR += L[i]; nR++; } });
  const lr = nL && nR ? Math.log2((sR / nR + 1e-4) / (sL / nL + 1e-4)) : 0;
  let gL = 0, gR = 0, cL = 0, cR = 0; const wide = b.w * .3;
  for (let y = Math.round(b.y0 + b.h * .35); y < b.y1; y += 2) for (let d = b.w * .05; d < wide; d += 2) {
    const xl = Math.round(b.x0 - d), xr = Math.round(b.x1 + d); if (y >= H) break;
    if (xl >= 0 && !mask[y * W + xl]) { gL += P.Y[y * W + xl]; cL++; } if (xr < W && !mask[y * W + xr]) { gR += P.Y[y * W + xr]; cR++; }
  }
  const ground = cL > 40 && cR > 40 ? Math.log2((gR / cR + 1e-4) / (gL / cL + 1e-4)) : 0;   // darker on the right → light from the left
  const bg = background(P, b), sh = null;
  let az = key.az, el = clamp(key.el, -20, 75);
  if (o.floor) {   // seen from above: turn the direction from the camera's view into the room's, and let the shadow on the floor pick the side
    const p = rad(40), d = dirOf(az, el), wy = d[1] * Math.cos(p) + d[2] * Math.sin(p), wz = d[2] * Math.cos(p) - d[1] * Math.sin(p);
    az = deg(Math.atan2(d[0], wz)); el = clamp(deg(Math.asin(clamp(wy, -1, 1))), 50, 70);   // a short shadow close to the body means the light is high
    if (Math.abs(ground) > .25) az = Math.sign(ground) * clamp(Math.abs(az), 35, 80);
  } else if (o.profile) {   // the head is turned side-on: never put the light exactly on the camera axis when one side is clearly darker
    if (Math.abs(lr) > .8) az = Math.sign(lr) * clamp(Math.abs(az), Math.abs(lr) > 3 ? 85 : 60, 125);
    el = clamp(el, 20, 60);   // dark hair on top makes the light look lower than it is, and studio lights are almost always above
  }
  const soft = "soft";
  return { kind: "person", how: o.profile ? "profile" : "body", box: b, sharp: sh, key: { az, el, wrap: key.wrap, soft, mod: modFor(soft, null, null), shape: null, size: null, via: "shape", shading: { az: key.az, el: key.el }, a: key.a, k: key.k },
    fill: { ratio: Math.abs(lr) > 3 ? .02 : key.a / key.k, dir: null }, edge: null, spots: [], keySpot: null, others: [], rimL: 0, rimR: 0, hairLight: false, lr, ground,
    turn: o.turn || 0, framing: o.framing, cam: o.cam, bg, bgRel: bg.Y / Math.max(1e-4, sorted[Math.floor(sorted.length * .9)] || 1), lit: 0, fit: 1 - key.err / Math.max(1e-9, variance(L, Wt)) };
}
/* what the body finder saw: is it a person, are they side-on, sitting, on the floor? */
function readBody(P, res, faceBox) {
  const p = res && res.landmarks && res.landmarks[0]; if (!p) return null;
  const { W, H } = P, see = i => (p[i].visibility ?? 1) > .6 && p[i].x > -.02 && p[i].x < 1.02 && p[i].y > -.02 && p[i].y < 1.02;
  const mid = (a, b) => ({ x: (p[a].x + p[b].x) / 2, y: (p[a].y + p[b].y) / 2 });
  const sho = mid(11, 12), hip = mid(23, 24), knee = mid(25, 26), ank = mid(27, 28), torso = Math.abs(hip.y - sho.y);
  const e0 = Math.min(p[7].x, p[8].x), e1 = Math.max(p[7].x, p[8].x), gap = Math.max(.01, e1 - e0), out = p[0].x < e0 ? e0 - p[0].x : p[0].x > e1 ? p[0].x - e1 : 0;
  const o = { p, profile: out > gap * .3 ? (p[0].x < e0 ? -1 : 1) : 0, pose: "front", floor: false, full: false };
  // legs count only when the body's proportions make sense next to the face (on a tight crop the finder imagines them)
  const legs = see(25) && see(26) && (see(27) || see(28)) && torso > .05 && (!faceBox || torso * H > faceBox.h * 1.5);
  if (legs) {
    o.full = true;
    const shin = ank.y - knee.y, thigh = knee.y - hip.y;
    if (thigh < torso * .55) { o.floor = shin < torso * (faceBox ? .95 : 1.3); o.pose = o.floor ? "floor" : "seatedlean"; }
  } else if (faceBox && !o.profile) {
    const cx = faceBox.cx / W, cy = faceBox.y1 / H, near = i => (p[i].visibility ?? 1) > .55 && Math.hypot((p[i].x - cx) * W, (p[i].y - cy) * H) < faceBox.h * .75;
    if (near(15) || near(16) || near(19) || near(20)) o.pose = "chin";
  }
  if (res.segmentationMasks && res.segmentationMasks[0]) {
    const q = res.segmentationMasks[0], a = q.getAsFloat32Array(), qw = q.width, qh = q.height, m = new Uint8Array(W * H);
    let n = 0, x0 = W, x1 = 0, y0 = H, y1 = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (a[Math.floor(y / H * qh) * qw + Math.floor(x / W * qw)] > .5) { m[y * W + x] = 1; n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (n > W * H * .01) { o.mask = m; o.box = { x0, x1, y0, y1, w: x1 - x0 + 1, h: y1 - y0 + 1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 }; }
  }
  return o;
}
function personFromBody(P, B) {
  const { W, H } = P, p = B.p; let box = B.box, faceFrac, cy, framing, cam;
  if (B.profile) {   // read just the head and neck
    let nx = p[0].x * W; const ny = clamp(Math.round(p[0].y * H), 0, H - 1);   // the finder puts the nose too far in: use the outline at nose height
    for (let y = Math.max(0, ny - Math.round(H * .04)); y <= Math.min(H - 1, ny + Math.round(H * .04)); y += 2) for (let x = 0; x < W; x++) { const q = B.profile < 0 ? x : W - 1 - x; if (B.mask[y * W + q]) { nx = B.profile < 0 ? Math.min(nx, q) : Math.max(nx, q); break; } }
    const ex = (B.profile < 0 ? Math.max(p[7].x, p[8].x) : Math.min(p[7].x, p[8].x)) * W, depth = Math.max(20, Math.abs(ex - nx)), sy = Math.min(p[11].y, p[12].y) * H;
    const x0 = Math.min(nx, ex) - depth * (B.profile < 0 ? .05 : .7), x1 = Math.max(nx, ex) + depth * (B.profile < 0 ? .7 : .05), y0 = Math.max(B.box.y0, p[0].y * H - depth * 1.3), y1 = Math.min(sy, p[0].y * H + depth * 1.3);
    box = { x0: Math.max(0, x0), x1: Math.min(W - 1, x1), y0, y1 }; Object.assign(box, { w: box.x1 - box.x0, h: box.y1 - box.y0, cx: (box.x0 + box.x1) / 2, cy: (y0 + y1) / 2 });
    faceFrac = depth * 1.3 / H; cy = p[0].y * H;
  } else { faceFrac = B.floor ? .19 / 1.9 : B.full ? .19 / (1.75 * H / Math.max(1, box.h)) : .16; cy = p[0].y * H; }
  framing = B.full ? "full length" : faceFrac > .3 ? "headshot" : faceFrac > .14 ? "head and shoulders" : "half length";
  cam = cameraFor(W, H, faceFrac, cy);
  if (B.floor) { const f = .75 / Math.max(.05, box.h / H); cam = { format: cam.format, focal: 50, z: 2.3, rise: 1.7, tilt: -.25, floor: f }; }
  return bodyLight(P, B.mask, { box, profile: B.profile, floor: B.floor, turn: B.profile * 85, framing: B.floor ? "on the floor, from above" : framing, cam });
}

/* ---------- products: no face, so read the product's own light ---------- */
function product(P) {
  const { W, H, data, Y } = P, bg = background(P, null);
  const bgLin = bg.lin, mask = new Uint8Array(W * H);
  let n = 0, bx0 = W, bx1 = 0, by0 = H, by1 = 0;
  for (let y = Math.round(H * .04); y < H * .97; y++) for (let x = Math.round(W * .04); x < W * .96; x++) {
    const i = y * W + x, j = i * 4;
    const d = Math.hypot(LIN[data[j]] - bgLin[0], LIN[data[j + 1]] - bgLin[1], LIN[data[j + 2]] - bgLin[2]) / Math.max(.04, Math.sqrt(bg.Y));
    if (d > .35) { mask[i] = 1; n++; bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); by1 = Math.max(by1, y); }
  }
  if (n < W * H * .015) return { kind: "product", fail: "I couldn't separate the product from the background.", bg };
  const bw = bx1 - bx0 + 1, bh = by1 - by0 + 1;
  const thirds = { L: [], R: [], T: [], B: [], all: [] };
  for (let y = by0; y <= by1; y++) for (let x = bx0; x <= bx1; x++) {
    const i = y * W + x; if (!mask[i]) continue; const v = Y[i]; thirds.all.push(v);
    if (x < bx0 + bw / 3) thirds.L.push(v); else if (x > bx1 - bw / 3) thirds.R.push(v);
    if (y < by0 + bh / 3) thirds.T.push(v); else if (y > by1 - bh / 3) thirds.B.push(v);
  }
  const mean = a => a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0;
  const lr = Math.log2((mean(thirds.R) + 1e-4) / (mean(thirds.L) + 1e-4)), tb = Math.log2((mean(thirds.T) + 1e-4) / (mean(thirds.B) + 1e-4));
  // edges vs the middle: bright outlines on a darker body = edge or back lighting (glass, bottles)
  let edge = [], inner = [];
  const e = Math.max(2, Math.round(bw * .05));
  for (let y = by0; y <= by1; y += 2) {
    let a = -1, b = -1; for (let x = bx0; x <= bx1; x++) if (mask[y * W + x]) { if (a < 0) a = x; b = x; }
    if (a < 0 || b - a < 4 * e) continue;
    for (let x = a; x < a + e; x++) edge.push(Y[y * W + x]); for (let x = b - e + 1; x <= b; x++) edge.push(Y[y * W + x]);
    for (let x = a + 2 * e; x <= b - 2 * e; x++) inner.push(Y[y * W + x]);
  }
  const edgeRatio = (mean(edge) + 1e-4) / (mean(inner) + 1e-4);
  // specular streaks: columns full of very bright pixels
  const all = thirds.all.slice().sort((a, b) => a - b), hi = all[Math.floor(all.length * .985)] || 1;
  const cols = new Float32Array(bw);
  for (let y = by0; y <= by1; y++) for (let x = bx0; x <= bx1; x++) { const i = y * W + x; if (mask[i] && Y[i] >= hi * .85) cols[x - bx0]++; }
  const streak = side => { const a = side === "L" ? 0 : Math.floor(bw * .6), b = side === "L" ? Math.ceil(bw * .4) : bw; let m = 0; for (let x = a; x < b; x++) m = Math.max(m, cols[x]); return m / bh; };
  const sL = streak("L"), sR = streak("R");
  const dark = bg.Y < .06, bright = bg.Y > .45;
  return { kind: "product", mask, bg, lr, tb, edgeRatio, streakL: sL, streakR: sR, dark, bright, box: { x0: bx0, x1: bx1, y0: by0, y1: by1, w: bw, h: bh }, cam: { format: nearestFormat(W / H) } };
}

/* ---------- from measurements to a setup the planner can build ---------- */
function portraitSetup(m) {
  const k = m.key, lights = [], lines = [], notes = [];
  if (Math.abs(k.az) > 100 && m.how === "face") {   // the brightest light is behind the subject: it's an edge light, and the face is lit by a weaker front light
    const rims = [Math.sign(k.az || 1)]; if (m.fill.dir && Math.abs(m.fill.dir.az) > 110 && Math.sign(m.fill.dir.az) !== rims[0]) rims.push(-rims[0]);
    for (const s of rims) lights.push({ type: "light", role: s === rims[0] ? "key" : "rim", mod: "strip", name: s < 0 ? "Rim left" : "Rim right", az: s * clamp(Math.abs(k.az), 110, 145), dist: 1.4, dh: 1.4 * Math.tan(rad(clamp(k.el, 0, 50))), ratio: 1 });
    const f = m.edge ? m.edge.front : { az: 0, el: 3, k: k.k * m.fill.ratio }, fr = Math.max(.03, f.k / k.k);
    lights.push({ type: "light", role: "fill", mod: "octa", name: "Front light", az: f.az, dist: 2.2, dh: 2.2 * Math.tan(rad(clamp(f.el, -10, 45))), ratio: fr });
    lines.push(["Key", `Edge light${rims.length > 1 ? "s from behind on both sides" : " from behind, camera " + (rims[0] < 0 ? "left" : "right")}: it draws the bright outline`]);
    lines.push(["Front", `A weaker, soft light on the face, ${sideWord(f.az)}, ${Math.abs(Math.log2(fr)).toFixed(1)} stops below the edge light`]);
    return finishPortrait(m, lights, lines, notes);
  }
  const dist = { strip: 1.2, octa: 1.4, softbox: 1.3, dish: .95, standard: 2.0 }[k.mod];
  const el = clamp(k.el, m.how === "body" ? 35 : -35, 70), out = m.how === "body" ? 1.7 : 1;   // seen from above: keep the light high and out of the picture
  lights.push({ type: "light", role: "key", mod: k.mod, name: "Key", az: k.az, dist: dist * out, dh: dist * out * Math.tan(rad(el)) });
  const modName = { strip: "strip box", octa: "large round source, like an octabox", softbox: "softbox", dish: "beauty dish", standard: "small hard light (bare reflector)" }[k.mod];
  const gelled = g => g && g !== "none" ? `, ${GELS[g].label.split(" · ")[0].toLowerCase()} gel` : "";
  if (k.gel && k.gel !== "none") lights[0].extra = { gel: k.gel };
  if (m.two || (m.inks && m.inks.length)) lights[0].extra = { ...lights[0].extra, grid: true };   // keeps one colour from washing over the other, and off the backdrop
  lines.push(["Key", `${k.soft === "hard" ? "Hard" : k.soft[0].toUpperCase() + k.soft.slice(1)} light: ${modName}, ${sideWord(k.az)}, ${elevWord(k.el)}${gelled(k.gel)}`, k.gel]);
  if (m.two) {
    const t = m.two, mod = k.mod === "standard" || k.mod === "dish" ? k.mod : "softbox", d2 = { standard: 2, dish: 1.1, softbox: 1.4 }[mod], st = Math.log2(t.ratio);
    lights.push({ type: "light", role: "two", mod, name: "Second light", az: t.az, dist: d2, dh: d2 * Math.tan(rad(clamp(t.el, -35, 65))), ratio: t.ratio, extra: { grid: true, ...(t.gel !== "none" ? { gel: t.gel } : {}) } });
    lines.push(["Second", `${sideWord(t.az)}, ${elevWord(t.el)}${gelled(t.gel) || ", white"}, ${Math.abs(st) < .3 ? "as strong as the key" : `${Math.abs(st).toFixed(1)} stops ${st < 0 ? "below" : "above"} the key`}`, t.gel]);
    notes.push("The two lights were told apart by their colour. Gels are matched to the nearest standard colour.");
    return finishPortrait(m, lights, lines, notes);
  }
  // fill
  const fr = m.fill.ratio, stops = Math.log2(Math.max(1e-3, fr));
  if (fr < .045) lines.push(["Fill", "None: the shadow side falls off to near black"]);
  else {
    let az = m.fill.dir ? m.fill.dir.az : -Math.sign(k.az || 1) * 20, fel = m.fill.dir ? clamp(m.fill.dir.el, -45, 45) : 0;
    if (Math.sign(az) === Math.sign(k.az) && Math.abs(k.az) > 25 && Math.abs(az - k.az) < 40) az = -Math.sign(k.az) * 20;   // same side as the key: not a fill
    const under = fel < -20 && Math.abs(az) < 35;
    if (m.how === "body") { /* a card would be in the picture */ }
    else if (fr < .2 && !under) { lights.push({ type: "card", role: "fill", name: "Fill card", az: Math.abs(k.az) < 20 ? 30 : -Math.sign(k.az) * 55, dist: .9, dh: -.1, surface: "white", size: 1 }); }
    else if (under) lights.push({ type: "light", role: "fill", mod: "strip", name: "Under fill", az, dist: 1.0, dh: -.9, ratio: fr });
    else lights.push({ type: "light", role: "fill", mod: "umbrella", name: "Fill", az, dist: 2.2, dh: 2.2 * Math.tan(rad(fel)), ratio: fr });
    lines.push(["Fill", `${Math.abs(stops).toFixed(1)} stops below the key, ${under ? "from below the face (clamshell)" : m.how === "body" ? "light bouncing around the room" : fr < .2 ? "a white card or light bounce" : sideWord(az)}`]);
  }
  return finishPortrait(m, lights, lines, notes);
}
const HIGHKEY = 1.9;   // a pale wall lit like the face reads up to about 1.6; clearly more than that has its own lights
function colourName(bg) {
  if (bg.chroma < .12 || bg.Y < .0025) return "grey";
  const [r, g, b] = bg.lin, mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn || 1;
  if (bg.chroma < .4) return r >= b ? "warm grey" : "cool grey";
  const h = (mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60;
  return h < 12 || h >= 356 ? "red" : h < 42 ? "orange" : h < 68 ? "yellow" : h < 165 ? "green" : h < 200 ? "teal" : h < 262 ? "blue" : h < 300 ? "purple" : h < 325 ? "pink" : "crimson";
}
const HOW = { face: "", profile: "The head is side-on, so there's no face to read: the direction comes from which side of the head is lit.", body: "The face can't be seen, so the direction comes from the body's lit side and the shadow beside it." };
/* how much to trust the key direction: 0 to 1 */
function confidence(m) {
  if (m.manual) return { level: "Set by you", why: "" };
  let c, why = [];
  if (m.how === "face") {
    c = .45 + .35 * clamp(m.fit, 0, 1) + (m.keySpot ? .15 : 0);
    if (m.fit < .45) why.push("the brightness of the skin doesn't follow one clear light (makeup, hands or hair can do this)");
    if (Math.abs(m.turn) > 25) { c -= .15; why.push("the face is turned well away"); }
    if (m.fringe) { c -= .05; why.push("hair covers the forehead"); }
    if (!m.keySpot) why.push("no clear reflection of the light in the eyes");
  } else { c = m.how === "profile" ? .4 : .3; why.push("the face isn't visible"); }
  return { level: c >= .78 ? "High" : c >= .5 ? "Medium" : "Low", why: why.slice(0, 2).join(", and ") };
}
const ABOVE = [2, 2.4, -1];   // one light high at the side, out of the picture, pointed at the backdrop
/* Start with the one or two lights that shape the picture most. Whatever is left out is named, so it can be added by hand. */
const MOST = 2;
function essentials(lights, notes) {
  const rank = l => l.role === "key" ? 100 : l.role === "two" ? 90 : l.role === "bg" ? (l.extra && l.extra.gel ? 85 : l.name === "Background" && l.stops > -3 ? 80 : 45)
    : l.role === "rim" ? 40 + 30 * (l.ratio || 0) : l.role === "fill" ? (l.type === "card" ? 30 : 35 + 60 * (l.ratio || 0)) : 25;
  const keep = new Set([...lights].sort((a, b) => rank(b) - rank(a)).slice(0, MOST)), out = lights.filter(l => !keep.has(l));
  if (out.length) notes.unshift(`To keep it simple, this starts with the two lights that matter most. The photo may also have: ${out.map(l => l.name.toLowerCase()).join(", ")}. Add more any time with “Add a light”.`);
  return lights.filter(l => keep.has(l));
}
function finishPortrait(m, lights, lines, notes) {
  const k = m.key;
  // rims and hair
  const rims = [];
  if (m.rimL > .35) rims.push(-1); if (m.rimR > .35) rims.push(1);
  if (Math.abs(k.az) > 100) rims.length = 0;   // already placed
  else if (Math.abs(k.az) > 60) { const i = rims.indexOf(Math.sign(k.az)); if (i >= 0) rims.splice(i, 1); }   // that bright edge is the key itself
  for (const s of rims) { lights.push({ type: "light", role: "rim", mod: "strip", name: s < 0 ? "Rim left" : "Rim right", az: s * 135, dist: 1.4, dh: .25, ratio: clamp((s < 0 ? m.rimL : m.rimR) * .9, .3, 2.5) }); }
  if (rims.length) lines.push(["Rim", `Edge light${rims.length > 1 ? "s on both sides" : " on camera " + (rims[0] < 0 ? "left" : "right")}, from behind the subject`]);
  // a key high in front (butterfly) or a bright backdrop (high key) also brightens the top of the hair, so don't add a hair light for those
  if (m.hairLight && !m.edge && !(k.el > 36 && Math.abs(k.az) < 30) && m.bgRel < .9) { lights.push({ type: "light", role: "hair", mod: "strip", name: "Hair", az: 160, dist: .9, dh: 1.3, ratio: .6 }); lines.push(["Hair", "A light on the hair from above and behind"]); }
  // background
  const rel = m.bgRel, sp = m.bg.spot;
  let paper, bgLights = [];
  if (rel > HIGHKEY) { paper = paperHex(m.bg, .85); bgLights = [{ at: ABOVE, mod: "umbrella", name: "Background", stops: -.5 }]; }
  else if (rel > 1) { paper = paperHex(m.bg, .6, true); bgLights = [{ at: ABOVE, mod: "umbrella", name: "Background", stops: -2 }]; }   // paler than spill from the key could make it
  else if (rel > .4) { paper = paperHex(m.bg, .55); if (sp > 1.9) bgLights = [{ at: [0, .5, -1.1], mod: "softbox", name: "Background", stops: -3 }]; }
  else if (rel > .1) { paper = paperHex(m.bg, .2); if (sp > 1.9) bgLights = [{ at: [0, .5, -1.1], mod: "softbox", name: "Background", stops: -4 }]; }
  else { paper = paperHex(m.bg, rel > .04 ? .05 : .012); if (sp > 2.4 && rel > .01) bgLights = [{ at: [0, .5, -1.1], mod: "standard", name: "Background", stops: -4.5 }]; }
  // in a coloured picture a strongly coloured backdrop is grey paper with its own gelled light: dark grey, so the other colours don't show on it
  const bgGel = m.inks && m.inks.length && rel > .015 && m.bg.chroma > .5 ? nearestGel(m.bg.lin) : "none";
  if (bgGel !== "none") { paper = "#5a5a5a"; bgLights = [{ at: [0, .5, -1.1], mod: "softbox", name: "Background", stops: -2.5, gel: bgGel }]; }
  if (m.how === "body") bgLights = [];   // the surroundings are mostly floor: uneven light there isn't a background light
  for (const b of bgLights) lights.push({ type: "light", role: "bg", mod: b.mod, name: b.name, az: 0, dist: 0, dh: 0, stops: b.stops, extra: { at: b.at, aim: "backdrop", ...(b.gel ? { gel: b.gel } : {}) } });
  const tone = rel > HIGHKEY ? "white, much brighter than the face (high key)" : `${rel > .4 ? "light" : rel > .1 ? "mid" : "dark"} ${colourName(m.bg)}`;
  lines.push(["Background", `${tone[0].toUpperCase() + tone.slice(1)}${bgGel !== "none" ? `, from a ${GELS[bgGel].label.split(" · ")[0].toLowerCase()} gel on its own light` : bgLights.length ? ", with its own light" : rel <= .1 && m.bg.chroma <= .3 ? ", close to black" : ""}`, bgGel]);
  if (m.keySpot) lines.push(["Catchlights", `${1 + m.others.length} in each eye${m.key.shape ? `; the key's is ${m.key.shape === "strip" ? "tall and thin" : m.key.shape === "rect" ? "square-ish" : "round"}` : ""}`]);
  if (m.manual) notes.push("You set the key light by hand."); else notes.push(HOW[m.how] || (k.via === "both" ? "The key's direction comes from the shading on the face and the catchlights in the eyes." : "No clear catchlights, so the key's direction comes from the shading on the face only."));
  if (Math.abs(m.turn) > 8 && m.how === "face") notes.push(`The face is turned ${Math.round(Math.abs(m.turn))}° to camera ${m.turn > 0 ? "right" : "left"}; the model is turned to match.`);
  lights = essentials(lights, notes);
  if (bgGel !== "none" && !lights.some(l => l.role === "bg")) {   // no light of its own: coloured paper, and the light of that colour spreads on to it
    paper = paperHex(m.bg, .3);
    const l = lights.find(l => l.extra && l.extra.gel === bgGel && l.mod !== "umbrella");
    if (l) { l.mod = "umbrella"; notes.unshift(`The ${l.name.toLowerCase()} uses an umbrella, which spreads wide enough to colour the background too.`); }
  }
  return { kind: "person", lights, lines, notes, backdrop: paper, turn: m.turn, pose: m.pose || "front", cam: m.cam, framing: m.framing, conf: confidence(m), summary: `Person · ${m.framing}${m.how === "profile" ? ", side-on" : ""}` };
}
function productSetup(m) {
  const lights = [], lines = [], notes = [];
  const side = Math.abs(m.lr) < .35 ? 0 : Math.sign(m.lr);
  let paper;
  if (m.edgeRatio > 1.7 && !m.bright) {
    lights.push({ type: "light", role: "key", mod: "softbox", name: "Backlight", az: 180, dist: .65, dh: .15 });
    lights.push({ type: "light", role: "rim", mod: "strip", name: "Edge left", az: -110, dist: .55, dh: .1, ratio: .8 });
    lights.push({ type: "light", role: "rim", mod: "strip", name: "Edge right", az: 110, dist: .55, dh: .1, ratio: .8 });
    lines.push(["Key", "Lit from behind: bright outlines and a glowing middle, like glass or a bottle"]);
    lines.push(["Edges", "Strip boxes either side draw the outline"]);
  } else {
    const az = side ? side * clamp(30 + 25 * Math.abs(m.lr), 35, 80) : 0, high = m.tb > .3;
    lights.push({ type: "light", role: "key", mod: high && !side ? "octa" : "softbox", name: high && !side ? "Top" : "Key", az, dist: high && !side ? .3 : .6, dh: high ? (side ? .45 : 1.0) : .15 });
    lines.push(["Key", `Soft light ${side ? sideWord(az) : "from the front"}${high ? ", high above" : ""}`]);
    for (const [s, v] of [[-1, m.streakL], [1, m.streakR]]) if (v > .35 && s !== side) { lights.push({ type: "light", role: "rim", mod: "strip", name: s < 0 ? "Strip left" : "Strip right", az: s * 80, dist: .8, dh: .2, ratio: .7 }); lines.push([s < 0 ? "Left" : "Right", "A tall highlight down the side: a strip box"]); }
    if (side && Math.abs(m.lr) < 1.8) { lights.push({ type: "card", role: "fill", name: "Fill card", az: -side * 60, dist: .35, dh: .02, surface: "white", size: .6 }); lines.push(["Fill", "The shadow side is lifted, so a white card opposite the key"]); }
  }
  if (m.bright) { paper = "#f2f2f0"; lights.push({ type: "light", role: "bg", mod: "softbox", name: "Background", az: 0, dist: 0, dh: 0, stops: -2.5, extra: { at: [0, .9, -1.2], aim: "backdrop" } }); lines.push(["Background", "White and bright"]); }
  else if (m.dark) { paper = "#0b0b0c"; lines.push(["Background", "Black"]); }
  else { paper = paperHex(m.bg, .3); lines.push(["Background", `${m.bg.chroma > .18 ? "Coloured" : "Grey"}`]); }
  notes.push("Products have no face to read, so this setup comes from where the highlights and the brightest sides of the product are. Expect to fine-tune it.");
  const kept = essentials(lights, notes);
  return { kind: "product", lights: kept, lines, notes, backdrop: paper, cam: m.cam, conf: { level: "Low", why: "products vary too much in shape and shine to read exactly" }, summary: "Product" };
}

/* ---------- entry point ---------- */
/* the user's corrections: a different key direction, height or softness */
export function adjust(r, o) {
  const m = { ...r.measure, manual: true, key: { ...r.measure.key } };
  if (o.az != null) m.key.az = o.az; if (o.el != null) m.key.el = o.el;
  if (o.soft) { m.key.soft = o.soft; m.key.mod = modFor(o.soft, null, null); }
  if (m.edge && Math.abs(m.key.az) <= 100) m.edge = null;
  if (o.az != null) m.fill = { ...m.fill, dir: null };
  if (o.gel) m.key.gel = o.gel;
  if (o.gel2 && m.two) m.two = { ...m.two, gel: o.gel2 };
  return { ...portraitSetup(m), measure: m, size: r.size, guess: r.guess };
}
export const readBackground = img => background(prep(img, 480), null);
export async function analyse(img, onStatus = () => {}, opt = {}) {
  let P = prep(img);
  let lm = null, finderError = null, B = null;
  if (opt.as !== "product") try {
    onStatus("Loading the face finder…");
    const f = await loadFaceFinder();
    onStatus("Looking for a face…");
    let r = f.detect(P.c);
    if (!(r && r.faceLandmarks && r.faceLandmarks.length)) {   // deep shadow (split light, low key) can hide the face: try again with the shadows lifted
      const b = document.createElement("canvas"); b.width = P.W; b.height = P.H; const x = b.getContext("2d"), id = x.createImageData(P.W, P.H);
      for (let i = 0; i < P.data.length; i += 4) { for (let k = 0; k < 3; k++) id.data[i + k] = 255 * Math.sqrt(P.data[i + k] / 255); id.data[i + 3] = 255; }
      x.putImageData(id, 0, 0); r = f.detect(b);
      if (!(r && r.faceLandmarks && r.faceLandmarks.length)) {
        for (let i = 0; i < P.data.length; i += 4) for (let k = 0; k < 3; k++) id.data[i + k] = Math.min(255, 255 * 1.4 * (P.data[i + k] / 255) ** .3);
        x.putImageData(id, 0, 0); r = f.detect(b);
      }
    }
    if (r && r.faceLandmarks && r.faceLandmarks.length) lm = r.faceLandmarks[0];
    // still nothing: a dark half-face is easier to find when the face fills more of the picture, so try a few crops
    for (const [cx, cy, cw, ch] of [[.2, .05, .6, .6], [.1, 0, .8, .8], [.25, .12, .5, .5], [0, 0, 1, .6]]) {
      if (lm) break;
      const c = document.createElement("canvas"); c.width = Math.round(P.W * cw); c.height = Math.round(P.H * ch);
      c.getContext("2d").drawImage(P.c, P.W * cx, P.H * cy, c.width, c.height, 0, 0, c.width, c.height);
      const q = f.detect(c);
      if (q && q.faceLandmarks && q.faceLandmarks.length) lm = q.faceLandmarks[0].map(p => ({ x: cx + p.x * cw, y: cy + p.y * ch, z: p.z * cw }));
    }
    // a small face (full length, half length): look again at a close crop from the full-size photo, so the points land precisely
    if (lm) {
      const xs = lm.map(p => p.x), ys = lm.map(p => p.y), fw = Math.max(...xs) - Math.min(...xs), fh = Math.max(...ys) - Math.min(...ys);
      if (fw * P.W < 330) {
        const cx = (Math.max(...xs) + Math.min(...xs)) / 2, cy = (Math.max(...ys) + Math.min(...ys)) / 2, side = Math.max(fw * P.w0, fh * P.h0) * 2;
        const cw = side / P.w0, ch = side / P.h0, c = document.createElement("canvas"); c.width = c.height = 640;
        const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(img, (cx - cw / 2) * P.w0, (cy - ch / 2) * P.h0, side, side, 0, 0, 640, 640);
        const q = f.detect(c);
        if (q && q.faceLandmarks && q.faceLandmarks.length) lm = q.faceLandmarks[0].map(p => ({ x: cx - cw / 2 + p.x * cw, y: cy - ch / 2 + p.y * ch, z: p.z * cw }));
        P = prep(img, Math.min(2200, 960 * 330 / (fw * P.W)));
      }
    }
  } catch (e) { finderError = e; }
  onStatus("Reading the light…");
  let m = null;
  const face = lm ? { h: (Math.max(...lm.map(p => p.y)) - Math.min(...lm.map(p => p.y))) * P.H, w: (Math.max(...lm.map(p => p.x)) - Math.min(...lm.map(p => p.x))) * P.W, cx: lm[1].x * P.W, y1: lm[152].y * P.H } : null;
  if (opt.as !== "product" && !opt.quick) {
    try {
      onStatus("Looking at the pose…");
      const f = await loadBodyFinder(); let q = f.detect(P.c); B = readBody(P, q, face); q.close && q.close();
      if (!B || (!lm && !B.mask)) {   // dark picture: lift the shadows and look again
        const c = document.createElement("canvas"); c.width = P.W; c.height = P.H; const x = c.getContext("2d"), id = x.createImageData(P.W, P.H);
        for (let i = 0; i < P.data.length; i += 4) { for (let k = 0; k < 3; k++) id.data[i + k] = 255 * Math.sqrt(P.data[i + k] / 255); id.data[i + 3] = 255; }
        x.putImageData(id, 0, 0); q = f.detect(c); B = readBody(P, q, face) || B; q.close && q.close();
      }
    } catch (e) { console.warn("body finder", e); }
    onStatus("Reading the light…");
  }
  if (lm && !(B && B.profile && B.mask)) m = portrait(P, lm);   // on a side-on head the face finder invents a front view: don't believe it
  else if (B && B.mask) m = personFromBody(P, B);
  if (!m) {
    m = product(P);
    if (opt.as === "person" && !m.fail) {   // told it's a person, but nobody was found: use whatever stands out from the background
      const q = bodyLight(P, m.mask, { box: m.box, profile: 0, floor: false, framing: "half length", cam: cameraFor(P.W, P.H, .12, P.H * .35) }); if (q) m = q;
    }
  }
  if (m.kind === "person" && B) { m.pose = B.pose; if (B.full && m.how === "face") { m.framing = B.pose === "front" ? "full length" : "full length, seated"; m.cam.z = Math.min(7.5, m.cam.z * 1.12); m.cam.tilt = Math.max(-.8, m.cam.tilt - .1); } }
  if (m.fail) return { kind: m.kind, fail: m.fail, finderError, measure: m, size: [P.W, P.H] };
  const setup = m.kind === "person" ? portraitSetup(m) : productSetup(m);
  if (finderError && !lm) setup.notes.unshift("The face finder couldn't load (are you offline?), so this was read as a product.");
  return { ...setup, measure: m, finderError, size: [P.W, P.H], guess: m.key ? { az: m.key.az, el: m.key.el, soft: m.key.soft, gel: m.key.gel || "none", gel2: m.two ? m.two.gel : null } : null };
}
