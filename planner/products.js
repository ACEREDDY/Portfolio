/* Keshav Reddy Studios — Studio Planner: the products you can put on the table
   Everything is built here from simple shapes at real size (metres), so there is nothing to download.
   Each design: label, build(kit) → the point the lights aim at, and optionally cam (camera), table, preset and k (how much bigger than a
   small product it is: presets move the lights back to suit). */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { BOTTLES, bottleMaterial, planesGeometry, gemGeometry, gemMaterial } from "./glass.js";

const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z), v2 = a => a.map(([x, y]) => new THREE.Vector2(x, y));
const phys = o => new THREE.MeshPhysicalMaterial(o), std = o => new THREE.MeshStandardMaterial(o);
const rng = s => () => (s = s * 16807 % 2147483647) / 2147483647;
/* Materials of the products. "shiny" ones also mirror the lights and the set round them. */
const lazy = make => { let m; return () => m || (m = make()); };
export const shiny = [];
const gloss = o => { const m = phys(o); shiny.push(m); return m; };
export const P = {
  silver: gloss({ color: 0xe8e8ea, metalness: 1, roughness: .12 }), brushed: gloss({ color: 0xc9c9cc, metalness: 1, roughness: .34 }),
  gold: gloss({ color: 0xe9b85a, metalness: 1, roughness: .13 }), rose: gloss({ color: 0xe0a184, metalness: 1, roughness: .14 }), antique: gloss({ color: 0xd79f3f, metalness: 1, roughness: .27 }),
  copper: gloss({ color: 0xc9703f, metalness: 1, roughness: .26, side: THREE.DoubleSide }), blackMetal: gloss({ color: 0x1a1a1d, metalness: .85, roughness: .28 }),
  leather: gloss({ color: 0x5a3018, roughness: .58, clearcoat: .12, clearcoatRoughness: .5 }), leatherDk: gloss({ color: 0x17130f, roughness: .55, clearcoat: .15, clearcoatRoughness: .5 }),
  thread: std({ color: 0xd9c7a2, roughness: .9 }), rubberBlue: std({ color: 0x14283f, roughness: .72 }), rubberSand: std({ color: 0xcfc8bb, roughness: .75 }),
  bezelBlue: gloss({ color: 0x0f3f78, roughness: .12, metalness: .2, clearcoat: 1 }), lume: std({ color: 0xe9f2e4, roughness: .6 }), red: gloss({ color: 0xb3121f, roughness: .3, clearcoat: .6 }),
  blackGlass: gloss({ color: 0x050506, roughness: .04, clearcoat: 1 }),
  velvet: std({ color: 0x141416, roughness: 1 }), stoneBlock: std({ color: 0xcdbfa9, roughness: .85 }),
  wood: std({ color: 0x9a6a40, roughness: .6 }), woodDark: std({ color: 0x4a2c1a, roughness: .55 }), blackCap: gloss({ color: 0x101012, roughness: .2, clearcoat: 1 }), whiteCap: gloss({ color: 0xf1efea, roughness: .35, clearcoat: .4 }),
  pearl: gloss({ shadowSide: THREE.DoubleSide, color: 0xf3ece2, roughness: .2, clearcoat: 1, clearcoatRoughness: .08, iridescence: .55, iridescenceIOR: 1.55, iridescenceThicknessRange: [180, 320], sheen: .4, sheenColor: new THREE.Color(0xffd9d0) }),
  ruby: gloss({ color: 0x8c0719, roughness: .06, clearcoat: 1 }), enamel: gloss({ color: 0x0c5a4a, roughness: .15, clearcoat: 1 }),
  rice: std({ color: 0xffffff, roughness: .5 }), whiteRice: std({ color: 0xf1ede3, roughness: .55 }), chicken: gloss({ color: 0x8a3c14, roughness: .42, clearcoat: .45, clearcoatRoughness: .3 }),
  eggWhite: gloss({ color: 0xf6f3ea, roughness: .35, clearcoat: .3 }), yolk: std({ color: 0xf0a01c, roughness: .6 }), leaf: gloss({ color: 0x3a8a2c, roughness: .62, side: THREE.DoubleSide }), onion: std({ color: 0x6d3412, roughness: .5 }),
  crust: std({ color: 0xc98a44, roughness: .8, vertexColors: true }), pepperoni: gloss({ color: 0xa62a17, roughness: .38, clearcoat: .4 }), olive: gloss({ color: 0x1d1a1c, roughness: .28, clearcoat: .5 }),
  dough: std({ color: 0xc4813c, roughness: .78 }), pinkIce: gloss({ color: 0xf08bab, roughness: .2, clearcoat: .9, clearcoatRoughness: .12 }), choc: gloss({ color: 0x2e1409, roughness: .2, clearcoat: .9, clearcoatRoughness: .12 }), whiteIce: gloss({ color: 0xf6efe2, roughness: .2, clearcoat: .8, clearcoatRoughness: .15 }),
  sprinkle: std({ color: 0xffffff, roughness: .4 }), pancake: std({ color: 0xffffff, roughness: .75, vertexColors: true }), syrup: gloss({ color: 0x7a2f06, roughness: .06, clearcoat: 1, transparent: true, opacity: .88 }), butter: gloss({ color: 0xf7d774, roughness: .38, clearcoat: .35 }),
  blueberry: phys({ color: 0x2b3a6b, roughness: .6, sheen: .8, sheenColor: new THREE.Color(0x9fb3e6) }), berry: gloss({ color: 0xc4141f, roughness: .28, clearcoat: .7 }),
  seedDot: std({ color: 0xe9c86a, roughness: .6 }), nori: std({ color: 0x10190f, roughness: .7 }), slate: std({ color: 0x2a2c2f, roughness: .8 }), wasabi: std({ color: 0x9fbf56, roughness: .85 }), ginger: gloss({ color: 0xf2b8a6, roughness: .35, clearcoat: .4, side: THREE.DoubleSide }), ceramicDk: gloss({ color: 0x2b2f35, roughness: .3, clearcoat: .5 }),
};
const lathe = (pts, seg = 64) => new THREE.LatheGeometry(v2(pts), seg);
const roundCyl = (R, h, r, seg = 64) => { const p = [[0, 0]]; for (let i = 0; i <= 8; i++) { const a = i / 8 * PI / 2; p.push([R - r + r * Math.sin(a), r - r * Math.cos(a)]); } for (let i = 0; i <= 8; i++) { const a = i / 8 * PI / 2; p.push([R - r + r * Math.cos(a), h - r + r * Math.sin(a)]); } p.push([0, h]); return lathe(p, seg); };
const at = (geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => geo.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z));
const merge = list => { const l = list.map(g => g.index ? g.toNonIndexed() : g), names = Object.keys(l[0].attributes).filter(k => l.every(g => g.attributes[k])); l.forEach(g => Object.keys(g.attributes).forEach(k => names.includes(k) || g.deleteAttribute(k))); const m = mergeGeometries(l); list.concat(l).forEach(g => g.dispose()); return m; };
/* many copies of one shape: put(i) returns { p, q or r (rotation), s, c } */
function many(mk, geo, mat, n, put) {
  const m = new THREE.InstancedMesh(geo, mat, n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < n; i++) { const o = put(i), s = o.s == null ? 1 : o.s; M.compose(o.p, o.q || q.setFromEuler(e.set(...(o.r || [0, 0, 0]))), Array.isArray(s) ? V(...s) : V(s, s, s)); m.setMatrixAt(i, M); if (o.c) m.setColorAt(i, o.c); }
  m.computeBoundingSphere(); mk.put(m); return m;
}
const wobble = (geo, f) => { const p = geo.attributes.position, v = V(0, 0, 0); for (let i = 0; i < p.count; i++) { f(v.fromBufferAttribute(p, i)); p.setXYZ(i, v.x, v.y, v.z); } geo.computeVertexNormals(); return geo; };
const paint = (geo, f) => { const p = geo.attributes.position, a = new Float32Array(p.count * 3), v = V(0, 0, 0), c = new THREE.Color(); for (let i = 0; i < p.count; i++) { f(c, v.fromBufferAttribute(p, i)); c.toArray(a, i * 3); } geo.setAttribute("color", new THREE.BufferAttribute(a, 3)); return geo; };
const pic = (w, h, draw) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const mats = new Map(), keep = (id, f) => { if (!mats.has(id)) mats.set(id, f()); return mats.get(id); };

/* =========================================================================
   Watches
   ========================================================================= */
