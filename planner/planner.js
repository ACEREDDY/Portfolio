/* Keshav Reddy Studios — Studio Planner
   A 3D lighting studio: pick what you're shooting, place Godox or Elinchrom strobes and a camera, move them,
   and see how every light falls on the subject. Flash output is modelled in real units (from guide numbers),
   so the camera's aperture and ISO give a real exposure. */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { TransformControls } from "three/addons/controls/TransformControls.js";
import { RectAreaLightUniformsLib } from "three/addons/lights/RectAreaLightUniformsLib.js";
import { Picture, markSubject } from "./optics.js";
import { GOBOS, goboTexture, goboThumb } from "./gobos.js";
import { FACES, GAZES } from "./faces.js";
import { GELS } from "./gels.js";
import { HELP, SHAPERS, WORDS, LESSON } from "./learn.js";
import { startTour, endTour } from "./tour.js";
import { DESIGNS, shiny } from "./products.js";
import { tableMaterial, setGrain, setFrame, drawMirror, drawSurroundings, setCaustics, stepCaustics } from "./glass.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

RectAreaLightUniformsLib.init();

/* =========================================================================
   Helpers
   ========================================================================= */
const $ = s => document.querySelector(s);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
const deg = r => r * 180 / Math.PI, rad = d => d * Math.PI / 180;
const uid = () => Math.random().toString(36).slice(2, 9);
const isMobile = () => matchMedia("(max-width: 900px)").matches;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

const THIRDS = [1, 1.1, 1.2, 1.4, 1.6, 1.8, 2, 2.2, 2.5, 2.8, 3.2, 3.5, 4, 4.5, 5, 5.6, 6.3, 7.1, 8, 9, 10, 11, 13, 14, 16, 18, 20, 22, 25, 29, 32];
const APERTURES = THIRDS.filter(n => n >= 1.4 && n <= 22);
const nearestStop = n => THIRDS.reduce((a, b) => Math.abs(Math.log2(b / n)) < Math.abs(Math.log2(a / n)) ? b : a);
const SHUTTERS = [[1 / 15, "1/15"], [1 / 30, "1/30"], [1 / 60, "1/60"], [1 / 125, "1/125"], [1 / 200, "1/200"], [1 / 250, "1/250"]];
const ISOS = [100, 200, 400, 800, 1600, 3200, 6400];
const shutterName = t => (SHUTTERS.find(s => Math.abs(s[0] - t) < 1e-6) || [0, "1/" + Math.round(1 / t)])[1];
const FORMATS = { "9:16": [9, 16], "4:5": [4, 5], "2:3": [2, 3], "3:2": [3, 2], "1:1": [1, 1], "16:9": [16, 9] };

/* =========================================================================
   Lights: real strobe heads + modifiers
   Output comes from the guide number: Godox SK400II-V is GN 65 (m, ISO 100) at 400 Ws with its standard
   reflector, i.e. about 26 candela-seconds per watt-second. Elinchrom heads are close to the same per Ws.
   ========================================================================= */
const K_STD = 26.4;
const HEADS = {
  sk400:  { brand: "godox",     name: "Godox SK400II-V",       short: "SK400II-V",   ws: 400, min: -4, note: "400 Ws · 1/16 to 1/1 · Bowens mount" },
  elc500: { brand: "elinchrom", name: "Elinchrom ELC 500",     short: "ELC 500",     ws: 500, min: -5, note: "500 Ws · 1/32 to 1/1 · Elinchrom mount" },
  elc125: { brand: "elinchrom", name: "Elinchrom ELC 125",     short: "ELC 125",     ws: 125, min: -4, note: "125 Ws · 1/16 to 1/1 · Elinchrom mount" },
  drx4:   { brand: "elinchrom", name: "Elinchrom D-Lite RX 4", short: "D-Lite RX 4", ws: 400, min: -5, note: "400 Ws · 1/32 to 1/1 · Elinchrom mount" },
};
const BRANDS = { godox: { label: "Godox", main: "sk400" }, elinchrom: { label: "Elinchrom", main: "elc500" } };
// eff = output on axis relative to the bare standard reflector; half = beam half-angle
const MODS = {
  softbox:  { label: "Softbox 60×90",      short: "Softbox",  geom: "softbox",  w: .6,   h: .9,   depth: .4,  eff: .14, half: 65, pen: 1,   soft: true,  grid: true },
  octa:     { label: "Octabox 120",        short: "Octa",     geom: "octa",     w: 1.2,  h: 1.2,  depth: .5,  eff: .12, half: 70, pen: 1,   soft: true,  grid: true, round: true },
  strip:    { label: "Strip box 30×120",   short: "Strip",    geom: "strip",    w: .3,   h: 1.2,  depth: .3,  eff: .09, half: 65, pen: 1,   soft: true,  grid: true },
  dish:     { label: "Beauty dish 55",     short: "Dish",     geom: "dish",     w: .55,  h: .55,  depth: .18, eff: .3,  half: 55, pen: .6,  soft: true,  grid: true, round: true },
  umbrella: { label: "Umbrella 105",       short: "Umbrella", geom: "umbrella", w: 1.05, h: 1.05, depth: .45, eff: .12, half: 78, pen: 1,   soft: true,  grid: false, round: true },
  standard: { label: "Standard reflector", short: "Standard", geom: "bare",     w: .18,  h: .18,  depth: .12, eff: 1,   half: 32, pen: .7,  soft: false, grid: true, round: true },
  snoot:    { label: "Snoot",              short: "Snoot",    geom: "snoot",    w: .06,  h: .06,  depth: .25, eff: .6,  half: 9,  pen: .45, soft: false, grid: false, round: true },
  projector: { label: "Projector (shadow patterns)", short: "Projector", geom: "projector", w: .07, h: .07, depth: .34, eff: .9, half: 20, pen: .1, soft: false, grid: false, round: true },
};
const REFLECTOR = { label: "Reflector", short: "Reflector", geom: "reflector", depth: .02, half: 70, pen: 1, soft: true, grid: false, round: true, passive: true };
// gain: shiny surfaces throw light forward in a tight lobe instead of scattering it everywhere (silver ≈ 1.5–2 stops hotter than white)
const SURFACES = { white: { label: "White", rho: .8, gain: 1.5, tint: [1, 1, 1] }, silver: { label: "Silver", rho: .92, gain: 5, tint: [1, 1, 1] },
                   gold: { label: "Gold", rho: .85, gain: 4.5, tint: [1, .78, .45] }, black: { label: "Black", rho: .03, gain: 1, tint: [1, 1, 1] } };

/* Grip: things with no power of their own that bounce, block or soften the strobes' light */
const FLAG_SIZES  = { s: [.45, .6, "45 × 60 cm"], m: [.6, .9, "60 × 90 cm"], l: [1.2, 1.2, "1.2 × 1.2 m"] };
const SCRIM_SIZES = { s: [.6, .6, "60 × 60 cm"], m: [1.2, 1.2, "1.2 × 1.2 m"], l: [1.8, 1.8, "1.8 × 1.8 m"] };
const SILKS = { quarter: { label: "¼ stop", tau: .84 }, half: { label: "½ stop", tau: .7 }, full: { label: "1 stop", tau: .5 }, double: { label: "2 stop", tau: .25 } };
// the gel's colour, scaled so its brightness is 1 (the light lost is counted separately, in t)
const gelTint = g => { const G = GELS[g]; if (!G || !G.rgb) return [1, 1, 1]; const [r, gg, b] = G.rgb, L = .2126 * r + .7152 * gg + .0722 * b; return [r / L, gg / L, b / L]; };
const GRIP = { reflector: "Reflector", flag: "Flag", scrim: "Scrim", vflat: "V-flat" };
const isRefl = d => d.head in GRIP;   // reflector, flag, scrim or V-flat
const blocksOnly = d => d.head === "flag" || (d.head === "vflat" && d.surface === "black");
function spec(d) {
  if (d.head === "reflector") return { ...REFLECTOR, w: d.size || 1, h: d.size || 1 };
  if (d.head === "flag")  { const [w, h] = FLAG_SIZES[d.dim] || FLAG_SIZES.m;  return { ...REFLECTOR, label: "Flag", short: "Flag", geom: "flag", w, h, round: false }; }
  if (d.head === "scrim") { const [w, h] = SCRIM_SIZES[d.dim] || SCRIM_SIZES.m; return { ...REFLECTOR, label: "Scrim", short: "Scrim", geom: "scrim", w, h, round: false }; }
  if (d.head === "vflat") return { ...REFLECTOR, label: "V-flat", short: "V-flat", geom: "vflat", w: 1.7, h: 2.4, half: 85, round: false };
  const S = { ...(MODS[d.mod] || MODS.softbox) };
  if (d.mod === "projector") S.half = d.zoom || 20;
  return S;
}
const cdsOf = d => K_STD * HEADS[d.head].ws * Math.pow(2, d.stops) * (MODS[d.mod] || MODS.softbox).eff;
function powerLabel(d) {
  if (isRefl(d)) return d.head === "scrim" ? "diffuses" : blocksOnly(d) ? "blocks" : "bounce";
  const s = Math.round(d.stops * 10) / 10, n = Math.floor(s + 1e-9), r = Math.round((s - n) * 10) / 10;
  const frac = n === 0 ? "1/1" : "1/" + Math.pow(2, -n);
  return r > 0 ? `${frac} +${r.toFixed(1)}` : frac;
}
const wsOf = d => Math.round(HEADS[d.head].ws * Math.pow(2, d.stops));
const gelNote = d => GELS[d.gel] && GELS[d.gel].rgb ? ` · ${GELS[d.gel].label.split(" · ")[0]} gel` : "";
const lightTitle = d => d.head === "reflector" ? `${SURFACES[d.surface || "white"].label} reflector`
  : d.head === "flag" ? `Black flag · ${(FLAG_SIZES[d.dim] || FLAG_SIZES.m)[2]}`
  : d.head === "scrim" ? `Scrim · ${(SILKS[d.silk] || SILKS.full).label} silk · ${(SCRIM_SIZES[d.dim] || SCRIM_SIZES.m)[2]}`
  : d.head === "vflat" ? `V-flat · ${d.surface === "black" ? "black side" : "white side"}` : `${HEADS[d.head].short} · ${spec(d).short}${d.gobo && GOBOS[d.gobo] ? " · " + GOBOS[d.gobo].label : ""}${d.grid && spec(d).grid ? " + grid" : ""}${gelNote(d)}`;

