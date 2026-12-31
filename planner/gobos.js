/* Keshav Reddy Studios — Studio Planner: shadow patterns
   Cut-out plates ("gobos") that go in front of a light. Each one is drawn here as a stencil: white = hole, black = metal.
   The planner puts the plate in front of the lens and lets its real shadow fall on the subject. */
import * as THREE from "three";

const N = 1024;
// a repeatable random sequence, so a pattern looks the same every time
const rng = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const blob = (g, x, y, rx, ry, a) => { g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, Math.PI * 2); g.fill(); };

function leaf(g, x, y, len, wid, a) {
  g.save(); g.translate(x, y); g.rotate(a);
  g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * .45, -wid, len, 0); g.quadraticCurveTo(len * .45, wid, 0, 0); g.fill();
  g.restore();
}
function frond(g, x, y, len, a, bend) {   // one palm leaf: a curved spine with long thin fingers
  let px = x, py = y, ang = a;
  const steps = 26, st = len / steps;
  g.lineWidth = 9; g.beginPath(); g.moveTo(px, py);
  const pts = [];
  for (let i = 0; i < steps; i++) { px += Math.cos(ang) * st; py += Math.sin(ang) * st; ang += bend / steps; g.lineTo(px, py); pts.push([px, py, ang, i / steps]); }
  g.stroke();
  for (const [qx, qy, b, t] of pts) { const l = len * .42 * Math.sin(Math.PI * (.12 + .82 * t)); leaf(g, qx, qy, l, 15, b + .85); leaf(g, qx, qy, l, 15, b - .85); }
}