const WZ = .022, WY = .068;   // middle of the dial: in front of the stand, and above the table
/* a strap: a loop round the display cushion, wide at the watch and narrower behind */
function strap(mk, mat, { w = .02, back = .016, t = .0026, stitch = false } = {}) {
  const ry = .031, rz = .027, cz = WZ - .001 - rz, seg = 96, pos = [], idx = [], prof = 10;
  const pt = a => [Math.sin(a) * ry, Math.cos(a) * rz];
  for (let i = 0; i <= seg; i++) {
    const a = i / seg * PI * 2, [y, z] = pt(a), ny = Math.sin(a) / ry, nz = Math.cos(a) / rz, l = Math.hypot(ny, nz), k = (1 - Math.cos(a)) / 2, W = (w + (back - w) * k) / 2;
    for (let j = 0; j < prof; j++) { const b = j / prof * PI * 2, u = Math.sign(Math.cos(b)) * Math.abs(Math.cos(b)) ** .35 * W, o = Math.sin(b) * t / 2 * (Math.abs(Math.cos(b)) > .8 ? .8 : 1); pos.push(u, y + ny / l * o, cz + z + nz / l * o); }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < prof; j++) { const a = i * prof + j, b = i * prof + (j + 1) % prof, c = a + prof, d = b + prof; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  mk.mesh(g, mat, 0, WY, 0);
  if (stitch) { const list = []; for (let i = 0; i < 84; i++) { const a = i / 84 * PI * 2; if (Math.abs(a - PI) > 2.5) continue; const [y, z] = pt(a), W = (w + (back - w) * (1 - Math.cos(a)) / 2) / 2 - .0018; for (const s of [-1, 1]) list.push(at(new THREE.CapsuleGeometry(.00022, .0011, 3, 6), s * W, y * (1 + t / 2 / ry), cz + z * (1 + t / 2 / rz), Math.atan2(-Math.sin(a) * rz * rz, Math.cos(a) * ry * ry) + 0)); } mk.mesh(merge(list), P.thread, 0, WY, 0, m => m.castShadow = false); }
}
function bracelet(mk, mat, mat2, { w = .02, back = .016 } = {}) {
  const ry = .031, rz = .027, cz = WZ - .001 - rz, n = 38, A = [], B = [];
  for (let i = 0; i < n; i++) { const a = (i + .5) / n * PI * 2, k = (1 - Math.cos(a)) / 2, W = w + (back - w) * k, y = Math.sin(a) * ry, z = Math.cos(a) * rz, tilt = Math.atan2(-Math.sin(a) / ry, Math.cos(a) / rz);
    for (const s of [-1, 1]) A.push(at(new RoundedBoxGeometry(W * .3, .0045, .003, 2, .0006), s * W * .345, y, cz + z, tilt)); B.push(at(new RoundedBoxGeometry(W * .37, .0045, .0032, 2, .0008), 0, y, cz + z, tilt)); }
  mk.mesh(merge(A), mat, 0, WY, 0); mk.mesh(merge(B), mat2, 0, WY, 0);
}
function cushion(mk, mat = P.velvet) {
  mk.mesh(at(new THREE.CylinderGeometry(1, 1, .03, 48), 0, 0, 0, 0, 0, PI / 2), mat, 0, WY, WZ - .028, m => m.scale.set(1, .0285, .0245));
  mk.mesh(new RoundedBoxGeometry(.034, WY - .03, .034, 3, .003), mat, 0, (WY - .03) / 2, WZ - .028);
}
const face = (g, x, y, z = 0, rz = 0) => at(g, x, y, z, 0, 0, rz);
function roundCase(mk, mat, R = .0205, h = .0105) {
  const p = [[0, -h * .55], [R * .8, -h * .55], [R * .93, -h * .38], [R, -h * .1], [R, h * .22], [R * .965, h * .36], [R * .93, h * .4], [R * .88, h * .28], [0, h * .28]];
  mk.mesh(at(lathe(p, 96), 0, 0, 0, PI / 2), mat, 0, WY, WZ);
  const l = []; for (const sx of [-1, 1]) for (const sy of [-1, 1]) l.push(at(new RoundedBoxGeometry(.0034, .0125, .0044, 3, .0011), sx * .0113, sy * R * .97, -h * .22, sy * .5)); mk.mesh(merge(l), mat, 0, WY, WZ);
  return WZ + h * .28;
}
const crown = (mk, mat, x, y = 0, r = .003, l = .0036) => { const n = 20, g = []; for (let i = 0; i < n; i++) g.push(at(new THREE.BoxGeometry(l, r * .16, r * .22), x + l / 2, Math.cos(i / n * PI * 2) * r, Math.sin(i / n * PI * 2) * r, i / n * PI * 2)); g.push(at(new THREE.CylinderGeometry(r * .97, r * .97, l, 24), x + l / 2, 0, 0, 0, 0, PI / 2)); mk.mesh(merge(g), mat, 0, WY + y, WZ); };
/* hands at ten past ten, the way watches are photographed */
function hands(mk, mat, z, L, { w = .0011, sec = null, style = "baton" } = {}) {
  const one = (len, wid, tail = .12) => { const s = new THREE.Shape(); if (style === "leaf") { s.moveTo(-wid * .3, -len * tail); s.quadraticCurveTo(-wid * 1.1, len * .45, 0, len); s.quadraticCurveTo(wid * 1.1, len * .45, wid * .3, -len * tail); } else { s.moveTo(-wid / 2, -len * tail); s.lineTo(-wid / 2, len * .94); s.lineTo(0, len); s.lineTo(wid / 2, len * .94); s.lineTo(wid / 2, -len * tail); } return new THREE.ExtrudeGeometry(s, { depth: .00022, bevelEnabled: true, bevelSize: .0001, bevelThickness: .0001, bevelSegments: 1 }); };
  mk.mesh(merge([face(one(L * .6, w * 1.35), 0, 0, z, (360 - 305) * PI / 180), face(one(L * .92, w), 0, 0, z + .0005, -62 * PI / 180), at(new THREE.CylinderGeometry(w * 1.1, w * 1.1, .0012, 24), 0, 0, z + .0004, PI / 2)]), mat, 0, WY, 0);
  if (sec) mk.mesh(merge([face(one(L * .98, w * .28, .28), 0, 0, z + .001, 145 * PI / 180), at(new THREE.CylinderGeometry(w * .7, w * .7, .0008, 20), 0, 0, z + .0011, PI / 2)]), sec, 0, WY, 0);
}
function dial(mk, id, r, z, base, draw, o = {}) {
  const mat = keep("dial-" + id, () => { const m = gloss({ roughness: .34, metalness: .15, clearcoat: .6, clearcoatRoughness: .1, ...base, map: pic(1024, 1024, (g, W) => { g.translate(W / 2, W / 2); draw(g, W / 2); }) }); return m; });
  mk.mesh(o.geo || new THREE.CircleGeometry(r, 96), mat, 0, WY, z);
}
const crystal = (mk, M, geo, z) => mk.mesh(geo, M.crystal, 0, WY, z, m => m.castShadow = m.receiveShadow = false);
const around = (n, f) => { for (let i = 0; i < n; i++) f(i, i / n * PI * 2); };
const ticks = (g, R, n, len, w, skip) => { g.beginPath(); around(n, (i, a) => { if (skip && i % skip === 0) return; g.moveTo(Math.sin(a) * R, -Math.cos(a) * R); g.lineTo(Math.sin(a) * (R - len), -Math.cos(a) * (R - len)); }); g.lineWidth = w; g.stroke(); };
const word = (g, t, x, y, px, font = "600 {}px Inter, Arial, sans-serif", sp = 0) => { g.font = font.replace("{}", px); g.textAlign = "center"; g.textBaseline = "middle"; if ("letterSpacing" in g) g.letterSpacing = sp + "px"; g.fillText(t, x + sp / 2, y); if ("letterSpacing" in g) g.letterSpacing = "0px"; };
const sun = (g, R, a, b) => { const c = g.createConicGradient ? g.createConicGradient(0, 0, 0) : g.createRadialGradient(0, 0, 0, 0, 0, R); for (let i = 0; i <= 8; i++) c.addColorStop(i / 8, i % 2 ? a : b); g.fillStyle = c; g.fillRect(-R, -R, 2 * R, 2 * R); };
const wAim = () => V(0, WY, WZ);

const WATCHES = {
  classic: { label: "Steel, blue dial", build(mk, M) {
    cushion(mk); strap(mk, P.leatherDk, { stitch: true, w: .02 }); const z = roundCase(mk, P.silver, .0205, .0095); crown(mk, P.silver, .0205);
    dial(mk, "classic", .0182, z + .0002, { roughness: .28, metalness: .25 }, (g, R) => { sun(g, R, "#123a6b", "#1f5a9c"); g.strokeStyle = "#e8eef4"; ticks(g, R * .96, 60, R * .04, 3, 5); g.fillStyle = "#eef2f6"; word(g, "KR", 0, -R * .4, 70, undefined, 8); word(g, "AUTOMATIC", 0, R * .42, 28, undefined, 6);
      g.fillStyle = "#f3f1ea"; g.fillRect(R * .58, -R * .07, R * .17, R * .14); g.fillStyle = "#15181c"; word(g, "14", R * .665, 4, 52); });
    const l = []; around(12, (i, a) => { if (i === 3) return; l.push(face(new RoundedBoxGeometry(i % 3 ? .001 : .0016, i % 3 ? .0032 : .0042, .0006, 2, .0002), Math.sin(a) * .0145, Math.cos(a) * .0145, z + .0005, -a)); }); mk.mesh(merge(l), P.silver, 0, WY, 0);
    hands(mk, P.silver, z + .001, .0146, { w: .0013, sec: P.red }); crystal(mk, M, new THREE.CircleGeometry(.0187, 64), z + .0028); return wAim(); } },
  dress: { label: "Gold dress watch", build(mk, M) {
    cushion(mk); strap(mk, P.leather, { stitch: true, w: .0195 }); const z = roundCase(mk, P.gold, .02, .0085); crown(mk, P.gold, .02);
    dial(mk, "dress", .0178, z + .0002, { roughness: .45, metalness: 0 }, (g, R) => { g.fillStyle = "#efe6d2"; g.fillRect(-R, -R, 2 * R, 2 * R); g.strokeStyle = "#6b5632"; ticks(g, R * .93, 60, R * .035, 2.5, 5); g.fillStyle = "#3b2d17"; word(g, "KR", 0, -R * .38, 62, "600 {}px Georgia, serif", 8); word(g, "HYDERABAD", 0, -R * .28, 24, "400 {}px Georgia, serif", 6);
      g.lineWidth = 3; g.beginPath(); g.arc(0, R * .45, R * .2, 0, 7); g.stroke(); g.save(); g.translate(0, R * .45); ticks(g, R * .18, 12, R * .03, 3); g.restore(); });
    const l = []; around(12, (i, a) => { if (i === 6) return; const len = i % 3 ? .0028 : .0038; l.push(face(new RoundedBoxGeometry(i % 3 ? .0007 : .0012, len, .0005, 2, .0002), Math.sin(a) * .0143, Math.cos(a) * .0143, z + .0005, -a)); }); mk.mesh(merge(l), P.gold, 0, WY, 0);
    mk.mesh(merge([face(new THREE.BoxGeometry(.0003, .003, .0002), 0, -.0072, z + .0007, .5)]), P.gold, 0, WY, 0); hands(mk, P.gold, z + .001, .0142, { style: "leaf", w: .0012 });
    crystal(mk, M, new THREE.CircleGeometry(.0183, 64), z + .0026); return wAim(); } },
  chrono: { label: "Black chronograph", build(mk, M) {
    cushion(mk); strap(mk, P.leatherDk, { w: .021, t: .0032 }); const z = roundCase(mk, P.blackMetal, .0215, .0125);
    crown(mk, P.blackMetal, .0215, 0, .0033); for (const s of [-1, 1]) mk.mesh(merge([at(new THREE.CylinderGeometry(.0012, .0012, .004, 16), .0215, s * .0098, 0, 0, 0, PI / 2), at(new THREE.CylinderGeometry(.0022, .0022, .0016, 20), .0238, s * .0098, 0, 0, 0, PI / 2)]), P.brushed, 0, WY, WZ);
    const bez = keep("tachy", () => gloss({ roughness: .22, metalness: .3, clearcoat: .8, map: pic(1024, 1024, (g, W) => { const R = W / 2; g.translate(R, R); g.fillStyle = "#0d0d0f"; g.fillRect(-R, -R, W, W); g.fillStyle = "#e9e7e2"; [60, 65, 70, 80, 90, 100, 120, 140, 160, 200, 300, 500].forEach((n, i) => { g.save(); g.rotate((i + 1) / 12 * PI * 2); word(g, n, 0, -R * .925, 48); g.restore(); }); }) }));
    mk.mesh(new THREE.RingGeometry(.0176, .0208, 96), bez, 0, WY, z + .0012);
    dial(mk, "chrono", .0177, z + .0004, { roughness: .5 }, (g, R) => { g.fillStyle = "#101113"; g.fillRect(-R, -R, 2 * R, 2 * R); g.strokeStyle = "#f1efe9"; ticks(g, R * .985, 240, R * .025, 1.6, 4); ticks(g, R * .985, 60, R * .05, 4);
      for (const [x, y] of [[-.42, 0], [.42, 0], [0, .42]]) { g.save(); g.translate(x * R, y * R); g.fillStyle = "#e7e4dc"; g.beginPath(); g.arc(0, 0, R * .235, 0, 7); g.fill(); g.strokeStyle = "#17181a"; ticks(g, R * .22, 30, R * .03, 2.5, 5); ticks(g, R * .22, 6, R * .055, 4); g.fillStyle = "#17181a"; word(g, x < 0 ? "60" : x > 0 ? "30" : "12", 0, -R * .13, 34); g.restore(); }
      g.fillStyle = "#f1efe9"; word(g, "KR", 0, -R * .42, 66, undefined, 6); word(g, "CHRONOGRAPH", 0, -R * .31, 25, undefined, 5); });
    const l = []; around(12, (i, a) => { if (i % 3 === 0 && i) return; l.push(face(new RoundedBoxGeometry(i ? .0011 : .0024, .003, .0005, 2, .0002), Math.sin(a) * .0146, Math.cos(a) * .0146, z + .0007, -a)); }); mk.mesh(merge(l), P.lume, 0, WY, 0);
    for (const [x, y, r] of [[-.0074, 0, 2.2], [.0074, 0, .7], [0, -.0074, -.9]]) mk.mesh(face(new THREE.BoxGeometry(.0004, .0036, .0002).translate(0, .001, 0), x, y, z + .0008, r), P.blackMetal, 0, WY, 0);
    hands(mk, P.lume, z + .0011, .0146, { w: .0013, sec: P.red }); crystal(mk, M, new THREE.CircleGeometry(.0177, 64), z + .0034); return wAim(); } },
  diver: { label: "Dive watch, steel bracelet", build(mk, M) {
    cushion(mk); bracelet(mk, P.brushed, P.silver, { w: .0205 }); const z = roundCase(mk, P.brushed, .0205, .0125); crown(mk, P.brushed, .0207, 0, .0036, .0042);
    const l = []; around(60, (i, a) => l.push(face(new THREE.BoxGeometry(.0011, .0011, .0026), Math.sin(a) * .0207, Math.cos(a) * .0207, z + .0008, -a))); l.push(at(lathe([[.0174, 0], [.0204, 0], [.0206, .0022], [.0176, .003], [.0174, 0]], 96), 0, 0, z - .0004, PI / 2)); mk.mesh(merge(l), P.silver, 0, WY, 0);
    const bez = keep("dive", () => gloss({ roughness: .1, metalness: .1, clearcoat: 1, map: pic(1024, 1024, (g, W) => { const R = W / 2; g.translate(R, R); g.fillStyle = "#0c3a73"; g.fillRect(-R, -R, W, W); g.fillStyle = g.strokeStyle = "#eef2f4"; for (let i = 0; i < 60; i++) { const a = i / 60 * PI * 2; g.save(); g.rotate(a); if (i && i % 10 === 0) word(g, i, 0, -R * .925, 74); else if (i && i % 5 === 0) g.fillRect(-6, -R * .97, 12, R * .09); else if (i && i < 15) g.fillRect(-2.5, -R * .97, 5, R * .06); if (!i) { g.beginPath(); g.moveTo(-40, -R * .975); g.lineTo(40, -R * .975); g.lineTo(0, -R * .87); g.fill(); } g.restore(); } }) }));
    mk.mesh(new THREE.RingGeometry(.0163, .0199, 96), bez, 0, WY, z + .0027);
    dial(mk, "diver", .0165, z + .0006, { roughness: .3 }, (g, R) => { sun(g, R, "#0a2c57", "#14508f"); const v = g.createRadialGradient(0, 0, R * .3, 0, 0, R); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,10,.55)"); g.fillStyle = v; g.fillRect(-R, -R, 2 * R, 2 * R); g.strokeStyle = "#dfe8ee"; ticks(g, R * .97, 60, R * .04, 3, 5); g.fillStyle = "#eef2f4"; word(g, "KR", 0, -R * .36, 72, undefined, 6); word(g, "200 m / 660 ft", 0, R * .4, 34); });
    const m = []; around(12, (i, a) => { const x = Math.sin(a) * .0132, y = Math.cos(a) * .0132; if (i === 0) m.push(at(new THREE.CylinderGeometry(.0018, .0018, .0005, 3), x, y, z + .001, PI / 2, 0, 0)); else if (i % 3 === 0) m.push(face(new RoundedBoxGeometry(.0014, .0036, .0005, 2, .0002), x, y, z + .001, -a)); else m.push(at(new THREE.CylinderGeometry(.0011, .0011, .0005, 24), x, y, z + .001, PI / 2)); }); mk.mesh(merge(m), P.lume, 0, WY, 0);
    hands(mk, P.lume, z + .0014, .0134, { w: .0017, sec: P.silver }); crystal(mk, M, new THREE.CircleGeometry(.0166, 64), z + .0036); return wAim(); } },
  square: { label: "Rectangular, rose gold", build(mk, M) {
    cushion(mk); strap(mk, P.leatherDk, { w: .0185, back: .015, stitch: false });
    const W = .0235, H = .031, d = .0068; mk.mesh(merge([new RoundedBoxGeometry(W, H * .8, d, 4, .0022), at(new RoundedBoxGeometry(.0036, H * 1.16, d * .92, 4, .0017), -W / 2 + .0012, 0, 0), at(new RoundedBoxGeometry(.0036, H * 1.16, d * .92, 4, .0017), W / 2 - .0012, 0, 0)]), P.rose, 0, WY, WZ);
    const z = WZ + d / 2; crown(mk, P.rose, W / 2 + .0006, 0, .0021, .0026); mk.mesh(new THREE.SphereGeometry(.0014, 24, 16), P.bezelBlue, W / 2 + .0036, WY, WZ);
    const DW = .0172, DH = .0218;
    dial(mk, "square", 0, z + .0003, { roughness: .5, metalness: 0 }, (g, R) => { g.fillStyle = "#f4f0e6"; g.fillRect(-R, -R, 2 * R, 2 * R); g.save(); g.scale(1, DW / DH); const k = DH / DW, N = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
      g.strokeStyle = "#1c1a17"; g.lineWidth = 4; for (const s of [.5, .55]) g.strokeRect(-R * s, -R * s * k, 2 * R * s, 2 * R * s * k);
      g.fillStyle = "#1c1a17"; N.forEach((n, i) => { const a = i / 12 * PI * 2, x = Math.sin(a), y = -Math.cos(a) * k, t = Math.min(.76 / Math.abs(x || 1e-6), .8 * k / Math.abs(y || 1e-6)); g.save(); g.translate(x * t * R, y * t * R); word(g, n, 0, 0, i % 3 ? 82 : 104, "500 {}px Georgia, serif"); g.restore(); });
      word(g, "KR", 0, -R * .3, 52, "600 {}px Georgia, serif", 6); g.restore(); }, { geo: new THREE.PlaneGeometry(DW, DH) });
    hands(mk, P.bezelBlue, z + .0007, .0082, { style: "leaf", w: .0011 }); crystal(mk, M, new THREE.PlaneGeometry(DW + .0006, DH + .0006), z + .0021);
    mk.mesh(merge([[0, 1], [0, -1]].map(([, s]) => at(new RoundedBoxGeometry(DW + .0024, .0014, .0022, 2, .0005), 0, s * (DH / 2 + .0006), z + .0009)).concat([-1, 1].map(s => at(new RoundedBoxGeometry(.0014, DH + .0024, .0022, 2, .0005), s * (DW / 2 + .0006), 0, z + .0009)))), P.rose, 0, WY, 0); return wAim(); } },
  smart: { label: "Smartwatch", build(mk, M) {
    cushion(mk); strap(mk, P.rubberSand, { w: .0225, back: .021, t: .0034 }); mk.mesh(new RoundedBoxGeometry(.0365, .0425, .0105, 8, .0049), P.brushed, 0, WY, WZ);
    const rr = (w, h, r) => { const s = new THREE.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, PI / 2, PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, PI, PI * 1.5); return s; };
    mk.mesh(new THREE.ExtrudeGeometry(rr(.0315, .0375, .0075), { depth: .0006, bevelEnabled: true, bevelSize: .0012, bevelThickness: .0009, bevelSegments: 5, curveSegments: 16 }), P.blackGlass, 0, WY, WZ + .0046);
    const scr = keep("screen", () => gloss({ color: 0x000000, roughness: .05, clearcoat: 1, emissive: 0xffffff, emissiveIntensity: 9, emissiveMap: pic(768, 920, (g, W, H) => { g.fillStyle = "#000"; g.fillRect(0, 0, W, H); g.fillStyle = "#fff"; word(g, "10:09", W / 2, H * .3, 230, "600 {}px Inter, Arial, sans-serif", -6); g.fillStyle = "#ff5b5b"; word(g, "THU 14", W / 2, H * .13, 56, undefined, 4);
      [["#ff3b5c", .78], ["#b6ff3b", .6], ["#3be0ff", .9]].forEach(([c, k], i) => { const r = 150 - i * 40; g.lineWidth = 30; g.lineCap = "round"; g.strokeStyle = c + "44"; g.beginPath(); g.arc(W * .3, H * .69, r, 0, 7); g.stroke(); g.strokeStyle = c; g.beginPath(); g.arc(W * .3, H * .69, r, -PI / 2, -PI / 2 + k * PI * 2); g.stroke(); });
      g.fillStyle = "#fff"; word(g, "72", W * .76, H * .6, 110); g.fillStyle = "#ff3b5c"; word(g, "BPM", W * .76, H * .69, 40); g.fillStyle = "#fff"; word(g, "31°", W * .77, H * .81, 84); }) }));
    const sg = new THREE.ShapeGeometry(rr(.0292, .035, .0066), 16), p = sg.attributes.position, u = sg.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / .0292 + .5, p.getY(i) / .035 + .5);
    mk.mesh(sg, scr, 0, WY, WZ + .00625, m => m.castShadow = false); crown(mk, P.brushed, .0182, .0075, .0034, .0022); mk.mesh(new RoundedBoxGeometry(.0012, .0105, .0026, 3, .0005), P.brushed, .0183, WY - .006, WZ); return wAim(); } },
};