const ICONS = {
  strobe: '<rect x="3" y="8" width="11" height="8" rx="1.5"/><path d="M14 9l6-3v12l-6-3"/><path d="M7 4v2M10 4v2"/>',
  reflector: '<circle cx="12" cy="12" r="9"/><path d="M7 9c2-2 6-3 9-1"/>',
  flag: '<rect x="6" y="4" width="12" height="10" fill="currentColor"/><path d="M12 14v7M8 21h8"/>',
  scrim: '<rect x="5" y="4" width="14" height="11"/><path d="M5 8h14M5 11.5h14M9 4v11M15 4v11M12 15v6" opacity=".55"/>',
  vflat: '<path d="M4 4l8 4 8-4v14l-8 3-8-3z"/><path d="M12 8v13"/>',
  custom: '<path d="M12 3 4 7.5v9L12 21l8-4.5v-9z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/>',
  model: '<circle cx="12" cy="6.5" r="3.2"/><path d="M6 21c0-4.5 2.7-8 6-8s6 3.5 6 8"/><path d="M9 4.6c1.2-1.6 4.8-1.6 6 0"/>',
  male: '<circle cx="12" cy="6.5" r="3.2"/><path d="M5 21c0-4.8 3-8 7-8s7 3.2 7 8"/>',
  watch: '<circle cx="12" cy="12" r="5"/><path d="M9 7.5 9.8 3h4.4l.8 4.5M9 16.5l.8 4.5h4.4l.8-4.5M12 9.5V12l1.6 1"/>',
  perfume: '<rect x="6" y="9" width="12" height="12" rx="2"/><path d="M10 9V6h4v3M9 3h6v3H9z"/>',
  jewellery: '<circle cx="12" cy="15" r="6"/><path d="m9 6 3-3 3 3-3 3z"/>',
  food: '<path d="M4 13h16a8 8 0 0 1-16 0zM7 10c0-3 2.2-5 5-5s5 2 5 5z"/>',
};
const icon = t => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${ICONS[t]}</svg>`;

/* =========================================================================
   Renderer, scene, cameras
   ========================================================================= */
const view = $("#view");
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.CustomToneMapping;   // see optics.js
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;   // the soft edges come from optics.js
renderer.shadowMap.autoUpdate = false;
renderer.autoClear = false;
view.prepend(renderer.domElement);

const scene = new THREE.Scene();
const BG = new THREE.Color(0x0b0b0c);
scene.background = new THREE.Color(0);
const overlay = new THREE.Scene();   // handles, rings and grid: drawn on top, crisp, without redrawing the set

const LAYER_DIAGRAM = 1, LAYER_HELPER = 3;
const studioCam = new THREE.PerspectiveCamera(42, 1, .02, 80);
studioCam.position.set(1.2, 4.0, 6.2);
studioCam.layers.enable(LAYER_HELPER);
const topCam = new THREE.OrthographicCamera(-5, 5, 5, -5, .1, 60);
topCam.up.set(0, 0, -1);
topCam.position.set(0, 25, -.3);
topCam.layers.enable(LAYER_DIAGRAM); topCam.layers.enable(LAYER_HELPER);
const photoCam = new THREE.PerspectiveCamera(30, 1.5, .02, 80);

const orbit = new OrbitControls(studioCam, renderer.domElement);
orbit.target.set(0, 1.0, -.3);
orbit.enableDamping = true; orbit.dampingFactor = .12;
orbit.minDistance = .3; orbit.maxDistance = 20; orbit.maxPolarAngle = rad(88);
const orbitTop = new OrbitControls(topCam, renderer.domElement);
orbitTop.target.set(0, 0, -.3);
orbitTop.enableRotate = false; orbitTop.screenSpacePanning = true; orbitTop.enableDamping = true; orbitTop.dampingFactor = .15;
orbitTop.minZoom = .4; orbitTop.maxZoom = 10;
orbitTop.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
orbitTop.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_PAN };
orbitTop.enabled = false;

const gizmo = new TransformControls(studioCam, renderer.domElement);
gizmo.setSpace("world"); gizmo.setSize(.85);
const gizmoHelper = gizmo.getHelper();   // stays on layer 0: the gizmo's own raycaster only sees layer 0
overlay.add(gizmoHelper);

const hemi = new THREE.HemisphereLight(0xffffff, 0x9a9a9a, 0);   // room light + flash bouncing round the studio
scene.add(hemi);
const work = new THREE.HemisphereLight(0xffffff, 0x8a8a8a, 0);   // work lights: Studio/Top views only, never the camera
scene.add(work);
let workLights = true;

/* =========================================================================
   The set: floor, sweep, diagram grid
   ========================================================================= */
const SWEEP = { w: 7, back: -2.6, r: .9, h: 4.2, front: 1.4 };
const backdropMat = new THREE.MeshStandardMaterial({ color: 0x3a3a3c, roughness: 1, side: THREE.DoubleSide });
{
  const pts = [], cz = SWEEP.back + SWEEP.r;
  for (let z = SWEEP.front; z > cz; z -= .25) pts.push([0, z]);
  for (let i = 0; i <= 24; i++) { const t = i / 24 * Math.PI / 2; pts.push([SWEEP.r - SWEEP.r * Math.cos(t), cz - SWEEP.r * Math.sin(t)]); }
  for (let y = SWEEP.r + .3; y <= SWEEP.h; y += .3) pts.push([y, SWEEP.back]);
  const pos = [], idx = [], cols = 14;
  pts.forEach(([y, z]) => { for (let c = 0; c <= cols; c++) pos.push(-SWEEP.w / 2 + SWEEP.w * c / cols, y, z); });
  for (let i = 0; i < pts.length - 1; i++) for (let c = 0; c < cols; c++) {
    const a = i * (cols + 1) + c, b = a + 1, d = a + cols + 1, e = d + 1;
    idx.push(a, b, d, d, b, e);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  const sweep = new THREE.Mesh(g, backdropMat);
  sweep.receiveShadow = true;
  scene.add(sweep);
}
const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: 0x58585b, roughness: .92 }));
floor.rotation.x = -Math.PI / 2; floor.position.y = -.003; floor.receiveShadow = true;
scene.add(floor);
{
  const grid = new THREE.GridHelper(12, 24, 0x555555, 0x2c2c2e);
  grid.position.y = .01; grid.material.transparent = true; grid.material.opacity = .55;
  grid.material.toneMapped = false; grid.layers.set(LAYER_DIAGRAM); overlay.add(grid);
  for (const r of [1, 2, 3]) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(r - .006, r + .006, 96), new THREE.MeshBasicMaterial({ color: 0x8c8b88, transparent: true, opacity: .35, toneMapped: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = .012; ring.layers.set(LAYER_DIAGRAM); overlay.add(ring);
  }
}

/* =========================================================================
   Materials
   ========================================================================= */
const M = {
  skin:     new THREE.MeshPhysicalMaterial({ color: 0xb07a5a, roughness: .44, specularIntensity: .55, sheen: .35, sheenRoughness: .55, sheenColor: new THREE.Color(0xffc8b0), clearcoat: .12, clearcoatRoughness: .38 }),
  hair:     new THREE.MeshPhysicalMaterial({ color: 0x1a1310, roughness: .42, sheen: .8, sheenRoughness: .35, sheenColor: new THREE.Color(0x8a7466), side: THREE.DoubleSide }),
  cloth:    new THREE.MeshPhysicalMaterial({ color: 0x8e8a84, roughness: .9, sheen: .4, sheenRoughness: .8, sheenColor: new THREE.Color(0xffffff) }),
  pants:    new THREE.MeshStandardMaterial({ color: 0x2a2b30, roughness: .85 }),
  metalBlk: new THREE.MeshStandardMaterial({ color: 0x262628, metalness: .15, roughness: .4 }),
  stand:    new THREE.MeshStandardMaterial({ color: 0x6a6a70, metalness: .1, roughness: .5 }),
  rubber:   new THREE.MeshStandardMaterial({ color: 0x121213, roughness: .7 }),
  velvet:   new THREE.MeshStandardMaterial({ color: 0x0c0c0d, roughness: 1 }),
  bunIn:    new THREE.MeshStandardMaterial({ color: 0xe3c08a, roughness: .9 }),
  patty:    new THREE.MeshStandardMaterial({ color: 0x3b2216, roughness: .85 }),
  lettuce:  new THREE.MeshStandardMaterial({ color: 0x4f9a2e, roughness: .6 }),
  seed:     new THREE.MeshStandardMaterial({ color: 0xf1e2bf, roughness: .6 }),
  // glossy: these also mirror the light panels, so you see real catchlights and reflections
  bun:      new THREE.MeshPhysicalMaterial({ color: 0xb96a2c, roughness: .45, clearcoat: .35, clearcoatRoughness: .4 }),
  cheese:   new THREE.MeshPhysicalMaterial({ color: 0xf2a521, roughness: .4, clearcoat: .3 }),
  tomato:   new THREE.MeshPhysicalMaterial({ color: 0xc4231b, roughness: .3, clearcoat: .6 }),
  eyeWhite: new THREE.MeshStandardMaterial({ color: 0xa69f94, roughness: .35 }),
  iris:     new THREE.MeshPhysicalMaterial({ color: 0x24160d, roughness: .05, clearcoat: 1, clearcoatRoughness: 0 }),
  steel:    new THREE.MeshStandardMaterial({ color: 0xdedede, metalness: 1, roughness: .16 }),
  gold:     new THREE.MeshStandardMaterial({ color: 0xe2b25c, metalness: 1, roughness: .14 }),
  glass:    new THREE.MeshPhysicalMaterial({ color: 0x0c0f11, roughness: .03, metalness: 0, clearcoat: 1, transparent: true, opacity: 1, depthWrite: false }),
  dial:     new THREE.MeshPhysicalMaterial({ color: 0x1d3c63, roughness: .3, metalness: .3, clearcoat: 1 }),
  ceramic:  new THREE.MeshPhysicalMaterial({ color: 0xf4f2ee, roughness: .25, clearcoat: .6 }),
  table:    tableMaterial(new THREE.MeshPhysicalMaterial({ color: 0x0b0b0c, roughness: .06 })),
};
// clear in the middle, solid at the edges: dark outlines in front of a bright background, bright ones in front of a dark background
M.glass.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace("#include <opaque_fragment>",
  "diffuseColor.a = mix( 0.06, 0.97, pow( 1.0 - abs( dot( normal, normalize( vViewPosition ) ) ), 1.2 ) );\n#include <opaque_fragment>"); };
const GLOSSY_MATS = [M.iris, M.steel, M.gold, M.glass, M.dial, M.ceramic, M.bun, M.tomato, M.cheese];
M.crystal = M.glass;
const SHARED_MATS = new Set([M.metalBlk, M.stand, M.rubber, M.velvet]);   // also used by the gear
const TABLES = {
  black:  { label: "Black acrylic", color: "#0b0b0c", rough: .06, clear: 1 },
  white:  { label: "White",         color: "#eeeeec", rough: .45, clear: .2 },
  wood:   { label: "Wood",          color: "#7a5232", rough: .72, clear: .06 },
  marble: { label: "Marble",        color: "#d8d4cd", rough: .2,  clear: .8 },
};

/* =========================================================================
   Building blocks
   ========================================================================= */
function maker(g) {
  const put = m => { m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  const mesh = (geo, mat, x = 0, y = 0, z = 0, setup) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); put(m); setup && setup(m); return m; };
  // a tapered tube between two points, with round joints
  const limb = (a, b, r1, r2, mat, joints = true) => {
    const dir = b.clone().sub(a), len = dir.length();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, len, 20), mat);
    m.position.copy(a).add(b).multiplyScalar(.5);
    m.quaternion.setFromUnitVectors(V3(0, 1, 0), dir.normalize());
    put(m);
    if (joints) { mesh(new THREE.SphereGeometry(r1, 20, 14), mat, a.x, a.y, a.z); mesh(new THREE.SphereGeometry(r2, 20, 14), mat, b.x, b.y, b.z); }
    return m;
  };
  return { put, mesh, limb };
}

function headGeometry() {
  const g = new THREE.SphereGeometry(1, 128, 96);
  const p = g.attributes.position, v = new THREE.Vector3();
  const gauss = (dx, dy, sx, sy) => Math.exp(-(dx * dx) / sx - (dy * dy) / sy);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    let { x, y, z } = v;
    const ax = Math.abs(x), front = smooth(.15, .85, z);
    let r = 1;
    r -= .1 * (gauss(x - .36, y - .11, .03, .016) + gauss(x + .36, y - .11, .03, .016)) * front;   // eye sockets
    r += .05 * Math.exp(-((y - .25) ** 2) / .005) * smooth(.8, .1, ax) * front;   // brow ridge
    const noseY = smooth(.2, .06, y) * smooth(-.38, -.24, y);
    const tip = smooth(.05, -.26, y);
    r += (.09 + .26 * tip) * Math.exp(-(x * x) / (.004 + .009 * tip)) * noseY * front;   // nose
    r += .05 * Math.exp(-((ax - .1) ** 2) / .004 - ((y + .27) ** 2) / .003) * front;
    r += .07 * Math.exp(-((ax - .48) ** 2) / .025 - ((y + .06) ** 2) / .015) * smooth(0, .6, z);   // cheekbones
    r -= .04 * Math.exp(-((ax - .45) ** 2) / .02 - ((y + .33) ** 2) / .02) * smooth(0, .6, z);   // hollow under the cheekbone
    r += .05 * gauss(x, y + .47, .035, .004) * front;
    r -= .025 * gauss(x, y + .505, .04, .0005) * front;
    r += .09 * gauss(x, y + .74, .05, .012) * front;   // chin
    if (y < 0) { const t = -y; x *= 1 - .3 * t * t; z *= 1 - .1 * t * t * (z > 0 ? 1 : .2); }
    if (z < -.1 && y > -.4) z *= 1.08;
    p.setXYZ(i, x * r * .078, y * r * .113, z * r * .097);
  }
  g.computeVertexNormals();
  return g;
}
const HEAD_GEO = headGeometry();

/* The portrait model: a jointed mannequin with a detailed head, so you can pose it and still read the light on the face.
   Joints: hips → spine → neck → head, shoulders → elbows → hands, hips → knees → feet. Model faces +z (the camera); its left side is +x. */
const HY = 1.615;
function buildModel(kind = "female") {
  const g = new THREE.Group(), J = { arm: {}, elbow: {}, leg: {}, knee: {}, foot: {} };
  const grp = (parent, x, y, z, order = "XYZ") => { const o = new THREE.Group(); o.position.set(x, y, z); o.rotation.order = order; parent.add(o); return o; };
  const put = (parent, geo, mat, x = 0, y = 0, z = 0, setup) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; setup && setup(m); parent.add(m); return m; };
  const bone = (parent, len, r, mat) => put(parent, new THREE.CapsuleGeometry(r, len, 8, 20), mat, 0, -len / 2, 0);
  // hips
  J.root = grp(g, 0, .98, 0, "YXZ");
  put(J.root, new THREE.SphereGeometry(1, 32, 24), M.pants, 0, 0, -.015, m => m.scale.set(.165, .1, .11));
  // torso: a lathe, flattened front-to-back
  J.spine = grp(J.root, 0, .02, -.015, "YXZ");
  const prof = [[.135, .98], [.142, 1.08], [.15, 1.18], [.165, 1.28], [.185, 1.36], [.198, 1.41], [.19, 1.445], [.15, 1.47], [.07, 1.495], [.001, 1.5]].map(([r, y]) => new THREE.Vector2(r, y));
  put(J.spine, new THREE.LatheGeometry(prof, 48), M.cloth, 0, -1.0, 0, m => m.scale.set(1, 1, .6));
  // neck and head
  J.neck = grp(J.spine, 0, .47, .005, "YXZ");
  put(J.neck, new THREE.CylinderGeometry(.05, .057, .17, 32), M.skin, 0, -.005, -.002);
  J.head = grp(J.neck, 0, HY - 1.47, .01);
  put(J.head, HEAD_GEO, M.skin);
  for (const s of [-1, 1]) {
    const dir = V3(s * .36, .11, Math.sqrt(1 - .36 * .36 - .11 * .11)).multiplyScalar(.84);
    const ep = V3(dir.x * .078, dir.y * .113, dir.z * .097);
    put(J.head, new THREE.SphereGeometry(.0125, 32, 24), M.eyeWhite, ep.x, ep.y, ep.z);
    put(J.head, new THREE.SphereGeometry(.0068, 32, 24), M.iris, ep.x, ep.y, ep.z + .0072, m => m.scale.set(1, 1, .45));
    put(J.head, new THREE.SphereGeometry(1, 20, 16), M.skin, s * .077, -.005, -.006, m => m.scale.set(.011, .029, .017));   // ears
  }
  put(J.head, new THREE.SphereGeometry(1, 64, 40, 0, Math.PI * 2, 0, 1.75), M.hair, 0, .006, -.006, m => { m.scale.set(.084, .121, .104); m.rotation.x = -.42; });
  // arms: sleeve, forearm, hand
  for (const s of [-1, 1]) {
    J.arm[s] = grp(J.spine, s * .2, .4, -.005, "XZY");
    bone(J.arm[s], .27, .047, M.cloth);
    J.elbow[s] = grp(J.arm[s], 0, -.28, 0);
    bone(J.elbow[s], .24, .039, M.skin);
    const hand = grp(J.elbow[s], 0, -.25, 0);
    put(hand, new THREE.SphereGeometry(1, 20, 16), M.skin, 0, -.05, 0, m => m.scale.set(.03, .055, .045));
  }
  // legs: thigh, shin, shoe
  for (const s of [-1, 1]) {
    J.leg[s] = grp(J.root, s * .088, -.03, -.015, "XZY");
    bone(J.leg[s], .45, .07, M.pants);
    J.knee[s] = grp(J.leg[s], 0, -.45, 0);
    bone(J.knee[s], .42, .058, M.pants);
    J.foot[s] = grp(J.knee[s], 0, -.42, 0);
    put(J.foot[s], new THREE.BoxGeometry(.1, .07, .25), M.pants, 0, -.045, .045);
  }
  // a tall studio stool for seated poses (hidden otherwise)
  J.stool = grp(g, 0, 0, -.06); J.stool.visible = false;
  put(J.stool, new THREE.CylinderGeometry(.19, .18, .045, 40), M.rubber, 0, .665, 0);
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + i * Math.PI / 2, top = V3(Math.cos(a) * .13, .645, Math.sin(a) * .13), bot = V3(Math.cos(a) * .22, 0, Math.sin(a) * .22);
    const L = top.distanceTo(bot), m = put(J.stool, new THREE.CylinderGeometry(.012, .014, L, 12), M.metalBlk);
    m.position.copy(top).add(bot).multiplyScalar(.5); m.quaternion.setFromUnitVectors(V3(0, 1, 0), top.clone().sub(bot).normalize());
  }
  put(J.stool, new THREE.TorusGeometry(.19, .009, 8, 48), M.metalBlk, 0, .23, 0, m => m.rotation.x = Math.PI / 2);   // foot rest
  g.userData.joints = J;
  g.userData.kind = kind;
  if (rigs[kind]) attachPerson(g, rigs[kind]);   // already loaded: no flicker
  else loadPerson(kind).then(r => { if (!g.userData.rig) { attachPerson(g, r); if (subject === g) personReady(); } }).catch(e => console.warn("Couldn't load the model, showing the mannequin instead.", e));
  applyPose(g, state.subject.pose || "front");
  return g;
}

/* Poses, from the standard fashion-catalogue and editorial set.
   arms: [forward, out, twist inward, elbow bend] · legs: [forward, out, knee bend] · all in degrees. L = model's left (+x). */
const ARM0 = [0, 6, 0, 10], LEG0 = [0, 2, 0];
const POSES = {
  front:      { group: "Catalogue", label: "Front · relaxed" },
  weight:     { group: "Catalogue", label: "Weight on one leg", hip: { z: 5, shift: .025 }, spine: { z: -6 }, neck: { z: 3 }, legs: { L: [0, -4, 0], R: [-6, -2, 16] } },
  scurve:     { group: "Catalogue", label: "S-curve", face: "dreamy", hip: { z: 8, y: -8, shift: .045 }, spine: { z: -11, y: 10 }, neck: { z: 6, y: -8 },
                arms: { L: [4, 12, 10, 22], R: [-4, 14, 0, 18] }, legs: { L: [0, -5, 0], R: [6, -6, 20] } },
  threeq:     { group: "Catalogue", label: "Three-quarter turn", hip: { y: 38, z: 4, shift: .02 }, spine: { y: 4, z: -4 }, neck: { y: -28 }, legs: { L: [0, -3, 0], R: [-8, -2, 14] } },
  profile:    { group: "Catalogue", label: "Side profile", face: "neutral", gaze: "ahead", hip: { y: 85 }, neck: { y: -6 }, arms: { L: [4, 4, 0, 12], R: [-4, 4, 0, 12] } },
  over:       { group: "Catalogue", label: "Over the shoulder", face: "confident", hip: { y: 150, z: 4 }, spine: { y: 18 }, neck: { y: -62, z: -6 }, legs: { L: [0, -3, 0], R: [-6, -2, 14] } },
  back:       { group: "Catalogue", label: "Back view", hip: { y: 180 } },
  handhip:    { group: "Catalogue", label: "Hand on hip", hip: { z: 4, shift: .02 }, spine: { z: -4 }, arms: { L: [15, 58, 102, 116] }, legs: { L: [0, -3, 0], R: [-5, -1, 12] } },
  handships:  { group: "Catalogue", label: "Hands on hips", face: "confident", arms: { L: [18, 57, 106, 113], R: [18, 57, 106, 113] }, legs: { L: [0, 5, 0], R: [0, 5, 0] } },
  pocket:     { group: "Catalogue", label: "Hand in pocket", hip: { z: -4, shift: -.02 }, spine: { z: 4 }, arms: { R: [-12, 19, 46, 69] }, legs: { R: [0, -3, 0], L: [-6, -1, 14] } },
  pockets:    { group: "Catalogue", label: "Hands in pockets", arms: { L: [-11, 15, 44, 65], R: [-11, 15, 44, 65] }, neck: { y: 8 } },
  crossbody:  { group: "Catalogue", label: "Cross-body arm", arms: { R: [19, -21, 89, 60], L: [6, 4, 10, 30] }, hip: { y: 12 }, neck: { y: -10 } },
  crossed:    { group: "Catalogue", label: "Arms crossed", face: "confident", arms: { L: [20, -12, 88, 90], R: [17, 5, 84, 106] }, legs: { L: [0, 5, 0], R: [0, 5, 0] } },
  walk:       { group: "Catalogue", label: "Walking", face: "confident", dy: -.025, hip: { y: -6 }, spine: { y: 9 }, arms: { L: [-16, 6, 0, 14], R: [20, 6, 0, 22] }, legs: { L: [18, 1, 6], R: [-16, 1, 22] } },
  legcross:   { group: "Catalogue", label: "Legs crossed (standing)", hip: { z: 4, shift: .02 }, spine: { z: -4 }, legs: { L: [0, -2, 0], R: [-4, -13, 8] } },
  chin:       { group: "Editorial", label: "Hand to chin", face: "confident", neck: { x: 6, y: -6 }, arms: { R: [56, -6, 56, 136], L: [26, 8, 60, 100] } },
  hair:       { group: "Editorial", label: "Hand in hair", face: "dreamy", neck: { z: 9, x: -4 }, hip: { z: -4, shift: -.02 }, spine: { z: 5 }, arms: { L: [36, 155, -60, 113] }, legs: { R: [0, -3, 0], L: [-6, -1, 14] } },
  collar:     { group: "Editorial", label: "Adjusting the collar", neck: { x: 8, y: 10 }, arms: { L: [52, -1, 46, 150], R: [58, 4, 50, 144] } },
  behind:     { group: "Editorial", label: "Hands behind back", face: "smile", spine: { x: -3 }, arms: { L: [6, 14, 125, 92], R: [6, 14, 125, 92] } },
  lookdown:   { group: "Editorial", label: "Looking down", face: "dreamy", gaze: "down", neck: { x: 26 }, spine: { x: 4 }, hip: { z: 3, shift: .015 }, legs: { R: [-5, -1, 12] } },
  lookaway:   { group: "Editorial", label: "Looking away", face: "soft", gaze: "ahead", hip: { y: 14 }, neck: { y: 42, x: -5 }, legs: { R: [-5, -1, 12] } },
  seated:     { group: "Seated", label: "Seated on a stool", dy: -.2, stool: true, spine: { x: 4 }, arms: { L: [17, -12, -8, 38], R: [17, -12, -8, 38] }, legs: { L: [74, 5, 92], R: [74, 5, 92] } },
  seatedlean: { group: "Seated", label: "Seated · leaning in", face: "confident", dy: -.2, stool: true, spine: { x: 26 }, neck: { x: -18 }, arms: { L: [29, 15, 48, 65], R: [31, 14, 49, 56] }, legs: { L: [74, 5, 92], R: [70, 8, 100] } },
  floor:      { group: "Seated", label: "On the floor · head down", face: "sad", gaze: "down", sit: .045, spine: { x: 34 }, neck: { x: 34 }, arms: { L: [44, 0, 38, 44], R: [44, 0, 38, 44] }, legs: { L: [131, 9, 82], R: [126, 11, 73] } },
  floorup:    { group: "Seated", label: "On the floor · looking up", face: "soft", sit: .045, spine: { x: 24 }, neck: { x: -26 }, arms: { L: [44, 0, 38, 44], R: [44, 0, 38, 44] }, legs: { L: [131, 9, 82], R: [126, 11, 73] } },
  seatedturn: { group: "Seated", label: "Seated · turned", dy: -.2, stool: true, hip: { y: 40 }, spine: { y: 6 }, neck: { y: -36 }, arms: { L: [23, -12, 0, 26], R: [18, -9, -15, 28] }, legs: { L: [74, 5, 92], R: [68, 4, 100] } },
  // expressive and action poses, after common pose-reference photos
  cheek:      { group: "Expressive", label: "Hand to cheek", face: "surprised", neck: { z: -5 }, hands: { L: "open" }, arms: { L: [67, 15, 21, 133] } },
  underchin:  { group: "Expressive", label: "Hands under chin", face: "soft", neck: { x: -3 }, hands: { L: "soft", R: "soft" }, arms: { L: [64, 24, 45, 136], R: [64, 24, 45, 136] } },
  onhead:     { group: "Expressive", label: "Hands on head", face: "dreamy", hip: { z: 5, shift: .025 }, spine: { z: -6 }, legs: { L: [0, -4, 0], R: [-6, -2, 16] }, hands: { L: "soft", R: "soft" }, arms: { L: [-13, 143, -94, 95], R: [-13, 139, -94, 96] } },
  neckhand:   { group: "Expressive", label: "Hand on neck", face: "soft", gaze: "down", neck: { x: 8, z: 7 }, hands: { R: "soft" }, arms: { R: [98, 38, 34, 150] } },
  heart:      { group: "Expressive", label: "Hand on heart", face: "closed", neck: { x: 6 }, hands: { R: "open" }, arms: { R: [30, 16, 60, 119] } },
  tie:        { group: "Expressive", label: "Adjusting a tie", face: "confident", neck: { x: -3, y: 10 }, arms: { L: [35, 23, 45, 128], R: [30, 25, 46, 130] } },
  shrug:      { group: "Expressive", label: "Shrug", face: "surprised", neck: { z: 7 }, hands: { L: "open", R: "open" }, arms: { L: [2, 24, -34, 77], R: [2, 25, -34, 78] } },
  wave:       { group: "Expressive", label: "Waving hello", face: "smile", neck: { z: -4 }, hands: { R: "open" }, arms: { L: [15, 58, 102, 116], R: [50, 60, -15, 105] } },
  pointing:   { group: "Dance & action", label: "Pointing away", face: "confident", gaze: "ahead", neck: { y: 24 }, hip: { z: -3, shift: -.015 }, hands: { L: "point" }, arms: { L: [14, 82, 0, 4], R: [15, 58, 102, 116] }, legs: { L: [0, 6, 0], R: [0, 3, 0] } },
  power:      { group: "Dance & action", label: "Power stance", face: "confident", neck: { x: -5 }, arms: { L: [18, 57, 106, 113], R: [18, 57, 106, 113] }, legs: { L: [0, 15, 0], R: [0, 15, 0] } },
  flamenco:   { group: "Dance & action", label: "Arms raised, wrists crossed", face: "closed", hip: { z: 7, shift: .035 }, spine: { z: -9 }, neck: { z: 5, y: 18 }, legs: { L: [0, -4, 0], R: [4, -5, 18] }, hands: { L: "soft", R: "soft" }, arms: { L: [169, -13, 88, 22], R: [166, 0, 87, 38] } },
  lunge:      { group: "Dance & action", label: "Deep lunge", face: "fierce", spine: { x: 8 }, hip: { y: 10 }, neck: { y: -8 }, legs: { L: [66, 3, 68], R: [-40, 3, 26] }, hands: { L: "fist", R: "fist" }, arms: { L: [-24, 12, 0, 30], R: [58, 33, 45, 76] } },
  fists:      { group: "Dance & action", label: "Fighter stance", face: "fierce", hip: { y: -24 }, spine: { x: 8 }, neck: { y: 20, x: -4 }, legs: { L: [18, 6, 20], R: [-16, 8, 20] }, hands: { L: "fist", R: "fist" }, arms: { L: [58, 12, 10, 106], R: [50, 6, 28, 117] } },
  kneehug:    { group: "Seated", label: "Hugging a knee", face: "soft", dy: -.2, stool: true, spine: { x: 24 }, neck: { x: -16 }, legs: { L: [116, 0, 126], R: [74, 5, 92] }, arms: { L: [65, 6, 69, 20], R: [65, -16, 67, 9] } },
  legscrossed:{ group: "Seated", label: "Seated, legs crossed", face: "confident", dy: -.2, stool: true, spine: { x: 2 }, legs: { L: [74, 3, 86], R: [88, -17, 72] }, arms: { L: [26, -4, 30, 58], R: [24, -6, 24, 52] } },
};
function applyPose(g, id) {
  const P = POSES[id] || POSES.front, J = g.userData.joints;
  const rot = (o, v = {}) => o.rotation.set(rad(v.x || 0), rad(v.y || 0), rad(v.z || 0));
  rot(J.root, P.hip); J.root.position.set((P.hip && P.hip.shift) || 0, P.sit != null ? P.sit : .98 + (P.dy || 0), 0);
  rot(J.spine, P.spine); rot(J.neck, P.neck);
  for (const s of [-1, 1]) {
    const k = s > 0 ? "L" : "R";
    const [ax, az, ay, el] = (P.arms && P.arms[k]) || ARM0;
    J.arm[s].rotation.set(rad(-ax), rad(-s * ay), rad(s * az));
    J.elbow[s].rotation.set(rad(-el), 0, 0);
    const [lx, lz, kn] = (P.legs && P.legs[k]) || LEG0;
    J.leg[s].rotation.set(rad(-lx), 0, rad(s * lz));
    J.knee[s].rotation.set(rad(kn), 0, 0);
    J.foot[s].rotation.set(rad(lx - kn), 0, rad(-s * lz));   // keep the shoe flat on the floor
  }
  J.stool.visible = !!P.stool;
  g.updateMatrixWorld(true);
  g.userData.aim = g.worldToLocal(J.head.localToWorld(V3(0, 0, .02)));
  g.userData.pose = id;
  if (g.userData.rig) posePerson(g, P);
}

/* Realistic people: Microsoft Rocketbox avatars (MIT licence, see people/LICENSE.md).
   The jointed mannequin above stays as an invisible puppet: every pose moves it, and its joints are copied onto the real skeleton. */
const PEOPLE = {
  female: { label: "Female model", file: "people/female/Female_Adult_01.fbx", tex: "people/female/f001" },
  male:   { label: "Male model",   file: "people/male/Male_Adult_01.fbx",     tex: "people/male/m002" },
};
const rigs = {}, rigLoads = {};
function loadPerson(kind) {
  if (rigLoads[kind]) return rigLoads[kind];
  const P = PEOPLE[kind];
  return rigLoads[kind] = (async () => {
    const { FBXLoader } = await import("three/addons/loaders/FBXLoader.js");
    const obj = await new FBXLoader().loadAsync(P.file);
    const tl = new THREE.TextureLoader();
    const pics = {};   // wait for every picture: a material drawn before its picture arrives is black
    await Promise.all(["_body_color.jpg", "_body_normal.jpg", "_head_color.jpg", "_head_normal.jpg", "_opacity_color.webp"].map(async f => { pics[f] = await tl.loadAsync(P.tex + f); }));
    const tex = (f, srgb) => { const t = pics[f]; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; return t; };
    const mats = {
      body: new THREE.MeshPhysicalMaterial({ map: tex("_body_color.jpg", 1), normalMap: tex("_body_normal.jpg"), roughness: .7, sheen: .25, sheenRoughness: .8, sheenColor: new THREE.Color(.6, .55, .5) }),
      head: new THREE.MeshPhysicalMaterial({ map: tex("_head_color.jpg", 1), normalMap: tex("_head_normal.jpg"), roughness: .5, specularIntensity: .55, sheen: .3, sheenRoughness: .55, sheenColor: new THREE.Color(1, .72, .62) }),
      hair: new THREE.MeshStandardMaterial({ map: tex("_opacity_color.webp", 1), alphaTest: .4, side: THREE.DoubleSide, roughness: .5 }),
    };
    // the eyes get their own wet, mirror-like surface so the catchlights show the real shape of each light
    mats.eye = new THREE.MeshPhysicalMaterial({ map: mats.head.map, roughness: .07, specularIntensity: 1, envMap: cubeFull.texture, envMapIntensity: 1.4 });
    mats.mouth = new THREE.MeshStandardMaterial({ map: mats.head.map, color: new THREE.Color(2.6, 2.4, 2.3), roughness: .6, envMapIntensity: 0 });
    GLOSSY_MATS.push(mats.eye);
    markSubject(mats.mouth); markSubject(mats.head, "SKIN"); markSubject(mats.hair, "HAIR"); [mats.body, mats.eye].forEach(m => markSubject(m));
    obj.traverse(m => {
      if (!m.isMesh) return;
      m.material = (Array.isArray(m.material) ? m.material : [m.material]).map(x => /opacity/i.test(x.name) ? mats.hair : /head/i.test(x.name) ? mats.head : mats.body);
      if (m.isSkinnedMesh) splitEyes(m, mats.eye, mats.mouth, mats.head);
      m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.userData.keepGeo = true;
    });
    obj.scale.setScalar(.01); obj.animations = [];
    obj.updateMatrixWorld(true);
    const bone = {}; obj.traverse(o => { if (o.isBone) bone[o.name.replace(/^Bip01_?/, "")] = o; });
    const B = n => bone[n], wq = o => o.getWorldQuaternion(new THREE.Quaternion()), wp = o => o.getWorldPosition(V3());
    const down = V3(0, -1, 0), I = new THREE.Quaternion();
    const swing = (a, b) => new THREE.Quaternion().setFromUnitVectors(down, wp(B(b)).sub(wp(B(a))).normalize());
    const map = [];   // parents before children: each bone copies its puppet joint's rotation, relative to the pose both share at rest
    const add = (n, j, m0, t = 0) => B(n) && map.push({ bone: B(n), j, t, q: m0.clone().invert().multiply(wq(B(n))) });
    add("Pelvis", ["root"], I); add("Spine", ["root"], I); add("Spine1", ["root", "spine"], I, .5); add("Spine2", ["spine"], I);
    add("Neck", ["spine", "neck"], I, .5); add("Head", ["head"], I);
    for (const [s, k] of [[1, "L"], [-1, "R"]]) {
      add(k + "_Clavicle", ["spine"], I);
      add(k + "_UpperArm", ["arm", s], swing(k + "_UpperArm", k + "_Forearm"));
      add(k + "_Forearm", ["elbow", s], swing(k + "_Forearm", k + "_Hand"));
      add(k + "_Hand", ["elbow", s], swing(k + "_Forearm", k + "_Hand"));
    }
    for (const [s, k] of [[1, "L"], [-1, "R"]]) {
      add(k + "_Thigh", ["leg", s], swing(k + "_Thigh", k + "_Calf"));
      add(k + "_Calf", ["knee", s], swing(k + "_Calf", k + "_Foot"));
      add(k + "_Foot", ["foot", s], I);
    }
    // relax the fingers: a gentle curl towards the thumb instead of the flat bind pose
    const fingers = {};
    for (const k of ["L", "R"]) {
      const lat = wp(B(k + "_Finger1")).sub(wp(B(k + "_Finger4"))).normalize(), thumb = B(k + "_Finger02") || B(k + "_Finger0");
      for (const f of [1, 2, 3, 4]) [[f + "", 14 + f * 3], [f + "1", 22], [f + "2", 14]].forEach(([n, deg]) => {
        const b = B(k + "_Finger" + n); if (!b) return;
        const ax = lat.clone().applyQuaternion(wq(b).invert()), q0 = b.quaternion.clone(), tip = b.children[0] || b;
        const tryDeg = d => { b.quaternion.copy(q0).multiply(new THREE.Quaternion().setFromAxisAngle(ax, rad(d))); obj.updateMatrixWorld(true); return wp(tip).distanceTo(wp(thumb)); };
        const d = tryDeg(deg) < tryDeg(-deg) ? deg : -deg; tryDeg(d);
        (fingers[k] = fingers[k] || []).push({ b, f, q0, ax, d });
      });
      const t1 = B(k + "_Finger01"); if (t1) { t1.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(lat.clone().applyQuaternion(wq(t1).invert()), rad(k === "L" ? 8 : -8))); }
    }
    obj.updateMatrixWorld(true);
    const feet = ["L_Foot", "R_Foot", "L_Toe0", "R_Toe0"].map(B).filter(Boolean);
    const rig = { obj, map, root: B("") || B("Pelvis").parent, pelvis: B("Pelvis"), head: B("Head"), eyes: [B("LEye"), B("REye")].filter(Boolean), feet,
      bind: map.map(m => [m.bone, m.bone.quaternion.clone()]), pelvis0: wp(B("Pelvis")), foot0: Math.min(...feet.map(f => wp(f).y)), height: new THREE.Box3().setFromObject(obj).max.y };
    rig.rootBind = rig.root.position.clone(); rig.fingers = fingers;
    // the face: remember each small bone at rest, and how to turn "millimetres up / out / forward" into its own directions
    rig.face = {};
    for (const n in bone) if (/^(L|R|M)(Mouth|Cheek|Inner|Outer|Upper|UpperLip|Bottom|Jaw|Eye|Middle|Nose|Masseter|Caninus)/.test(n)) {
      const b = bone[n], toLocal = new THREE.Matrix3().setFromMatrix4(b.parent.matrixWorld).invert();
      rig.face[n] = { b, p0: b.position.clone(), q0: b.quaternion.clone(), toLocal, w0: wq(b), at: wp(b) };
    }
    rig.headW0 = wq(B("Head")); rig.lidTop = 36; rig.lidBot = 12;
    rigs[kind] = rig;
    return rig;
  })();
}
// move the triangles skinned to the eye bones into a material group of their own
function splitEyes(mesh, eyeMat, mouthMat, headMat) {
  const geo = mesh.geometry, idx = geo.index, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight;
  const eyeBones = new Set(mesh.skeleton.bones.map((b, i) => /[LR]Eye$/.test(b.name) ? i : -1).filter(i => i >= 0));
  if (!si || !eyeBones.size) return;
  const isEye = v => { let w = 0; for (let k = 0; k < 4; k++) if (eyeBones.has(si.getComponent(v, k))) w += sw.getComponent(v, k); return w > .5; };
  const src = idx ? idx.array : Array.from({ length: geo.attributes.position.count }, (_, i) => i);   // the FBX loader gives unindexed triangles
  const mats = mesh.material, eyeI = mats.length, out = [], groups = [], eyeTris = [], mouthTris = [], uv = geo.attributes.uv;
  const inMouth = v => uv.getX(v) < .205 && uv.getY(v) < .385;   // teeth, tongue and gums sit in this corner of the head picture
  for (const gr of geo.groups.length ? geo.groups : [{ start: 0, count: src.length, materialIndex: 0 }]) {
    const keep = [];
    for (let t = gr.start; t < gr.start + gr.count; t += 3) {
      const tri = [src[t], src[t + 1], src[t + 2]];
      (!(mats[gr.materialIndex].alphaTest > 0) && tri.every(isEye) ? eyeTris : mats[gr.materialIndex] === headMat && tri.every(inMouth) ? mouthTris : keep).push(...tri);
    }
    groups.push({ start: out.length, count: keep.length, materialIndex: gr.materialIndex }); out.push(...keep);
  }
  groups.push({ start: out.length, count: mouthTris.length, materialIndex: eyeI + 1 }); out.push(...mouthTris);
  if (!eyeTris.length) return;
  // the eyeballs have no corneal bulge: bend their normals so the front behaves like a cornea (about 1.6× the curvature),
  // which keeps the reflections of the lights over the iris, where real catchlights sit
  const pos = geo.attributes.position, nor = geo.attributes.normal, side = v => pos.getX(v) > 0 ? 1 : 0;
  const ctr = [V3(), V3()], cnt = [0, 0], verts = new Set(eyeTris);
  for (const v of verts) { const k = side(v); ctr[k].add(V3(pos.getX(v), pos.getY(v), pos.getZ(v))); cnt[k]++; }
  ctr.forEach((c, k) => cnt[k] && c.multiplyScalar(1 / cnt[k]));
  const front = V3(0, 0, 1);
  for (const v of verts) {
    const d = V3(pos.getX(v), pos.getY(v), pos.getZ(v)).sub(ctr[side(v)]).normalize(), th = Math.acos(clamp(d.dot(front), -1, 1));
    if (th > 1.2 || th < 1e-4) continue;
    const ax = V3().crossVectors(front, d).normalize(), n = front.clone().applyAxisAngle(ax, Math.min(th * 1.6, th + .5));
    nor.setXYZ(v, n.x, n.y, n.z);
  }
  nor.needsUpdate = true;
  groups.push({ start: out.length, count: eyeTris.length, materialIndex: eyeI }); out.push(...eyeTris);
  geo.setIndex(out); geo.clearGroups(); groups.forEach(g => geo.addGroup(g.start, g.count, g.materialIndex));
  mesh.material = [...mats, eyeMat, mouthMat];
}
function attachPerson(g, rig) {
  if (rig.obj.parent) rig.obj.parent.remove(rig.obj);
  g.add(rig.obj); g.userData.rig = rig;
  g.userData.joints.root.traverse(o => { if (o.isMesh) { o.visible = false; o.userData.proxy = true; o.userData.pick = { kind: "subject" }; } });   // hide the puppet (it still answers clicks, far quicker than the real skin), keep the stool
  rig.obj.traverse(o => { if (o.isMesh) o.userData.pick = null; });
  if (g.userData.pose) posePerson(g, POSES[g.userData.pose] || POSES.front);
}
function personReady() {
  // clothes and skin lie close together: casting from their outer side keeps the shadows between them clean
  Object.values(rigs).forEach(R => R.obj && R.obj.traverse(o => { if (o.isSkinnedMesh) for (const m of [].concat(o.material)) if (m.side === THREE.FrontSide) m.shadowSide = THREE.FrontSide; }));
  castV++; syncScene(); syncCamera(); updateLighting(); envDirty = dirty = true; }
function posePerson(g, P) {
  const R = g.userData.rig, J = g.userData.joints, obj = R.obj;
  obj.position.set(0, 0, 0); obj.quaternion.identity();
  for (const [b, q] of R.bind) b.quaternion.copy(q);
  R.root.position.copy(R.rootBind);
  applyHands(R, P.hands); applyFace(R, poseFace());
  g.updateMatrixWorld(true);
  const gq = g.getWorldQuaternion(new THREE.Quaternion()), gqi = gq.clone().invert();
  const jq = ([n, s]) => gqi.clone().multiply((s === undefined ? J[n] : J[n][s]).getWorldQuaternion(new THREE.Quaternion()));
  for (const m of R.map) {
    const w = jq(m.j.length > 1 && typeof m.j[1] === "string" ? [m.j[0]] : m.j);
    if (m.j.length > 1 && typeof m.j[1] === "string") w.slerp(jq([m.j[1]]), m.t);
    const target = gq.clone().multiply(w).multiply(m.q);
    m.bone.quaternion.copy(m.bone.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(target));
    m.bone.updateMatrixWorld(true);
  }
  // move the hips with the puppet's, then plant the feet (or sit on the stool)
  const local = o => g.worldToLocal(o.getWorldPosition(V3()));
  const shift = d => { const w = R.root.getWorldPosition(V3()).add(d.clone().applyQuaternion(gq)); R.root.position.copy(R.root.parent.worldToLocal(w)); g.updateMatrixWorld(true); };
  const want = R.pelvis0.clone().add(J.root.position.clone().sub(V3(0, .98, 0)));
  if (P.stool || P.sit != null) want.y = J.root.position.y + .03;
  shift(want.sub(local(R.pelvis)));
  if (!P.stool && P.sit == null) shift(V3(0, R.foot0 - Math.min(...R.feet.map(f => local(f).y)), 0));
  // where to meter and aim: just behind the eyes
  const eyes = R.eyes.length ? R.eyes.map(local).reduce((a, b) => a.add(b)).multiplyScalar(1 / R.eyes.length) : local(R.head).add(V3(0, .08, .06));
  const fwd = eyes.clone().sub(local(R.head)).setY(0).normalize();
  g.userData.aim = eyes.sub(fwd.multiplyScalar(.045));
}

// hand shapes: how far each finger curls, compared with a relaxed hand
const HANDS = { relaxed: () => 1, open: () => .1, fist: () => 3.6, point: f => f === 1 ? .1 : 3.6, soft: f => .5 + f * .35 };
function applyHands(R, hands = {}) {
  for (const k of ["L", "R"]) for (const { b, f, q0, ax, d } of R.fingers[k] || []) b.quaternion.copy(q0).multiply(new THREE.Quaternion().setFromAxisAngle(ax, rad(d * (HANDS[hands[k]] || HANDS.relaxed)(f))));
}

/* Expressions and eyes */
const poseFace = () => FACES[state.subject.face] ? state.subject.face : (POSES[state.subject.pose] || POSES.front).face || "soft";
function applyFace(R, id) {
  const F = FACES[id] || FACES.neutral, face = R.face, v = V3();
  for (const n in face) { const f = face[n]; f.b.position.copy(f.p0); f.b.quaternion.copy(f.q0); }
  // the skin follows each bone only part of the way, so push the bones further than the skin should go
  const gain = n => /Mouth|Lip|lip/.test(n) ? 1.75 : /Cheek/.test(n) ? 2 : 1.35;
  const move = (n, d, k = 1) => { const f = face[n]; if (f && d) f.b.position.add(v.set(d[0] * k, d[1], d[2]).multiplyScalar(.001 * gain(n)).applyMatrix3(f.toLocal)); };
  const turnX = (n, a) => { const f = face[n]; if (f) f.b.quaternion.copy(f.q0).multiply(new THREE.Quaternion().setFromAxisAngle(V3(1, 0, 0).applyQuaternion(f.w0.clone().invert()), rad(a))); };
  for (const [k, sd] of [["L", 1], ["R", -1]]) for (const src of [F, F.one && F.one.side === sd ? F.one : null]) if (src)
    for (const part of ["MouthCorner", "Cheek", "Upperlip", "MouthBottom", "InnerEyebrow", "OuterEyebrow"]) move(k + part, src[part], sd);
  move("MUpperLip", F.UpperLipM); move("MBottomLip", F.BottomLipM);
  if (F.InnerEyebrow) move("MMiddleEyebrow", [0, F.InnerEyebrow[1] * .7, F.InnerEyebrow[2] * .5]);
  if (F.jaw) turnX("MJaw", F.jaw * 22);
  // eyelids slide over the eyeball: swing each one round the centre of the eye
  const lid = (n, e, a) => { const f = face[n], c = face[e]; if (!f || !c) return; turnX(n, a);
    const o = f.at.clone().sub(c.at), t = o.clone().applyAxisAngle(V3(1, 0, 0), rad(a)).sub(o); f.b.position.add(t.applyMatrix3(f.toLocal)); };
  for (const k of ["L", "R"]) { const c = F.lids || 0; lid(k + "EyeBlinkTop", k + "Eye", c * R.lidTop); lid(k + "EyeBlinkBottom", k + "Eye", -Math.max(0, c) * R.lidBot); }
  R.obj.updateMatrixWorld(true);
}
// turn the eyes (within what eyes can do) towards the lens, or where asked
function lookAt() {
  const R = subject && subject.userData.rig; if (!R || R.obj.parent !== subject) return;
  const head = R.head.getWorldQuaternion(new THREE.Quaternion()).multiply(R.headW0.clone().invert()), g = state.subject.gaze || (POSES[state.subject.pose] || {}).gaze || "camera";
  let yaw = 0, pitch = 0;
  if (g === "camera") {
    const c = state.camera, eye = R.eyes[0].getWorldPosition(V3()).add(R.eyes[1].getWorldPosition(V3())).multiplyScalar(.5);
    const d = V3(c.x, c.y, c.z).sub(eye).applyQuaternion(head.clone().invert());
    yaw = deg(Math.atan2(d.x, d.z)); pitch = deg(Math.atan2(d.y, Math.hypot(d.x, d.z)));
    if (Math.abs(yaw) > 62) yaw = pitch = 0;   // the camera is out of reach: look ahead
  } else { yaw = g === "left" ? -24 : g === "right" ? 24 : 0; pitch = g === "up" ? 16 : g === "down" ? -18 : 0; }
  yaw = clamp(yaw, -30, 30); pitch = clamp(pitch, -20, 18);
  const turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(rad(-pitch), rad(yaw), 0, "YXZ"));
  for (const n of ["LEye", "REye"]) {
    const f = R.face[n]; if (!f) continue;
    f.b.quaternion.copy(f.b.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(head.clone().multiply(turn).multiply(f.w0)));
    f.b.updateMatrixWorld(true);
  }
}

/* Products sit on a studio table */
const TY = .75;
function buildTable(g) {
  const mk = maker(g);
  g.userData.top = mk.mesh(new RoundedBoxGeometry(1.1, .04, .7, 3, .008), M.table, 0, TY - .02, 0);
  for (const [x, z] of [[-.5, -.3], [.5, -.3], [-.5, .3], [.5, .3]]) mk.limb(V3(x, 0, z), V3(x, TY - .04, z), .014, .014, M.metalBlk, false);
  return mk;
}
/* one of the designs in products.js, standing on the table */
const LEGACY = {};
const designOf = (type, v) => DESIGNS[type] && (DESIGNS[type][v] || DESIGNS[type].classic);
function buildDesign(type, v) {
  const d = designOf(type, v); if (!d.build) return LEGACY[type]();
  const g = new THREE.Group(); buildTable(g);
  const on = new THREE.Group(); on.position.y = TY; g.add(on);
  g.userData.aim = d.build({ ...maker(on), group: on }, M).add(V3(0, TY, 0));
  return g;
}
function buildFood() {
  const g = new THREE.Group(), { mesh } = buildTable(g);
  const prof = [[0, 0], [.08, 0], [.1, .004], [.125, .016], [.132, .02], [.13, .022], [.12, .014], [.09, .008], [0, .008]].map(([r, y]) => new THREE.Vector2(r, y));
  mesh(new THREE.LatheGeometry(prof, 64), M.ceramic, 0, TY, 0);
  let y = TY + .008;
  const layer = (geo, mat, hgt) => { mesh(geo, mat, 0, y + hgt / 2, 0); y += hgt; };
  layer(new THREE.CylinderGeometry(.054, .05, .02, 48), M.bun, .02);
  layer(new THREE.CylinderGeometry(.06, .06, .006, 48), M.lettuce, .006);
  layer(new THREE.CylinderGeometry(.058, .057, .018, 48), M.patty, .018);
  mesh(new THREE.BoxGeometry(.1, .004, .1), M.cheese, 0, y + .002, 0, m => m.rotation.y = .5); y += .004;
  layer(new THREE.CylinderGeometry(.05, .05, .008, 48), M.tomato, .008);
  const dome = mesh(new THREE.SphereGeometry(.057, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), M.bun, 0, y, 0);
  dome.scale.y = .72;
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4, r = .012 + .036 * Math.sqrt((i + .5) / 26), py = Math.sqrt(Math.max(0, .057 * .057 - r * r)) * .72;
    mesh(new THREE.SphereGeometry(1, 8, 6), M.seed, Math.cos(a) * r, y + py + .001, Math.sin(a) * r, m => { m.scale.set(.0028, .0012, .0016); m.rotation.y = a; m.castShadow = false; });
  }
  g.userData.aim = V3(0, TY + .05, 0);
  return g;
}

/* Your own product: a 3D file (GLB, glTF, OBJ, STL) or a cut-out photo (PNG), stood on the table at its real height.
   The file itself stays on this device, in the browser's own storage (IndexedDB). */
const FINISHES = {
  own:   { label: "As modelled" },
  satin: { label: "Satin grey",   mat: new THREE.MeshPhysicalMaterial({ color: 0x9a9a9a, roughness: .45, clearcoat: .3 }) },
  black: { label: "Gloss black",  mat: new THREE.MeshPhysicalMaterial({ color: 0x0c0c0d, roughness: .12, clearcoat: 1, clearcoatRoughness: .05 }) },
  white: { label: "Matte white",  mat: new THREE.MeshStandardMaterial({ color: 0xe8e6e2, roughness: .85 }) },
  metal: { label: "Polished metal", mat: new THREE.MeshStandardMaterial({ color: 0xd6d6d8, metalness: 1, roughness: .12 }) },
  gold:  { label: "Gold",         mat: new THREE.MeshStandardMaterial({ color: 0xe3b75c, metalness: 1, roughness: .18 }) },
  glass: { label: "Clear glass",  mat: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .02, transmission: 1, thickness: .01, ior: 1.5, transparent: true }) },
};
Object.values(FINISHES).forEach(f => f.mat && GLOSSY_MATS.push(f.mat));
const idb = (() => {
  let db;
  const open = () => db || (db = new Promise((res, rej) => { const r = indexedDB.open("ksr-planner", 1); r.onupgradeneeded = () => r.result.createObjectStore("files"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
  const run = (mode, fn) => open().then(d => new Promise((res, rej) => { const t = d.transaction("files", mode), q = fn(t.objectStore("files")); t.oncomplete = () => res(q && q.result); t.onerror = t.onabort = () => rej(t.error); }));
  return { get: k => run("readonly", st => st.get(k)), put: (k, v) => run("readwrite", st => st.put(v, k)), del: k => run("readwrite", st => st.delete(k)) };
})();
const CUSTOM_EXT = ["glb", "gltf", "obj", "stl", "png", "webp", "jpg", "jpeg"];
let customAsset = null, customLoading = null;
async function parseCustom(rec) {
  const ext = rec.name.split(".").pop().toLowerCase();
  if (["png", "webp", "jpg", "jpeg"].includes(ext)) {
    const bmp = await createImageBitmap(new Blob([rec.data], { type: rec.type || "image/" + ext }), { imageOrientation: "flipY" });
    const tex = new THREE.Texture(bmp); tex.colorSpace = THREE.SRGBColorSpace; tex.flipY = false; tex.anisotropy = 8; tex.needsUpdate = true;
    return { kind: "photo", texture: tex, aspect: bmp.width / bmp.height };
  }
  let obj, hasMats = false;
  if (ext === "glb" || ext === "gltf") {
    const [{ GLTFLoader }, { DRACOLoader }, { MeshoptDecoder }] = await Promise.all([import("three/addons/loaders/GLTFLoader.js"), import("three/addons/loaders/DRACOLoader.js"), import("three/addons/libs/meshopt_decoder.module.js")]);
    const ld = new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.6/")).setMeshoptDecoder(MeshoptDecoder);
    obj = (await ld.parseAsync(ext === "gltf" ? new TextDecoder().decode(rec.data) : rec.data, "")).scene; hasMats = true;
  } else if (ext === "obj") {
    const { OBJLoader } = await import("three/addons/loaders/OBJLoader.js");
    obj = new OBJLoader().parse(new TextDecoder().decode(rec.data));
  } else if (ext === "stl") {
    const { STLLoader } = await import("three/addons/loaders/STLLoader.js");
    const geo = new STLLoader().parse(rec.data); geo.computeVertexNormals();
    obj = new THREE.Mesh(geo, FINISHES.satin.mat);
  } else throw new Error("That file type isn't supported");
  let n = 0;
  obj.traverse(m => { if (!m.isMesh) return; n++; m.userData.keepGeo = true;
    (Array.isArray(m.material) ? m.material : [m.material]).forEach(mt => { if (mt && "envMap" in mt && !mt.envMap) { mt.envMap = cubeFull.texture; mt.envMapIntensity = 1; } }); });
  if (!n) throw new Error("No shapes found in that file");
  const size = new THREE.Box3().setFromObject(obj).getSize(V3());
  return { kind: "model", object: obj, hasMats, size };
}
function loadCustom(key) {
  if (!key || (customLoading && customLoading.key === key)) return;
  const job = customLoading = { key };
  idb.get(key).then(rec => { if (!rec) throw new Error("The product file is no longer on this device"); return parseCustom(rec); })
    .then(a => { if (customLoading !== job) return; customAsset = { ...a, key }; customLoading = null;
      if (state.subject.type === "custom") { subject.userData.type = null; syncScene(); updateLighting(); envDirty = dirty = true; renderPanels(); } })
    .catch(e => { if (customLoading === job) customLoading = null; toast(e.message || "Couldn't open that file"); });
}
// a sensible starting scale from the file's own units (millimetres, centimetres or metres)
function guessUnit(a) { const m = Math.max(a.size.x, a.size.y, a.size.z); return m > 20 ? .001 : m > 2 ? .01 : 1; }
async function importProduct(file) {
  const ext = file.name.split(".").pop().toLowerCase();
  if (!CUSTOM_EXT.includes(ext)) return toast("Use a GLB, glTF, OBJ or STL file, or a PNG photo");
  if (file.size > 60e6) return toast("That file is over 60 MB; try a lighter version");
  toast("Opening " + file.name + "…");
  try {
    const rec = { name: file.name, type: file.type, data: await file.arrayBuffer() };
    const a = await parseCustom(rec), key = "p" + Date.now().toString(36);
    await idb.put(key, rec);
    const old = state.subject.custom && state.subject.custom.key;
    customAsset = { ...a, key };
    state.subject.custom = { key, name: file.name.replace(/\.[^.]+$/, ""), kind: a.kind, height: a.kind === "photo" ? 20 : clamp(Math.round(a.size.y * guessUnit(a) * 100), 1, 150), unit: a.kind === "photo" ? 0 : guessUnit(a), finish: a.kind === "model" && !a.hasMats ? "satin" : "own", upX: 0, upZ: 0 };
    if (subject) subject.userData.type = null;   // rebuild even if a product of your own is already on the table
    chooseSubject("custom");
    if (old && old !== key) idb.del(old).catch(() => {});
  } catch (e) { toast(e.message || "Couldn't open that file"); }
}
function pickProductFile() {
  const inp = document.createElement("input"); inp.type = "file"; inp.accept = CUSTOM_EXT.map(e => "." + e).join(",");
  inp.onchange = () => inp.files[0] && importProduct(inp.files[0]); inp.click();
}
const customH = () => clamp((state.subject.custom && state.subject.custom.height) || 15, 1, 150) / 100;
function customCam() { const h = customH(); return { focal: 100, x: 0, y: TY + h * .5, z: Math.max(.3, h * 6.4), tilt: 0, format: "4:5" }; }
function buildCustom() {
  const g = new THREE.Group(); buildTable(g);
  const c = state.subject.custom || {};
  let h = customH();
  if (customAsset && customAsset.key === c.key) {
    if (customAsset.kind === "photo") {
      const tex = customAsset.texture, w = h * customAsset.aspect;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: .6, alphaTest: .5, side: THREE.DoubleSide }));
      m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: .5 });
      m.position.set(0, TY + h / 2 + .001, 0); m.castShadow = m.receiveShadow = true; g.add(m);
    } else {
      const o = customAsset.object.clone(true), pivot = new THREE.Group();
      pivot.add(o); pivot.rotation.set(rad(c.upX || 0), 0, rad(c.upZ || 0)); pivot.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(pivot), size = box.getSize(V3()), ctr = box.getCenter(V3());
      // the file keeps its real scale when it is turned; the height follows from it
      const k = c.unit > 0 ? c.unit : h / Math.max(size.y, 1e-6), holder = new THREE.Group();
      c.unit = k; c.height = clamp(+(size.y * k * 100).toFixed(1), 1, 150); h = c.height / 100;
      holder.add(pivot); holder.scale.setScalar(k); holder.position.set(-ctr.x * k, TY - box.min.y * k, -ctr.z * k); g.add(holder);
      const fin = FINISHES[c.finish] && c.finish !== "own" ? FINISHES[c.finish].mat : null;
      o.traverse(m => { if (!m.isMesh) return; m.castShadow = m.receiveShadow = true; if (fin) m.material = fin; });
    }
  } else {
    const m = new THREE.Mesh(new RoundedBoxGeometry(Math.min(.12, h * .5), h, Math.min(.12, h * .5), 3, .008), FINISHES.satin.mat);
    m.position.set(0, TY + h / 2, 0); m.castShadow = m.receiveShadow = true; g.add(m);
    if (c.key) loadCustom(c.key);
  }
  g.userData.aim = V3(0, TY + h * .5, 0);
  return g;
}

LEGACY.food = buildFood;
const SUBJECTS = {
  model:     { label: "Female model",   kind: "person",  build: () => buildModel("female"), preset: "loop",
               cam: { focal: 85, x: 0, y: 1.6, z: 2.1, tilt: -.12, format: "4:5" } },
  male:      { label: "Male model",     kind: "person",  build: () => buildModel("male"), preset: "loop",
               cam: { focal: 85, x: 0, y: 1.66, z: 2.15, tilt: -.12, format: "4:5" } },
  watch:     { label: "Watch",          kind: "product", build: v => buildDesign("watch", v),     table: "black", preset: "watch", cam: { focal: 100, x: 0, y: .85, z: .36,  tilt: 0, format: "1:1" } },
  perfume:   { label: "Perfume bottle", kind: "product", build: v => buildDesign("perfume", v),   table: "white", preset: "sunglass", cam: { focal: 100, x: 0, y: .83, z: .62, tilt: .005, format: "4:5" } },
  jewellery: { label: "Jewellery",      kind: "product", build: v => buildDesign("jewellery", v), table: "black", preset: "jewel", cam: { focal: 100, x: 0, y: .83, z: .16, tilt: 0, format: "1:1" } },
  food:      { label: "Food",           kind: "product", build: v => buildDesign("food", v),      table: "wood",  preset: "food",  cam: { focal: 85, x: 0, y: 1.32, z: .82, tilt: 0, format: "4:5" } },
  custom:    { label: "Your own product", kind: "product", build: buildCustom, table: "white", preset: "clean", cam: { focal: 100, x: 0, y: .82, z: .96, tilt: 0, format: "4:5" } },
};
// the camera, table and starting light of a product: the design's own, or its category's
const setupOf = (type, v) => { const S = SUBJECTS[type], d = designOf(type, v) || {}; return { ...S, ...d, table: d.table || S.table, preset: d.preset || S.preset, cam: { ...S.cam, ...d.cam }, k: d.k || 1 }; };
const subjectName = s => s.type === "custom" && s.custom ? s.custom.name : (designOf(s.type, s.variant) || SUBJECTS[s.type]).label;
const kindOf = t => (SUBJECTS[t] || SUBJECTS.model).kind;
let subject = null;

/* =========================================================================
   State
   ========================================================================= */
const DEFAULT_CAMERA = { x: 0, y: 1.6, z: 3.4, tilt: 0, focal: 85, N: 8, t: 1 / 125, iso: 100, format: "4:5" };
let state = {
  brand: "godox",
  subject: { type: "model", turn: 0, pose: "front", skin: "#b07a5a", cloth: "#8e8a84", table: "black" },
  backdrop: { color: "#3a3a3c", spill: 15 },
  camera: { ...DEFAULT_CAMERA },
  lights: [],
};
let selected = null;
let solo = null;
let viewMode = "studio";
let showLabels = true, showBeams = false;
let dirty = true, envDirty = true;      // the scene changed
let moved = false, redraw = false;      // only the viewpoint moved · only the handles or labels changed
const mainPic = new Picture(isMobile() ? 14 : 20), shotPic = new Picture(isMobile() ? 12 : 16);

const aimPoint = () => subject ? subject.userData.aim.clone().applyAxisAngle(V3(0, 1, 0), rad(state.subject.turn)) : V3(0, 1.2, 0);
const backdropAim = l => V3(clamp(l.x * .25, -2, 2), 1.3, SWEEP.back + .05);
// Feathering: swing the light past the subject so its softer edge does the lighting
function featherAim(d, target) {
  if (!d.feather) return target;
  const L = V3(d.x, d.y, d.z), v = target.clone().sub(L);
  return L.add(v.applyAxisAngle(V3(0, 1, 0), rad(d.feather)));
}

/* =========================================================================
   Fixtures (the 3D light objects)
   ========================================================================= */
const fixtures = new Map();
const headMats = {
  godox: new THREE.MeshStandardMaterial({ color: 0x5a5a60, metalness: .1, roughness: .5 }),
  elinchrom: new THREE.MeshStandardMaterial({ color: 0x48484c, metalness: .1, roughness: .45 }),
};
const ringGrey = new THREE.MeshStandardMaterial({ color: 0x8d8d8f, metalness: .8, roughness: .3 });
const fabricMat = new THREE.MeshStandardMaterial({ color: 0x3c3c41, roughness: .95, side: THREE.DoubleSide });
const silverMat = new THREE.MeshStandardMaterial({ color: 0xdddddd, metalness: .9, roughness: .3, side: THREE.DoubleSide });
const ringMat = new THREE.MeshBasicMaterial({ color: 0xe0102f, transparent: true, opacity: .95, depthWrite: false, toneMapped: false });
const REFL_MATS = {
  white:  new THREE.MeshStandardMaterial({ color: 0xf0f0ee, roughness: .9, side: THREE.DoubleSide }),
  silver: new THREE.MeshStandardMaterial({ color: 0xe8e8e8, metalness: .85, roughness: .28, side: THREE.DoubleSide }),
  gold:   new THREE.MeshStandardMaterial({ color: 0xd9aa55, metalness: .85, roughness: .3, side: THREE.DoubleSide }),
  black:  new THREE.MeshStandardMaterial({ color: 0x080808, roughness: 1, side: THREE.DoubleSide }),
};

const GOBO_Z = .2;   // how far in front of the lens the pattern plate sits
// The honeycomb itself: black six-sided cells. They are deep tubes, so from the side you see only their black walls, not the light.
const HONEYCOMB = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { cell: { value: .035 } },
  vertexShader: "varying vec2 p; varying vec3 n, v; void main() { p = position.xy; vec4 q = modelViewMatrix * vec4( position, 1.0 ); n = normalMatrix * normal; v = - q.xyz; gl_Position = projectionMatrix * q; }",
  fragmentShader: `uniform float cell; varying vec2 p; varying vec3 n, v;
    void main() {
      vec2 s = vec2( 1.0, 1.7320508 ), u = p / cell, a = mod( u, s ) - s * 0.5, b = mod( u - s * 0.5, s ) - s * 0.5, g = abs( dot( a, a ) < dot( b, b ) ? a : b );
      float edge = 0.5 - max( dot( g, vec2( 0.5, 0.8660254 ) ), g.x ), w = fwidth( u.x ) + 0.0001;
      float wall = mix( 1.0 - smoothstep( 0.05, 0.05 + w, edge ), 0.2, smoothstep( 0.35, 0.9, w ) );   // too far away to see single cells: an even tint
      float c = dot( normalize( n ), normalize( v ) );
      gl_FragColor = vec4( vec3( 0.004 ), max( wall, ( cell < 0.02 ? 1.0 : 0.985 ) * ( 1.0 - smoothstep( 0.72, 0.94, c ) ) ) );
    }` });
const HONEYCOMB_SMALL = HONEYCOMB.clone(); HONEYCOMB_SMALL.uniforms.cell.value = .014;
function makeFixtureMesh(d) {
  const S = spec(d), w = S.w, h = S.h, dp = S.depth;
  const g = new THREE.Group(), panels = [];
  const emit = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  const m = (geo, mat, setup) => { const o = new THREE.Mesh(geo, mat); setup && setup(o); g.add(o); return o; };
  const brand = isRefl(d) ? null : HEADS[d.head].brand;
  const strobe = z => {   // the flash head itself, behind the modifier
    if (brand === "godox") {
      m(new RoundedBoxGeometry(.13, .14, .27, 3, .025), headMats.godox, o => o.position.z = z - .135);
      m(new THREE.CylinderGeometry(.07, .07, .03, 32), ringGrey, o => { o.rotation.x = Math.PI / 2; o.position.z = z; });
    } else {
      m(new THREE.CylinderGeometry(.07, .075, .26, 32), headMats.elinchrom, o => { o.rotation.x = Math.PI / 2; o.position.z = z - .13; });
      m(new THREE.TorusGeometry(.072, .008, 8, 32), ringGrey, o => o.position.z = z - .02);
    }
  };
  if (S.geom === "softbox" || S.geom === "strip") {
    const body = new THREE.CylinderGeometry(.12 / Math.SQRT2, 1 / Math.SQRT2, dp, 4, 1, true);
    body.rotateY(Math.PI / 4); body.rotateX(-Math.PI / 2); body.scale(w, h, 1); body.translate(0, 0, -dp / 2);
    m(body, fabricMat);
    panels.push(m(new THREE.PlaneGeometry(w * .985, h * .985), emit, o => o.position.z = -.004));
    strobe(-dp);
  } else if (S.geom === "octa") {
    const body = new THREE.CylinderGeometry(.1, w / 2 / Math.cos(Math.PI / 8), dp, 8, 1, true);
    body.rotateX(-Math.PI / 2); body.translate(0, 0, -dp / 2);
    m(body, fabricMat);
    panels.push(m(new THREE.CircleGeometry(w / 2 * .985, 8), emit, o => { o.rotation.z = Math.PI / 8; o.position.z = -.004; }));
    strobe(-dp);
  } else if (S.geom === "dish") {
    const body = new THREE.CylinderGeometry(.07, w / 2, dp, 40, 1, true); body.rotateX(-Math.PI / 2); body.translate(0, 0, -dp / 2);
    m(body, silverMat);
    panels.push(m(new THREE.RingGeometry(w * .17, w / 2 * .97, 40), emit, o => o.position.z = -.02));
    m(new THREE.CircleGeometry(w * .16, 32), silverMat, o => o.position.z = .005);
    strobe(-dp);
  } else if (S.geom === "umbrella") {
    const R = w / 2 / Math.sin(1.0);
    const dome = new THREE.SphereGeometry(R, 40, 12, 0, Math.PI * 2, 0, 1.0); dome.rotateX(Math.PI / 2); dome.translate(0, 0, -R);
    panels.push(m(dome, emit));
    m(new THREE.CylinderGeometry(.006, .006, .7, 8), M.stand, o => { o.rotation.x = Math.PI / 2; o.position.z = -.3; });
    strobe(-R * .5 - .1);
  } else if (S.geom === "bare") {
    const refl = new THREE.CylinderGeometry(.05, .095, .11, 32, 1, true); refl.rotateX(-Math.PI / 2); refl.translate(0, 0, -.055);
    m(refl, silverMat);
    panels.push(m(new THREE.CircleGeometry(.09, 32), emit, o => o.position.z = -.03));
    strobe(-.11);
  } else if (S.geom === "snoot") {
    const tube = new THREE.CylinderGeometry(.03, .065, dp, 32, 1, true); tube.rotateX(-Math.PI / 2); tube.translate(0, 0, -dp / 2);
    m(tube, fabricMat);
    panels.push(m(new THREE.CircleGeometry(.028, 24), emit, o => o.position.z = -.005));
    strobe(-dp);
  } else if (S.geom === "projector") {
    const tube = new THREE.CylinderGeometry(.05, .06, dp, 32, 1, true); tube.rotateX(-Math.PI / 2); tube.translate(0, 0, -dp / 2);
    m(tube, headMats.elinchrom);
    m(new THREE.TorusGeometry(.05, .006, 8, 32), ringGrey);
    panels.push(m(new THREE.CircleGeometry(.045, 32), emit, o => o.position.z = -.01));
    strobe(-dp);
    if (GOBOS[d.gobo]) {   // the cut-out plate slides in front of the lens; its real shadow makes the pattern
      const half = Math.tan(rad(S.half)) * GOBO_Z * 1.12 + .01;
      const plate = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide, map: goboTexture(d.gobo, d.gsize || 1), alphaTest: .5 });
      m(new THREE.PlaneGeometry(half * 2, half * 2), plate, o => { o.position.z = GOBO_Z; o.rotation.z = rad(d.grot || 0); o.castShadow = true; o.userData.casts = true; });
      m(new THREE.BoxGeometry(.012, .012, GOBO_Z), M.metalBlk, o => o.position.set(0, -.05, GOBO_Z / 2));
    }
  } else if (S.geom === "flag" || S.geom === "scrim") {
    const p = m(new THREE.PlaneGeometry(w, h), S.geom === "flag" ? REFL_MATS.black : new THREE.MeshStandardMaterial({ color: 0xf2f2f0, roughness: 1, transparent: true, opacity: .62, side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0 }));
    p.castShadow = true; p.userData.casts = true; panels.push(p);
    for (const [x, y, fw, fh] of [[0, h / 2, w + .03, .03], [0, -h / 2, w + .03, .03], [w / 2, 0, .03, h], [-w / 2, 0, .03, h]]) m(new THREE.BoxGeometry(fw, fh, .02), M.metalBlk, o => o.position.set(x, y, -.005));
    if (S.geom === "scrim") g.userData.glow = p.material;
  } else if (S.geom === "vflat") {
    // two 1.2 × 2.4 m foam boards hinged at the back, opening towards the subject; white one side, black the other
    const white = new THREE.MeshStandardMaterial({ color: 0xf0f0ee, roughness: .95 }), black = REFL_MATS.black, edge = M.metalBlk;
    const inner = d.surface === "black" ? black : white, outer = d.surface === "black" ? white : black;
    for (const sd of [-1, 1]) m(new THREE.BoxGeometry(1.2, 2.4, .025), [edge, edge, edge, edge, inner, outer], o => {
      o.rotation.y = -sd * rad(45); o.position.set(sd * .6 * Math.SQRT1_2, 0, -.06); o.castShadow = true; o.userData.casts = true; panels.push(o); });
  } else if (S.geom === "reflector") {
    const disc = m(new THREE.CircleGeometry(w / 2, 48), REFL_MATS[d.surface] || REFL_MATS.white);
    disc.castShadow = true; disc.userData.casts = true;
    panels.push(disc);
    m(new THREE.TorusGeometry(w / 2, .008, 8, 64), M.metalBlk);
  }
  if (d.grid && S.grid && !isRefl(d)) {   // honeycomb grid over the front
    const small = S.geom === "bare", gm = small ? HONEYCOMB_SMALL : HONEYCOMB;
    m(S.geom === "octa" ? new THREE.CircleGeometry(w / 2, 8) : S.round ? new THREE.CircleGeometry(small ? .094 : w / 2, 48) : new THREE.PlaneGeometry(w, h), gm, o => { o.position.z = .006; if (S.geom === "octa") o.rotation.z = Math.PI / 8; });
  }
  return { group: g, panels, emit };
}

function makeStand() {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.014, .016, 1, 10), M.stand);
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(.011, .011, 1, 8), M.stand);
  const legs = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(.01, .01, .55, 8), M.stand);
    const a = i * Math.PI * 2 / 3;
    leg.position.set(Math.sin(a) * .2, .17, Math.cos(a) * .2);
    leg.rotation.set(Math.cos(a) * .9, 0, -Math.sin(a) * .9);
    legs.add(leg);
  }
  g.add(pole, boom, legs);
  return { group: g, pole, boom, legs };
}

class Fixture {
  constructor(data) {
    this.id = data.id;
    this.root = new THREE.Group();
    this.spot = new THREE.SpotLight(0xffffff, 0, 0, rad(60), 1, .1);
    this.spot.castShadow = true;
    this.spot.shadow.mapSize.set(2048, 2048);
    this.spot.shadow.camera.near = .1; this.spot.shadow.camera.far = 25;
    this.spot.shadow.autoUpdate = false; this.spot.shadow.needsUpdate = true;   // redrawn only when something that matters to it moves
    this.spot.position.set(0, 0, .02);   // SpotLight starts 1 m up by default: put it on the modifier's face
    this.spot.target = new THREE.Object3D();
    this.rect = new THREE.RectAreaLight(0xffffff, 0, 1, 1);
    this.rect.rotation.y = Math.PI;
    this.root.add(this.spot, this.rect);
    scene.add(this.root, this.spot.target);
    this.stand = makeStand();
    scene.add(this.stand.group);
    this.ring = new THREE.Mesh(new THREE.RingGeometry(.2, .24, 48), ringMat);
    this.ring.rotation.x = -Math.PI / 2; this.ring.layers.set(LAYER_HELPER); this.ring.visible = false;
    overlay.add(this.ring);
    this.beam = new THREE.Mesh((() => { const c = new THREE.ConeGeometry(1, 1, 40, 1, true); c.translate(0, -.5, 0); c.rotateX(-Math.PI / 2); return c; })(),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .07, depthWrite: false, depthTest: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    this.beam.layers.set(LAYER_HELPER);
    overlay.add(this.beam);
    this.label = document.createElement("div");
    this.label.className = "lbl";
    $("#labels").appendChild(this.label);
    this.key = "";
    this.sync(data);
  }
  sync(d) {
    this.d = d;
    const key = [d.head, d.mod, d.size, d.surface, d.grid, d.dim, d.gobo, d.grot, d.gsize, d.zoom].join("|");
    if (key !== this.key) {
      if (this.mesh) { this.root.remove(this.mesh.group); this.mesh.group.traverse(o => o.geometry && o.geometry.dispose()); }
      this.mesh = makeFixtureMesh(d);
      this.mesh.group.traverse(o => { if (o.isMesh) { o.userData.pick = { kind: "light", id: this.id }; if (!o.userData.casts) o.castShadow = false; } });
      this.root.add(this.mesh.group);
      this.key = key;
    }
    this.stand.group.traverse(o => { if (o.isMesh) { o.userData.pick = { kind: "light", id: this.id }; } });
    if (d.head === "vflat") d.y = 1.2;
    this.root.position.set(d.x, d.y, d.z);
    const aim = d.aim === "backdrop" ? backdropAim(d) : featherAim(d, aimPoint());
    this.aim = aim;
    this.root.lookAt(d.head === "vflat" ? V3(aim.x, d.y, aim.z) : aim);
    this.root.updateMatrixWorld();
    this.beam.position.copy(this.root.position); this.beam.quaternion.copy(this.root.quaternion);
    this.spot.target.position.copy(aim);
    this.spot.target.updateMatrixWorld();
    this.placeStand();
    this.ring.position.set(d.x, .006, d.z);
    this.label.textContent = d.name;
  }
  placeStand() {
    const d = this.d;
    this.stand.group.visible = d.head !== "vflat";
    if (d.head === "vflat") return;
    // stand straight down, or with a boom arm when the light hangs over the subject
    const sub = aimPoint(), dx = d.x - sub.x, dz = d.z - sub.z;
    const horiz = Math.hypot(dx, dz), st = this.stand;
    let bx = d.x, bz = d.z, boomLen = 0;
    const need = kindOf(state.subject.type) === "product" ? .7 : .9;
    const cam = state.camera, camAng = Math.atan2(cam.x - sub.x, cam.z - sub.z), camDist = Math.hypot(cam.x - sub.x, cam.z - sub.z);
    const ang0 = horiz > .05 ? Math.atan2(dx, dz) : camAng;
    let off = ang0 - camAng; off = Math.atan2(Math.sin(off), Math.cos(off));
    const inFront = Math.abs(off) < rad(30) && horiz < camDist;   // stand would sit between the camera and the subject
    if (horiz < need || inFront) {
      // boom arm: swing the stand out to the side (front lights) or well back (overhead/hair lights), out of shot
      let ang = inFront ? camAng + (off >= 0 ? 1 : -1) * rad(95) : ang0;
      const r = inFront ? Math.max(need + .5, horiz * .8 + .6) : need + .6;
      // behind the subject: swing the stand round until the picture's edge doesn't catch it
      const wide = Math.tan(rad(photoCam.fov) / 2) * photoCam.aspect, side = off >= 0 ? 1 : -1;
      for (let o = Math.abs(off); !inFront && o > rad(80); o -= rad(4)) { ang = camAng + side * o; if (r * Math.sin(o) > (camDist - r * Math.cos(o)) * wide + .15) break; }
      bx = sub.x + Math.sin(ang) * r; bz = sub.z + Math.cos(ang) * r;
      boomLen = Math.hypot(d.x - bx, d.z - bz);
    }
    st.group.position.set(bx, 0, bz);
    st.boom.visible = boomLen > 0;
    if (boomLen) {
      const reach = Math.max(.05, boomLen - .12);   // stop behind the head, never through the front of the modifier
      st.boom.scale.y = reach;
      st.boom.position.set((d.x - bx) / boomLen * reach / 2, d.y + .06, (d.z - bz) / boomLen * reach / 2);
      st.boom.quaternion.setFromUnitVectors(V3(0, 1, 0), V3(d.x - bx, 0, d.z - bz).normalize());
      st.pole.scale.y = d.y + .06; st.pole.position.y = (d.y + .06) / 2;
    } else {
      const topY = Math.max(.3, d.y - .12);
      st.pole.scale.y = topY; st.pole.position.y = topY / 2;
    }
  }
  dispose() {
    scene.remove(this.root, this.spot.target, this.stand.group); overlay.remove(this.ring, this.beam); this.beam.geometry.dispose();
    this.spot.dispose(); this.rect.dispose && this.rect.dispose();
    this.root.traverse(o => o.geometry && o.geometry.dispose());
    this.label.remove();
  }
}

/* Camera rig */
const rig = new THREE.Group();
{
  const body = new THREE.Mesh(new THREE.BoxGeometry(.15, .11, .09), headMats.elinchrom); body.position.z = -.05;
  const grip = new THREE.Mesh(new THREE.BoxGeometry(.04, .1, .07), headMats.elinchrom); grip.position.set(.07, -.005, -.03);
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(.036, .036, .11, 32), new THREE.MeshStandardMaterial({ color: 0x0c0c0c, roughness: .4 }));
  lens.rotation.x = Math.PI / 2; lens.position.z = .05;
  const glass = new THREE.Mesh(new THREE.CircleGeometry(.03, 32), new THREE.MeshStandardMaterial({ color: 0x0a1020, metalness: .5, roughness: .05 }));
  glass.position.z = .106;
  for (const o of [body, grip, lens, glass]) { o.userData.pick = { kind: "camera" }; rig.add(o); }
  scene.add(rig);
}
const rigStand = makeStand();
rigStand.group.traverse(o => { if (o.isMesh) o.userData.pick = { kind: "camera" }; });
rigStand.boom.visible = false;
scene.add(rigStand.group);
const rigRing = new THREE.Mesh(new THREE.RingGeometry(.2, .24, 48), ringMat);
rigRing.rotation.x = -Math.PI / 2; rigRing.layers.set(LAYER_HELPER); rigRing.visible = false; overlay.add(rigRing);
const camLabel = document.createElement("div"); camLabel.className = "lbl"; camLabel.textContent = "Camera"; $("#labels").appendChild(camLabel);

/* =========================================================================
   Light physics (everything is in exposure units: lux-seconds)
   ========================================================================= */
const isOn = d => solo ? d.id === solo : d.on;
const areaOf = S => S.round ? Math.PI * (S.w / 2) * (S.h / 2) : S.w * S.h;
const lum = hex => { const c = new THREE.Color(hex); return .2126 * c.r + .7152 * c.g + .0722 * c.b; };
// Light bouncing round the room: flash energy × average reflectance / (room surface × (1 − reflectance))
function roomBounce(list) {
  let flux = 0;
  for (const f of list) {
    if (!f.out || f.out.I <= 0 || isRefl(f.d)) continue;
    const S = spec(f.d);
    flux += S.soft && !(S.grid && f.d.grid) ? Math.PI * f.out.I : f.out.I * 2 * Math.PI * (1 - Math.cos(f.out.half));
  }
  const rho = .7 * .3 + .3 * lum(state.backdrop.color);
  return flux * rho / (120 * (1 - rho));
}

function computeOutput(d, actives) {
  const S = spec(d);
  const out = { I: 0, color: new THREE.Color(1, 1, 1), half: rad(S.half), pen: S.pen };
  if (S.grid && d.grid) { out.half = rad(S.geom === "bare" ? 12 : 20); out.pen = .85; }   // a grid narrows the beam with a soft edge
  if (!isOn(d)) return out;
  if (S.passive) {
    const P = V3(d.x, d.y, d.z), n = (d.aim === "backdrop" ? backdropAim(d) : featherAim(d, aimPoint())).clone().sub(P).normalize();
    let E = 0;
    if (d.head === "flag") return out;   // a flag only blocks
    if (d.head === "scrim") {
      // light shone through the silk from behind: the whole frame becomes one big, soft, dimmer source
      const back = n.clone().negate();
      const col = new THREE.Color(0, 0, 0);
      for (const a of actives) { const e = illuminance(a, P, back, d.id); E += e; col.add(a.out.color.clone().multiplyScalar(e)); }
      out.I = (SILKS[d.silk] || SILKS.full).tau * E / Math.PI * areaOf(S);
      if (E > 0) out.color.copy(col.multiplyScalar(1 / E));
      return out;
    }
    const Sf = SURFACES[d.head === "vflat" ? (d.surface === "black" ? "black" : "white") : d.surface || "white"];
    // a reflector is angled halfway between the light and the subject, as you would hold it on set; a V-flat just faces the subject
    const col = new THREE.Color(0, 0, 0);
    for (const a of actives) { const b = d.head === "vflat" ? n : V3(a.d.x, a.d.y, a.d.z).sub(P).normalize().add(n).normalize(); const e = illuminance(a, P, b, d.id); E += e; col.add(a.out.color.clone().multiplyScalar(e)); }
    out.I = Sf.rho * (d.head === "vflat" ? 1.2 : Sf.gain) * E / Math.PI * areaOf(S);
    out.color.setRGB(...Sf.tint);
    if (E > 0) out.color.multiply(col.multiplyScalar(1 / E));
    return out;
  }
  out.I = cdsOf(d);
  const G = GELS[d.gel];
  if (G && G.rgb) { out.I *= G.t; out.color.setRGB(...gelTint(d.gel)); }
  return out;
}

// Does the straight line from A to B pass through grip panel b (a flag, scrim, V-flat or reflector)?
function crosses(b, A, B) {
  const S = spec(b.d), q = b.root.quaternion, C = b.root.position, N = V3(0, 0, 1).applyQuaternion(q);
  const AB = B.clone().sub(A), den = AB.dot(N);
  if (Math.abs(den) < 1e-6) return false;
  const t = C.clone().sub(A).dot(N) / den;
  if (t <= .002 || t >= .998) return false;
  const Q = A.clone().addScaledVector(AB, t).sub(C);
  const u = Q.dot(V3(1, 0, 0).applyQuaternion(q)), v = Q.dot(V3(0, 1, 0).applyQuaternion(q));
  return S.round ? u * u + v * v < (S.w / 2) ** 2 : Math.abs(u) < S.w / 2 && Math.abs(v) < S.h / 2;
}
// Share of a light's face that can't see point P because grip is in the way (5 points across the face)
const FACE_PTS = [[0, 0], [.35, .35], [-.35, .35], [.35, -.35], [-.35, -.35]];
function blocked(f, P, skip) {
  const bl = state.lights.filter(d => isRefl(d) && isOn(d) && d.id !== f.d.id && d.id !== skip).map(d => fixtures.get(d.id)).filter(Boolean);
  if (!bl.length) return 0;
  const S = spec(f.d), q = f.root.quaternion, R = V3(1, 0, 0).applyQuaternion(q), U = V3(0, 1, 0).applyQuaternion(q);
  let hit = 0;
  for (const [u, v] of FACE_PTS) { const A = f.root.position.clone().addScaledVector(R, u * S.w).addScaledVector(U, v * S.h); if (bl.some(b => crosses(b, A, P))) hit++; }
  return hit / FACE_PTS.length;
}
function illuminance(f, P, n, skip) {
  const d = f.d, o = f.out;
  if (!o || o.I <= 0) return 0;
  const S = spec(d);
  const L = V3(d.x, d.y, d.z);
  const toP = P.clone().sub(L); const dist = Math.max(.03, toP.length()); toP.multiplyScalar(1 / dist);
  const axis = f.aim.clone().sub(L).normalize();
  const cosA = toP.dot(axis);
  const att = smooth(Math.cos(o.half), Math.cos(o.half * (1 - o.pen)), cosA);
  const inc = Math.max(0, -toP.dot(n));
  // a big source close up doesn't follow the bare-bulb inverse-square law: a disc of area A gives E = I / (d² + A/π)
  const e = o.I * att * inc / (dist * dist + areaOf(S) / Math.PI);
  return e > 0 ? e * (1 - blocked(f, P, skip)) : 0;
}

/* The engine rebuilds every surface when the number of lights changes, which freezes the page for a moment.
   Keeping spare, switched-off lights ready (4, then 8) means adding one is instant. */
const spares = [];
let castV = 0;
let warm = 0;
function fillSlots(used, total = used <= 4 ? 4 : used <= 8 ? 8 : used) {
  const want = total - used;
  while (spares.length < want) {
    const spot = new THREE.SpotLight(0xffffff, 0, 0, .1, 1, .1); spot.castShadow = true; spot.shadow.mapSize.set(4, 4); spot.shadow.autoUpdate = false; spot.shadow.needsUpdate = true;
    const rect = new THREE.RectAreaLight(0xffffff, 0, .1, .1); spot.position.y = rect.position.y = -50; spot.target.position.y = -60; spot.target.updateMatrixWorld();
    spares.push({ spot, rect });
  }
  spares.forEach((p, i) => { if (i < want) scene.add(p.spot, p.rect); else scene.remove(p.spot, p.rect); });
}
// have the graphics chip build every surface without holding up the page
function prepare() {
  const old = renderer.getRenderTarget(); renderer.setRenderTarget(mainPic.one);
  const p = renderer.compileAsync(scene, photoCam); renderer.setRenderTarget(old); return p;
}
// get the 8-light version of every surface ready in the background, so the fifth light doesn't make you wait
async function warmUp() {
  if (warm || state.lights.length > 4) return; warm = 1;
  try {
    const used = fixtures.size;
    fillSlots(used, 8); const ready = prepare(); fillSlots(used);
    await ready;
  } catch (e) { console.warn("warm-up skipped", e); }
  warm = 2;
}
let lastMeter = null, bounce = 0;
function updateLighting() {
  const list = state.lights.map(d => fixtures.get(d.id)).filter(Boolean);
  const actives = list.filter(f => !isRefl(f.d));
  for (const f of actives) f.out = computeOutput(f.d, []);
  for (const f of list) if (isRefl(f.d)) f.out = computeOutput(f.d, actives);
  fillSlots(list.length);
  // everything that throws a shadow, other than the lights' own parts: when any of it changes, every light's shadow is redrawn
  const casters = castV + "|" + state.subject.turn + "|" + list.filter(f => isRefl(f.d)).map(f => [f.d.x, f.d.y, f.d.z, f.key, isOn(f.d), ...f.aim.toArray()].map(v => typeof v === "number" ? v.toFixed(3) : v).join()).join(";");
  const small = kindOf(state.subject.type) === "product";
  list.forEach((f, i) => {
    const d = f.d, S = spec(d), o = f.out, soft = S.soft, A = areaOf(S), sh = f.spot.shadow;
    const dist = Math.max(.1, f.aim.distanceTo(f.root.position));
    f.spot.color.copy(o.color); f.rect.color.copy(o.color);
    f.spot.intensity = o.I;
    // the real size of the source: it sets how far the light wraps round, how soft the shadows get and how it falls off (optics.js)
    const r = S.geom === "projector" ? .0004 + .016 * ((d.gsoft ?? 12) / 100) ** 1.6 : Math.sqrt(A / Math.PI);
    f.spot.decay = soft ? -r : r;
    f.spot.angle = o.half; f.spot.penumbra = o.pen;
    // aim the shadow map at the subject and what is round it, not the whole beam, so small shadows such as the nose's keep their detail
    const fov = d.gobo ? 2 * o.half : Math.min(2 * Math.atan((small ? .4 : 1.7) / dist), 2 * o.half, rad(150));
    sh.focus = clamp(fov / (2 * o.half), .05, 1);
    const n = sh.camera.near = Math.min(small ? .05 : .1, dist * .3), far = sh.camera.far;
    sh.radius = r / (2 * Math.tan(fov / 2)) * (far - n) / (far * n);
    sh.bias = -n * (small ? .0012 : .009) / (dist * dist);
    sh.normalBias = small ? .0004 : .007;
    f.spot.castShadow = i < 8;
    f.mesh.group.traverse(m => { if (m.userData.casts) m.castShadow = isOn(d); });
    const key = [d.x, d.y, d.z, ...f.aim.toArray(), sh.focus, o.half, n, r].map(v => v.toFixed(4)).join() + f.key + casters;
    if (o.I > 0 && key !== f.shadowKey) { f.shadowKey = key; sh.needsUpdate = true; sh.camera.updateProjectionMatrix(); }
    f.rect.width = S.round ? Math.sqrt(A) : S.w; f.rect.height = S.round ? Math.sqrt(A) : S.h;
    f.rect.intensity = soft && o.I > 0 ? o.I / A * (1 - blocked(f, f.aim)) : 0;
    if (f.mesh.group.userData.glow) f.mesh.group.userData.glow.emissiveIntensity = isOn(d) && o.I > 0 ? o.I / A * .5 : 0;
    const nits = o.I > 0 ? o.I / A : 0;
    if (!S.passive) { if (isOn(d) && nits > 0) f.mesh.emit.color.copy(o.color).multiplyScalar(nits); else f.mesh.emit.color.setRGB(.02, .02, .02); }
    const len = Math.min(dist * 1.1, 4.5), half = Math.min(o.half, rad(62));
    f.beam.scale.set(Math.tan(half) * len, Math.tan(half) * len, len);
    f.beam.material.color.copy(o.color).multiplyScalar(isOn(d) ? .9 : .15);
    f.beam.visible = showBeams && isOn(d) && !S.passive;
    f.label.classList.toggle("off", !isOn(d));
  });
  const c = state.camera;
  bounce = roomBounce(list);
  // negative fill: black flags and boards near the subject soak up part of the light bouncing round the room
  const P0 = aimPoint();
  let neg = 0;
  for (const f of list) if (isOn(f.d) && blocksOnly(f.d)) { const S = spec(f.d), dd = Math.max(.3, f.root.position.distanceTo(P0)); neg += areaOf(S) / (dd * dd) / (2 * Math.PI); }
  bounce *= 1 - clamp(neg, 0, .6);
  hemi.intensity = state.backdrop.spill * c.t + bounce;   // room light (only while the shutter is open) + flash bouncing off the walls
  renderer.toneMappingExposure = Math.PI * c.iso / (250 * c.N * c.N);
  throwLight(list);
  lastMeter = meter();
  updateMeterUI();
  dirty = true; envDirty = true;
}

// the light each flash sends through a glass bottle on to the table (glass.js works out where it lands)
function throwLight(list) {
  const b = subject && subject.userData.bottle; if (!b) { setCaustics(null); return; }
  const P = aimPoint();
  setCaustics(b, list.filter(f => f.out.I > 0 && f.d.aim !== "backdrop").map(f => {
    const S = spec(f.d), q = f.root.quaternion, dir = f.aim.clone().sub(f.root.position), D = f.root.position.distanceTo(P), soft = S.soft;
    dir.normalize();
    const pr = S.geom === "projector", hw = pr ? .006 : S.w / 2, hh = pr ? .006 : S.h / 2, I = f.out.I * (1 - blocked(f, P));
    return { pos: f.root.position.clone(), ax: V3(hw, 0, 0).applyQuaternion(q), ay: V3(0, hh, 0).applyQuaternion(q), dir, half: f.out.half, pen: Math.max(.05, f.out.pen), I, color: f.out.color, disc: !soft || S.round, w: I / (D * D) };
  }).filter(l => l.w > 0));
}

// Flash meter at the subject, dome pointed at the camera
function meter() {
  const P = aimPoint(), cam = V3(state.camera.x, state.camera.y, state.camera.z);
  const n = cam.clone().sub(P).normalize();
  const list = state.lights.map(d => fixtures.get(d.id)).filter(f => f && f.out);
  let E = state.backdrop.spill * state.camera.t + bounce;
  const per = [];
  for (const f of list) {
    const toL = V3(f.d.x, f.d.y, f.d.z).sub(P).normalize();
    const eOwn = illuminance(f, P, toL);
    const e = eOwn * (1 + toL.dot(n)) / 2; E += e;
    per.push({ f, e, eOwn, front: toL.dot(n) > 0 });
  }
  const c = state.camera;
  const ideal = Math.sqrt(Math.max(1e-9, E * c.iso / 250));
  const ev = Math.log2(Math.max(1e-9, E * c.iso / (250 * c.N * c.N)));
  const own = per.filter(p => p.eOwn > .01 && p.front).sort((a, b) => b.eOwn - a.eOwn);
  return { E, ideal, ev, per, key: own[0], fill: own[1] };
}
// which piece of grip sits right across a light's path to the subject, if any
function blockedBy(f) {
  const P = aimPoint();
  for (const d of state.lights) { if (!isRefl(d) || !isOn(d) || d.id === f.d.id) continue; const b = fixtures.get(d.id); if (b && crosses(b, f.root.position, P)) return d.head; }
  return null;
}
const fOf = (H, d) => { if (d && d.aim === "backdrop") return "on backdrop"; if (d && blocksOnly(d)) return "blocks light";
  if (d && H < .01 && !isRefl(d)) { const f = fixtures.get(d.id), by = f && blockedBy(f); if (by) return by === "scrim" ? "through the scrim" : by === "reflector" ? "blocked by a reflector" : "flagged off"; } const n = Math.sqrt(H * state.camera.iso / 250); return n < 1 ? "barely reaches" : "f/" + nearestStop(n); };

/* Catchlights and reflections: a cube map of the studio seen from the subject, used by glossy surfaces only */
const cubeFull = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType });
const cubeCamF = new THREE.CubeCamera(.02, 40, cubeFull);
const mirrorStudio = () => { for (const m of [...GLOSSY_MATS, ...shiny]) if (m.envMap !== cubeFull.texture) { m.envMap = cubeFull.texture; m.envMapIntensity = 1; m.needsUpdate = true; } };
mirrorStudio();
let lastEnv = 0;
const tinyRT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
function updateEnv() {
  envDirty = false; lastEnv = performance.now();
  if (!subject) return;
  // draw any waiting shadows first, while the model is still there: the reflections below are taken with the model hidden
  if (spotList().some(l => l.castShadow && (l.shadow.needsUpdate || !l.shadow.map))) {
    const old = renderer.getRenderTarget();
    renderer.shadowMap.needsUpdate = true; renderer.setRenderTarget(tinyRT); renderer.render(scene, photoCam); renderer.setRenderTarget(old);
  }
  const P = aimPoint(), top = subject.userData.top, hide = top ? subject.children.filter(o => o !== top) : [subject];   // a product also mirrors the table it stands on
  hide.forEach(o => o.visible = false); rig.visible = false;
  if (top) { stepCaustics(renderer, 4); }
  if (subject.userData.optical) drawSurroundings(renderer, scene, P);
  cubeCamF.position.copy(P); cubeCamF.update(renderer, scene);
  hide.forEach(o => o.visible = true); rig.visible = true;
  mainPic.reset(); shotPic.reset(); redraw = true;
}

/* =========================================================================
   Applying state to the scene
   ========================================================================= */
function setSubject(type, variant) {
  if (subject) { scene.remove(subject); subject.traverse(o => o.geometry && o.geometry !== HEAD_GEO && !o.userData.keepGeo && o.geometry.dispose() || o.isInstancedMesh && o.dispose()); }
  subject = SUBJECTS[type].build(variant); mirrorStudio();
  subject.traverse(o => {
    if (!o.isMesh) return;
    if (!o.isSkinnedMesh) o.userData.pick = { kind: "subject" };
    if (o.userData.glass) subject.userData.bottle = o;
    if (o.material.isShaderMaterial) { subject.userData.optical = true; return; }
    for (const m of [].concat(o.material)) if (m && !SHARED_MATS.has(m) && !(m.defines && "SUBJECT" in m.defines)) { markSubject(m, m === M.skin ? "SKIN" : m === M.hair ? "HAIR" : ""); m.needsUpdate = true; }
  });
  scene.add(subject); castV++;
  subject.userData.type = type; subject.userData.variant = variant; envDirty = true;
}
const grains = {};
function grainOf(k) {   // wood grain and marble veins, drawn once
  if (k !== "wood" && k !== "marble") return null;
  if (grains[k]) return grains[k];
  const c = document.createElement("canvas"); c.width = 1536; c.height = 1024; const g = c.getContext("2d"); let q = 9; const r = () => (q = q * 16807 % 2147483647) / 2147483647;
  g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
  if (k === "wood") for (let p = 0; p < 7; p++) {   // seven boards, each with its own tone and grain
    const y0 = p * 147, sh = .8 + r() * .2; g.save(); g.beginPath(); g.rect(0, y0, c.width, 146); g.clip(); g.fillStyle = `rgb(${255 * sh | 0},${250 * sh | 0},${244 * sh | 0})`; g.fillRect(0, y0, c.width, 147);
    const ph = r() * 9, f = .002 + r() * .003;
    for (let i = 0; i < 130; i++) { const y = y0 - 10 + i * 1.3 + r() * 2; g.strokeStyle = `rgba(48,24,8,${.05 + r() * .22})`; g.lineWidth = .6 + r() * 1.8; g.beginPath(); for (let x = 0; x <= c.width; x += 32) g.lineTo(x, y + Math.sin(x * f + ph) * 9 + Math.sin(x * f * 2.7 + ph + i * .03) * 4); g.stroke(); }
    g.restore(); g.fillStyle = "rgba(20,10,4,.85)"; g.fillRect(0, y0 + 145, c.width, 2);
  } else {
    for (let i = 0; i < 60; i++) { const x = r() * c.width, y = r() * c.height, s = 80 + r() * 240, d = g.createRadialGradient(x, y, 0, x, y, s); d.addColorStop(0, `rgba(120,124,132,${r() * .12})`); d.addColorStop(1, "rgba(120,124,132,0)"); g.fillStyle = d; g.fillRect(x - s, y - s, 2 * s, 2 * s); }
    for (let i = 0; i < 26; i++) { let x = r() * c.width, y = r() * c.height, a = .5 + r() * .5; const w = r() ** 3 * 5 + .6; for (let j = 0; j < 70; j++) { a += (r() - .5) * .5; a += (.7 - a) * .06; const nx = x + Math.cos(a) * 16, ny = y + Math.sin(a) * 16; g.strokeStyle = `rgba(92,94,102,${.12 + r() * .3})`; g.lineWidth = w * (.4 + r()); g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); x = nx; y = ny; } }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return grains[k] = t;
}
function applyTable() {
  const t = TABLES[state.subject.table] || TABLES.black;
  M.table.color.set(t.color); M.table.roughness = t.rough; setGrain(grainOf(state.subject.table));
}

function syncScene() {
  if (!subject || subject.userData.type !== state.subject.type || (subject.userData.variant || "classic") !== (state.subject.variant || "classic")) setSubject(state.subject.type, state.subject.variant);
  if (kindOf(state.subject.type) === "person" && subject.userData.pose !== (state.subject.pose || "front")) { subject.rotation.y = 0; applyPose(subject, state.subject.pose || "front"); castV++; envDirty = true; }
  subject.rotation.y = rad(state.subject.turn);
  subject.updateMatrixWorld();
  M.skin.color.set(state.subject.skin);
  M.cloth.color.set(state.subject.cloth || "#8e8a84");
  applyTable();
  backdropMat.color.set(state.backdrop.color);
  const ids = new Set(state.lights.map(l => l.id));
  fixtures.forEach((f, id) => { if (!ids.has(id)) { f.dispose(); fixtures.delete(id); } });
  for (const d of state.lights) { const f = fixtures.get(d.id); f ? f.sync(d) : fixtures.set(d.id, new Fixture(d)); }
  syncCamera();
  updateLighting();
  if (selected && selected.kind === "light" && !fixtures.has(selected.id)) select(null);
  updateSelectionVisuals();
  renderSubjectCard();
}

function syncCamera() {
  const c = state.camera;
  const aim = aimPoint().add(V3(0, c.tilt, 0));
  rig.position.set(c.x, c.y, c.z); rig.lookAt(aim);
  photoCam.position.set(c.x, c.y, c.z); photoCam.lookAt(aim);
  const [fw, fh] = FORMATS[c.format];
  const sensorH = fh > fw ? 36 : 36 * fh / fw;
  photoCam.fov = deg(2 * Math.atan(sensorH / 2 / c.focal));
  photoCam.aspect = fw / fh;
  photoCam.near = Math.max(.01, Math.min(.05, rig.position.distanceTo(aim) * .2));
  photoCam.updateProjectionMatrix();
  lookAt();
  rigStand.group.position.set(c.x, 0, c.z);
  rigStand.pole.scale.y = Math.max(.2, c.y - .06); rigStand.pole.position.y = rigStand.pole.scale.y / 2;
  rigRing.position.set(c.x, .006, c.z);
  if (typeof fixtures !== "undefined") fixtures.forEach(f => f.placeStand && f.placeStand());   // keep stands out of the new camera line
}

/* =========================================================================
   History (undo / redo) and autosave
   ========================================================================= */
let past = [], future = [], lastSnap = "";
function commit() {
  const s = JSON.stringify(state);
  if (s === lastSnap) return;
  if (lastSnap) past.push(lastSnap);
  if (past.length > 80) past.shift();
  future = []; lastSnap = s;
  try { localStorage.setItem("ksr-planner-v2", s); } catch (e) {}
  updateHistoryButtons();
}
function restore(s) { state = JSON.parse(s); lastSnap = s; populatePresets(); syncScene(); renderPanels(); renderPalette(); try { localStorage.setItem("ksr-planner-v2", s); } catch (e) {} }
function undo() { if (!past.length) return; future.push(lastSnap); restore(past.pop()); updateHistoryButtons(); }
function redo() { if (!future.length) return; past.push(lastSnap); restore(future.pop()); updateHistoryButtons(); }
function updateHistoryButtons() { $("#undo").disabled = !past.length; $("#redo").disabled = !future.length; }

/* =========================================================================
   Presets (positions are relative to the subject: azimuth + = camera right, dh = height above the subject)
   ========================================================================= */
const mainHead = () => BRANDS[state.brand].main;
let PSCALE = 1;   // product presets are written for a ~12 cm product; bigger products push the lights back
function L(mod, name, az, dist, dh, stops, extra = {}) {
  const a = aimPoint(); dist *= PSCALE; dh *= PSCALE;
  const d = { id: uid(), name, head: mainHead(), mod, stops, grid: false, on: true, aim: "subject",
              x: a.x + Math.sin(rad(az)) * dist, y: a.y + dh, z: a.z + Math.cos(rad(az)) * dist, ...extra };
  if (extra.at) { [d.x, d.y, d.z] = extra.at; delete d.at; }
  // presets are written for a 400 Ws head; keep the same output on other heads
  d.stops = clamp(d.stops + Math.log2(400 / HEADS[d.head].ws), HEADS[d.head].min, 0);
  return d;
}
function R(name, az, dist, dh, surface = "white", size = 1) {
  const a = aimPoint(); dist *= PSCALE; dh *= PSCALE;
  return { id: uid(), name, head: "reflector", surface, size, on: true, aim: "subject",
           x: a.x + Math.sin(rad(az)) * dist, y: a.y + dh, z: a.z + Math.cos(rad(az)) * dist };
}
const PRESETS = {
  // people
  loop:      { kind: "person", label: "Loop · classic portrait", tip: "Look for a small shadow from the nose falling towards the corner of the mouth, not touching the cheek shadow. Key about 30–45° to the side and a little above eye level.", bd: "#c4c4c1",
               lights: () => [L("octa", "Key", -40, 1.35, .95, -1.6, { feather: 12 }), L("umbrella", "Fill", 30, 2.3, .1, -2.4)] },
  rembrandt: { kind: "person", label: "Rembrandt · moody triangle", tip: "Look for a small triangle of light on the shadow-side cheek, under the eye. Key further round (about 60°) and higher, with little fill.", bd: "#3e3e3f",
               lights: () => [L("softbox", "Key", -65, 1.25, 1.0, -2.2), R("Fill card", 55, .9, -.1, "white", 1)] },
  butterfly: { kind: "person", label: "Butterfly · beauty", tip: "Look for a small butterfly-shaped shadow straight under the nose. Key centred above the camera, tilted down; the reflector under the chin lifts the eyes.", bd: "#9a9a98",
               lights: () => [L("dish", "Key", 0, .75, .65, -3.4), R("Under fill", 0, .5, -.72, "silver", .7), L("standard", "Background", 0, 0, 0, -3.5, { at: [0, .5, -1.8], aim: "backdrop" })] },
  clamshell: { kind: "person", label: "Clamshell · glossy beauty", tip: "Soft, even light with almost no shadows under the eyes and chin. Two lights stacked above and below the lens; rims separate the shoulders from black.", bd: "#101011",
               lights: () => [L("dish", "Top", 0, .8, .6, -3.4), L("strip", "Bottom", 0, 1.0, -.95, -2.7), L("strip", "Rim left", -135, 1.4, .2, -3.4), L("strip", "Rim right", 135, 1.4, .2, -3.4)] },
  split:     { kind: "person", label: "Split · half in shadow", tip: "Exactly half the face lit and half in shadow. The key sits at 90° to the face; turn it a few degrees towards the camera to open the dark eye.", bd: "#111112",
               lights: () => [L("strip", "Key", -90, 1.15, .1, -3)] },
  highkey:   { kind: "person", label: "High key · bright & clean", tip: "A white, shadowless background about 1 stop brighter than the face. Light the backdrop separately; keep the subject well away from it.", bd: "#f2f2f0",
               lights: () => [L("octa", "Key", 0, 1.6, .7, -1.7), L("umbrella", "Fill", 15, 2.6, -.1, -2.4),
                              L("softbox", "BG left", 0, 0, 0, -1.5, { at: [-1.5, 1.4, -1.6], aim: "backdrop" }), L("softbox", "BG right", 0, 0, 0, -1.5, { at: [1.5, 1.4, -1.6], aim: "backdrop" })] },
  lowkey:    { kind: "person", label: "Low key · dark & dramatic", tip: "Mostly shadow with only the key-side of the face lit. The grid stops light reaching the backdrop so it stays black.", bd: "#0e0e0f",
               lights: () => [L("softbox", "Key", -50, 1.3, .7, -3, { grid: true }), L("strip", "Rim", 145, 1.3, .4, -3.8, { grid: true })] },
  rim:       { kind: "person", label: "Rim / edge light", tip: "Thin bright edges outline the head and shoulders against black. The lights sit behind the subject; a weak front fill shows the face.", bd: "#0c0c0d",
               lights: () => [L("strip", "Rim left", -130, 1.5, .2, -2.5), L("strip", "Rim right", 130, 1.5, .2, -2.5), L("octa", "Front fill", 0, 2.6, .1, -4)] },
  // more ways to light a face. lv: how each light compares with the first one, in stops
  hard:      { kind: "person", group: "More portraits", label: "Hard light · crisp shadows", tip: "Sharp-edged shadows and strong texture, like midday sun. A small bare reflector does it; try moving it closer or further and see that the edge hardly changes.", bd: "#e2e0dc", lv: { Fill: -3 },
               lights: () => [L("standard", "Key", -38, 1.9, .85, -3), L("umbrella", "Fill", 20, 2.4, .1, -4)] },
  soft:      { kind: "person", group: "More portraits", label: "Soft light · gentle wrap", tip: "Shadows with no visible edge. The big octabox is as close as it can get without entering the picture; move it back and the shadows harden.", bd: "#dcd8d2",
               lights: () => [L("octa", "Key", -45, .95, .45, -4), R("White card", 60, .75, -.1, "white", 1.2)] },
  flat:      { kind: "person", group: "More portraits", label: "Flat · fashion catalogue", tip: "Hardly any shadows: the light comes from right beside the lens. Good for showing clothes and make-up, but the face loses shape.", bd: "#c9c8c5", lv: { Fill: -.7 },
               lights: () => [L("octa", "Key", -8, 2.1, .35, -2), L("umbrella", "Fill", 12, 2.3, -.1, -3), L("umbrella", "Background", 0, 0, 0, -3.4, { at: [1.6, 1.8, -.9], aim: "backdrop" })] },
  broad:     { kind: "person", group: "More portraits", label: "Broad · wide side lit", tip: "The face is turned and the light falls on the side nearest the camera. It makes a narrow face look fuller.", bd: "#a9a8a6", turn: 32, lv: { Fill: -3 },
               lights: () => [L("softbox", "Key", -25, 1.4, .7, -3), L("umbrella", "Fill", 40, 2.5, 0, -5)] },
  short:     { kind: "person", group: "More portraits", label: "Short · far side lit", tip: "The face is turned and the light falls on the side away from the camera, leaving the near side in shadow. Slimming and moody.", bd: "#a09f9d", turn: 32, lv: { Fill: -3 },
               lights: () => [L("softbox", "Key", 72, 1.4, .7, -3), L("umbrella", "Fill", -30, 2.5, 0, -5)] },
  threepoint:{ kind: "person", group: "More portraits", label: "Three-point · interview", tip: "Key, fill and back light: the film and TV standard. Turn each one off in the list to see what it adds.", bd: "#8f95a3", lv: { Fill: -1.6, "Back light": .2 },
               lights: () => [L("softbox", "Key", -45, 1.5, .7, -3), L("softbox", "Fill", 45, 1.9, .2, -4), L("strip", "Back light", 138, 1.7, .9, -4, { grid: true })] },
  hairlight: { kind: "person", group: "More portraits", label: "Hair light · halo on top", tip: "A narrow light from above and behind draws a bright line on the hair and shoulders, lifting them off a dark background.", bd: "#5a5a5c", lv: { Hair: 1.4, Fill: -3 },
               lights: () => [L("octa", "Key", -35, 1.5, .6, -3), L("strip", "Hair", 160, .85, 1.0, -3, { grid: true }), L("umbrella", "Fill", 30, 2.5, 0, -5)] },
  top:       { kind: "person", group: "More portraits", label: "Top light · deep eyes", tip: "Light from straight above fills the eye sockets with shadow. Used for menace and mystery; tilt the face up to soften it.", bd: "#141415",
               lights: () => [L("softbox", "Top", 0, .3, 1.15, -3, { grid: true })] },
  under:     { kind: "person", group: "More portraits", label: "Underlight · horror", tip: "Everything is upside down: shadows climb up the face. A light from below is the fastest way to make someone look sinister.", bd: "#0e0e0f",
               lights: () => [L("standard", "Under", -8, .8, -.75, -5)] },
  ringlight: { kind: "person", group: "More portraits", label: "Ring-style · around the lens", tip: "The light sits on the lens axis, so shadows hide behind the subject and show only as a soft outline on a nearby wall.", bd: "#e6e4e0",
               lights: () => [L("dish", "Ring", 0, 2.75, .28, -2)] },
  badger:    { kind: "person", group: "More portraits", label: "Badger · lit from both sides", tip: "Both sides of the face are bright, with a dark stripe down the middle, like a badger. Lights sit level with the ears or just behind.", bd: "#0c0c0d", lv: { Right: 0 },
               lights: () => [L("strip", "Left", -100, 1.1, .1, -3.5), L("strip", "Right", 100, 1.1, .1, -3.5)] },
  checker:   { kind: "person", group: "More portraits", label: "Checkerboard · light on dark, dark on light", tip: "The bright side of the face sits against dark background, and the dark side against light. It makes a flat picture feel deep.", bd: "#6a6a6a",
               lights: () => [L("softbox", "Key", -72, 1.2, .35, -3, { grid: true }), L("standard", "Background", 0, 0, 0, -3.6, { at: [1.15, 1.35, -1.5], aim: "backdrop" })] },
  silhouette:{ kind: "person", group: "More portraits", label: "Silhouette · shape only", tip: "Only the background is lit and exposed; the person stays black. Choose a pose with a clear outline.", bd: "#f2f2f0", cam: { N: 13, iso: 100 },
               lights: () => [L("softbox", "BG left", 0, 0, 0, -1.6, { at: [-1.5, 1.4, -1.4], aim: "backdrop" }), L("softbox", "BG right", 0, 0, 0, -1.6, { at: [1.5, 1.4, -1.4], aim: "backdrop" })] },
  contre:    { kind: "person", group: "More portraits", label: "Contre-jour · against the light", tip: "The main light is behind the person, facing the camera. Hair and shoulders glow, and a weak front fill keeps the face readable.", bd: "#e6dfd2", lv: { "Front fill": -3 },
               lights: () => [L("softbox", "Sun behind", 142, 1.9, 1.05, -2.5, { gel: "hcto" }), L("umbrella", "Front fill", -10, 2.4, .2, -4)] },
  golden:    { kind: "person", group: "More portraits", label: "Golden hour · low warm sun", tip: "Hard, low, orange light from the side and a cooler, soft fill, like the last hour before sunset.", bd: "#efe2cf", lv: { "Sky fill": -2.4 },
               lights: () => [L("standard", "Low sun", -62, 2.2, .3, -2, { gel: "cto" }), L("umbrella", "Sky fill", 25, 2.4, .5, -3, { gel: "hctb" })] },
  candle:    { kind: "person", group: "More portraits", label: "Candlelight · small, warm, low", tip: "One small orange light just below the face, falling off fast into black.", bd: "#17120e",
               lights: () => [L("standard", "Candle", -32, .75, -.5, -5, { gel: "orange" })] },
  twocolour: { kind: "person", group: "More portraits", label: "Two colours · red and blue", tip: "Each side gets its own gel and they meet on the nose. Keep white light out or the colours wash away.", bd: "#8a8a90", lv: { Blue: -.3 },
               lights: () => [L("softbox", "Red", -70, 1.2, .3, 0, { gel: "red" }), L("softbox", "Blue", 70, 1.2, .3, 0, { gel: "sky" })] },
  // patterns in front of the light
  blinds:    { kind: "person", group: "Shadow patterns", label: "Blinds · film noir", tip: "Bright stripes across the face. Move the light or change Rotate until one stripe crosses the eyes.", bd: "#ece8e0", lv: { Fill: -3.6 },
               lights: () => [L("projector", "Key", -38, 2.1, .5, -4, { gobo: "blinds", grot: -8, gsoft: 14 }), L("umbrella", "Fill", 20, 2.6, 0, -5)] },
  windowsun: { kind: "person", group: "Shadow patterns", label: "Window · afternoon sun", tip: "Warm squares of sun with the shadow of the window bars. Slide the light to put a bar beside the eye, not over it.", bd: "#f0e6d8", lv: { Fill: -3 },
               lights: () => [L("projector", "Key", -24, 2.2, .4, -3, { gobo: "window", grot: 10, gsize: 1.1, gsoft: 18, gel: "hcto" }), L("umbrella", "Fill", 20, 2.6, 0, -5)] },
  dappled:   { kind: "person", group: "Shadow patterns", label: "Dappled · under a tree", tip: "Spots of sun between leaf shadows. Keep at least one eye in a bright patch.", bd: "#e4e6d8", lv: { Fill: -2.6 },
               lights: () => [L("projector", "Key", -30, 2.2, .9, -3, { gobo: "leaves", gsize: 1.1, gsoft: 20, gel: "hcto" }), L("umbrella", "Fill", 20, 2.6, .1, -5)] },
  palms:     { kind: "person", group: "Shadow patterns", label: "Palm leaves · summer editorial", tip: "Long leaf shadows across the face, clothes and background.", bd: "#f0e4d0", lv: { Fill: -3 },
               lights: () => [L("projector", "Key", -28, 2.3, .6, -4, { gobo: "palm", gsoft: 14 }), L("umbrella", "Fill", 20, 2.6, 0, -5)] },
  caustics:  { kind: "person", group: "Shadow patterns", label: "Water · pool caustics", tip: "The rippling net of light you see at the bottom of a pool. A blue fill completes the look.", bd: "#bfe0ea", lv: { Fill: -2.2 },
               lights: () => [L("projector", "Key", -20, 2.1, .9, -2, { gobo: "water", gsize: 1.1, grot: 35, gsoft: 20 }), L("umbrella", "Fill", 25, 2.6, 0, -1, { gel: "sky" })] },
  disco:     { kind: "person", group: "Shadow patterns", label: "Disco · mirror-ball dots", tip: "Small dots of light over a colour wash.", bd: "#cdb4dc", lv: { Wash: -1.5 },
               lights: () => [L("projector", "Dots", -15, 2.2, .5, -3, { gobo: "dots", gsize: .8, gsoft: 10 }), L("softbox", "Wash", 60, 1.6, .3, -1, { gel: "magenta" })] },
  slitlight: { kind: "person", group: "Shadow patterns", label: "Slit · eyes only", tip: "A single band of light across the eyes, as with nearly closed barn doors.", bd: "#121213", lv: { Fill: -5 },
               lights: () => [L("projector", "Slit", -12, 2, .1, -4, { gobo: "slit", gsize: .8, gsoft: 22 }), L("umbrella", "Fill", 20, 2.6, 0, -6)] },
  spotlight: { kind: "person", group: "Shadow patterns", label: "Spotlight · theatre circle", tip: "A clean round pool of light, with its edge falling on the background behind the head.", bd: "#c2283a", lv: { Fill: -5 },
               lights: () => [L("projector", "Spot", -6, 2.6, .35, -4, { gobo: "circle", gsize: 1, gsoft: 12, zoom: 16 }), L("umbrella", "Fill", 20, 2.6, 0, -6)] },
  lattice:   { kind: "person", group: "Shadow patterns", label: "Lattice · jaali screen", tip: "Diamond shadows, as through a carved screen or a fence.", bd: "#ecd9c0", lv: { Fill: -3.4 },
               lights: () => [L("projector", "Key", -35, 2.1, .6, -4, { gobo: "net", gsoft: 12, gel: "hcto" }), L("umbrella", "Fill", 20, 2.6, 0, -5)] },
  // inspired by published descriptions of these photographers' lighting; distances and powers are our own estimates
  triangle:  { kind: "person", group: "Inspired by the masters", label: "Headshot triangle · after Hurley", tip: "Two tall lights beside the face and one below make a glowing triangle in the eyes. Bright, clean and nearly shadowless.", bd: "#f2f2f0", lv: { Right: -.4, Under: -1 },
               lights: () => [L("strip", "Left", -38, .95, .15, -4), L("strip", "Right", 38, .95, .15, -4), L("strip", "Under", 0, .95, -.95, -4), L("softbox", "Background", 0, 0, 0, -1.8, { at: [0, .6, -1.5], aim: "backdrop" })] },
  hollywood: { kind: "person", group: "Inspired by the masters", label: "1930s Hollywood · after Hurrell", tip: "One small hard light, high and near the camera, makes sculpted cheeks and long eyelash shadows. A second from behind lights the hair.", bd: "#8a8a8a", lv: { "Hair rim": .8, Fill: -4 },
               lights: () => [L("standard", "Key", -14, 1.7, 1.05, -4), L("snoot", "Hair rim", 150, 1.4, 1.0, -3), L("umbrella", "Fill", 15, 2.6, 0, -6)] },
  statesman: { kind: "person", group: "Inspired by the masters", label: "Statesman · after Karsh", tip: "Highlights on both sides of the face with a slightly darker middle give it weight and texture.", bd: "#6a6a6b", lv: { Right: -.3, Front: -1.9 },
               lights: () => [L("softbox", "Left", -78, 1.2, .5, -4), L("softbox", "Right", 82, 1.3, .5, -4), L("umbrella", "Front", 0, 2.5, .3, -5)] },
  northlight:{ kind: "person", group: "Inspired by the masters", label: "North window · after Penn", tip: "One large, soft light from the side, like a north-facing studio window, and nothing else. The shadow side falls away slowly.", bd: "#c9c6c0",
               lights: () => [L("softbox", "Window", -78, 1.35, .45, -3)] },
  western:   { kind: "person", group: "Inspired by the masters", label: "White backdrop · after Avedon", tip: "Open, even light on plain white, with nothing to distract from the person.", bd: "#f2f2f0", lv: { "Open sky": -.9 },
               lights: () => [L("octa", "Key", -20, 2, .8, -1.6), L("umbrella", "Open sky", 30, 2.6, .6, -2), L("softbox", "BG left", 0, 0, 0, -1.8, { at: [-1.5, 1.4, -1.6], aim: "backdrop" }), L("softbox", "BG right", 0, 0, 0, -1.8, { at: [1.5, 1.4, -1.6], aim: "backdrop" })] },
  // products
  leafsun:   { kind: "product", label: "Dappled sun · leaf shadows", tip: "Leaf shadows over the product and table, popular for skincare and food. Turn the pattern until the label stays readable.", bd: "#d8cfc0", lv: { Fill: -2.4 },
               lights: () => [L("projector", "Sun", -50, 1.1, .7, -5, { gobo: "leaves", gsize: 1.3, gsoft: 30, zoom: 14, gel: "hcto" }), L("softbox", "Fill", 60, .9, .4, -5)] },
  windowprod:{ kind: "product", label: "Window sun · long shadows", tip: "Low sun through a window. Lower the light for longer shadows across the table.", bd: "#cfc4b4", lv: { Fill: -2.6 },
               lights: () => [L("projector", "Sun", -62, 1.2, .5, -5, { gobo: "window", gsize: .9, gsoft: 16, zoom: 14, gel: "hcto" }), L("softbox", "Fill", 60, .9, .4, -5)] },
  watch:     { kind: "product", label: "Watch · soft top + glow behind", tip: "A soft gradient across the glass, with a glow behind that shows the shape of the watch. Move the top light until its reflection sits across the dial. For a crisp line on the edge, add a strip box at one side.", bd: "#3a434f", lv: { "Background glow": -2.1 },
               lights: () => [L("octa", "Top", 10, .35, .75, -3.5), L("standard", "Background glow", 0, 0, 0, -3, { at: [.9, .5, -.9], aim: "backdrop" })] },
  sunglass:  { kind: "product", label: "Sunlit glass · colour on the table", tip: "One small, hard light low behind the bottle. The light bends through the glass and liquid and lands on the table in front as a coloured glow with bright curved lines. Lower the light to stretch it, or swap it for a softbox to blur it.", bd: "#f1e8dc", table: "marble", under: 1.1, rise: .17, lv: { Fill: -2.2 },
               lights: () => [L("standard", "Sun", -157, 1.25, .75, -4.5), L("umbrella", "Fill", -42, 1.5, .5, -4)] },
  glass:     { kind: "product", under: 1.4, label: "Glass · backlit bottle", tip: "Bright glass edges and a glowing liquid. The light comes through the bottle from behind; strips at the sides draw the outline. It is kept a little dark on purpose, so the glow doesn't burn out.", bd: "#0b0b0c",
               lights: () => [L("softbox", "Backlight", 180, .65, .15, -4), L("strip", "Edge left", -110, .55, .1, -4), L("strip", "Edge right", 110, .55, .1, -4)] },
  jewel:     { kind: "product", label: "Jewellery · sparkle", tip: "One small light makes sharp sparkles in the stones, and a bright background gives them something to mirror. For smoother metal, add a big soft light on the other side.", bd: "#c9c8c6", table: "white",
               lights: () => [L("snoot", "Sparkle", 28, .8, .5, -5), L("standard", "Background glow", 0, 0, 0, -2.3 - 1.7 * Math.log2(PSCALE), { at: [.9, .6, -.9], aim: "backdrop" })] },
  food:      { kind: "product", under: .15, lv: { Fill: -1.6 }, label: "Food · window-style backlight", tip: "Backlight from behind and to the side makes food glisten and shows texture; a weak umbrella in front keeps it from going dark.", bd: "#d2bfa4",
               lights: () => [L("softbox", "Back light", 126, 1.1, .7, -3), L("umbrella", "Fill", -75, 1.4, .5, -4)] },
  clean:     { kind: "product", label: "Clean e-commerce · bright", tip: "Even, bright, shadowless light on white for online shops. A big top light, and a separate light that turns the background white. Add a white card in front to open the shadows.", bd: "#f8f8f6", table: "white",
               lights: () => [L("octa", "Top", 0, .5, .95, -2.5), L("umbrella", "Background", 0, 0, 0, 0, { at: [1.5, 1.5, -.7], aim: "backdrop" })] },
  dark:      { kind: "product", label: "Dramatic side light", tip: "One strong side light with a grid for dramatic falloff; a rim light from behind separates the product from black.", bd: "#0b0b0c",
               lights: () => [L("strip", "Side", -90, .6, .15, -4, { grid: true }), L("strip", "Rim", 150, .7, .2, -4)] },
};
function populatePresets() {
  const k = kindOf(state.subject.type);
  const all = Object.entries(PRESETS).filter(([, p]) => p.kind === k), groups = [...new Set(all.map(([, p]) => p.group || (k === "person" ? "Classic portraits" : "Products")))];
  $("#preset").innerHTML = '<option value="">Lighting presets…</option>' + groups.map(g => `<optgroup label="${g}">${all.filter(([, p]) => (p.group || groups[0]) === g).map(([id, p]) => `<option value="${id}">${p.label}</option>`).join("")}</optgroup>`).join("");
}
function applyPreset(id, quiet) {
  const p = PRESETS[id]; if (!p) return;
  const was = PRESETS[state.preset];
  if (p.table) state.subject.table = p.table;
  else if (was && was.table && state.subject.table === was.table) state.subject.table = setupOf(state.subject.type, state.subject.variant).table || "black";
  state.backdrop.color = p.bd;
  syncScene();
  PSCALE = state.subject.type === "custom" ? clamp(customH() / .12, 1, 8) ** .75 : setupOf(state.subject.type, state.subject.variant).k;
  const PK = PSCALE;
  try { state.lights = p.lights(); } finally { PSCALE = 1; }
  state.preset = id;
  solo = null;
  if (p.kind === "person") state.subject.turn = p.turn || 0;
  syncScene();
  if (p.lv) {   // balance the lights against the first one, as you would with a meter
    const lev = lightLevels(), base = lev.get(state.lights[0].id);
    for (const l of state.lights) if (l.name in p.lv && base > 0 && lev.get(l.id) > 0) l.stops = clamp(l.stops + p.lv[l.name] - Math.log2(lev.get(l.id) / base), HEADS[l.head].min, 0);
    syncScene();
  }
  matchExposure();
  if (p.under) { state.camera.N = nearestStop(clamp(state.camera.N * 2 ** (p.under / 2), 1.4, 22)); updateLighting(); }   // hold back a little to keep bright tops from burning out
  if (p.rise) { state.camera.y = setupOf(state.subject.type, state.subject.variant).cam.y + p.rise * PK; syncScene(); }   // look down a little, to see the table
  if (p.cam) { Object.assign(state.camera, p.cam); updateLighting(); }
  select(null);
  commit(); renderPanels();
  if (!quiet) toast(p.label.split(" · ")[0] + " lighting");
}
function matchExposure() {
  const c = state.camera;
  let m = meter();
  if (m.ideal > 22) c.iso = Math.max(100, ISOS.slice().reverse().find(i => i <= c.iso * (22 / m.ideal) ** 2) || 100);
  else if (m.ideal < 2.8) c.iso = ISOS.find(i => i >= c.iso * (2.8 / m.ideal) ** 2) || 6400;
  m = meter();
  c.N = clamp(nearestStop(m.ideal), 1.4, 22);
  updateLighting();
}

/* =========================================================================
   Choosing what to shoot
   ========================================================================= */
function chooseSubject(type, variant) {
  const S = setupOf(type, variant);
  state.subject = { type, variant: DESIGNS[type] && DESIGNS[type][variant] ? variant : undefined, turn: 0, pose: state.subject.pose || "front", face: state.subject.face, gaze: state.subject.gaze, skin: state.subject.skin || S.skin || "#b07a5a", cloth: state.subject.cloth || "#8e8a84", table: S.table || state.subject.table || "black", custom: state.subject.custom };
  state.camera = { ...state.camera, ...(type === "custom" ? customCam() : S.cam) };
  populatePresets();
  syncScene();
  applyPreset(S.preset, true);   // every subject starts from the lighting that suits it
  if ($("#dlgSubject").open) $("#dlgSubject").close();
  focusView();
  toast(subjectName(state.subject));
}
const thumbOf = (type, v) => `thumbs/${type}-${v}.webp`;
const designCards = (type, cur) => Object.entries(DESIGNS[type]).map(([k, d]) => `<button data-d="${k}" class="design${k === cur ? " on" : ""}"><img src="${thumbOf(type, k)}" alt="" width="240" height="240" loading="lazy">${d.label}</button>`).join("");
function renderSubjectGrid(type) {
  const cur = state.subject.type, el = $("#subjectGrid"), h = $("#dlgSubject h2");
  $("#tourHero").hidden = !!type;
  if (type) {   // second level: the designs of one kind of product
    h.textContent = { watch: "Which watch?", perfume: "Which bottle?", jewellery: "Which piece?", food: "Which dish?" }[type];
    el.innerHTML = `<button class="btn back">‹ All subjects</button>` + designCards(type, type === cur ? state.subject.variant || "classic" : null);
    el.querySelector(".back").onclick = () => renderSubjectGrid();
    el.querySelectorAll("[data-d]").forEach(b => b.onclick = () => chooseSubject(type, b.dataset.d));
    $("#dlgSubject").scrollTop = 0; return;
  }
  h.textContent = "What are you shooting?";
  const btn = ([k, s]) => `<button data-s="${k}" class="${k === cur ? "on" : ""}${DESIGNS[k] ? " design" : ""}">${DESIGNS[k] ? `<img src="${thumbOf(k, { watch: "diver", perfume: "rose", jewellery: "emerald", food: "donuts" }[k])}" alt="" width="240" height="240">` : icon(k)}${s.label}${DESIGNS[k] ? `<small>${Object.keys(DESIGNS[k]).length} designs</small>` : ""}</button>`;
  el.innerHTML = `<h4>People</h4>` + Object.entries(SUBJECTS).filter(([, s]) => s.kind === "person").map(btn).join("") +
    `<h4>Products · on a table</h4>` + Object.entries(SUBJECTS).filter(([k, s]) => s.kind === "product" && k !== "custom").map(btn).join("") +
    `<h4>Your own product</h4><button data-s="upload">${icon("custom")}Load a 3D file or photo…<small>GLB · glTF · OBJ · STL · PNG</small></button>` +
    (state.subject.custom ? `<button data-s="custom" class="${cur === "custom" ? "on" : ""}">${icon("custom")}${esc(state.subject.custom.name)}<small>last loaded</small></button>` : "");
  el.querySelectorAll("button").forEach(b => b.onclick = () => { const k = b.dataset.s; k === "upload" ? pickProductFile() : DESIGNS[k] ? renderSubjectGrid(k) : chooseSubject(k); });
}
// swap the product for another design and keep the lights where they are
function setDesign(v) {
  state.subject.variant = v === "classic" ? undefined : v;
  const { x, y, z, tilt, focal, format } = { x: 0, ...setupOf(state.subject.type, v).cam }; Object.assign(state.camera, { x, y, z, tilt, focal, format });
  syncScene(); updateLighting(); commit(); renderPanels(); renderScene(); toast(subjectName(state.subject));
}
function openSubjectPicker() { renderSubjectGrid(); $("#dlgSubject").showModal(); }
function renderSubjectCard() {
  const s = SUBJECTS[state.subject.type];
  $("#subjectCard").innerHTML = `<div class="item${selected && selected.kind === "subject" ? " sel" : ""}"><span style="width:22px;height:22px;color:var(--fg);flex:none">${icon(state.subject.type)}</span>
    <div class="nm">${esc(subjectName(state.subject))}<small>${s.kind === "person" ? (POSES[state.subject.pose] || POSES.front).label : "On a table · " + (TABLES[state.subject.table] || TABLES.black).label.toLowerCase()}</small></div><button class="btn" style="height:28px;padding:0 10px">Change</button></div>`;
  const it = $("#subjectCard .item");
  it.onclick = e => { if (e.target.closest("button")) openSubjectPicker(); else { select({ kind: "subject" }); if (isMobile()) showSheet("right"); } };
}

/* =========================================================================
   Adding and removing lights
   ========================================================================= */
const NAMES = ["Key", "Fill", "Rim", "Hair", "Background", "Kicker", "Accent"];
function addLight(head) {
  const n = state.lights.length;
  const used = new Set(state.lights.map(l => l.name));
  const az = [-40, 45, 150, -150, 90, -90, 120, -120][n % 8];
  const product = kindOf(state.subject.type) === "product";
  let l;
  const nm = base => used.has(base) ? `${base} ${n + 1}` : base;
  const key = state.lights.find(x => !isRefl(x)), a0 = aimPoint();
  const keyAz = key ? deg(Math.atan2(key.x - a0.x, key.z - a0.z)) : -40, keyD = key ? Math.hypot(key.x - a0.x, key.z - a0.z) : 1.5;
  if (head === "reflector") l = R(nm("Reflector"), az, product ? .4 : 1.0, product ? .02 : -.2, "white", product ? .6 : 1);
  else if (head === "scrim")   // between the key light and the subject, so the key shines through it
    l = { ...R(nm("Scrim"), keyAz, keyD * .5, key ? (key.y - a0.y) * .5 : .2), head: "scrim", dim: product ? "s" : "m", silk: "full" };
  else if (head === "flag")    // beside the key, on the side away from the camera so it stays out of the picture: drag it across the beam to cut light
    l = { ...R(nm("Flag"), keyAz + (keyAz < 0 ? -32 : 32), keyD * .6, product ? .1 : .25), head: "flag", dim: product ? "s" : "m" };
  else if (head === "vflat")   // the classic big white bounce on the side opposite the key
    l = { ...R(nm("V-flat"), keyAz < 0 ? 70 : -70, product ? 1.0 : 1.5, 0), head: "vflat", surface: "white" };
  else l = L(product ? "strip" : "softbox", NAMES.find(x => !used.has(x)) || `Light ${n + 1}`, az, product ? .6 : 1.6, product ? .25 : .4, product ? -4 : -2.5, { head });
  state.lights.push(l);
  syncScene();
  select({ kind: "light", id: l.id });
  commit(); renderPanels();
  hideHint();
}
function removeLight(id) {
  state.lights = state.lights.filter(l => l.id !== id);
  if (solo === id) solo = null;
  select(null); syncScene(); commit(); renderPanels();
}
function duplicateLight(id) {
  const s = state.lights.find(l => l.id === id); if (!s) return;
  const a = aimPoint(), az = Math.atan2(s.x - a.x, s.z - a.z) + rad(25), d = Math.hypot(s.x - a.x, s.z - a.z);
  const c = { ...s, id: uid(), name: s.name + " 2", x: a.x + Math.sin(az) * d, z: a.z + Math.cos(az) * d };
  state.lights.push(c); syncScene(); select({ kind: "light", id: c.id }); commit(); renderPanels();
}

/* =========================================================================
   Selection, picking, dragging
   ========================================================================= */
const getLight = id => state.lights.find(l => l.id === id);
function select(sel) {
  selected = sel;
  gizmo.detach();
  if (sel && sel.kind === "light" && fixtures.get(sel.id)) gizmo.attach(fixtures.get(sel.id).root);
  if (sel && sel.kind === "camera") gizmo.attach(rig);
  updateSelectionVisuals();
  renderInspector(); renderScene(); renderSubjectCard();
  dirty = true;
}
function updateSelectionVisuals() {
  fixtures.forEach((f, id) => { const on = selected && selected.kind === "light" && selected.id === id; f.ring.visible = !!on; f.label.classList.toggle("sel", !!on); });
  rigRing.visible = !!(selected && selected.kind === "camera");
  camLabel.classList.toggle("sel", !!(selected && selected.kind === "camera"));
  gizmo.showY = viewMode !== "top";
  gizmo.setSize(kindOf(state.subject.type) === "product" ? .6 : .85);
}

let downAt = null, gizmoDragged = false;
gizmo.addEventListener("dragging-changed", e => {
  orbit.enabled = !e.value && viewMode === "studio";
  orbitTop.enabled = !e.value && viewMode === "top";
  if (!e.value) { commit(); renderInspector(); renderScene(); }
  gizmoDragged = true;
});
gizmo.addEventListener("objectChange", () => {
  const o = gizmo.object; if (!o || !selected) return;
  o.position.y = clamp(o.position.y, .1, 4.5);
  o.position.x = clamp(o.position.x, -6, 6); o.position.z = clamp(o.position.z, -2.5, 8);
  if (selected.kind === "light") {
    const d = getLight(selected.id); d.x = o.position.x; d.y = o.position.y; d.z = o.position.z;
    fixtures.get(d.id).sync(d);
  } else if (selected.kind === "camera") {
    Object.assign(state.camera, { x: o.position.x, y: o.position.y, z: o.position.z });
    syncCamera();
  }
  updateLighting(); refreshFields();
});
gizmo.addEventListener("change", () => redraw = true);
orbit.addEventListener("change", () => moved = true);
orbitTop.addEventListener("change", () => moved = true);

const ray = new THREE.Raycaster(); ray.layers.enableAll();
/* Grab a light (or the camera) and drag it across the floor; hold Shift to raise or lower it */
const dragPlane = new THREE.Plane(), dragHit = new THREE.Vector3(), dragOff = new THREE.Vector3();
let drag = null;
function aimRay(e) {
  const r = renderer.domElement.getBoundingClientRect(), cam = activeCamera(), vp = viewRectFor(cam, r.width, r.height);
  const x = ((e.clientX - r.left - vp.x) / vp.w) * 2 - 1, y = -((e.clientY - r.top - vp.y) / vp.h) * 2 + 1;
  if (Math.abs(x) > 1 || Math.abs(y) > 1) return false;
  ray.setFromCamera(new THREE.Vector2(x, y), cam);
  return true;
}
function pickAt(e) {
  if (!aimRay(e)) return null;
  const picks = [];
  scene.traverseVisible(o => { if (o.isMesh && o.userData.pick) picks.push(o); });
  if (subject) subject.traverse(o => { if (o.userData.proxy) picks.push(o); });
  return ray.intersectObjects(picks, false)[0] || null;
}
renderer.domElement.addEventListener("pointerdown", e => {
  if (viewMode === "camera" || e.button > 0) return;
  if (gizmo.object && typeof gizmo._getPointer === "function") { gizmo.pointerHover(gizmo._getPointer(e)); if (gizmo.axis) return; }   // the arrows win
  const hit = pickAt(e); if (!hit) return;
  const pk = hit.object.userData.pick;
  if (pk.kind !== "light" && pk.kind !== "camera") return;
  const obj = pk.kind === "light" ? getLight(pk.id) : state.camera;
  if (!obj) return;
  drag = { pk, obj, y0: e.clientY, h0: obj.y, vertical: e.shiftKey, moved: false };
  dragPlane.setFromNormalAndCoplanarPoint(V3(0, 1, 0), V3(0, obj.y, 0));
  if (ray.ray.intersectPlane(dragPlane, dragHit)) dragOff.set(obj.x - dragHit.x, 0, obj.z - dragHit.z); else dragOff.set(0, 0, 0);
  if (!(selected && selected.kind === pk.kind && selected.id === pk.id)) select(pk);
  orbit.enabled = orbitTop.enabled = false;
  try { renderer.domElement.setPointerCapture(e.pointerId); } catch (err) {}
  setCur("dragging", true); setCur("lifting", e.shiftKey); curTip.classList.remove("on");
  e.stopImmediatePropagation(); e.preventDefault();
  hideHint();
}, { capture: true });
renderer.domElement.addEventListener("pointermove", e => {
  if (!drag) return;
  e.stopImmediatePropagation();
  const o = drag.obj, small = kindOf(state.subject.type) === "product";
  if (drag.vertical || e.shiftKey) {
    if (!drag.vertical) { drag.vertical = true; drag.y0 = e.clientY; drag.h0 = o.y; }
    o.y = clamp(drag.h0 + (drag.y0 - e.clientY) * (small ? .003 : .008), .1, 4.5);
  } else if (aimRay(e) && ray.ray.intersectPlane(dragPlane, dragHit)) {
    o.x = clamp(dragHit.x + dragOff.x, -6, 6); o.z = clamp(dragHit.z + dragOff.z, -2.5, 8);
  }
  drag.moved = true; setCur("lifting", drag.vertical);
  if (drag.pk.kind === "light") fixtures.get(o.id).sync(o); else syncCamera();
  updateLighting(); refreshFields();
}, { capture: true });
/* the pointer shows what it's over, and says how to move it */
const viewEl = $("#view"), curTip = $("#curTip"), fine = matchMedia("(hover: hover) and (pointer: fine)");
let hoverT = 0, orbiting = false;
const setCur = (c, on) => viewEl.classList.toggle(c, on);
function hoverAt(e) {
  if (!fine.matches || drag) return;
  let hit = null;
  if (viewMode !== "camera" && !orbiting && !gizmo.dragging) { hit = pickAt(e); if (hit && !["light", "camera"].includes(hit.object.userData.pick.kind)) hit = null; }
  setCur("over", !!hit || (!!gizmo.object && !!gizmo.axis && viewMode !== "camera"));
  curTip.classList.toggle("on", !!hit);
  if (!hit) return;
  const pk = hit.object.userData.pick, d = pk.kind === "light" ? getLight(pk.id) : null, r = viewEl.getBoundingClientRect();
  curTip.innerHTML = `<b></b><small>Drag to move · Shift + drag to raise</small>`; curTip.firstChild.textContent = d ? d.name : "Camera";
  const x = Math.min(e.clientX - r.left + 20, r.width - curTip.offsetWidth - 8), y = Math.min(e.clientY - r.top + 20, r.height - curTip.offsetHeight - 8);
  curTip.style.transform = `translate(${x}px, ${y}px)`;
}
renderer.domElement.addEventListener("pointermove", e => { const t = performance.now(); if (e.pointerType === "mouse" && !e.buttons && t - hoverT > 40) { hoverT = t; hoverAt(e); } });
renderer.domElement.addEventListener("pointerleave", () => { setCur("over", false); curTip.classList.remove("on"); });
for (const o of [orbit, orbitTop]) { o.addEventListener("start", () => { orbiting = true; setCur("orbiting", true); curTip.classList.remove("on"); }); o.addEventListener("end", () => { orbiting = false; setCur("orbiting", false); }); }
gizmo.addEventListener("dragging-changed", e => setCur("dragging", e.value));
const endDrag = () => {
  setCur("dragging", false); setCur("lifting", false);
  if (!drag) return;
  const moved = drag.moved; drag = null;
  orbit.enabled = viewMode === "studio"; orbitTop.enabled = viewMode === "top";
  if (moved) { commit(); renderScene(); }
};
renderer.domElement.addEventListener("pointerup", e => { if (drag) { endDrag(); e.stopImmediatePropagation(); } }, { capture: true });
renderer.domElement.addEventListener("pointercancel", endDrag, { capture: true });
renderer.domElement.addEventListener("pointerdown", e => { downAt = [e.clientX, e.clientY]; gizmoDragged = false; });
renderer.domElement.addEventListener("pointerup", e => {
  if (!downAt || gizmoDragged || gizmo.dragging) return;
  if (Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return;
  if (!aimRay(e)) return;
  const hit = pickAt(e);
  if (!hit) { select(null); return; }
  select(hit.object.userData.pick);
  hideHint();
});

addEventListener("keydown", e => {
  if (e.target.matches("input, select, textarea") || document.querySelector("dialog[open]")) return;
  const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && k === "z") { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  if ((e.ctrlKey || e.metaKey) && k === "y") { e.preventDefault(); redo(); return; }
  if (k === "1") setView("studio"); if (k === "2") setView("top"); if (k === "3") setView("camera");
  if (k === "escape") select(null);
  if (selected && selected.kind === "light") {
    if (k === "delete" || k === "backspace") { e.preventDefault(); removeLight(selected.id); }
    if (k === "d" && !e.ctrlKey && !e.metaKey) duplicateLight(selected.id);
    if (k === "h") { const d = getLight(selected.id); d.on = !d.on; updateLighting(); commit(); renderScene(); renderInspector(); }
  }
});

/* =========================================================================
   Views
   ========================================================================= */
function activeCamera() { return viewMode === "top" ? topCam : viewMode === "camera" ? photoCam : studioCam; }
function setView(v) {
  viewMode = v; viewEl.classList.toggle("shot", v === "camera"); viewEl.classList.remove("over"); curTip.classList.remove("on");
  document.querySelectorAll("#tabs button").forEach(b => b.classList.toggle("on", b.dataset.v === v));
  orbit.enabled = v === "studio"; orbitTop.enabled = v === "top";
  gizmo.camera = activeCamera();
  gizmo.showY = v !== "top";
  $("#frame").style.display = v === "camera" ? "block" : "none";
  $("#pip").style.display = v === "camera" ? "none" : "block";
  dirty = true;
}
document.querySelectorAll("#tabs button").forEach(b => b.onclick = () => setView(b.dataset.v));
$("#pip").onclick = () => setView("camera");
$("#tLabels").onclick = e => { showLabels = !showLabels; e.currentTarget.classList.toggle("on", showLabels); dirty = true; };
$("#tWork").onclick = e => { workLights = !workLights; e.currentTarget.classList.toggle("on", workLights); dirty = true; };
$("#tBeams").onclick = e => { showBeams = !showBeams; e.currentTarget.classList.toggle("on", showBeams); updateLighting(); };
function focusView() {
  const a = aimPoint(), product = kindOf(state.subject.type) === "product";
  const k = (product ? .42 : 1) * (isMobile() ? 1.5 : 1);   // pull back on tall phone screens
  orbitTop.target.set(a.x, 0, a.z - .3 * k); topCam.position.set(a.x, 25, a.z - .3 * k); topCam.zoom = product ? 2.4 : 1; topCam.updateProjectionMatrix();
  orbit.target.set(a.x, a.y - .25 * k, a.z - .2 * k); studioCam.position.set(a.x + 1.2 * k, a.y + 2.9 * k, a.z + 6 * k);
  dirty = true;
}
$("#tFocus").onclick = focusView;
// step back until every light fits in the studio view
function frameLights() {
  focusView();
  const dir = studioCam.position.clone().sub(orbit.target);
  for (let i = 0; i < 14; i++) {
    studioCam.lookAt(orbit.target); studioCam.updateMatrixWorld();
    if (state.lights.every(l => { const p = V3(l.x, l.y, l.z).project(studioCam); return Math.abs(p.x) < .74 && Math.abs(p.y) < .74; })) break;
    dir.multiplyScalar(1.08); studioCam.position.copy(orbit.target).add(dir);
  }
  dirty = true;
}

let W = 1, H = 1;
function resize() {
  const r = view.getBoundingClientRect();
  W = Math.max(1, r.width); H = Math.max(1, r.height);
  renderer.setSize(W, H);
  studioCam.aspect = W / H; studioCam.updateProjectionMatrix();
  meterBox = null;
  const half = 4.2;
  topCam.left = -half * W / H; topCam.right = half * W / H; topCam.top = half; topCam.bottom = -half; topCam.updateProjectionMatrix();
  dirty = true;
}
new ResizeObserver(resize).observe(view);

function viewRectFor(cam, w, h) {
  if (cam !== photoCam || viewMode !== "camera") return { x: 0, y: 0, w, h };
  const m = isMobile() ? 14 : 26, top = isMobile() ? 54 : 64, bottom = isMobile() ? 64 : 76;
  const aw = w - 2 * m, ah = h - top - bottom, a = photoCam.aspect;
  let fw = aw, fh = aw / a; if (fh > ah) { fh = ah; fw = ah * a; }
  return { x: (w - fw) / 2, y: top + (ah - fh) / 2, w: fw, h: fh };
}

/* Drawing. While something moves, the picture is drawn once per frame at a size this device can keep up with.
   As soon as it's still, it goes to full size and is refined over the next few frames (Picture in optics.js). */
const meterEl = $("#meter"); let meterBox = null;   // keep the camera view clear of the readings bar on narrow windows
const meterLift = pw => { if (!meterBox) meterBox = [meterEl.offsetLeft + meterEl.offsetWidth, meterEl.offsetHeight]; return meterBox[0] > W - pw - 24 ? meterBox[1] + 24 : 0; };
let liveScale = isMobile() ? .7 : .8, lastLive = 0, wasLive = false, lastTick = 0, tick = 0;
function drawInto(pic, cam, w, h, live) {
  pic.size(w, h);
  if (pic.done) return;
  renderer.shadowMap.needsUpdate = true;   // only the lights marked in updateLighting are actually redrawn
  const photo = cam === photoCam, rv = rig.visible, sv = rigStand.group.visible;
  work.intensity = !photo && workLights ? .9 * Math.PI / renderer.toneMappingExposure : 0;
  if (photo) rig.visible = rigStand.group.visible = false;
  const top = subject && subject.userData.top;
  if (top) { setFrame(pic.n, renderer.toneMappingExposure); stepCaustics(renderer, live ? 1 : 4); drawMirror(renderer, scene, cam, w * (live ? .3 : 1), h * (live ? .3 : 1), [top], TY, pic.n); }
  pic.add(renderer, scene, cam, spotList());
  rig.visible = rv; rigStand.group.visible = sv; work.intensity = 0;
}
const spotList = () => [...[...fixtures.values()].map(f => f.spot), ...spares.map(p => p.spot)];
function render(live) {
  const cam = activeCamera(), pr = renderer.getPixelRatio(), k = live ? liveScale : 1;
  const frame = $("#frame"), pip = $("#pip"), shot = viewMode === "camera";
  const r = shot ? viewRectFor(photoCam, W, H) : { x: 0, y: 0, w: W, h: H };
  drawInto(mainPic, cam, r.w * pr * k, r.h * pr * k, live);
  let p = null;
  if (!shot) {
    const a = photoCam.aspect;
    let pw = Math.min(isMobile() ? 120 : 230, W * .32), ph = pw / a;
    const maxH = isMobile() ? 150 : 250; if (ph > maxH) { ph = maxH; pw = ph * a; }
    p = { x: W - pw - (isMobile() ? 10 : 14), y: isMobile() ? 66 : H - ph - 14 - meterLift(pw), w: pw, h: ph };
    if (!shotPic.n || (!live && tick % 2) || mainPic.done) drawInto(shotPic, photoCam, pw * pr, ph * pr, live);
  }
  renderer.setRenderTarget(null); renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H); renderer.setClearColor(BG); renderer.clear();
  const port = q => { renderer.setViewport(q.x, H - q.y - q.h, q.w, q.h); renderer.setScissor(q.x, H - q.y - q.h, q.w, q.h); renderer.setScissorTest(true); };
  port(r); mainPic.show(renderer);
  if (shot) {
    Object.assign(frame.style, { left: r.x + "px", top: r.y + "px", width: r.w + "px", height: r.h + "px" });
    if (!frame.dataset.ready) {
      frame.innerHTML = '<div class="g" style="left:33.33%;top:0;bottom:0;width:1px"></div><div class="g" style="left:66.66%;top:0;bottom:0;width:1px"></div>' +
        '<div class="g" style="top:33.33%;left:0;right:0;height:1px"></div><div class="g" style="top:66.66%;left:0;right:0;height:1px"></div><div class="info"></div>';
      frame.dataset.ready = 1;
    }
    const c = state.camera;
    frame.querySelector(".info").textContent = `${c.focal}mm · f/${c.N} · ${shutterName(c.t)} · ISO ${c.iso} · ${c.format}`;
    placeRefPip(r);
  } else {
    gizmoHelper.visible = !!gizmo.object;
    renderer.clearDepth(); renderer.render(overlay, cam);
    port(p); shotPic.show(renderer);
    Object.assign(pip.style, { left: p.x + "px", top: p.y + "px", width: p.w + "px", height: p.h + "px" });
    placeRefPip(p); pipBox = p;
  }
  renderer.setScissorTest(false);
  placeLabels(cam);
}

const _v = new THREE.Vector3();
let pipBox = { x: 1e6, y: 0, w: 0, h: 0 };
function placeLabels(cam) {
  const show = showLabels && viewMode !== "camera";
  const lift = kindOf(state.subject.type) === "product" ? .2 : .35;
  fixtures.forEach(f => {
    if (!show) { f.label.style.display = "none"; return; }
    _v.copy(f.root.position); if (viewMode === "studio") _v.y += lift;
    _v.project(cam);
    const lx = (_v.x * .5 + .5) * W, ly = (-_v.y * .5 + .5) * H, q = pipBox;
    const vis = _v.z < 1 && Math.abs(_v.x) < 1.1 && Math.abs(_v.y) < 1.1 && !(lx > q.x - 24 && lx < q.x + q.w + 24 && ly > q.y && ly < q.y + q.h + 26);   // not on top of the camera view
    f.label.style.display = vis ? "block" : "none";
    f.label.style.transform = `translate(${(_v.x * .5 + .5) * W}px, ${(-_v.y * .5 + .5) * H}px) translate(-50%, -100%)`;
  });
  if (show) {
    _v.copy(rig.position); if (viewMode === "studio") _v.y += .3; _v.project(cam);
    camLabel.style.display = _v.z < 1 ? "block" : "none";
    camLabel.style.transform = `translate(${(_v.x * .5 + .5) * W}px, ${(-_v.y * .5 + .5) * H}px) translate(-50%, -100%)`;
  } else camLabel.style.display = "none";
}

/* =========================================================================
   Panels
   ========================================================================= */
function renderPalette() {
  $("#brand").innerHTML = Object.entries(BRANDS).map(([k, b]) => `<button data-b="${k}" class="${k === state.brand ? "on" : ""}">${b.label}</button>`).join("");
  $("#brand").querySelectorAll("button").forEach(b => b.onclick = () => { state.brand = b.dataset.b; commit(); renderPalette(); });
  const heads = Object.entries(HEADS).filter(([, h]) => h.brand === state.brand);
  $("#palette").innerHTML = heads.map(([k, h]) => `<button data-h="${k}" title="${h.name} · ${h.note}">${icon("strobe")}${h.short}<small style="font-size:9.5px;color:var(--dim)">${h.ws} Ws</small></button>`).join("") +
    `<h5 class="pal-h">Shape the light</h5>` +
    [["reflector", "Reflector", "bounce", "A round bounce card: white, silver or gold"], ["flag", "Flag", "blocks", "A black flag cuts light off part of the set"],
     ["scrim", "Scrim", "softens", "Silk in a frame: shine a light through it for a big soft source"], ["vflat", "V-flat", "big bounce", "Two 1.2 × 2.4 m boards: white to bounce, black to darken"]]
      .map(([k, t, n, tip]) => `<button data-h="${k}" title="${tip}">${icon(k)}${t}<small style="font-size:9.5px;color:var(--dim)">${n}</small></button>`).join("");
  $("#palette").querySelectorAll("button").forEach(b => b.onclick = () => { addLight(b.dataset.h); if (isMobile()) showSheet("right"); });
  renderGobos();
}
/* Shadow patterns: a cut-out plate that goes in front of the selected light (or the key light) */
const goboTarget = () => { const d = selected && selected.kind === "light" ? getLight(selected.id) : null; return d && !isRefl(d) ? d : state.lights.find(l => l.gobo) || state.lights.find(l => !isRefl(l) && l.aim !== "backdrop"); };
let thumbs = null;
const goboButtons = cur => { thumbs = thumbs || Object.fromEntries(Object.keys(GOBOS).map(k => [k, goboThumb(k)]));
  return Object.entries(GOBOS).map(([k, g]) => `<button data-g="${k}" class="gobo${k === cur ? " on" : ""}" title="${g.tip}"><img src="${thumbs[k]}" alt="" width="44" height="44">${g.label}</button>`).join(""); };
function renderGobos() {
  const el = $("#gobos"), d = goboTarget();
  el.innerHTML = goboButtons(d && d.gobo);
  el.querySelectorAll("button").forEach(b => b.onclick = () => { const t = goboTarget(); setGobo(t, t && t.gobo === b.dataset.g ? null : b.dataset.g); if (isMobile()) setView("camera"); });
}
function setGobo(d, id) {
  if (!d) { if (!HEADS[mainHead()]) return; addLight(mainHead()); d = getLight(selected.id); }
  const level = () => { const f = fixtures.get(d.id); return f && f.out ? illuminance(f, aimPoint(), V3(d.x, d.y, d.z).sub(aimPoint()).normalize()) : 0; };
  const before = level();
  if (id && d.mod !== "projector") { d.modBefore = d.mod; d.gridBefore = d.grid; d.mod = "projector"; d.grid = false; d.gotoFeather = d.feather; d.feather = 0; }
  if (!id && d.gobo) { d.mod = MODS[d.modBefore] ? d.modBefore : "softbox"; d.grid = !!d.gridBefore; d.feather = d.gotoFeather || 0; delete d.modBefore; delete d.gridBefore; delete d.gotoFeather; }
  if (id) d.gobo = id; else delete d.gobo;
  syncScene();
  const after = level();   // keep the same brightness on the face
  if (before > 0 && after > 0) { d.stops = clamp(d.stops + Math.log2(before / after), HEADS[d.head].min, 0); updateLighting(); }
  select({ kind: "light", id: d.id }); commit(); renderPanels(); renderGobos();
  toast(id ? `${GOBOS[id].label} on ${d.name}` : `Pattern off ${d.name}`);
}

const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const swatchColor = d => isRefl(d) ? (d.surface === "gold" && d.head === "reflector" ? "#d9aa55" : "#ffffff")
  : GELS[d.gel] && GELS[d.gel].rgb ? "#" + new THREE.Color(...GELS[d.gel].rgb).getHexString() : "#ffffff";
const EYE_ON = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYE_OFF = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3.2 3.9M6.6 6.6C3.8 8.4 2 12 2 12s4 7 10 7a9.6 9.6 0 0 0 5.4-1.6"/></svg>';
function renderScene() {
  const sel = (k, id) => selected && selected.kind === k && (id === undefined || selected.id === id) ? " sel" : "";
  const c = state.camera;
  let h = `
    <div class="item${sel("camera")}" data-k="camera"><span class="sw" style="color:var(--accent);background:var(--accent)"></span><div class="nm">Camera<small>${c.focal}mm · f/${c.N} · ISO ${c.iso}</small></div></div>
    <div class="item${sel("backdrop")}" data-k="backdrop"><span class="sw" style="color:${state.backdrop.color};background:${state.backdrop.color}"></span><div class="nm">Backdrop<small>Paper sweep</small></div></div>`;
  for (const d of state.lights) {
    const on = isOn(d);
    h += `<div class="item${sel("light", d.id)}${on ? "" : " off"}" data-k="light" data-id="${d.id}">
      <span class="sw" style="color:${swatchColor(d)};background:${swatchColor(d)}"></span>
      <div class="nm">${esc(d.name)}<small>${esc(lightTitle(d))}</small></div><span class="val">${isRefl(d) ? "" : powerLabel(d)}</span>
      <button class="eye" data-eye="${d.id}" title="${d.on ? "Turn off" : "Turn on"} (H)">${d.on ? EYE_ON : EYE_OFF}</button>
    </div>`;
  }
  $("#scene").innerHTML = h;
  $("#count").textContent = state.lights.length ? `${state.lights.length} light${state.lights.length > 1 ? "s" : ""}` : "";
  $("#scene").querySelectorAll(".item").forEach(el => el.onclick = e => {
    if (e.target.closest(".eye")) return;
    select(el.dataset.k === "light" ? { kind: "light", id: el.dataset.id } : { kind: el.dataset.k });
    if (isMobile()) showSheet("right");
  });
  $("#scene").querySelectorAll(".eye").forEach(b => b.onclick = () => { const d = getLight(b.dataset.eye); d.on = !d.on; updateLighting(); commit(); renderScene(); renderInspector(); });
}

// ---- inspector field builders ----
let fields = [];
let sliding = false;
function refreshFields() { fields.forEach(f => f()); updateMeterUI(); }
/* a small "?" next to anything a beginner might not know */
let helpScope = "";
const helpKey = t => HELP[`${helpScope}:${t}`] ? `${helpScope}:${t}` : HELP[t] ? t : null;
const q = t => { const k = helpKey(t); return k ? `<button type="button" class="q" data-help="${k}" aria-label="What is ${HELP[k][0]}?">?</button>` : ""; };
function showHelp(el, k) {
  const h = HELP[k], p = $("#helpPop"); if (!h) return;
  p.innerHTML = `<b>${h[0]}</b><p>${h[1]}</p>`;
  if (p.showPopover) { if (!p.matches(":popover-open")) p.showPopover(); } else p.style.display = "block";
  const r = el.getBoundingClientRect(), w = p.offsetWidth, ht = p.offsetHeight;
  p.style.left = clamp(r.left + r.width / 2 - w / 2, 12, innerWidth - w - 12) + "px";
  p.style.top = (r.bottom + ht + 14 < innerHeight ? r.bottom + 8 : Math.max(12, r.top - ht - 8)) + "px";
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-help]"); if (!b) return;
  e.preventDefault(); e.stopPropagation(); showHelp(b, b.dataset.help);
}, true);
document.addEventListener("scroll", () => { const p = $("#helpPop"); if (p.hidePopover && p.matches(":popover-open")) p.hidePopover(); }, true);
function sec(title, extra = "") { const s = document.createElement("div"); s.className = "sec"; s.innerHTML = `<h3><span>${title}${q(title)}</span>${extra}</h3>`; return s; }
function slider(parent, { label, min, max, step = 1, get, set, fmt = v => v, quiet }) {
  const f = document.createElement("div"); f.className = "field";
  f.innerHTML = `<label><span>${label}${q(label)}</span><output></output></label><input type="range" min="${min}" max="${max}" step="${step}">`;
  const inp = f.querySelector("input"), out = f.querySelector("output");
  const paint = () => { inp.style.setProperty("--p", ((inp.value - min) / (max - min) * 100) + "%"); out.textContent = fmt(+inp.value); };
  const upd = () => { if (document.activeElement === inp && sliding) return; inp.value = get(); paint(); };
  inp.addEventListener("pointerdown", () => sliding = true);
  inp.addEventListener("input", () => { set(+inp.value); paint(); });
  inp.addEventListener("change", () => { sliding = false; if (!quiet) { commit(); renderScene(); } });
  upd(); fields.push(upd); parent.appendChild(f); return f;
}
function seg(parent, { label, options, get, set, quiet }) {
  const f = document.createElement("div"); f.className = "field";
  f.innerHTML = (label ? `<label><span>${label}${q(label)}</span></label>` : "") + `<div class="seg">${options.map(([v, t]) => `<button data-v="${v}">${t}</button>`).join("")}</div>`;
  const upd = () => f.querySelectorAll(".seg button").forEach(b => b.classList.toggle("on", String(get()) === b.dataset.v));
  f.querySelectorAll(".seg button").forEach(b => b.onclick = () => { const o = options.find(o => String(o[0]) === b.dataset.v); set(o[0]); upd(); if (!quiet) { commit(); renderScene(); } });
  upd(); fields.push(upd); parent.appendChild(f); return f;
}
function swatches(parent, { label, colors, get, set }) {
  const f = document.createElement("div"); f.className = "field";
  f.innerHTML = `<label><span>${label}${q(label)}</span></label><div class="swatches">${colors.map(c => `<button data-c="${c}" style="background:${c}" title="${c}"></button>`).join("")}<input type="color"></div>`;
  const inp = f.querySelector("input");
  const upd = () => { const v = get().toLowerCase(); inp.value = v; f.querySelectorAll(".swatches button").forEach(b => b.classList.toggle("on", b.dataset.c.toLowerCase() === v)); };
  f.querySelectorAll(".swatches button").forEach(b => b.onclick = () => { set(b.dataset.c); upd(); commit(); renderScene(); });
  inp.addEventListener("input", () => { set(inp.value); upd(); });
  inp.addEventListener("change", () => { commit(); renderScene(); });
  upd(); fields.push(upd); parent.appendChild(f); return f;
}
function toggle(parent, { label, get, set }) {
  const f = document.createElement("label"); f.className = "toggle field";
  // the label must name its checkbox: without that, a click on the switch goes to the "?" button, which comes first
  const id = f.htmlFor = "sw" + uid();
  f.innerHTML = `<span>${label}${q(label)}</span><input type="checkbox" role="switch" id="${id}"><i></i>`;
  const inp = f.querySelector("input");
  const upd = () => inp.checked = !!get();
  inp.onchange = () => { set(inp.checked); commit(); renderScene(); renderInspector(); };
  upd(); fields.push(upd); parent.appendChild(f); return f;
}
function buttons(parent, list) {
  const r = document.createElement("div"); r.className = "row field";
  list.forEach(([t, fn, cls]) => { const b = document.createElement("button"); b.className = "btn " + (cls || ""); b.textContent = t; b.onclick = fn; r.appendChild(b); });
  parent.appendChild(r); return r;
}
function readout(parent, items) {
  const r = document.createElement("div"); r.className = "readout";
  const upd = () => r.innerHTML = items().map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join("");
  upd(); fields.push(upd); parent.appendChild(r); return r;
}
function hint(parent, text) { const p = document.createElement("p"); p.className = "hint field"; p.textContent = text; parent.appendChild(p); return p; }
const polarOf = o => { const a = aimPoint(); return { az: deg(Math.atan2(o.x - a.x, o.z - a.z)), d: Math.hypot(o.x - a.x, o.z - a.z) }; };
const setPolar = (o, az, d) => { const a = aimPoint(); o.x = a.x + Math.sin(rad(az)) * d; o.z = a.z + Math.cos(rad(az)) * d; };
const stopsTo = (a, b) => Math.log2(a / b);
const fmtM = v => v < 1 ? Math.round(v * 100) + " cm" : v.toFixed(2) + " m";

function renderInspector() {
  fields = [];
  const root = $("#inspector"); root.innerHTML = "";
  const s = selected; helpScope = s ? s.kind : "";
  if (!s) return renderOverview(root);
  if (s.kind === "light") return renderLightInspector(root, getLight(s.id));
  if (s.kind === "camera") return renderCameraInspector(root);
  if (s.kind === "subject") return renderSubjectInspector(root);
  if (s.kind === "backdrop") return renderBackdropInspector(root);
}

function renderLightInspector(root, d) {
  if (!d) return renderOverview(root);
  const S = spec(d), f = fixtures.get(d.id);
  const product = kindOf(state.subject.type) === "product";
  const upd = () => { fixtures.get(d.id).sync(d); updateLighting(); };
  const a = sec(isRefl(d) ? GRIP[d.head] : HEADS[d.head].name, `<em>${isOn(d) ? (solo === d.id ? "Solo" : "On") : "Off"}</em>`); root.appendChild(a);
  const nm = document.createElement("div"); nm.className = "field";
  nm.innerHTML = `<input type="text" value="${esc(d.name)}" maxlength="24">`;
  nm.querySelector("input").oninput = e => { d.name = e.target.value || "Light"; f.label.textContent = d.name; };
  nm.querySelector("input").onchange = () => { commit(); renderScene(); };
  a.appendChild(nm);
  readout(a, () => {
    const p = lastMeter?.per.find(x => x.f.id === d.id), key = lastMeter?.key;
    const dist = V3(d.x, d.y, d.z).distanceTo(fixtures.get(d.id).aim);
    const rel = p && key && key.f.id !== d.id && p.eOwn > 0 ? stopsTo(p.eOwn, key.eOwn).toFixed(1) + " st" : (key && key.f.id === d.id ? "Key" : "—");
    return [["Meter at subject", p ? fOf(p.eOwn, p.f.d) : "—"], ["vs key light", rel], ["Distance", fmtM(dist)]];
  });
  if (!isRefl(d)) {
    const h = HEADS[d.head];
    slider(a, { label: "Power", min: h.min, max: 0, step: .1, get: () => d.stops, set: v => { d.stops = v; updateLighting(); }, fmt: () => `${powerLabel(d)} · ${wsOf(d)} Ws` });
    const sel = document.createElement("div"); sel.className = "field";
    sel.innerHTML = `<label><span>Flash head${q("Flash head")}</span></label><select class="btn" style="width:100%">${Object.entries(HEADS).map(([k, x]) => `<option value="${k}"${k === d.head ? " selected" : ""}>${x.name} · ${x.ws} Ws</option>`).join("")}</select>`;
    sel.querySelector("select").onchange = e => { d.head = e.target.value; d.stops = clamp(d.stops, HEADS[d.head].min, 0); upd(); commit(); renderScene(); renderInspector(); };
    a.appendChild(sel);
    seg(a, { label: "Modifier", options: Object.entries(MODS).map(([k, m]) => [k, m.short]), get: () => d.mod, set: v => { d.mod = v; if (v !== "projector") delete d.gobo; if (!MODS[v].grid) d.grid = false; upd(); renderInspector(); } });
    { const t = document.createElement("p"); t.className = "shaper"; t.textContent = SHAPERS[d.mod] || ""; a.appendChild(t); }
    if (d.mod === "projector") {
      const g = document.createElement("div"); g.className = "field"; g.innerHTML = `<label><span>Shadow pattern${q("Shadow pattern")}</span></label><div class="gobos">${goboButtons(d.gobo)}</div>`;
      g.querySelectorAll(".gobos button").forEach(b => b.onclick = () => setGobo(d, d.gobo === b.dataset.g ? null : b.dataset.g)); a.appendChild(g);
      if (d.gobo) {
        slider(a, { label: "Pattern size", min: .4, max: 2.2, step: .1, get: () => d.gsize || 1, set: v => { d.gsize = v; upd(); }, fmt: v => Math.round(v * 100) + "%" });
        slider(a, { label: "Rotate", min: -90, max: 90, step: 1, get: () => d.grot || 0, set: v => { d.grot = v; upd(); }, fmt: v => v + "°" });
        slider(a, { label: "Shadow edge", min: 0, max: 100, step: 1, get: () => d.gsoft ?? 12, set: v => { d.gsoft = v; upd(); }, fmt: v => v < 8 ? "razor sharp" : v < 30 ? "crisp" : v < 65 ? "soft" : "very soft" });
      }
      slider(a, { label: "Beam", min: 6, max: 38, step: 1, get: () => d.zoom || 20, set: v => { d.zoom = v; upd(); }, fmt: v => v * 2 + "° wide" });
    }
    if (S.grid) toggle(a, { label: "Honeycomb grid (less spill)", get: () => d.grid, set: v => { d.grid = v; upd(); } });
    const gf = document.createElement("div"); gf.className = "field";
    gf.innerHTML = `<label><span>Gel${q("Gel")}</span><output></output></label><select class="btn" style="width:100%">${Object.entries(GELS).map(([k, g]) => `<option value="${k}"${k === (d.gel || "none") ? " selected" : ""}>${g.label}</option>`).join("")}</select>`;
    const gOut = gf.querySelector("output"), gNote = () => { const G = GELS[d.gel]; gOut.textContent = G && G.rgb ? `−${Math.log2(1 / G.t).toFixed(1)} stops` : ""; };
    gf.querySelector("select").onchange = e => { d.gel = e.target.value === "none" ? undefined : e.target.value; gNote(); upd(); commit(); renderScene(); };
    gNote(); a.appendChild(gf);
  } else if (d.head === "flag") {
    seg(a, { label: "Size", options: Object.entries(FLAG_SIZES).map(([k, v]) => [k, v[2]]), get: () => d.dim || "m", set: v => { d.dim = v; upd(); } });
    hint(a, "A flag blocks light. Put it in a light's path to keep that light off the backdrop, the lens or part of the subject. Beside the subject, its black side also darkens the shadows (negative fill).");
  } else if (d.head === "scrim") {
    seg(a, { label: "Silk", options: Object.entries(SILKS).map(([k, v]) => [k, v.label]), get: () => d.silk || "full", set: v => { d.silk = v; upd(); } });
    seg(a, { label: "Size", options: Object.entries(SCRIM_SIZES).map(([k, v]) => [k, v[2]]), get: () => d.dim || "m", set: v => { d.dim = v; upd(); } });
    hint(a, "Shine a light through the scrim from behind: the whole frame becomes the light, so it's as soft as the frame is big. A 1 stop silk passes half the light. Move the scrim closer to the subject for softer light.");
  } else if (d.head === "vflat") {
    seg(a, { label: "Side facing the subject", options: [["white", "White"], ["black", "Black"]], get: () => d.surface === "black" ? "black" : "white", set: v => { d.surface = v; upd(); } });
    hint(a, "White side: a huge, soft fill bounced from your key light. Black side: soaks up light so the shadow side gets darker and more contrasty. It stands on the floor.");
  } else {
    seg(a, { label: "Surface", options: Object.entries(SURFACES).map(([k, v]) => [k, v.label]), get: () => d.surface || "white", set: v => { d.surface = v; upd(); } });
    slider(a, { label: "Size", min: .3, max: 1.5, step: .05, get: () => d.size, set: v => { d.size = v; upd(); }, fmt: v => Math.round(v * 100) + " cm" });
    hint(a, "A reflector has no power of its own: it bounces back light from the strobes. Silver is about 1½ stops brighter than white; gold warms the skin.");
  }
  const b = sec("Position"); root.appendChild(b);
  slider(b, { label: "Around the subject", min: -180, max: 180, get: () => Math.round(polarOf(d).az), set: v => { setPolar(d, v, polarOf(d).d); upd(); }, fmt: v => v === 0 ? "front" : Math.abs(v) >= 178 ? "behind" : `${Math.abs(v)}° ${v < 0 ? "camera left" : "camera right"}` });
  slider(b, { label: "Distance", min: product ? .1 : .3, max: product ? 2.5 : 6, step: .01, get: () => +polarOf(d).d.toFixed(2), set: v => { setPolar(d, polarOf(d).az, v); upd(); }, fmt: fmtM });
  slider(b, { label: "Height", min: .15, max: 4, step: .01, get: () => +d.y.toFixed(2), set: v => { d.y = v; upd(); }, fmt: fmtM });
  seg(b, { label: "Points at", options: [["subject", "Subject"], ["backdrop", "Backdrop"]], get: () => d.aim, set: v => { d.aim = v; upd(); renderInspector(); } });
  if (d.aim !== "backdrop" && !isRefl(d)) slider(b, { label: "Feather", min: -60, max: 60, get: () => d.feather || 0, set: v => { d.feather = v; upd(); }, fmt: v => v === 0 ? "aimed at subject" : `${Math.abs(v)}° ${v < 0 ? "left" : "right"} of subject` });
  buttons(b, [
    [d.on ? "Turn off" : "Turn on", () => { d.on = !d.on; updateLighting(); commit(); renderScene(); renderInspector(); }],
    [solo === d.id ? "Unsolo" : "Solo", () => { solo = solo === d.id ? null : d.id; updateLighting(); renderScene(); renderInspector(); }],
  ]);
  buttons(b, [["Duplicate", () => duplicateLight(d.id)], ["Remove", () => removeLight(d.id), "danger"]]);
}

function renderCameraInspector(root) {
  const c = state.camera;
  const upd = () => { syncCamera(); updateLighting(); };
  const a = sec("Camera", `<em>${c.format}</em>`); root.appendChild(a);
  readout(a, () => {
    const m = lastMeter; if (!m) return [];
    return [["Meter says", "f/" + nearestStop(m.ideal)], ["Exposure", (m.ev >= 0 ? "+" : "") + m.ev.toFixed(1) + " EV"], ["ISO", c.iso]];
  });
  buttons(a, [["Match exposure to the flash", () => { matchExposure(); commit(); refreshFields(); renderScene(); }, "primary"]]);
  seg(a, { label: "Lens", options: [24, 35, 50, 85, 100, 135].map(v => [v, v + "mm"]), get: () => c.focal, set: v => { c.focal = v; upd(); refreshFields(); } });
  slider(a, { label: "Aperture", min: 0, max: APERTURES.length - 1, get: () => APERTURES.indexOf(nearestStop(c.N)), set: v => { c.N = APERTURES[v]; upd(); }, fmt: v => "f/" + APERTURES[v] });
  slider(a, { label: "ISO", min: 0, max: ISOS.length - 1, get: () => Math.max(0, ISOS.indexOf(c.iso)), set: v => { c.iso = ISOS[v]; upd(); }, fmt: v => "ISO " + ISOS[v] });
  slider(a, { label: "Shutter", min: 0, max: SHUTTERS.length - 1, get: () => Math.max(0, SHUTTERS.findIndex(s => Math.abs(s[0] - c.t) < 1e-6)), set: v => { c.t = SHUTTERS[v][0]; upd(); }, fmt: v => SHUTTERS[v][1] + " s" });
  hint(a, "The flash is far shorter than the shutter, so shutter speed only changes how much room light gets in. Stay at 1/250 or slower to sync.");
  seg(a, { label: "Crop", options: Object.keys(FORMATS).map(k => [k, k]), get: () => c.format, set: v => { c.format = v; upd(); } });
  const product = kindOf(state.subject.type) === "product";
  const b = sec("Position"); root.appendChild(b);
  slider(b, { label: "Distance", min: product ? .15 : .5, max: product ? 3 : 8, step: .01, get: () => +polarOf(c).d.toFixed(2), set: v => { setPolar(c, polarOf(c).az, v); upd(); }, fmt: fmtM });
  slider(b, { label: "Around the subject", min: -180, max: 180, get: () => Math.round(polarOf(c).az), set: v => { setPolar(c, v, polarOf(c).d); upd(); }, fmt: v => v + "°" });
  slider(b, { label: "Height", min: .15, max: 3.5, step: .01, get: () => +c.y.toFixed(2), set: v => { c.y = v; upd(); }, fmt: fmtM });
  slider(b, { label: "Framing (up / down)", min: product ? -.12 : -.8, max: product ? .12 : .5, step: .005, get: () => c.tilt, set: v => { c.tilt = v; upd(); }, fmt: v => Math.abs(v) < .003 ? "centred" : (v > 0 ? "up " : "down ") + Math.abs(v * 100).toFixed(0) + " cm" });
  buttons(b, [["Look through camera", () => setView("camera")]]);
}

function setFace(id) {
  state.subject.face = id === "auto" ? undefined : id;
  const R = subject && subject.userData.rig; if (R) { applyFace(R, poseFace()); lookAt(); castV++; updateLighting(); }
}
function setPose(id) {
  state.subject.pose = id;
  syncScene(); updateLighting(); refreshFields(); renderSubjectCard(); commit(); renderScene();
}
function renderSubjectInspector(root) {
  const s = state.subject, S = SUBJECTS[s.type];
  const a = sec("Subject", `<em>${S.label}</em>`); root.appendChild(a);
  buttons(a, [["Change subject…", openSubjectPicker, "primary"]]);
  slider(a, { label: "Turn", min: -90, max: 90, get: () => s.turn, set: v => { s.turn = v; syncScene(); }, fmt: v => v === 0 ? "facing camera" : `${Math.abs(v)}° to ${v > 0 ? "camera right" : "camera left"}` });
  if (S.kind === "person") {
    const ids = Object.keys(POSES), cur = () => s.pose || "front";
    const step = d => { const i = ids.indexOf(cur()); setPose(ids[(i + d + ids.length) % ids.length]); };
    const pf = document.createElement("div"); pf.className = "field";
    const groups = [...new Set(Object.values(POSES).map(p => p.group))];
    pf.innerHTML = `<label><span>Pose${q("Pose")}</span></label><div class="row" style="gap:6px"><button class="btn icon round" title="Previous pose" aria-label="Previous pose"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 6 8.5 12l6 6"/></svg></button>
      <select class="btn" style="flex:1;min-width:0">${groups.map(gr => `<optgroup label="${gr}">${ids.filter(k => POSES[k].group === gr).map(k => `<option value="${k}">${POSES[k].label}</option>`).join("")}</optgroup>`).join("")}</select>
      <button class="btn icon round" title="Next pose" aria-label="Next pose"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 6l6 6-6 6"/></svg></button></div>`;
    const sel = pf.querySelector("select"), [prev, next] = pf.querySelectorAll(".row button");
    sel.onchange = () => setPose(sel.value); prev.onclick = () => step(-1); next.onclick = () => step(1);
    fields.push(() => { sel.value = cur(); }); sel.value = cur();
    a.appendChild(pf);
    const pick = (label, opts, get, set) => {
      const f = document.createElement("div"); f.className = "field";
      f.innerHTML = `<label><span>${label}${q(label)}</span></label><select class="btn" style="width:100%">${opts.map(([v, t]) => `<option value="${v}">${t}</option>`).join("")}</select>`;
      const el = f.querySelector("select"), upd = () => { el.value = get(); }; el.onchange = () => { set(el.value); commit(); }; upd(); fields.push(upd); a.appendChild(f);
    };
    pick("Expression", [["auto", "From the pose"], ...Object.entries(FACES).map(([k, f]) => [k, f.label])], () => FACES[s.face] ? s.face : "auto", v => setFace(v));
    pick("Eyes", [["auto", "From the pose"], ...Object.entries(GAZES)], () => GAZES[s.gaze] ? s.gaze : "auto", v => { s.gaze = v === "auto" ? undefined : v; lookAt(); envDirty = dirty = true; });
    seg(a, { label: "Model", options: [["model", "Female"], ["male", "Male"]], get: () => s.type, set: v => { s.type = v; syncScene(); updateLighting(); commit(); renderPanels(); renderScene(); } });
    hint(a, "Watch the shadow under the nose and the catchlights in the eyes: they show where the key light is.");
  } else {
    if (s.type === "custom" && s.custom) {
      const c = s.custom, reb = () => { subject.userData.type = null; syncScene(); updateLighting(); envDirty = dirty = true; };
      slider(a, { label: "Real height", min: 1, max: 150, step: .5, get: () => c.height, set: v => { if (c.kind === "model" && c.unit > 0) c.unit *= v / c.height; c.height = v; reb(); }, fmt: v => v + " cm" });
      buttons(a, [["Frame it in camera", () => { state.camera = { ...state.camera, ...customCam() }; syncScene(); updateLighting(); commit(); renderPanels(); }]]);
      if (c.kind === "model") {
        seg(a, { label: "Surface", options: Object.entries(FINISHES).map(([k, f]) => [k, f.label]), get: () => c.finish || "own", set: v => { c.finish = v; reb(); } });
        buttons(a, [["Stand it up", () => { c.upX = ((c.upX || 0) + 90) % 360; reb(); refreshFields(); commit(); }], ["Tip on its side", () => { c.upZ = ((c.upZ || 0) + 90) % 360; reb(); refreshFields(); commit(); }]]);
      }
      buttons(a, [["Load a different file…", pickProductFile]]);
      hint(a, c.kind === "photo" ? "A photo stands on the table like a cut-out card, so it shows where light and shadow fall but not the product's real shape. A PNG with a transparent background works best."
        : "Lying down or upside down? Use Stand it up or Tip on its side. The file stays on this device and isn't part of share links.");
    }
    if (DESIGNS[s.type]) {
      const f = document.createElement("div"); f.className = "field"; f.innerHTML = `<label><span>Design</span></label><div class="designs">${designCards(s.type, s.variant || "classic")}</div>`;
      f.querySelectorAll("[data-d]").forEach(b => b.onclick = () => setDesign(b.dataset.d)); a.appendChild(f);
    }
    seg(a, { label: "Table top", options: Object.entries(TABLES).map(([k, t]) => [k, t.label]), get: () => s.table, set: v => { s.table = v; applyTable(); envDirty = dirty = true; renderSubjectCard(); } });
    hint(a, s.type === "perfume" ? "Put a light behind the bottle: it shines through and throws colour on to the table. Small lights give crisp bright lines, big ones a soft glow. White and marble tables show it best; black acrylic shows the reflection instead."
      : s.type === "watch" ? "A big soft light above gives the crystal a clean gradient. Add a small strip at the side if you want a crisp line along the edge of the case."
      : s.type === "jewellery" ? "A small light makes the stones sparkle. Add a big soft light if you want smoother metal. Stones mirror everything around them, so bright surroundings make them livelier."
      : s.type === "custom" ? "Start from a preset that suits the material: Clean e-commerce for most things, Glass for bottles, Dramatic side light for texture."
      : "Light from behind and to the side brings out texture; a white card in front lifts the shadows.");
  }
}