/* draw(g, k): g is a canvas filled black with fillStyle white; k scales the pattern. The middle of the plate lands on the face. */
export const GOBOS = {
  blinds: { label: "Blinds", tip: "Window-blind stripes. Turn the stripes with Rotate.", draw(g, k) {
    const p = 118 * k; for (let y = N / 2 - p * 24 - p * .25; y < N + p; y += p) g.fillRect(0, y, N, p * .52); } },
  window: { k: .62, label: "Window", tip: "Sun through a window with bars.", draw(g, k) {
    const w = 190 * k, h = 230 * k, b = 26 * k; g.translate(w * .45, h * .1); for (let i = -1; i < 1; i++) for (let j = -2; j < 1; j++) g.fillRect(N / 2 + i * (w + b) + b / 2, N / 2 + (j + .5) * (h + b) + b / 2, w, h); } },
  leaves: { label: "Leaves", tip: "Dappled sun through a tree.", draw(g, k) {
    g.fillRect(0, 0, N, N); g.fillStyle = "#000"; const r = rng(77);
    for (let i = 0; i < 330 / (k * k); i++) { const l = (52 + r() * 74) * k; leaf(g, r() * N * 1.1 - 50, r() * N * 1.1 - 50, l, l * .34, r() * 6.28); }
    g.strokeStyle = "#000"; g.lineWidth = 12 * k; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-20, r() * N); g.bezierCurveTo(N * .3, r() * N, N * .6, r() * N, N + 20, r() * N); g.stroke(); } } },
  palm: { k: .8, label: "Palm", tip: "Shadows of palm leaves.", draw(g, k) {
    g.fillRect(0, 0, N, N); g.fillStyle = g.strokeStyle = "#000"; g.translate(N / 2, N / 2); g.scale(k, k); g.translate(-N / 2, -N / 2);
    for (const [x, y, l, a, b] of [[-140, 330, 780, -.5, .75], [1150, 250, 700, 2.75, -.55], [-60, 1010, 760, -.55, .7], [1130, 800, 640, 3.35, .5], [430, 1190, 520, -1.35, -.6], [560, -150, 420, 1.2, .8]]) frond(g, x, y, l, a, b); } },
  dots: { label: "Disco dots", tip: "Spots of light, as from a mirror ball.", draw(g, k) {
    const p = 92 * k; let row = 0; for (let y = N / 2 - p * .87 * 20; y < N + p; y += p * .87, row++) for (let x = N / 2 - p * 20 + (row % 2) * p / 2; x < N + p; x += p) blob(g, x, y, p * .29, p * .29, 0); } },
  water: { k: .3, label: "Water", tip: "The bright net of light at the bottom of a pool.", draw(g, k) {
    // bright lines where two neighbouring ripples meet: one ripple per square of a grid, so only the nearest few need checking
    const r = rng(124), m = Math.max(3, Math.round(5.8 / k)), P = Array.from({ length: m * m }, () => [r(), r()]), S = 512, im = document.createElement("canvas"); im.width = im.height = S;
    const c = im.getContext("2d"), d = c.createImageData(S, S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const u = x / S * m + .3 * Math.sin(y * .03) + .16 * Math.sin(y * .065 + 2), v = y / S * m + .3 * Math.sin(x * .0275 + 1) + .16 * Math.cos(x * .055), cu = Math.floor(u), cv = Math.floor(v);
      let a = 9, b = 9;
      for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) {
        const q = P[((cv + j + m) % m) * m + (cu + i + m) % m], e = Math.hypot(cu + i + q[0] - u, cv + j + q[1] - v); if (e < a) { b = a; a = e; } else if (e < b) b = e; }
      const t = Math.max(0, Math.min(1, .5 + (.19 + .07 * Math.sin(u * 1.3) * Math.sin(v * 1.1) - (b - a)) * 7)), o = (y * S + x) * 4; d.data[o] = d.data[o + 1] = d.data[o + 2] = t * 255; d.data[o + 3] = 255;
    }
    c.putImageData(d, 0, 0); g.imageSmoothingQuality = "high"; g.drawImage(im, 0, 0, N, N); } },
  slit: { k: .4, label: "Slit", tip: "One band of light, as from almost-closed barn doors. Try it across the eyes.", draw(g, k) { g.fillRect(0, N / 2 - 62 * k, N, 124 * k); } },
  circle: { k: 1, label: "Spot", tip: "A clean round pool of light.", draw(g, k) { blob(g, N / 2, N / 2, 250 * k, 250 * k, 0); } },
  door: { k: 1, label: "Door ajar", tip: "A tall wedge of light through a half-open door.", draw(g, k) {
    g.beginPath(); g.moveTo(N / 2 - 90 * k, 0); g.lineTo(N / 2 + 70 * k, 0); g.lineTo(N / 2 + 150 * k, N); g.lineTo(N / 2 - 110 * k, N); g.fill(); } },
  net: { label: "Lattice", tip: "Diamond lattice, like a fence or a jaali screen.", draw(g, k) {
    g.translate(N / 2, N / 2); g.rotate(Math.PI / 4); const p = 132 * k; for (let i = -24; i < 24; i++) for (let j = -24; j < 24; j++) g.fillRect(i * p + p * .13, j * p + p * .13, p * .74, p * .74); } },
};

export function drawGobo(id, size = 1) {
  const c = document.createElement("canvas"); c.width = c.height = N;
  const g = c.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, N, N); g.fillStyle = "#fff"; g.save(); GOBOS[id].draw(g, size * (GOBOS[id].k || .45)); g.restore();   // k: sized so the shapes suit a face at about 2 m
  return c;
}
const made = new Map();
export function goboTexture(id, size = 1) {   // see-through where the plate is cut
  const key = id + size; if (made.has(key)) return made.get(key);
  const c = drawGobo(id, size), g = c.getContext("2d"), d = g.getImageData(0, 0, N, N), a = d.data;
  for (let i = 0; i < a.length; i += 4) { a[i + 3] = 255 - a[i]; a[i] = a[i + 1] = a[i + 2] = 255; }
  g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.colorSpace = THREE.SRGBColorSpace;
  if (made.size > 24) { const [k, old] = made.entries().next().value; made.delete(k); old.dispose(); }
  made.set(key, t); return t;
}
export function goboThumb(id) { const c = drawGobo(id), t = document.createElement("canvas"); t.width = t.height = 88; const g = t.getContext("2d"); g.imageSmoothingQuality = "high"; const z = (GOBOS[id].k || .45) > .7 ? .76 : .4; g.drawImage(c, N * (1 - z) / 2, N * (1 - z) / 2, N * z, N * z, 0, 0, 88, 88); return t.toDataURL(); }