/* =========================================================================
   Perfume and body mist
   ========================================================================= */
function bottle(mk, id, o) {
  const B = BOTTLES[o.shape], c = .01; let g;
  if (B.size) g = new RoundedBoxGeometry(B.size[0] * c, B.size[1] * c, B.size[2] * c, 10, B.r * c).translate(0, B.size[1] / 2 * c, 0);
  else if (B.lathe) { const [R, h, r] = B.lathe; g = roundCyl(R * c, h * 2 * c, r * c, 128); }
  else if (B.planes) g = planesGeometry(B.planes, c);
  else { g = roundCyl(.0445, .035, .011, 160).translate(0, -.0175, 0); g.rotateX(PI / 2); g.translate(0, .042, 0); wobble(g, v => { if (v.y < 0) v.y = 0; }); }
  const m = mk.mesh(g, bottleMaterial(id, o), 0, .0004, 0); m.userData.glass = true; return m;
}
const tag = (mk, id, w, h, y, z, draw, o = {}) => mk.mesh(new THREE.PlaneGeometry(w, h), keep("tag-" + id, () => gloss({ roughness: .5, transparent: true, alphaTest: .05, map: pic(Math.round(w * 16000), Math.round(h * 16000), draw), ...o })), 0, y, z, m => { m.castShadow = !!o.solid; });
const paper = (name, sub, ink = "#1b1a18", bg = "#f5f1e8") => (g, W, H) => { if (bg) { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.strokeStyle = ink; g.lineWidth = W * .006; g.strokeRect(W * .05, W * .05, W * .9, H - W * .1); } g.fillStyle = ink; word(g, name, W / 2, H * .44, W * .15, "600 {}px Georgia, serif", W * .02); word(g, sub, W / 2, H * .68, W * .055, undefined, W * .012); };
const collar = (mk, y, r, h, mat) => mk.mesh(roundCyl(r, h, Math.min(.0012, h * .3)), mat, 0, y, 0);
const PERFUMES = {
  classic: { label: "Amber, gold cap", build(mk) { bottle(mk, "amber", { shape: "slab", liquid: "#e0903a", liquidCm: 3.2, cap: [1.9, 9.1, 13.4] }); collar(mk, .0902, .0095, .008, P.gold); mk.mesh(new RoundedBoxGeometry(.031, .034, .031, 4, .0025), P.gold, 0, .115, 0); return V(0, .06, 0); } },
  rose: { label: "Round clear glass", build(mk) { bottle(mk, "rose", { shape: "disc", liquid: "#f4a3ab", liquidCm: 4, cap: [1.75, 8.6, 13] }); collar(mk, .0862, .0085, .0085, P.silver); mk.mesh(new THREE.SphereGeometry(.0175, 64, 48), P.silver, 0, .111, 0); return V(0, .058, 0); } },
  cut: { label: "Cut glass, faceted", build(mk) { bottle(mk, "cut", { shape: "cut", liquid: "#c98a2b", liquidCm: 3.4, nGlass: 1.58, cap: [1.7, 8.2, 12.4] }); collar(mk, .082, .0105, .006, P.gold); const st = planesGeometry([[0, 1, 0, 3.6], [0, -1, 0, 0], ...[...Array(8)].map((_, i) => { const a = i / 8 * PI * 2; return [Math.cos(a) * .97, -.243, Math.sin(a) * .97, 1.05]; }), ...[...Array(8)].map((_, i) => { const a = (i + .5) / 8 * PI * 2; return [Math.cos(a) * .6, .8, Math.sin(a) * .6, 3.55]; })], .01); mk.mesh(st, P.gold, 0, .0878, 0); return V(0, .058, 0); } },
  cobalt: { label: "Tall blue glass", build(mk) { bottle(mk, "cobalt", { shape: "tall", glass: "#1c50c8", glassCm: 1.1, liquid: "#e6f0ff", liquidCm: 5, cap: [1.6, 12, 16.2] }); collar(mk, .1202, .0105, .005, P.silver); mk.mesh(roundCyl(.0155, .036, .0018), P.blackCap, 0, .1252, 0); return V(0, .075, 0); }, cam: { z: .8, y: .845 } },
  frosted: { label: "Frosted glass, wooden cap", build(mk) { bottle(mk, "frosted", { shape: "pebble", frost: .34, glass: "#eef4f1", glassCm: 1.4, liquid: "#cfe4d2", liquidCm: 4, cap: [1.9, 7.4, 11.2], label: [1.35, 2.1, 4.9] }); collar(mk, .0738, .0105, .005, P.silver); mk.mesh(roundCyl(.0185, .031, .003), P.wood, 0, .0788, 0); tag(mk, "frosted", .027, .028, .0354, .02445, paper("BLANC", "EAU DE PARFUM · 50 ML"), { solid: 1 }); return V(0, .052, 0); } },
  mist: { label: "Plastic body mist, spray pump", build(mk) { bottle(mk, "mist", { shape: "mist", nGlass: 1.49, frost: .05, liquid: "#a9e2dc", liquidCm: 6, cap: [1.3, 12.4, 17], label: [1.75, 3.2, 8.6] });
    collar(mk, .1235, .0122, .012, P.whiteCap); mk.mesh(new THREE.CylinderGeometry(.0042, .0042, .012, 24), P.whiteCap, 0, .1405, 0); mk.mesh(merge([roundCyl(.0098, .011, .002), at(new RoundedBoxGeometry(.012, .008, .0115, 3, .002), 0, .0055, .0085), at(new THREE.CylinderGeometry(.0016, .0016, .003, 16), 0, .0062, .0152, PI / 2)]), P.whiteCap, 0, .146, 0);
    const lab = new THREE.CylinderGeometry(.0237, .0237, .054, 64, 1, true, -.85, 1.7); mk.mesh(lab, keep("tag-mist", () => gloss({ roughness: .45, clearcoat: .3, side: THREE.DoubleSide, map: pic(900, 1200, (g, W, H) => { const c = g.createLinearGradient(0, 0, 0, H); c.addColorStop(0, "#fdfbf6"); c.addColorStop(1, "#d3efe9"); g.fillStyle = c; g.fillRect(0, 0, W, H); g.fillStyle = "#17635b"; word(g, "SEA", W / 2, H * .33, 210, "800 {}px Syne, Arial, sans-serif", 14); word(g, "SALT", W / 2, H * .5, 210, "800 {}px Syne, Arial, sans-serif", 14); word(g, "BODY MIST · 150 ML", W / 2, H * .68, 46, undefined, 6); }) })), 0, .059, 0); return V(0, .08, 0); }, cam: { z: .92, y: .85 } },
};