function renderBackdropInspector(root) {
  const a = sec("Backdrop"); root.appendChild(a);
  swatches(a, { label: "Paper colour", colors: ["#f2f2f0", "#c9c9c6", "#9a9a98", "#5a5a5a", "#3a3a3c", "#1a1a1b", "#0b0b0c", "#8c1d2c", "#1d4e5f", "#c49a3a", "#2c4a7a"],
    get: () => state.backdrop.color, set: v => { state.backdrop.color = v; backdropMat.color.set(v); envDirty = dirty = true; renderScene(); } });
  slider(a, { label: "Room light", min: 0, max: 400, step: 5, get: () => state.backdrop.spill, set: v => { state.backdrop.spill = v; updateLighting(); }, fmt: v => v + " lx" });
}

function renderOverview(root) {
  const pr = PRESETS[state.preset];
  if (pr && pr.tip) { const t = sec("What to look for"); root.appendChild(t); hint(t, pr.label.split(" · ")[0] + ": " + pr.tip); }
  const a = sec("Exposure"); root.appendChild(a);
  readout(a, () => {
    const m = lastMeter; if (!m) return [];
    return [["Meter says", "f/" + nearestStop(m.ideal)], ["Camera", "f/" + state.camera.N], ["Exposure", (m.ev >= 0 ? "+" : "") + m.ev.toFixed(1) + " EV"]];
  });
  buttons(a, [["Match exposure", () => { matchExposure(); commit(); refreshFields(); renderScene(); }, "primary"]]);
  const b = sec("Each light at the subject"); root.appendChild(b);
  const tbl = document.createElement("div"); tbl.className = "list";
  const upd = () => {
    const m = lastMeter;
    if (!m || !m.per.length) { tbl.innerHTML = '<p class="hint">No lights yet. Add one on the left, or pick a lighting preset at the top.</p>'; return; }
    const key = m.key;
    tbl.innerHTML = m.per.slice().sort((x, y) => y.eOwn - x.eOwn).map(p => {
      const st = key && p.eOwn > 0 ? stopsTo(p.eOwn, key.eOwn) : null;
      return `<div class="item${isOn(p.f.d) ? "" : " off"}" data-id="${p.f.id}"><span class="sw" style="color:${swatchColor(p.f.d)};background:${swatchColor(p.f.d)}"></span>
        <div class="nm">${esc(p.f.d.name)}<small>${fOf(p.eOwn, p.f.d)} · ${esc(powerLabel(p.f.d))}</small></div><span class="val">${st === null ? "—" : Math.abs(st) < .05 ? "key" : st.toFixed(1) + " st"}</span></div>`;
    }).join("");
    tbl.querySelectorAll(".item").forEach(el => el.onclick = () => select({ kind: "light", id: el.dataset.id }));
  };
  upd(); fields.push(upd); b.appendChild(tbl);
  const p = hint(b, "Readings are what a flash meter would show at the subject. −1 stop is half as bright as the key; a key-to-fill of 1–2 stops looks soft, 3+ looks dramatic.");
  p.style.marginTop = "12px";
  renderBackdropInspector(root);
}

function updateMeterUI() {
  const m = lastMeter; if (!m) return;
  const c = state.camera;
  const ev = m.ev, cls = Math.abs(ev) <= .4 ? "ok" : Math.abs(ev) <= 1.2 ? "warn" : "bad";
  const ratio = m.key && m.fill && m.fill.eOwn > 0 ? m.key.eOwn / m.fill.eOwn : null;
  $("#meter").innerHTML = `
    <div data-help="Camera"><span>Camera</span><b>f/${c.N} · ${shutterName(c.t)} · ${c.iso}</b></div>
    <div data-help="Exposure"><span>Exposure</span><b class="${cls}">${ev >= 0 ? "+" : ""}${ev.toFixed(1)} EV</b></div>
    <div class="m-hide" data-help="Meter"><span>Meter</span><b>f/${nearestStop(m.ideal)}</b></div>
    <div class="m-hide" data-help="Key : fill"><span>Key : fill</span><b>${ratio ? (ratio >= 10 ? Math.round(ratio) : ratio.toFixed(1)) + ":1" : "—"}</b></div>`;
}

function renderPanels() { renderGobos(); renderScene(); renderInspector(); renderSubjectCard(); updateHistoryButtons(); }

function showSheet(which) {
  document.querySelectorAll("#sheetTabs button").forEach(b => b.classList.toggle("on", b.dataset.s === which));
  $("#left").classList.toggle("show", which === "left"); $("#right").classList.toggle("show", which === "right");
  requestAnimationFrame(resize);
}
document.querySelectorAll("#sheetTabs button").forEach(b => b.onclick = () => showSheet(b.dataset.s));