/* =========================================================================
   Food
   ========================================================================= */
const plate = (mk, mat, r = .13, y = 0) => mk.mesh(lathe([[0, 0], [.6, 0], [.75, .03], [.95, .12], [1, .155], [.985, .17], [.91, .115], [.7, .06], [0, .06]].map(([a, b]) => [a * r, b * r]), 96), mat, 0, y, 0);
const leafGeo = (l, w, curl = .3) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(w, l * .35, 0, l); s.quadraticCurveTo(-w, l * .35, 0, 0); const g = new THREE.ShapeGeometry(s, 10); g.rotateX(-PI / 2); return wobble(g, v => { v.y = Math.abs(v.x) * .55 + curl * v.z * v.z / l; }); };
function strawberry(mk, p, a, r) {   // lying on its side
  const g = new THREE.Group(); g.position.copy(p); g.rotation.set(1.35, 0, a); g.rotation.order = "YXZ"; g.rotation.y = a; g.rotation.z = 0; mk.group.add(g);
  const pr = [[0, -.0145], [.0022, -.0138], [.0052, -.0098], [.0084, -.0035], [.0103, .0032], [.0104, .0072], [.0082, .0106], [.004, .012], [0, .0118]], c = new THREE.SplineCurve(v2(pr)), sub = maker2(g);
  sub(new THREE.LatheGeometry(c.getPoints(28), 48), P.berry);
  const n = 110, m = new THREE.InstancedMesh(new THREE.SphereGeometry(.00055, 8, 6), P.seedDot, n), o = new THREE.Object3D(); for (let i = 0; i < n; i++) { const q = c.getPoint(.06 + .8 * (i + .5) / n), b = i * 2.39996; o.position.set(Math.cos(b) * q.x, q.y, Math.sin(b) * q.x); o.scale.set(1, 1.7, 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } g.add(m);
  const l = []; for (let i = 0; i < 7; i++) l.push(leafGeo(.0095, .0045, -.4).rotateY(i / 7 * PI * 2 + r() * .3).translate(0, .0122, 0)); sub(merge(l), P.leaf); sub(new THREE.CylinderGeometry(.0006, .0008, .006, 8).translate(0, .0145, 0), P.leaf);
}
const maker2 = g => (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
const FOODS = {
  classic: { label: "Burger" },
  biryani: { label: "Biryani in a copper handi", build(mk, M) {
    const r = rng(42);
    mk.mesh(lathe([[0, 0], [.05, 0], [.078, .012], [.092, .034], [.091, .054], [.084, .064], [.094, .07], [.0965, .073], [.094, .0745], [.082, .067], [.083, .052], [.082, .036], [.07, .018], [0, .012]], 96), P.copper);
    for (const s of [-1, 1]) mk.mesh(new THREE.TorusGeometry(.012, .0024, 12, 32), P.copper, s * .1, .056, 0, m => m.rotation.y = .4 * s);
    const top = (x, z) => .064 + .026 * Math.max(0, 1 - (x * x + z * z) / .0069) + .003 * Math.sin(x * 90) * Math.cos(z * 80); mk.mesh(wobble(new THREE.CircleGeometry(.0825, 64).rotateX(-PI / 2).toNonIndexed(), v => { v.y = top(v.x, v.z) - .003; }), P.whiteRice); mk.mesh(wobble(new THREE.SphereGeometry(.081, 48, 20, 0, PI * 2, 0, PI / 2), v => { v.y = top(v.x, v.z) - .0025; }), P.whiteRice);
    const cs = ["#f7f3ea", "#f7f3ea", "#f4eedd", "#f6c04a", "#ee8f22"].map(c => new THREE.Color(c)), g = new THREE.CapsuleGeometry(.00085, .0062, 3, 7);
    many(mk, g, P.rice, 2600, () => { const a = r() * PI * 2, d = .0805 * Math.sqrt(r()), x = Math.cos(a) * d, z = Math.sin(a) * d; return { p: V(x, top(x, z) + r() * .0025, z), r: [PI / 2 + (r() - .5) * .9, 0, r() * PI * 2], c: cs[Math.floor(r() ** 1.5 * 4.99)] }; }).castShadow = false;
    for (const [x, z, s, a] of [[-.03, .02, 1, .3], [.032, -.008, 1.1, 2], [.0, -.042, .95, 4], [.012, .045, .8, 5]]) mk.mesh(wobble(new THREE.SphereGeometry(.0175 * s, 32, 24), v => { const n = 1 + .1 * Math.sin(v.x * 330 + a) * Math.sin(v.y * 290 + a * 2) + .06 * Math.sin(v.z * 520); v.multiplyScalar(n); v.x *= 1.35; v.y *= .72; }), P.chicken, x, top(x, z) + .007, z, m => m.rotation.y = a);
    for (const [x, z, a] of [[-.046, -.022, .4], [.05, .032, 2.2]]) { const y = top(x, z) + .006; mk.mesh(new THREE.SphereGeometry(.0145, 40, 20, 0, PI * 2, PI / 2, PI / 2), P.eggWhite, x, y, z, m => { m.scale.set(1.28, .85, 1); m.rotation.y = a; }); mk.mesh(new THREE.CircleGeometry(.0145, 40).rotateX(-PI / 2), P.eggWhite, x, y, z, m => { m.scale.x = 1.28; m.rotation.y = a; }); mk.mesh(new THREE.SphereGeometry(.0078, 32, 16), P.yolk, x, y, z, m => m.scale.y = .22); }
    many(mk, new THREE.TorusGeometry(.0052, .0007, 6, 14, 3.6), P.onion, 70, () => { const a = r() * 7, d = .05 * Math.sqrt(r()), x = Math.cos(a) * d - .004, z = Math.sin(a) * d; return { p: V(x, top(x, z) + .005 + r() * .003, z), r: [PI / 2 + (r() - .5), r() - .5, r() * 6], s: .7 + r() * .7 }; });
    many(mk, leafGeo(.019, .009), P.leaf, 11, i => { const a = i * 2.4, d = i < 5 ? .012 : .055, x = Math.cos(a) * d + .004, z = Math.sin(a) * d; return { p: V(x, top(x, z) + (i < 5 ? .014 : .005), z), r: [.25 - r() * .5, a, .2], s: .8 + r() * .5 }; });
    return V(0, .06, 0); }, cam: { y: 1.24, z: .78 } },
  pizza: { label: "Pizza on a board", build(mk, M) {
    const r = rng(7); mk.mesh(at(roundCyl(.165, .014, .004, 96), 0, 0, 0), P.wood); mk.mesh(new RoundedBoxGeometry(.05, .014, .12, 3, .004), P.wood, .13, .007, .13, m => m.rotation.y = .78);
    const crust = wobble(new THREE.TorusGeometry(.132, .0125, 24, 160).rotateX(PI / 2), v => { const a = Math.atan2(v.z, v.x), n = 1 + .035 * Math.sin(a * 9) + .025 * Math.sin(a * 23 + 1); v.x *= 1 + (n - 1) * .35; v.z *= 1 + (n - 1) * .35; v.y *= n * (v.y > 0 ? 1.05 : .55); });
    mk.mesh(paint(crust, (c, v) => { const a = Math.atan2(v.z, v.x), t = Math.max(0, v.y / .013), b = Math.max(0, Math.sin(a * 17) * Math.sin(a * 5 + 2)) * t; c.setRGB(1 - .1 * t - .62 * b, 1 - .2 * t - .7 * b, 1 - .3 * t - .72 * b); }), P.crust, 0, .021, 0);
    const cheese = keep("cheese", () => gloss({ roughness: .36, clearcoat: .5, clearcoatRoughness: .25, map: pic(1024, 1024, (g, W) => { const q = rng(5); g.fillStyle = "#e9a63a"; g.fillRect(0, 0, W, W); for (let i = 0; i < 260; i++) { const x = q() * W, y = q() * W, s = 20 + q() * 70, d = g.createRadialGradient(x, y, 0, x, y, s); const c = q() < .3 ? "196,62,20" : q() < .75 ? "255,222,140" : "196,120,40"; d.addColorStop(0, `rgba(${c},.75)`); d.addColorStop(1, `rgba(${c},0)`); g.fillStyle = d; g.fillRect(x - s, y - s, 2 * s, 2 * s); } for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(110,50,12,${.12 + q() * .3})`; g.beginPath(); g.ellipse(q() * W, q() * W, 4 + q() * 15, 4 + q() * 10, q() * 3, 0, 7); g.fill(); } }) }));
    mk.mesh(wobble(new THREE.PlaneGeometry(.27, .27, 90, 90).rotateX(-PI / 2), v => { const d = Math.hypot(v.x, v.z); if (d > .131) { v.x *= .131 / d; v.z *= .131 / d; } v.y = .0025 * Math.sin(v.x * 95) * Math.cos(v.z * 85) + .0012 * Math.sin(v.x * 260 + v.z * 190); }), cheese, 0, .025, 0);
    const spots = [[0, .01], [.062, .03], [-.055, .048], [-.07, -.03], [.012, -.075], [.075, -.045], [.03, .088], [-.03, -.01], [-.024, .098], [-.088, .022]];
    for (const [x, z] of spots) mk.mesh(lathe([[0, 0], [.0125, .0002], [.0158, .0022], [.0165, .0034], [.0152, .0036], [.0118, .0018], [0, .0014]], 40), P.pepperoni, x, .0262, z, m => m.rotation.set((r() - .5) * .16, 0, (r() - .5) * .16));
    many(mk, new THREE.TorusGeometry(.0052, .0021, 14, 28), P.olive, 14, i => { const a = i * 2.4 + .7, d = .028 + .086 * Math.sqrt(i / 14); return { p: V(Math.cos(a) * d, .029, Math.sin(a) * d), r: [PI / 2 + (r() - .5) * .3, 0, 0] }; });
    many(mk, leafGeo(.03, .017, .5), P.leaf, 7, i => { const a = i * 2.1, d = [.012, .02, .045, .07, .08, .06, .095][i]; return { p: V(Math.cos(a) * d, .0305, Math.sin(a) * d), r: [.1, a * 1.7, .1], s: .8 + r() * .4 }; });
    return V(0, .025, 0); }, cam: { y: 1.5, z: .84 }, k: 1.15 },
  donuts: { label: "Doughnuts", build(mk, M) {
    const r = rng(11); plate(mk, M.ceramic, .135);
    const donut = (x, y, z, rot, ice, seed) => {
      const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.set(...rot); mk.group.add(grp); const add = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; grp.add(o); return o; };
      add(wobble(new THREE.TorusGeometry(.0275, .0165, 32, 96).rotateX(PI / 2), v => { v.y *= .88; }), P.dough);
      add(wobble(new THREE.TorusGeometry(.0275, .0174, 40, 160).rotateX(PI / 2), v => { const a = Math.atan2(v.z, v.x), e = .0004 + .0032 * Math.sin(a * 5 + seed) + .002 * Math.sin(a * 11 + seed * 2); const d = Math.hypot(v.x, v.z), out = d - .0275; v.y *= .92; if (v.y < e) { const k = .0151 / .0174; v.x = (v.x / d) * (.0275 + out * k); v.z = (v.z / d) * (.0275 + out * k); v.y = Math.max(-.004, v.y * .7); } }), ice);
      if (ice !== P.choc || seed > 5) { const q = rng(seed * 99 + 5), cs = (ice === P.choc ? ["#f3e6cf", "#e9d6b4"] : ["#ff4f6d", "#ffd23f", "#39a9ff", "#5bd36b", "#ffffff", "#ff8c2b"]).map(c => new THREE.Color(c)), M4 = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.00075, .0034, 3, 8), P.sprinkle, 90), o = new THREE.Object3D();
        for (let i = 0; i < 90; i++) { const a = q() * PI * 2, b = (q() - .5) * 2.1, R = .0275 + .0179 * Math.sin(b); o.position.set(Math.cos(a) * R, .0179 * .92 * Math.cos(b), Math.sin(a) * R); o.rotation.set(PI / 2, 0, 0); o.lookAt(o.position.x + Math.cos(a) * Math.sin(b), o.position.y + Math.cos(b), o.position.z + Math.sin(a) * Math.sin(b)); o.rotateZ(q() * PI); o.updateMatrix(); M4.setMatrixAt(i, o.matrix); M4.setColorAt(i, cs[Math.floor(q() * cs.length)]); } M4.castShadow = M4.receiveShadow = true; grp.add(M4); }
    };
    donut(-.047, .0235, .01, [0, .3, 0], P.pinkIce, 1); donut(.047, .0235, .016, [0, 1, 0], P.choc, 6); donut(.002, .0235, -.058, [0, 2, 0], P.choc, 3); donut(.004, .0505, -.004, [.16, 2.4, -.06], P.whiteIce, 2.2);
    return V(0, .035, 0); }, cam: { y: 1.16, z: .84 } },
  pancakes: { label: "Pancakes with syrup", build(mk, M) {
    const r = rng(23); plate(mk, M.ceramic, .13); let y = .0082;
    for (let i = 0; i < 6; i++) { const R = .058 - i * .0008 + r() * .002, h = .0105, g = wobble(roundCyl(R, h, .0046, 96), v => { const a = Math.atan2(v.z, v.x), k = 1 + .012 * Math.sin(a * 3 + i * 2) + .006 * Math.sin(a * 7 + i); v.x *= k; v.z *= k; v.y += .0008 * Math.sin(v.x * 60 + i) * Math.cos(v.z * 50); }); const cx = (r() - .5) * .005, cz = (r() - .5) * .005;
      mk.mesh(paint(g, (c, v) => { const d = Math.hypot(v.x, v.z) / R, side = v.y > .0025 && v.y < h - .0025 && d > .93, e = d > .82 ? .12 : 0, n = .05 * Math.sin(v.x * 210 + i) * Math.sin(v.z * 190); side ? c.setRGB(.92, .62, .34) : c.setRGB(.55 + e + n, .25 + e * .9 + n * .7, .07 + e * .5); }), P.pancake, cx, y, cz, m => m.rotation.y = i * 1.3); y += h * .97; }
    const pool = wobble(roundCyl(.044, .0032, .0015, 128), v => { const a = Math.atan2(v.z, v.x), k = 1 + .14 * Math.sin(a * 3 + 1) + .08 * Math.sin(a * 5); v.x *= k; v.z *= k; }); mk.mesh(pool, P.syrup, 0, y - .0006, 0, m => m.castShadow = false);
    for (const [a, l] of [[.5, .034], [1.25, .05], [2.1, .026], [2.9, .042], [4.1, .03], [5.2, .046]]) { const pts = [V(Math.cos(a) * .04, y + .0008, Math.sin(a) * .04), V(Math.cos(a) * .054, y + .0006, Math.sin(a) * .054), V(Math.cos(a) * .0605, y - .006, Math.sin(a) * .0605), V(Math.cos(a) * .0612, y - l * .6, Math.sin(a) * .0612), V(Math.cos(a) * .061, y - l, Math.sin(a) * .061)]; mk.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, .0031, 12), P.syrup, 0, 0, 0, m => m.castShadow = false); mk.mesh(new THREE.SphereGeometry(.0039, 20, 14), P.syrup, pts[4].x, pts[4].y, pts[4].z, m => { m.scale.y = 1.25; m.castShadow = false; }); }
    mk.mesh(new RoundedBoxGeometry(.021, .0085, .019, 4, .0022), P.butter, .002, y + .006, .003, m => m.rotation.set(.04, .5, -.05));
    many(mk, new THREE.SphereGeometry(.0066, 28, 20), P.blueberry, 11, i => { const p = [[-.024, .012], [-.03, -.002], [-.018, -.014], [.08, .035], [.092, .02], [.086, .05], [-.088, .04], [-.095, .025], [-.078, .055], [.022, -.022], [-.026, .004]][i]; const on = Math.hypot(...p) < .05; return { p: V(p[0], on ? y + (i === 10 ? .016 : .0075) : .0165, p[1]), s: .85 + r() * .3 }; });
    for (const [x, z, on, a] of [[.024, .014, 1, .5], [.074, .058, 0, 1.9], [-.06, .074, 0, 4.2]]) strawberry(mk, V(x, on ? y + .0095 : .0215, z), a, r);
    return V(0, .05, 0); }, cam: { y: 1.08, z: .88 } },
  sushi: { label: "Sushi on slate", build(mk, M) {
    const r = rng(77); mk.mesh(new RoundedBoxGeometry(.27, .009, .14, 3, .002), P.slate, 0, .0045, 0); const T = .009;
    const salmon = (id, a, b) => keep("fish-" + id, () => gloss({ roughness: .28, clearcoat: .7, clearcoatRoughness: .2, map: pic(512, 256, (g, W, H) => { g.fillStyle = a; g.fillRect(0, 0, W, H); g.strokeStyle = b; for (let i = -3; i < 12; i++) { g.lineWidth = 7 + 4 * Math.sin(i * 2); g.beginPath(); g.moveTo(i * 56, 0); g.quadraticCurveTo(i * 56 + 70, H / 2, i * 56 + 20, H); g.stroke(); } }) }));
    const grains = (n, f) => many(mk, new THREE.CapsuleGeometry(.0011, .0032, 3, 7), P.whiteRice, n, f);
    [[-.095, "#f0713a", "#ffc49c"], [-.053, "#b8202c", "#cf4a50"], [-.011, "#f0713a", "#ffc49c"]].forEach(([x, a, b], k) => { const z = -.022, w = .0125, l = .0255, h = .0125;
      mk.mesh(new THREE.SphereGeometry(1, 32, 20), P.whiteRice, x, T + h * .85, z, m => m.scale.set(w * .92, h * .95, l * .95));
      grains(230, () => { const u = r() * PI * 2, v = Math.acos(1 - r() * 1.5), s = Math.sin(v); return { p: V(x + w * s * Math.cos(u), T + h * .85 + h * Math.cos(v) * .98, z + l * s * Math.sin(u)), r: [r() * 6, r() * 6, r() * 6] }; });
      const g = new THREE.BoxGeometry(.029, .0052, .064, 14, 3, 30); mk.mesh(wobble(g, v => { const t = v.z / .032, u = v.x / .0145; v.x *= 1 - .16 * t * t * t * t; v.y *= 1 - .45 * u * u; v.y += .011 - .0085 * t * t - .0045 * u * u; }), salmon(k === 1 ? "tuna" : "salmon", a, b), x, T + h * 1.05, z); });
    [[.045, -.028], [.083, -.026], [.05, .014], [.088, .018]].forEach(([x, z], k) => { const h = .024, R = .0165; mk.mesh(new THREE.CylinderGeometry(R, R, h, 48, 1, true), P.nori, x, T + h / 2, z); mk.mesh(new THREE.CylinderGeometry(R * .97, R * .97, h * .96, 48), P.whiteRice, x, T + h / 2, z);
      grains(130, () => { const a = r() * 7, d = R * .93 * Math.sqrt(.2 + .8 * r()); return { p: V(x + Math.cos(a) * d, T + h * .98 + r() * .001, z + Math.sin(a) * d), r: [PI / 2, 0, r() * 6] }; });
      mk.mesh(new RoundedBoxGeometry(.0095, .003, .0095, 2, .001), k % 2 ? P.leaf : salmon("salmon", "#f0713a", "#ffc49c"), x, T + h + .0005, z, m => m.rotation.y = k); });
    mk.mesh(wobble(new THREE.SphereGeometry(.0085, 28, 20), v => { v.y = Math.max(-.003, v.y) * 1.05; v.multiplyScalar(1 + .06 * Math.sin(v.x * 700) * Math.sin(v.z * 600)); }), P.wasabi, -.1, T + .003, .038);
    many(mk, leafGeo(.026, .017, .7), P.ginger, 9, i => ({ p: V(-.066 + (i % 3) * .003, T + .001 + i * .001, .038 - (i % 2) * .004), r: [.35, i * .7, .2], s: .62 }));
    for (const s of [-1, 1]) mk.mesh(new THREE.CylinderGeometry(.0022, .0036, .225, 16), P.woodDark, .02, T + .0036, .052 + s * .0052, m => { m.rotation.set(0, s * .018, PI / 2); });
    return V(0, .02, 0); }, cam: { y: 1.16, z: .7, format: "3:2" } },
};

/* =========================================================================
   Jewellery
   ========================================================================= */
const white = () => gemMaterial("brilliant"), tiny = () => gemMaterial("small", { split: .03 });
const claws = (n, R, h, r) => merge([...Array(n)].map((_, i) => { const a = (i + .5) / n * PI * 2; return at(new THREE.CapsuleGeometry(r, h, 4, 10), Math.cos(a) * R, 0, Math.sin(a) * R, Math.sin(a) * .22, 0, -Math.cos(a) * .22); }));
function solitaire(mk, metal, y, R = .0095, gem = .0036) {
  mk.mesh(new THREE.TorusGeometry(R, .0011, 24, 128), metal, 0, y + R, 0, m => m.scale.z = 1.25);
  const g = y + 2 * R + .0042; mk.mesh(gemGeometry("brilliant"), white(), 0, g, 0, m => { m.scale.setScalar(gem); m.castShadow = false; }); mk.mesh(claws(6, gem * .82, .0042, .00032), metal, 0, g - .0013, 0); mk.mesh(new THREE.TorusGeometry(gem * .5, .0004, 10, 40).rotateX(PI / 2), metal, 0, g - .0025, 0); return g;
}
/* a chain along a curve: links turned a quarter each */
function chain(mk, mat, curve, link = .0011, wire = .00026) {
  const n = Math.round(curve.getLength() / (link * 1.55)), up = V(0, 0, 0), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), X = V(1, 0, 0);
  many(mk, new THREE.TorusGeometry(link, wire, 7, 16), mat, n, i => { const t = (i + .5) / n, d = curve.getTangentAt(t).normalize(); q.setFromUnitVectors(X, d); q2.setFromAxisAngle(X, i % 2 ? PI / 4 : -PI / 4); return { p: curve.getPointAt(t), q: q.clone().multiply(q2), s: [1.25, .85, 1] }; }); return up;
}
/* a small velvet neck to show necklaces on: half-width and depth at each height */
const bustR = y => { const k = [[0, .062, .03], [.02, .064, .032], [.045, .06, .03], [.065, .044, .025], [.08, .029, .021], [.1, .025, .02], [.125, .0255, .02]]; let i = 0; while (i < k.length - 2 && y > k[i + 1][0]) i++;
  const n = k.length, d = (a, c, j) => (k[c][j] - k[a][j]) / (k[c][0] - k[a][0]), tan = (q, j) => { if (!q || q === n - 1) return 0; const l = d(q - 1, q, j), h = d(q, q + 1, j); return l * h <= 0 ? 0 : 2 * l * h / (l + h); };   // a smooth curve that never overshoots
  const H = k[i + 1][0] - k[i][0], t = Math.min(1, Math.max(0, (y - k[i][0]) / H)), t2 = t * t, t3 = t2 * t;
  return [1, 2].map(j => (2 * t3 - 3 * t2 + 1) * k[i][j] + (t3 - 2 * t2 + t) * H * tan(i, j) + (3 * t2 - 2 * t3) * k[i + 1][j] + (t3 - t2) * H * tan(i + 1, j)); };
function bust(mk, mat) { const rows = 60, cols = 72, pos = [], idx = []; for (let j = 0; j <= rows; j++) { const y = .125 * j / rows, [a, b] = bustR(y); for (let i = 0; i <= cols; i++) { const t = i / cols * PI * 2; pos.push(Math.cos(t) * a, y, Math.sin(t) * b); } } for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = j * (cols + 1) + i, b = a + 1, c = a + cols + 1, d = c + 1; idx.push(a, c, b, b, c, d); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); mk.mesh(g, mat); mk.mesh(new THREE.CircleGeometry(1, 48).rotateX(-PI / 2), mat, 0, .125, 0, m => m.scale.set(.0255, 1, .02)); }
const onBust = (x, y, lift) => { const [a, b] = bustR(y), t = Math.min(.999, Math.abs(x) / a); return V(x, y, b * Math.sqrt(1 - t * t) + lift); };
const neckline = (low, hi, wide, lift, n = 40) => new THREE.CatmullRomCurve3([...Array(n + 1)].map((_, i) => { const a = (i / n - .5) * PI, y = hi - (hi - low) * Math.cos(a) ** .8, x = Math.sign(a) * Math.min(wide * Math.abs(Math.sin(a)), bustR(y)[0] * .985); return onBust(x, y, lift); }));
const JEWELS = {
  classic: { label: "Diamond ring, gold", build(mk) { mk.mesh(new RoundedBoxGeometry(.05, .02, .04, 4, .004), P.stoneBlock, 0, .01, 0); const g = solitaire(mk, P.gold, .0195); return V(0, g - .008, 0); }, cam: { y: .795, z: .19 } },
  emerald: { label: "Emerald halo ring, silver", build(mk) { mk.mesh(new RoundedBoxGeometry(.05, .02, .04, 4, .004), P.stoneBlock, 0, .01, 0); const y = .0195, R = .0095; mk.mesh(new THREE.TorusGeometry(R, .001, 24, 128), P.silver, 0, y + R, 0, m => m.scale.z = 1.4);
    const g = y + 2 * R + .0046, s = .0047, grp = new THREE.Group(); grp.position.set(0, g, 0); grp.rotation.x = .75; mk.group.add(grp); const add = (geo, m, sh = 1) => { const o = new THREE.Mesh(geo, m); o.castShadow = !!sh; o.receiveShadow = true; grp.add(o); return o; };
    add(gemGeometry("emerald"), gemMaterial("emerald", { ior: 1.58, split: 0, tint: "#3fd094" }), 0).scale.setScalar(s); const n = 22, im = new THREE.InstancedMesh(gemGeometry("small"), tiny(), n), o = new THREE.Object3D(), pr = [];
    for (let i = 0; i < n; i++) { const a = i / n * PI * 2, c = Math.cos(a), d = Math.sin(a), k = (Math.abs(c) ** 4 + Math.abs(d) ** 4) ** -.25; o.position.set(c * k * s * 1.07, .0004, d * k * s * 1.36); o.scale.setScalar(.00072); o.updateMatrix(); im.setMatrixAt(i, o.matrix); pr.push(at(new THREE.SphereGeometry(.00024, 8, 6), Math.cos(a + PI / n) * k * s * 1.2, .0004, Math.sin(a + PI / n) * k * s * 1.5), at(new THREE.CylinderGeometry(.00092, .0007, .001, 14), o.position.x, -.0006, o.position.z)); } grp.add(im); add(merge(pr), P.silver);
    const cl = []; for (const x of [-1, 1]) for (const z of [-1, 1]) cl.push(at(new THREE.CapsuleGeometry(.0004, .0036, 4, 10), x * s * .7, -.0008, z * s * .95, -z * .2, 0, x * .2)); add(merge(cl), P.silver); mk.mesh(new THREE.CylinderGeometry(.0018, .0009, .004, 20), P.silver, 0, g - .004, 0); return V(0, g - .007, 0); }, cam: { y: .81, z: .19 } },
  pendant: { label: "Diamond pendant necklace", build(mk) { bust(mk, P.velvet); const c = neckline(.036, .1, .031, .0009); chain(mk, P.silver, c); const p = onBust(0, .036, .0022); mk.mesh(new THREE.TorusGeometry(.0017, .00042, 10, 28), P.silver, p.x, p.y - .001, p.z - .0006, m => m.rotation.y = PI / 2);
    const grp = new THREE.Group(); grp.position.set(0, p.y - .0088, p.z + .0012); grp.rotation.x = PI / 2 - .06; mk.group.add(grp); const add = (geo, m, k) => { const o = new THREE.Mesh(geo, m); if (k) o.scale.setScalar(k); o.castShadow = !k; grp.add(o); return o; }; add(gemGeometry("brilliant"), white(), .0046); add(merge([claws(6, .0039, .0032, .0004), new THREE.TorusGeometry(.0034, .0005, 10, 48).rotateX(PI / 2).translate(0, -.0018, 0)]), P.silver);
    const n = 18, im = new THREE.InstancedMesh(gemGeometry("small"), tiny(), n), o = new THREE.Object3D(), pr = []; for (let i = 0; i < n; i++) { const a = i / n * PI * 2; o.position.set(Math.cos(a) * .0059, .0002, Math.sin(a) * .0059); o.scale.setScalar(.00092); o.updateMatrix(); im.setMatrixAt(i, o.matrix); pr.push(at(new THREE.CylinderGeometry(.0011, .0008, .0012, 14), o.position.x, -.0009, o.position.z)); } grp.add(im); add(merge(pr), P.silver); return V(0, .045, .03); }, cam: { y: .81, z: .46 }, k: 1.6 },
  jhumka: { label: "Gold jhumka earrings", build(mk) {
    mk.mesh(roundCyl(.03, .008, .002), P.velvet, 0, 0, 0); mk.mesh(new THREE.CylinderGeometry(.0022, .0022, .1, 20), P.antique, 0, .055, 0); mk.mesh(new THREE.CapsuleGeometry(.0022, .07, 6, 16).rotateZ(PI / 2), P.antique, 0, .104, 0);
    for (const s of [-1, 1]) { const x = s * .026, y = .104, z = .0042; mk.mesh(new THREE.TorusGeometry(.0034, .0004, 8, 28), P.antique, x, y - .001, 0, m => m.rotation.y = PI / 2);
      const st = []; around(14, (i, a) => st.push(at(new THREE.SphereGeometry(.00125, 12, 10), x + Math.cos(a) * .0068, y - .0105 + Math.sin(a) * .0068, z))); st.push(at(roundCyl(.0066, .0018, .0006), x, y - .0105, z - .0012, PI / 2)); mk.mesh(merge(st), P.antique); mk.mesh(new THREE.SphereGeometry(.0036, 28, 18), P.ruby, x, y - .0105, z + .0008, m => m.scale.z = .55); many(mk, new THREE.SphereGeometry(.0011, 14, 10), P.pearl, 9, i => { const a = i / 9 * PI * 2; return { p: V(x + Math.cos(a) * .0051, y - .0105 + Math.sin(a) * .0051, z + .001) }; });
      const ty = y - .0215; mk.mesh(new THREE.TorusGeometry(.0014, .0004, 8, 20), P.antique, x, ty + .0032, z);
      mk.mesh(wobble(lathe([[.0008, .001], [.0018, .0004], [.0024, -.0012], [.0042, -.0024], [.0078, -.0052], [.0104, -.009], [.0116, -.0132], [.0121, -.0146], [.0114, -.0148], [.0106, -.0128], [.0092, -.009], [.0066, -.0058], [.0008, -.003]], 112), v => { const a = Math.atan2(v.z, v.x), k = 1 + .02 * Math.cos(a * 16) * Math.min(1, -v.y / .006); v.x *= k; v.z *= k; }), P.antique, x, ty, z);
      const bd = []; around(28, (i, a) => bd.push(at(new THREE.SphereGeometry(.00085, 10, 8), x + Math.cos(a) * .0121, ty - .0128, z + Math.sin(a) * .0121))); around(18, (i, a) => bd.push(at(new THREE.SphereGeometry(.0007, 10, 8), x + Math.cos(a) * .0086, ty - .0058, z + Math.sin(a) * .0086))); mk.mesh(merge(bd), P.antique); many(mk, new THREE.SphereGeometry(.0012, 14, 10), P.ruby, 12, i => { const a = i / 12 * PI * 2; return { p: V(x + Math.cos(a) * .0109, ty - .0095, z + Math.sin(a) * .0109), s: [.9, 1.1, .9] }; });
      many(mk, new THREE.SphereGeometry(.00165, 20, 14), P.pearl, 20, i => { const a = i / 20 * PI * 2; return { p: V(x + Math.cos(a) * .0115, ty - .0172, z + Math.sin(a) * .0115) }; }); mk.mesh(new THREE.SphereGeometry(.0026, 24, 18), P.pearl, x, ty - .0195, z); mk.mesh(new THREE.CylinderGeometry(.0003, .0003, .014, 8), P.antique, x, ty - .011, z); }
    return V(0, .08, .004); }, cam: { y: .832, z: .4, format: "1:1" }, k: 1.4 },
  pearls: { label: "Pearl necklace", build(mk) { bust(mk, P.stoneBlock); const c = neckline(.054, .1, .029, .0034, 60), n = Math.floor(c.getLength() / .0066); many(mk, new THREE.SphereGeometry(1, 32, 24), P.pearl, n, i => { const t = (i + .5) / n, s = .0028 + .0011 * Math.sin(t * PI) ** 2; return { p: c.getPointAt(t), s }; });
    const d = neckline(.034, .098, .038, .0036, 60), m = Math.floor(d.getLength() / .0068); many(mk, new THREE.SphereGeometry(1, 32, 24), P.pearl, m, i => { const t = (i + .5) / m, s = .003 + .0013 * Math.sin(t * PI) ** 2; return { p: d.getPointAt(t), s }; }); return V(0, .055, .02); }, cam: { y: .815, z: .54 }, k: 1.7 },
  bangles: { label: "Gold bangles", build(mk) { const R = .031; let y = .0042; const plain = (y, m, w = .0022) => mk.mesh(new THREE.TorusGeometry(R, w, 24, 160).rotateX(PI / 2), m, 0, y, 0);
    const beaded = (y, m) => { mk.mesh(new THREE.TorusGeometry(R, .0017, 20, 160).rotateX(PI / 2), m, 0, y, 0); many(mk, new THREE.SphereGeometry(.0013, 14, 10), m, 74, i => { const a = i / 74 * PI * 2; return { p: V(Math.cos(a) * (R + .0016), y, Math.sin(a) * (R + .0016)) }; }); };
    const kada = y => { mk.mesh(lathe([[R - .0022, -.0042], [R + .0012, -.0046], [R + .0024, -.0036], [R + .0024, .0036], [R + .0012, .0046], [R - .0022, .0042], [R - .0022, -.0042]], 160), P.antique, 0, y, 0); many(mk, gemGeometry("small"), gemMaterial("small", { ior: 1.76, split: 0, tint: "#d3122f" }), 26, i => { const a = i / 26 * PI * 2; return { p: V(Math.cos(a) * (R + .0022), y, Math.sin(a) * (R + .0022)), q: new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(Math.cos(a), 0, Math.sin(a))), s: .0021 }; }); const b = []; around(90, (i, a) => { for (const s of [-1, 1]) b.push(at(new THREE.SphereGeometry(.00075, 8, 6), Math.cos(a) * (R + .0024), y + s * .0035, Math.sin(a) * (R + .0024))); }); mk.mesh(merge(b), P.gold); };
    plain(.0022, P.gold); beaded(.0064, P.antique); kada(.0132); beaded(.02, P.antique); plain(.0242, P.gold);
    const g = new THREE.Group(); const o = new THREE.Mesh(new THREE.TorusGeometry(R, .0024, 24, 160), P.gold); o.castShadow = o.receiveShadow = true; g.add(o); g.position.set(.045, R * .93 + .002, .012); g.rotation.set(.12, -.55, .0); g.rotation.z = 0; mk.group.add(g); g.rotation.x = -.32; g.position.z = .02; return V(.006, .018, .01); }, cam: { y: .86, z: .5, x: 0, tilt: 0, format: "3:2" }, k: 1.5 },
};
export const DESIGNS = { watch: WATCHES, perfume: PERFUMES, food: FOODS, jewellery: JEWELS };