/* =========================================================================
   Saving, sharing, exporting
   ========================================================================= */
const toast = msg => { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 1900); };
const hideHint = () => { $("#hintbar").style.opacity = 0; };
const loadSaved = () => { try { return JSON.parse(localStorage.getItem("ksr-planner-setups") || "[]"); } catch (e) { return []; } };
const storeSaved = list => localStorage.setItem("ksr-planner-setups", JSON.stringify(list));
function openState(s, label) { lastSnap = ""; restore(JSON.stringify(normalise(s))); commit(); select(null); focusView(); toast("Opened " + label); }
function renderSaved() {
  const list = loadSaved();
  $("#savedList").innerHTML = list.length ? list.map((s, i) => `<div class="item" data-i="${i}"><div class="nm">${esc(s.name)}<small>${new Date(s.at).toLocaleDateString()} · ${(s.state.lights || []).length} lights</small></div>
    <button class="btn" data-load="${i}">Open</button><button class="btn icon danger" data-del="${i}" title="Delete">✕</button></div>`).join("")
    : '<p class="hint">Nothing saved yet.</p>';
  $("#savedList").querySelectorAll("[data-load]").forEach(b => b.onclick = () => { const s = loadSaved()[b.dataset.load]; openState(s.state, s.name); $("#dlgSetups").close(); });
  $("#savedList").querySelectorAll("[data-del]").forEach(b => b.onclick = () => { const l = loadSaved(); const [s] = l.splice(b.dataset.del, 1); if (confirm(`Delete “${s.name}”?`)) { storeSaved(l); renderSaved(); } });
}
$("#setups").onclick = $("#setupsM").onclick = () => { renderSaved(); $("#dlgSetups").showModal(); };
$("#saveSetup").onclick = () => {
  const name = $("#setupName").value.trim() || `Setup ${new Date().toLocaleString()}`;
  const list = loadSaved(); const i = list.findIndex(s => s.name === name);
  const entry = { name, at: Date.now(), state: JSON.parse(JSON.stringify(state)) };
  i >= 0 ? list[i] = entry : list.unshift(entry);
  storeSaved(list); renderSaved(); $("#setupName").value = ""; toast("Saved");
};
const download = (url, name) => { const a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); };
const stamp = () => new Date().toISOString().slice(0, 10);
$("#exportJson").onclick = () => download(URL.createObjectURL(new Blob([JSON.stringify({ app: "ksr-studio-planner", v: 2, state }, null, 1)], { type: "application/json" })), `studio-setup-${stamp()}.json`);
$("#importJson").onclick = () => $("#fileIn").click();
$("#fileIn").onchange = async e => {
  const file = e.target.files[0]; if (!file) return;
  try { const j = JSON.parse(await file.text()); const s = j.state || j; if (!Array.isArray(s.lights)) throw 0; openState(s, file.name); $("#dlgSetups").close(); }
  catch (err) { toast("That file isn't a studio setup"); }
  e.target.value = "";
};
const b64e = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const b64d = s => decodeURIComponent(escape(atob(s.replace(/-/g, "+").replace(/_/g, "/"))));
$("#shareLink").onclick = async () => {
  const url = location.href.split("#")[0] + "#s=" + b64e(JSON.stringify(state));
  try { await navigator.clipboard.writeText(url); toast("Link copied"); } catch (e) { prompt("Copy this link:", url); }
};
function normalise(s) {
  const out = {
    brand: BRANDS[s.brand] ? s.brand : "godox",
    subject: { type: "model", turn: 0, pose: "front", skin: "#b07a5a", cloth: "#8e8a84", table: "black", ...s.subject },
    backdrop: { color: "#3a3a3c", spill: 15, ...s.backdrop },
    camera: { ...DEFAULT_CAMERA, ...s.camera },
    lights: [], preset: PRESETS[s.preset] ? s.preset : undefined,
  };
  if (!SUBJECTS[out.subject.type]) out.subject.type = "model";
  if (!designOf(out.subject.type, out.subject.variant) || !DESIGNS[out.subject.type][out.subject.variant]) delete out.subject.variant;
  if (!TABLES[out.subject.table]) out.subject.table = "black";
  if (!FORMATS[out.camera.format]) out.camera.format = "4:5";
  if (!ISOS.includes(out.camera.iso)) out.camera.iso = 100;
  if (!SHUTTERS.some(x => Math.abs(x[0] - out.camera.t) < 1e-6)) out.camera.t = 1 / 125;
  out.lights = (s.lights || []).filter(l => l && (HEADS[l.head] || isRefl(l))).slice(0, 16).map(l => ({
    id: uid(), name: "Light", mod: "softbox", stops: -2, grid: false, on: true, aim: "subject", x: 1, y: 1.9, z: 1, size: 1, surface: "white", ...l,
  }));
  out.lights.forEach(l => { if (l.gel && !GELS[l.gel]) delete l.gel; if (l.gobo && !GOBOS[l.gobo]) delete l.gobo; if (!isRefl(l)) { if (!MODS[l.mod]) l.mod = "softbox"; l.stops = clamp(+l.stops || 0, HEADS[l.head].min, 0); } });
  return out;
}

/* =========================================================================
   Match a photo: read a studio shot on this device and rebuild its lighting
   ========================================================================= */
let refModP = null, refResult = null, refFix = {}, refAdj = null, refImg = null, refUrl = null;
const refMod = () => refModP || (refModP = import("./reference.js").catch(e => { refModP = null; throw e; }));
const refStatus = t => { $("#refStatus").textContent = t || ""; };
const pause = (ms = 40) => new Promise(r => setTimeout(r, ms));   // not requestAnimationFrame: it stalls when the tab is in the background
const refFinal = () => refAdj || refResult;
function openMatch() {
  if (!refResult) { $("#refDrop").hidden = false; $("#refOut").hidden = true; }
  $("#dlgRef").showModal();
  refMod().catch(() => {});   // start fetching the analyser while the photo is chosen
}
$("#match").onclick = openMatch;
$("#refFile").onchange = e => { const f = e.target.files && e.target.files[0]; if (f) readRef(f); e.target.value = ""; };
$("#refAgain").onclick = () => $("#refFile").click();
$("#refBuild").onclick = () => buildFromRef();
{
  const d = $("#refDrop");
  d.addEventListener("dragover", e => { e.preventDefault(); d.classList.add("over"); });
  d.addEventListener("dragleave", () => d.classList.remove("over"));
  d.addEventListener("drop", e => { e.preventDefault(); d.classList.remove("over"); const f = e.dataTransfer.files && e.dataTransfer.files[0]; if (f) readRef(f); });
  $("#refPip button").onclick = e => { e.stopPropagation(); $("#refPip").hidden = true; };
}
async function readRef(file) {
  if (!/^image\//.test(file.type)) { toast("That isn't a photo"); return; }
  const url = URL.createObjectURL(file), img = new Image(); img.src = url;
  try { await img.decode(); } catch (e) { URL.revokeObjectURL(url); toast("Couldn't open that photo"); return; }
  if (refUrl) URL.revokeObjectURL(refUrl);
  refUrl = url; refImg = img; refResult = refAdj = null; refFix = {};
  await readRefAs();
}
async function readRefAs(as) {
  const img = refImg; refResult = refAdj = null; refFix = {};
  $("#refDrop").hidden = true; $("#refOut").hidden = false; $("#refBuild").disabled = true; $("#refSum").innerHTML = ""; $("#refFix").hidden = true;
  drawRef(img, null);
  try {
    const R = await refMod();
    const r = await R.analyse(img, refStatus, as ? { as } : {});
    if (img !== refImg) return;   // another photo was chosen meanwhile
    refStatus(""); refResult = r;
    drawRef(img, r); showRefSummary(r); showRefFix(r);
    $("#refBuild").disabled = !!r.fail;
  } catch (e) {
    console.error(e); refStatus("");
    $("#refSum").innerHTML = '<div class="warn">Couldn’t read this photo. Check your connection (the face finder downloads the first time) and try again.</div>';
  }
}
function drawRef(img, r) {
  const c = $("#refCanvas"), w0 = img.naturalWidth, h0 = img.naturalHeight, s = Math.min(1, 900 / Math.max(w0, h0));
  c.width = Math.round(w0 * s); c.height = Math.round(h0 * s);
  const g = c.getContext("2d"); g.drawImage(img, 0, 0, c.width, c.height);
  if (!r || r.fail || !r.measure || !r.size) return;
  const m = r.measure, k = c.width / r.size[0], lw = Math.max(2, c.width / 300);
  g.lineWidth = lw; g.strokeStyle = "rgba(255,255,255,.85)"; g.fillStyle = "#e0102f";
  if (m.box) { g.setLineDash([lw * 3, lw * 2]); g.strokeRect(m.box.x0 * k, m.box.y0 * k, m.box.w * k, m.box.h * k); g.setLineDash([]); }
  if (r.kind === "person" && m.key && m.box) {
    // an arrow from the side the key comes from, towards the face
    const cx = m.box.cx * k, cy = m.box.cy * k, R = m.box.w * k * .95, a = rad(m.key.az), e = rad(clamp(m.key.el, -60, 60));
    const dx = Math.sin(a) * Math.cos(e), dy = -Math.sin(e), n = Math.hypot(dx, dy) || 1;
    const sx = cx + dx / n * R * 1.25, sy = cy + dy / n * R * 1.25, ex = cx + dx / n * R * .62, ey = cy + dy / n * R * .62;
    g.strokeStyle = "#e0102f"; g.lineWidth = lw * 1.8; g.beginPath(); g.moveTo(sx, sy); g.lineTo(ex, ey); g.stroke();
    const ang = Math.atan2(ey - sy, ex - sx), hl = lw * 7;
    g.beginPath(); g.moveTo(ex, ey); g.lineTo(ex - hl * Math.cos(ang - .45), ey - hl * Math.sin(ang - .45)); g.lineTo(ex - hl * Math.cos(ang + .45), ey - hl * Math.sin(ang + .45)); g.closePath(); g.fill();
    g.beginPath(); g.arc(sx, sy, lw * 5, 0, Math.PI * 2); g.fill();
    g.font = `600 ${Math.round(lw * 7)}px "JetBrains Mono", monospace`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff";
    g.fillText(Math.abs(m.key.az) > 100 ? "RIM" : "KEY", sx, sy - lw * 11);
  }
}
function showRefSummary(r) {
  const esc = t => String(t).replace(/[&<>]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[ch]);
  if (r.fail) { $("#refSum").innerHTML = `<div class="warn">${esc(r.fail)}</div>`; return; }
  const c = r.conf || {}, cls = { High: "ok", Medium: "warn", Low: "bad" }[c.level] || "";
  $("#refSum").innerHTML = `<dt>Subject</dt><dd>${esc(r.summary)}</dd><dt>Confidence</dt><dd><b class="conf ${cls}">${esc(c.level || "")}</b>${c.why ? ` · ${esc(c.why)}` : ""}</dd>` + r.lines.map(([a, b, g]) => `<dt>${esc(a)}</dt><dd>${g && GELS[g] && GELS[g].rgb ? `<i class="gdot" style="background:#${new THREE.Color(...GELS[g].rgb).getHexString()}"></i>` : ""}${esc(b)}</dd>`).join("") +
    r.notes.map(n => `<div class="note">${esc(n)}</div>`).join("") +
    `<div class="note">This is a close starting point, not an exact copy: one photo can't show every light. Fine-tune by eye with the reference next to the camera view.</div>`;
}
/* "Not right?": let the photographer correct what one photo can't show */
function showRefFix(r) {
  const root = $("#refFix"); root.hidden = false; root.innerHTML = "";
  const keep = fields; fields = [];
  const redo = async () => { const R = await refMod(); refAdj = R.adjust(refResult, refFix); drawRef(refImg, refAdj); showRefSummary(refAdj); };
  const h = document.createElement("h3"); h.textContent = "Not right? Correct it"; root.appendChild(h);
  const quiet = true;   // these don't touch the current scene until it's built
  seg(root, { label: "This photo shows", options: [["person", "A person"], ["product", "A product"]], get: () => r.kind, set: v => { if (v !== r.kind) readRefAs(v); }, quiet });
  if (r.kind === "person" && !r.fail && r.guess) {
    const cur = k => refFix[k] != null ? refFix[k] : Math.round(r.guess[k]);
    slider(root, { label: "Main light comes from", min: -180, max: 180, get: () => cur("az"), set: v => { refFix.az = v; redo(); }, fmt: sideText, quiet });
    slider(root, { label: "Main light height", min: -30, max: 75, get: () => cur("el"), set: v => { refFix.el = v; redo(); }, fmt: v => Math.abs(v) < 6 ? "eye level" : `${Math.abs(v)}° ${v > 0 ? "above" : "below"} the eyes`, quiet });
    const cols = Object.entries(GELS).map(([k, g]) => [k, k === "none" ? "White (no gel)" : g.label]);
    const pick = (label, get, set) => {
      const f = document.createElement("div"); f.className = "field"; f.innerHTML = `<label><span>${label}${q("Gel")}</span></label><select class="btn" style="width:100%" aria-label="${label}">${cols.map(([k, t]) => `<option value="${k}"${k === get ? " selected" : ""}>${t}</option>`).join("")}</select>`;
      f.querySelector("select").onchange = e => { set(e.target.value); redo(); }; root.appendChild(f);
    };
    pick("Main light colour", refFix.gel || r.guess.gel || "none", v => refFix.gel = v);
    if (r.guess.gel2) pick("Second light colour", refFix.gel2 || r.guess.gel2, v => refFix.gel2 = v);
    seg(root, { label: "Shadow edges", options: [["very soft", "Very soft"], ["soft", "Soft"], ["medium", "Medium"], ["hard", "Hard"]], get: () => refFix.soft || r.guess.soft, set: v => { refFix.soft = v; redo(); }, quiet });
  }
  fields = keep;
}
const sideText = v => v === 0 ? "front" : Math.abs(v) >= 175 ? "behind" : `${Math.abs(v)}° ${v < 0 ? "camera left" : "camera right"}${Math.abs(v) > 100 ? ", behind" : ""}`;
// where a light sits around the subject: azimuth / elevation in degrees and straight-line distance
function sphereOf(d) { const a = aimPoint(), v = V3(d.x - a.x, d.y - a.y, d.z - a.z), h = Math.hypot(v.x, v.z); return { az: deg(Math.atan2(v.x, v.z)), el: deg(Math.atan2(v.y, h)), r: v.length() }; }
function placePolar(d, az, el, r) { const a = aimPoint(); d.x = a.x + r * Math.cos(rad(el)) * Math.sin(rad(az)); d.y = a.y + r * Math.sin(rad(el)); d.z = a.z + r * Math.cos(rad(el)) * Math.cos(rad(az)); }
function lightLevels() { syncScene(); const m = meter(); return new Map(m.per.map(p => [p.f.d.id, p.eOwn])); }
async function buildFromRef() {
  const r = refFinal(); if (!r || r.fail) return;
  $("#refBuild").disabled = true; refStatus("Building the setup…");
  try {
    const person = r.kind === "person", k = kindOf(state.subject.type);
    if (person && k !== "person") chooseSubject("model");
    else if (!person && k !== "product") chooseSubject("perfume");
    if (person) {
      const kind = state.subject.type === "male" ? "male" : "female";
      try { await loadPerson(kind); } catch (e) {}   // the realistic model, so the check below reads a real face
      state.subject.pose = POSES[r.pose] ? r.pose : "front"; state.subject.turn = clamp(Math.round(r.turn || 0), -90, 90);
    }
    const { rise = 0, floor, ...cam } = r.cam || {};
    Object.assign(state.camera, { x: 0 }, cam);
    if (person) { syncScene(); state.camera.y = clamp(aimPoint().y + rise, .4, 3.5); state.camera.z += aimPoint().z; }   // camera at the height of the eyes, or above for a shot looking down
    if (r.backdrop) state.backdrop.color = r.backdrop;
    syncScene();
    const roles = new Map();
    state.lights = r.lights.map(l => {
      const d = l.type === "card" ? R(l.name, l.az, l.dist, l.dh, l.surface || "white", l.size || 1) : L(l.mod, l.name, l.az, l.dist, l.dh, l.stops != null ? l.stops : -2, l.extra || {});
      roles.set(d.id, l); return d;
    });
    state.preset = null; solo = null;
    const keyD = state.lights.find(d => roles.get(d.id).role === "key");
    const setRatios = () => {
      const lv = lightLevels(), ke = keyD && lv.get(keyD.id);
      if (!ke) return;
      const want = new Map([[keyD, keyD.stops]]);
      for (const d of state.lights) {
        const l = roles.get(d.id), e = lv.get(d.id);
        if (d !== keyD && l.ratio != null && e) want.set(d, d.stops + Math.log2(l.ratio * ke / e));
      }
      const over = Math.max(0, ...want.values());   // a dark gel can need more power than the flash has: turn everything down together instead
      for (const [d, v] of want) d.stops = clamp(v - over, HEADS[d.head].min, 0);
    };
    setRatios(); matchExposure();
    // check the result the same way the photo was read, and nudge the lights until the two readings agree
    if (person && keyD && r.measure.how !== "face") {   // no face to compare: match the brightness of the backdrop, which is what's left
      const Rm = await refMod(), want = r.measure.bg.Y;
      for (let it = 0; it < 4; it++) {
        refStatus(`Checking the match… ${it + 1}/4`);
        syncScene(); updateLighting(); envDirty = true; updateEnv(); await pause();
        const st = Math.log2((want + 1e-3) / (Rm.readBackground(photoCanvas(480, 2)).Y + 1e-3)); if (Math.abs(st) < .2) break;
        const c = new THREE.Color(state.backdrop.color), mx = Math.max(c.r, c.g, c.b, 1e-3); c.multiplyScalar(Math.min(clamp(2 ** (st * .85), .2, 5), .9 / mx)); state.backdrop.color = "#" + c.getHexString();
      }
    } else if (person && keyD) {
      const A = r.measure, Rm = await refMod(), start = sphereOf(keyD); let twoStart = null;
      for (let it = 0; it < 3; it++) {
        refStatus(`Checking the match… ${it + 1}/3`);
        syncScene(); envDirty = true; updateEnv(); await pause();
        const got = await Rm.analyse(photoCanvas(960, 5), undefined, { quick: true });
        if (got.fail || got.kind !== "person") break;
        const B = got.measure; let moved = false;
        if (!A.manual && Math.abs(A.key.az) <= 100 && Math.abs(B.key.az) <= 100) {
          const dAz = ((A.key.az - B.key.az + 540) % 360) - 180, dEl = A.key.el - B.key.el;
          if (Math.abs(dAz) > 6 || Math.abs(dEl) > 6) {
            const p = sphereOf(keyD);
            // the reading itself wobbles by several degrees, so move part of the way and never far from the first estimate
            placePolar(keyD, clamp(p.az + clamp(dAz, -20, 20) * .5, start.az - 15, start.az + 15), clamp(p.el + clamp(dEl, -15, 15) * .5, Math.max(-40, start.el - 10), Math.min(75, start.el + 10)), p.r); moved = true;
          }
        }
        // two coloured lights: each colour shows its own light on the face, so the second one can be checked as well
        const twoD = state.lights.find(d => roles.get(d.id).role === "two");
        if (twoD && A.two && B.two) {
          const q = sphereOf(twoD), s0 = twoStart || (twoStart = q), dA = ((A.two.az - B.two.az + 540) % 360) - 180, dE = A.two.el - B.two.el;
          if (!A.manual && (Math.abs(dA) > 6 || Math.abs(dE) > 6)) { placePolar(twoD, clamp(q.az + clamp(dA, -20, 20) * .5, s0.az - 15, s0.az + 15), clamp(q.el + clamp(dE, -15, 15) * .5, Math.max(-40, s0.el - 10), Math.min(75, s0.el + 10)), q.r); moved = true; }
          const st = clamp(Math.log2(A.two.ratio / B.two.ratio) * .8, -1.5, 1.5);
          if (Math.abs(st) > .15) { roles.get(twoD.id).ratio *= 2 ** st; moved = true; }
        }
        const fillD = state.lights.find(d => roles.get(d.id).role === "fill" && !isRefl(d));
        if (fillD && !A.edge && A.fill.ratio > .03 && B.fill.ratio > .005) {
          const st = clamp(Math.log2(A.fill.ratio / B.fill.ratio) * .8, -2, 2);
          if (Math.abs(st) > .15) { fillD.stops = clamp(fillD.stops + st, HEADS[fillD.head].min, 0); moved = true; }
        }
        const bgs = state.lights.filter(d => roles.get(d.id).role === "bg");
        if (A.bgRel > .02 && B.bgRel > .005) {
          const st = clamp(Math.log2(A.bgRel / B.bgRel) * .8, -2.5, 2.5);
          if (Math.abs(st) > .2) {
            if (bgs.length) bgs.forEach(d => d.stops = clamp(d.stops + st, HEADS[d.head].min, 0));
            else { const c = new THREE.Color(state.backdrop.color); c.multiplyScalar(Math.min(clamp(2 ** st, .25, 4), .92 / Math.max(c.r, c.g, c.b, 1e-3))); state.backdrop.color = "#" + c.getHexString(); }
            moved = true;
          }
        }
        setRatios(); matchExposure();
        if (!moved) break;
      }
    }
    syncScene(); syncCamera(); updateLighting(); envDirty = dirty = true;
    select(null); populatePresets(); commit(); renderPanels();
    $("#dlgRef").close();
    const pip = $("#refPip"); pip.querySelector("img").src = refUrl; pip.hidden = false;
    setView("camera");
    toast("Lighting rebuilt from your photo");
  } catch (e) {
    console.error(e); toast("Couldn't build that setup");
  } finally { refStatus(""); $("#refBuild").disabled = !refFinal() || !!refFinal().fail; }
}
function placeRefPip(camRect) {
  const pip = $("#refPip"); if (pip.hidden || !refImg) return;
  const a = refImg.naturalWidth / refImg.naturalHeight, mob = isMobile();
  let w, h, x, y;
  if (viewMode === "camera") {
    w = Math.min(mob ? 110 : 220, W * .3); h = w / a; const mh = mob ? 150 : 260; if (h > mh) { h = mh; w = h * a; }
    x = W - w - (mob ? 10 : 14); y = H - h - (mob ? 84 : 14);
  } else {
    w = camRect.h * a; h = camRect.h; if (w > camRect.w * 1.4) { w = camRect.w * 1.4; h = w / a; }
    if (mob) { x = camRect.x + camRect.w - w; y = camRect.y + camRect.h + 26; } else { x = camRect.x - w - 12; y = camRect.y + camRect.h - h; }
  }
  Object.assign(pip.style, { left: x + "px", top: y + "px", width: w + "px", height: h + "px" });
}

/* =========================================================================
   Learn: word list and the hands-on first lesson
   ========================================================================= */
$("#words").innerHTML = WORDS.map(([t, w]) => `<h3>${t}</h3><dl>${w.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join("")}</dl>`).join("");
$("#learn").onclick = $("#learnM button").onclick = () => $("#dlgLearn").showModal();
$("#startLesson").onclick = () => { $("#dlgLearn").close(); startLesson(); };
let lesson = null;
// the scene you had before the tour or lesson, kept safe even if the page is closed half-way
const BEFORE = "ksr-planner-before";
const stash = s => { try { localStorage.setItem(BEFORE, s); } catch (e) {} }, unstash = () => { try { localStorage.removeItem(BEFORE); } catch (e) {} };
let touring = null, fresh = false;
function beginTour() {
  document.querySelectorAll("dialog[open]").forEach(d => d.close()); $("#lesson").hidden = true; lesson = null;
  touring = { back: JSON.stringify(state), view: viewMode }; if (!fresh) stash(touring.back);
  $("#refPip").hidden = true; solo = null; chooseSubject("model"); setView("studio"); hideHint();
  frameLights();
  startTour({
    hadScene: !fresh, get state() { return state; }, get viewMode() { return viewMode; }, view: v => viewMode === v || setView(v), focus: frameLights,
    sheet: w => isMobile() && showSheet(w), key: () => state.lights.find(l => !isRefl(l)) || state.lights[0], pick: d => select(d ? { kind: "light", id: d.id } : null),
    label: d => d && fixtures.get(d.id) && fixtures.get(d.id).label,
  }, how => {
    const b = touring; touring = null; unstash();
    if (how === "mine" && !fresh) { select(null); restore(b.back); setView(b.view); }
    else if (how === "lesson") startLesson(b);
    else { fresh = false; setView("studio"); commit(); }
  });
}
$("#startTour").onclick = $("#heroTour").onclick = beginTour;
function startLesson(from) {
  stash(from ? from.back : JSON.stringify(state)); endTour();
  lesson = from ? { i: 0, ...from } : { i: 0, back: JSON.stringify(state), view: viewMode };
  if (kindOf(state.subject.type) !== "person") chooseSubject("model");
  state.subject.pose = "front"; state.subject.turn = 0; state.camera = { ...DEFAULT_CAMERA, z: 2.5, focal: 135, tilt: -.06 }; state.backdrop = { ...state.backdrop, color: "#dcdcd8" };
  $("#refPip").hidden = true;
  setView("camera"); lessonStep(0);
}
function lessonStep(i) {
  const s = LESSON[i]; lesson.i = i;
  state.lights = s.l.map(([mod, name, az, dist, dh]) => L(mod, name, az, dist, dh, -2)); state.preset = null; solo = null;
  const lv = lightLevels(), key = lv.get(state.lights[0].id);
  state.lights.forEach((d, k) => { const below = s.l[k][5], e = lv.get(d.id); if (below != null && e) d.stops = clamp(d.stops + Math.log2(key / 2 ** below / e), HEADS[d.head].min, 0); });
  syncScene(); matchExposure(); select(null); envDirty = dirty = true; renderPanels();
  const el = $("#lesson"), last = i === LESSON.length - 1; el.hidden = false;
  el.innerHTML = `<div class="n"><span>Step ${i + 1} of ${LESSON.length}</span><button title="Leave the lesson" aria-label="Leave the lesson">✕</button></div><b>${s.t}</b><p>${s.d}</p><p class="look">${s.look}</p>
    <div class="row"><button class="btn"${i ? "" : " disabled"}>Back</button><button class="btn" title="See where the lights stand">${viewMode === "camera" ? "See the lights" : "See the photo"}</button><button class="btn primary">${last ? "Finish" : "Next"}</button></div>`;
  const [x, back, see, next] = el.querySelectorAll("button");
  x.onclick = () => endLesson(false); back.onclick = () => lessonStep(i - 1); next.onclick = () => last ? endLesson(true) : lessonStep(i + 1);
  see.onclick = () => { setView(viewMode === "camera" ? "studio" : "camera"); see.textContent = viewMode === "camera" ? "See the lights" : "See the photo"; };
}
function endLesson(done) {
  const b = lesson; lesson = null; $("#lesson").hidden = true; unstash(); if (!b) return;
  if (done) {   // offer to keep what they built; their own setup is one click away
    commit(); const el = $("#lesson"); el.hidden = false;
    el.innerHTML = `<div class="n"><span>Lesson finished</span></div><b>You built a three-light portrait</b><p>Keep it and try moving the lights yourself, or go back to the setup you had before.</p><div class="row"><button class="btn">Bring mine back</button><button class="btn primary">Keep this one</button></div>`;
    const [mine, keep] = el.querySelectorAll("button");
    keep.onclick = () => { el.hidden = true; setView("studio"); }; mine.onclick = () => { el.hidden = true; restore(b.back); setView(b.view); };
  } else { restore(b.back); setView(b.view); }
}

/* Export: render at high resolution straight from the 3D scene */
function renderShot(cam, w, h, hide = [], frames = 24) {
  const ow = W, oh = H, pr = renderer.getPixelRatio();
  const hidden = [gizmoHelper, ...hide].map(o => [o, o.visible]); hidden.forEach(([o]) => o.visible = false);
  const rings = [...fixtures.values()].flatMap(f => [f.ring, f.beam]).concat(rigRing).map(o => [o, o.visible]); rings.forEach(([o]) => o.visible = false);
  const oldAspect = cam.aspect;
  if (cam.isPerspectiveCamera) { cam.aspect = w / h; cam.updateProjectionMatrix(); }
  const pic = new Picture(frames, 0);
  for (let i = 0; i < frames; i++) drawInto(pic, cam, w, h);
  renderer.setPixelRatio(1); renderer.setSize(w, h, false);
  renderer.setScissorTest(false); renderer.setViewport(0, 0, w, h); renderer.setClearColor(BG); renderer.clear();
  pic.show(renderer); pic.dispose();
  if (cam !== photoCam) { renderer.clearDepth(); renderer.render(overlay, cam); }
  const c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d").drawImage(renderer.domElement, 0, 0, w, h);
  if (cam.isPerspectiveCamera) { cam.aspect = oldAspect; cam.updateProjectionMatrix(); }
  hidden.forEach(([o, v]) => o.visible = v); rings.forEach(([o, v]) => o.visible = v);
  renderer.setPixelRatio(pr); renderer.setSize(ow, oh); redraw = true; mainPic.reset();
  return c;
}
function photoCanvas(long = 2400, frames = 24) {
  const a = photoCam.aspect, w = a >= 1 ? long : Math.round(long * a), h = a >= 1 ? Math.round(long / a) : long;
  return renderShot(photoCam, w, h, [rig], frames);
}
function diagramCanvas(size = 1600) {
  const product = kindOf(state.subject.type) === "product";
  const pts = state.lights.map(l => [l.x, l.z]).concat([[state.camera.x, state.camera.z], [0, 0]]);
  if (!product) pts.push([0, SWEEP.back]);
  const xs = pts.map(p => p[0]), zs = pts.map(p => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
  const half = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)) / 2 + (product ? .4 : 1);
  const cam = new THREE.OrthographicCamera(-half, half, half, -half, .1, 60);
  cam.up.set(0, 0, -1); cam.position.set(cx, 25, cz); cam.lookAt(cx, 0, cz);
  cam.layers.enable(LAYER_DIAGRAM); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  const c = renderShot(cam, size, size);
  const g = c.getContext("2d");
  const toPx = p => { const v = p.clone().project(cam); return [(v.x * .5 + .5) * size, (-v.y * .5 + .5) * size]; };
  g.font = `500 ${Math.round(size / 62)}px JetBrains Mono, monospace`; g.textBaseline = "middle";
  const tag = (txt, x, y, col = "#fff") => {
    const pad = size / 160, tw = g.measureText(txt).width;
    g.fillStyle = "rgba(10,10,11,.82)"; g.strokeStyle = col; g.lineWidth = 2;
    const bx = x - tw / 2 - pad * 1.6, by = y - size / 26, bw = tw + pad * 3.2, bh = size / 40;
    g.beginPath(); g.roundRect(bx, by, bw, bh, 6); g.fill(); g.stroke();
    g.fillStyle = "#fff"; g.textAlign = "center"; g.fillText(txt, x, by + bh / 2 + 1);
  };
  state.lights.forEach(l => { const f = fixtures.get(l.id); const [x, y] = toPx(f.root.position); tag(`${l.name}${isRefl(l) ? "" : " · " + powerLabel(l)}`, x, y, swatchColor(l)); });
  const [x, y] = toPx(rig.position); tag(`Camera · ${state.camera.focal}mm`, x, y, "#e0102f");
  const unit = product ? .25 : 1;
  const [a0] = toPx(V3(cx - half * .9, 0, cz + half * .9)), [a1] = toPx(V3(cx - half * .9 + unit, 0, cz + half * .9));
  const sy = size - size / 22;
  g.strokeStyle = "#e8e8e6"; g.lineWidth = 3; g.beginPath(); g.moveTo(a0, sy); g.lineTo(a1, sy); g.stroke();
  g.fillStyle = "#e8e8e6"; g.textAlign = "left"; g.fillText(unit < 1 ? "25 cm" : "1 m", a1 + 10, sy);
  return c;
}
function lightRows() {
  return state.lights.map(l => {
    const p = polarOf(l), f = fixtures.get(l.id);
    const pm = lastMeter?.per.find(x => x.f.id === l.id);
    return [l.name, lightTitle(l), isRefl(l) ? powerLabel(l) : `${powerLabel(l)} · ${wsOf(l)} Ws`,
      `${Math.round(Math.abs(p.az))}° ${p.az < -2 ? "L" : p.az > 2 ? "R" : ""}`.trim(), fmtM(f.aim.distanceTo(f.root.position)), fmtM(l.y), pm ? fOf(pm.eOwn, l) : "—", isOn(l) ? "" : "off"];
  });
}
function sheetCanvas() {
  const Wd = 2480, Hd = 1754, g0 = document.createElement("canvas"); g0.width = Wd; g0.height = Hd;
  const g = g0.getContext("2d");
  g.fillStyle = "#0f0f10"; g.fillRect(0, 0, Wd, Hd);
  g.fillStyle = "#e8e8e6"; g.textBaseline = "alphabetic"; g.textAlign = "left";
  g.font = "34px 'Dune Rise', Syne, sans-serif"; g.fillText("KESHAV REDDY", 90, 112);
  g.font = "16px 'Dune Rise', Syne, sans-serif"; g.fillStyle = "#8c8b88"; g.fillText("S T U D I O S", 128, 146);
  g.font = "800 54px Syne, sans-serif"; g.fillStyle = "#e8e8e6"; g.fillText("SHOOT SHEET", 560, 124);
  g.font = "500 22px JetBrains Mono, monospace"; g.fillStyle = "#e0102f"; g.textAlign = "right"; g.fillText(new Date().toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" }).toUpperCase(), Wd - 90, 120);
  g.textAlign = "left";
  const dia = diagramCanvas(1100); g.drawImage(dia, 90, 200, 1100, 1100);
  const ph = photoCanvas(1300); const pa = ph.width / ph.height; let pw = 1100, phh = pw / pa; if (phh > 860) { phh = 860; pw = phh * pa; }
  g.drawImage(ph, 1290 + (1100 - pw) / 2, 200, pw, phh);
  const c = state.camera, m = lastMeter;
  g.font = "500 22px JetBrains Mono, monospace"; g.fillStyle = "#8c8b88";
  g.fillText(`CAMERA  ${c.focal}MM · F/${c.N} · ${shutterName(c.t)} · ISO ${c.iso} · ${c.format}`, 1290, 200 + phh + 50);
  g.fillText(`SUBJECT ${subjectName(state.subject).toUpperCase()} · BACKDROP ${state.backdrop.color.toUpperCase()}${m ? " · METER F/" + nearestStop(m.ideal) : ""}`, 1290, 200 + phh + 90);
  const cols = ["LIGHT", "HEAD / MODIFIER", "POWER", "ANGLE", "DIST.", "HEIGHT", "AT SUBJECT", ""], cx = [90, 330, 900, 1180, 1330, 1490, 1650, 1850];
  let y = 1390;
  g.fillStyle = "#e0102f"; g.font = "500 20px JetBrains Mono, monospace"; cols.forEach((t, i) => g.fillText(t, cx[i], y));
  g.font = "400 24px Inter, sans-serif"; g.fillStyle = "#e8e8e6";
  lightRows().forEach(r => { y += 44; g.strokeStyle = "rgba(255,255,255,.1)"; g.beginPath(); g.moveTo(90, y - 30); g.lineTo(Wd - 90, y - 30); g.stroke(); r.forEach((t, i) => g.fillText(t, cx[i], y)); });
  return g0;
}
$("#export").onclick = () => $("#dlgExport").showModal();
$("#exPhoto").onclick = () => { download(photoCanvas().toDataURL("image/jpeg", .92), `camera-preview-${stamp()}.jpg`); $("#dlgExport").close(); };
$("#exDiagram").onclick = () => { download(diagramCanvas().toDataURL("image/png"), `lighting-diagram-${stamp()}.png`); $("#dlgExport").close(); };
$("#exSheet").onclick = () => { download(sheetCanvas().toDataURL("image/jpeg", .92), `shoot-sheet-${stamp()}.jpg`); $("#dlgExport").close(); };
document.querySelectorAll("dialog [data-close]").forEach(b => b.onclick = () => b.closest("dialog").close());

$("#preset").onchange = e => { applyPreset(e.target.value); e.target.value = ""; };
$("#undo").onclick = undo; $("#redo").onclick = redo;

/* =========================================================================
   Start
   ========================================================================= */
function start() {
  let loaded = null;
  const m = location.hash.match(/#s=([\w-]+)/);
  if (m) { try { loaded = normalise(JSON.parse(b64d(m[1]))); history.replaceState(null, "", location.pathname); } catch (e) {} }
  if (!loaded) { try { const s = localStorage.getItem(BEFORE) || localStorage.getItem("ksr-planner-v2"); unstash(); if (s) loaded = normalise(JSON.parse(s)); } catch (e) {} }
  resize();
  const first = fresh = !loaded;
  if (loaded) { state = loaded; populatePresets(); syncScene(); commit(); renderPanels(); }
  else { populatePresets(); syncScene(); applyPreset(setupOf(state.subject.type).preset, true); }
  renderPalette();
  select(null);
  setView("studio");
  focusView();
  if (isMobile()) showSheet("left");
  updateEnv();
  window.__plannerReady = true;
  // open the curtain only when the model, with skin and clothes, is really there (or after 10 s on a very slow connection)
  const l = $("#loading"), kind = state.subject.type === "male" ? "male" : "female";
  const person = kindOf(state.subject.type) === "person" && !rigs[kind];
  if (person) l.textContent = "The model is getting ready…";
  const dressed = person ? loadPerson(kind).catch(() => {}) : Promise.resolve();
  Promise.race([dressed, pause(10000)]).then(() => pause(30)).then(() => Promise.race([prepare(), pause(8000)])).catch(() => {}).then(() => {
    curtain = false; dirty = true; l.style.opacity = 0; setTimeout(() => l.remove(), 500);
    dressed.then(() => pause(2500)).then(warmUp);
  });
  if (localStorage.getItem("ksr-planner-hinted")) hideHint(); else localStorage.setItem("ksr-planner-hinted", 1);
  if (first) openSubjectPicker();
}

let curtain = true;   // nothing is drawn until the first picture can be complete
function loop(now) {
  requestAnimationFrame(loop);
  if (curtain) return;
  if (viewMode === "studio") orbit.update();
  if (viewMode === "top") orbitTop.update();
  now = now || performance.now();
  const changed = dirty || moved;
  if (dirty) shotPic.reset();
  if (changed) { mainPic.reset(); lastLive = now; }
  dirty = moved = false;
  const live = now - lastLive < 160;
  if (live && changed && wasLive) {   // keep movement smooth: fewer pixels if this device is falling behind, more if it has time to spare
    const dt = now - lastTick;
    if (dt > 34 && dt < 400) liveScale = Math.max(.35, liveScale * .93); else if (dt < 20) liveScale = Math.min(1, liveScale * 1.01);
  }
  lastTick = now;
  if (live !== wasLive) mainPic.reset();
  wasLive = live;
  if (!live && envDirty) updateEnv();   // mirror reflections (eyes, glass, metal) catch up as soon as you stop
  else if (envDirty && now - lastEnv > 350 && kindOf(state.subject.type) === "product") updateEnv();
  if (!changed && !redraw && mainPic.done && (viewMode === "camera" || shotPic.done)) return;
  if (live && !changed && !redraw && mainPic.n) return;
  redraw = false; tick++;
  render(live);
}
start();
loop();
// handle for checking the scene from the browser console
window.__planner = { addLight, move: () => { syncScene(); }, get state() { return state; }, get meter() { return lastMeter; }, apply: () => { syncScene(); renderPanels(); }, chooseSubject, applyPreset, setView, select, gizmo, studioCam, fixtures, focusView, updateEnv, photoCanvas, diagramCanvas, sheetCanvas, redraw: () => { dirty = true; }, get subject() { return subject; }, get rigs() { return rigs; }, get liveScale() { return liveScale; }, get warm() { return warm; }, get curtain() { return curtain; }, POSES, applyPose, FACES, setFace, setPose, setGobo, applyFace, lookAt, importProduct, get customAsset() { return customAsset; } };
