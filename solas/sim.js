/* Solas: the camera.
   A photo is built the way a real one is: many sharp pictures, each seen through a different point of the lens opening and at a
   different instant while the shutter is open, are added together. Blur, bokeh and motion come out of that sum by themselves. */
import * as THREE from "three";
import { buildScene, loadPerson, LIGHTS, freeLight, rickX, ROAD_Z } from "./scene.js";

export const SENSORS = {
  mf:   { label: "Medium format (44 × 33)", short: "Medium format", w: 43.8, h: 32.9 },
  ff:   { label: "Full frame (36 × 24)", short: "Full frame", w: 36, h: 24 },
  apsc: { label: "APS-C (23.5 × 15.6)", short: "APS-C", w: 23.5, h: 15.6 },
  canon:{ label: "APS-C Canon (22.3 × 14.9)", short: "APS-C (Canon)", w: 22.3, h: 14.9 },
  mft:  { label: "Micro Four Thirds (17.3 × 13)", short: "Micro 4/3", w: 17.3, h: 13 },
  one:  { label: "1-inch (13.2 × 8.8)", short: "1-inch", w: 13.2, h: 8.8 },
  phone:{ label: "Phone main camera (9.8 × 7.3)", short: "Phone", w: 9.8, h: 7.3 },
};
const third = (a, b, f) => { const o = []; for (let i = a; i <= b; i++) o.push(f(i / 3)); return o; };
export const APERTURES = [1.2, 1.4, 1.6, 1.8, 2, 2.2, 2.5, 2.8, 3.2, 3.5, 4, 4.5, 5, 5.6, 6.3, 7.1, 8, 9, 10, 11, 13, 14, 16, 18, 20, 22];
export const SHUTTERS = [[30, "30s"], [25, "25s"], [20, "20s"], [15, "15s"], [13, "13s"], [10, "10s"], [8, "8s"], [6, "6s"], [5, "5s"], [4, "4s"], [3.2, "3.2s"], [2.5, "2.5s"], [2, "2s"], [1.6, "1.6s"], [1.3, "1.3s"], [1, "1s"], [.8, "0.8s"], [.6, "0.6s"], [.5, "1/2"], [.4, "0.4s"], [.3, "0.3s"],
  ...[4, 5, 6, 8, 10, 13, 15, 20, 25, 30, 40, 50, 60, 80, 100, 125, 160, 200, 250, 320, 400, 500, 640, 800, 1000, 1250, 1600, 2000, 2500, 3200, 4000, 5000, 6400, 8000].map(d => [1 / d, "1/" + d])].map(([t, l]) => ({ t, l }));
export const ISOS = [100, 125, 160, 200, 250, 320, 400, 500, 640, 800, 1000, 1250, 1600, 2000, 2500, 3200, 4000, 5000, 6400, 8000, 10000, 12800, 16000, 20000, 25600, 32000, 40000, 51200];
const near = (list, v, f = x => x) => list.reduce((b, x) => Math.abs(Math.log(f(x) / v)) < Math.abs(Math.log(f(b) / v)) ? x : b);
// the widest aperture you can really buy at each focal length (medium format lenses are slower)
export const fastest = (f, sensor) => { const n = f < 15 ? 1.4 : f < 19 ? 1.8 : f < 35 ? 1.4 : f <= 85 ? 1.2 : f <= 105 ? 1.4 : f <= 135 ? 1.8 : f <= 200 ? 2 : 2.8; return sensor === "mf" ? Math.max(n, f <= 80 ? 1.8 : f <= 110 ? 2 : 2.8) : n; };
export const shutterLabel = t => near(SHUTTERS, t, x => x.t).l;
export const cropOf = s => Math.hypot(36, 24) / Math.hypot(SENSORS[s].w, SENSORS[s].h);
const DEF = { mode: "M", light: "golden", N: 2.8, t: 1 / 250, iso: 200, f: 85, sensor: "ff", focus: "eye", dist: 3.4, az: -6, h: 1.55, ax: 0, ay: 1.4, roll: 0, wb: 0, nd: 0, pol: 0, gnd: 0, mist: 0, support: "hand", pan: false, tall: false, sunAz: 45, sunEl: 40, cloud: 0, refl: 0, shade: 0, ec: 0, meter: "eval", moment: 3.42, who: "female" };

/* depth of field in metres, with the usual sharpness limit of sensor diagonal / 1500 */
export function dof(s, D) {
  const S = SENSORS[s.sensor], c = Math.hypot(S.w, S.h) / 1500, f = s.f, d = D * 1000, H = f * f / (s.N * c) + f;
  return { near: H * d / (H + d - f) / 1000, far: d >= H ? Infinity : H * d / (H - d + f) / 1000, hyper: H / 1000 };
}
const FS = "varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }";

export function createSim() {
  const canvas = document.createElement("canvas"); canvas.className = "simcanvas";
  const gl = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.shadowMap.autoUpdate = false; gl.autoClear = true; gl.outputColorSpace = THREE.LinearSRGBColorSpace; gl.toneMapping = THREE.NoToneMapping;
  const FT = gl.extensions.has("EXT_color_buffer_float") ? THREE.FloatType : THREE.HalfFloatType, phone = matchMedia("(pointer: coarse)").matches;
  const park = buildScene(), cam = new THREE.PerspectiveCamera(30, 1.5, .15, 3000), V3 = THREE.Vector3;
  const rt = (w, h, o) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, ...o });
  let W = 3, H = 2, one = rt(3, 2, { depthBuffer: true }), A = rt(3, 2, { type: FT, minFilter: 1003, magFilter: 1003 }), B = A.clone(), soft = rt(3, 2, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const tiny = rt(48, 32, { depthBuffer: true }), read = rt(96, 64, { type: THREE.UnsignedByteType });
  const quadS = new THREE.Scene(), quadC = new THREE.Camera(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; quadS.add(quad);
  const pass = (frag, u) => new THREE.ShaderMaterial({ vertexShader: FS, fragmentShader: "varying vec2 vUv;" + frag, uniforms: u, depthTest: false, depthWrite: false });
  const mSum = pass("uniform sampler2D a,b; void main(){ gl_FragColor=texture2D(a,vUv)+vec4(min(texture2D(b,vUv).rgb,vec3(400.)),1.); }", { a: { value: null }, b: { value: null } });
  const mCopy = pass("uniform sampler2D a; void main(){ vec4 c=texture2D(a,vUv); gl_FragColor=vec4(c.rgb/max(c.a,1.),1.); }", { a: { value: null } });
  const mLog = pass("uniform sampler2D a; void main(){ vec3 c=texture2D(a,vUv).rgb; float l=dot(c,vec3(.2126,.7152,.0722)); gl_FragColor=vec4(vec3(clamp((log2(max(l,1e-5)/.18)+12.)/20.,0.,1.)),1.); }", { a: { value: null } });
  const mOut = pass(`uniform sampler2D a,s; uniform vec3 wb; uniform vec2 res; uniform vec3 view; uniform float gain,mist,gnd,hy,roll,iso,vig,seed,clipShow;
    float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
    vec3 g3(vec2 p){ vec3 o=vec3(0.); for(int i=0;i<4;i++){ float f=float(i)*17.3+seed; o+=vec3(h(p+f),h(p+f+101.7),h(p+f+211.3)); } return (o-2.)*1.73; }
    void main(){
      vec4 q=texture2D(a,vUv); vec3 c=q.rgb/max(q.a,1.);
      vec2 at=view.xy+(vUv-.5)/view.z;                                          // where this pixel sits in the whole frame
      if(mist>0.){ float z=log2(view.z); vec3 b=textureLod(s,vUv,3.+z).rgb*.45+textureLod(s,vUv,5.+z).rgb*.35+textureLod(s,vUv,6.5+z).rgb*.2; c=mix(c,b,mist*.42); }
      c*=exp2(-gnd*smoothstep(-.12,.16,(at.y-hy)));
      float r=length((at-.5)*vec2(1.,res.y/res.x)); c*=1.-vig*smoothstep(.18,.68,r);
      c*=wb*gain;
      vec2 px=floor(vUv*res); vec3 n=g3(px)*.8+vec3(g3(px+.5).x)*.55;           // coloured speckle plus brightness grain
      c+=n*sqrt(max(c,0.)*6.5e-5*iso+pow(iso*7.e-5,2.));
      bool hi=max(c.r,max(c.g,c.b))>=1., lo=max(c.r,max(c.g,c.b))<=.0025;
      c=clamp(c,0.,1.); c=mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); c=mix(c,c*c*(3.-2.*c),.32);
      if(clipShow>.5){ if(hi) c=vec3(1.,.12,.1); else if(lo) c=vec3(.1,.35,1.); }
      gl_FragColor=vec4(c,1.);
    }`, { view: { value: new V3(.5, .5, 1) }, a: { value: null }, s: { value: null }, wb: { value: new V3(1, 1, 1) }, res: { value: new THREE.Vector2(3, 2) }, gain: { value: 1 }, mist: { value: 0 }, gnd: { value: 0 }, hy: { value: .5 }, roll: { value: 0 }, iso: { value: 1 }, vig: { value: 0 }, seed: { value: 0 }, clipShow: { value: 0 } });
  const draw = (m, to) => { quad.material = m; gl.setRenderTarget(to); gl.render(quadS, quadC); };

  const s = { ...DEF }; let n = 0, per = phone ? 3 : 6, running = false, raf = 0, subject = null, eye = new V3(0, 1.62, .1), metered = 0, live = false, liveT = 0, last = 0, host = null, loading = null, clips = false, needMeter = true, frames = 0, tween = null, peep = false, spot = null; const view = { x: 0, y: 0, z: 1 };
  const subs = new Set(), tell = k => subs.forEach(f => f(k));
  const TARGET = () => { const wide = s.f / s.N > 12, slow = s.t > 1 / 60; return (phone ? 72 : 128) * (wide || slow ? 1.5 : 1) | 0; };

  const right = new V3(), up = new V3(), fwd = new V3(), base = new V3(), look = new V3();
  function place() {
    const a = s.az * Math.PI / 180; base.set(s.dist * Math.sin(a) + (s.ox || 0), s.h, s.dist * Math.cos(a)); look.set(s.ax, s.ay, 0);
    cam.up.set(0, 1, 0); if (Math.abs(look.clone().sub(base).normalize().y) > .995) cam.up.set(0, 0, -1);
    cam.position.copy(base); cam.lookAt(look); cam.rotateZ(s.roll * Math.PI / 180); cam.updateMatrixWorld(); cam.matrixWorld.extractBasis(right, up, fwd); fwd.negate();
  }
  const frame = () => { const S = SENSORS[s.sensor]; return s.tall ? { w: S.h, h: S.w } : { w: S.w, h: S.h }; };
  const focusAt = () => { place(); if (s.focus === "eye") return Math.max(.25, eye.clone().sub(base).dot(fwd)); return s.focus === "inf" ? 1e4 : +s.focus; };
  const sunny = () => { if (s.light === "free") LIGHTS.free = freeLight(s.sunAz, s.sunEl, s.cloud); park.setLight(s.light); park.extras(s.refl, s.shade); gl.shadowMap.needsUpdate = true; };
  // checking sharpness: a small part of the frame, one screen dot for one dot of a 24-megapixel photo
  function zoomIn() {
    view.x = view.y = 0; view.z = peep ? Math.max(1, 6000 / Math.max(W, H)) : 1; if (view.z === 1) return;
    const F = frame(); place(); cam.aspect = F.w / F.h; cam.fov = 2 * Math.atan(F.h / 2 / s.f) * 180 / Math.PI; cam.updateProjectionMatrix(); const q = s.focus === "eye" ? eye.clone().project(cam) : spot || q0, m = 1 - 1 / view.z;
    if (Math.abs(q.x) < 1 && Math.abs(q.y) < 1) { view.x = Math.max(-m, Math.min(m, q.x)); view.y = Math.max(-m, Math.min(m, q.y)); }
  }
  const q0 = { x: 0, y: 0 };
  const evScene = () => LIGHTS[s.light].ev, loss = () => s.nd + (s.pol > 0 ? 1.3 : 0);
  const evCam = () => Math.log2(s.N * s.N / s.t) - Math.log2(s.iso / 100) + loss();

  // the light meter: one tiny picture of the framing, read as stops above or below mid grey
  const buf = new Uint8Array(48 * 32 * 4), rgb = new Uint8Array(96 * 64 * 4);
  function readMeter() {
    needMeter = false; const F = frame(); place(); park.setTime(s.moment); park.skyU.uPol.value = s.pol; cam.aspect = F.w / F.h; cam.fov = 2 * Math.atan(F.h / 2 / s.f) * 180 / Math.PI; cam.updateProjectionMatrix();
    gl.setRenderTarget(tiny); gl.render(park.scene, cam); mLog.uniforms.a.value = tiny.texture; const t8 = readMeter.t || (readMeter.t = rt(48, 32, { type: THREE.UnsignedByteType })); draw(mLog, t8); gl.readRenderTargetPixels(t8, 0, 0, 48, 32, buf);
    let a = 0, w = 0; for (let y = 0; y < 32; y++) for (let x = 0; x < 48; x++) { const r = Math.hypot((x - 23.5) / 24, (y - 15.5) / 16), k = s.meter === "spot" ? (r < .13 ? 1 : 0) : s.meter === "centre" ? Math.exp(-r * r * 5) : 1.15 - r * .5, v = buf[(y * 48 + x) * 4] / 255 * 20 - 12; a += k * Math.min(v - Math.max(0, s.gnd * (y / 31 - .5) * 1.5), 3); w += k; }
    metered = a / w + .35;
  }
  // P, A, S and Auto modes: the camera fills in what you did not choose
  function auto() {
    if (s.mode === "M") return false;
    const wide = fastest(s.f, s.sensor), widest = v => near(APERTURES.filter(a => a >= wide), v), want = evScene() + metered - s.ec, o = [s.N, s.t, s.iso].join(), T = SHUTTERS.map(x => x.t), crop = cropOf(s.sensor);
    const solveT = () => near(T, 2 ** (Math.log2(s.N * s.N) - Math.log2(s.iso / 100) + loss() - want)), solveN = () => widest(Math.sqrt(2 ** (want + Math.log2(s.t) + Math.log2(s.iso / 100) - loss())));
    if (s.mode === "A") s.t = solveT(); else if (s.mode === "S") s.N = solveN();
    else { const safe = Math.min(1 / 60, 1 / (s.f * crop)); s.N = widest(s.light === "night" ? 1.8 : 4); s.iso = 100; s.t = solveT(); if (s.t > safe) { s.iso = near(ISOS, Math.min(12800, 100 * s.t / safe)); s.t = solveT(); } if (s.t <= 1 / 2000) { s.t = near(T, 1 / 1000); s.N = solveN(); } }
    return o !== [s.N, s.t, s.iso].join();
  }

  const hal = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
  const shakeAmt = () => s.support === "tripod" ? 0 : s.support === "ibis" ? 1 / 24 : 1;
  function sample(i, target, tNow) {
    const F = frame(), u = (i * .7548776662 + .37) % 1, tau = (u - .5) * s.t, T = tNow + tau; park.setTime(T); park.skyU.uPol.value = s.pol;
    let a = 0, rr = 0; for (let k = i; ; k += 997) { rr = Math.sqrt(hal(k + 1, 2)); a = hal(k + 1, 3) * 6.28318; if (s.N <= 2 || rr * Math.cos(((a + 9) % (6.28318 / 7)) - 3.14159 / 7) < Math.cos(3.14159 / 7)) break; }   // stopped down, the hole is seven-sided
    const R = s.f / 1000 / (2 * s.N), dx = Math.cos(a) * rr * R, dy = Math.sin(a) * rr * R, D = sample.D;
    place(); const k = shakeAmt(), q = tau;
    const yaw = k * (.021 * Math.sin(q * 5.1) / 5.1 * 5 * Math.min(1, 1 / (1 + Math.abs(q) * 3)) + .0011 * Math.sin(q * 41 + 1) + .004 * Math.sin(q * 1.7)), pit = k * (.017 * Math.sin(q * 6.7) / 6.7 * 5 * Math.min(1, 1 / (1 + Math.abs(q) * 3)) + .0009 * Math.sin(q * 53) + .003 * Math.sin(q * 2.3));
    let pan = 0; if (s.pan) { const at = x => Math.atan2(x - base.x, base.z - ROAD_Z); pan = at(rickX(tNow)) - at(rickX(T)); }
    if (pan) { cam.rotateOnWorldAxis(new V3(0, 1, 0), pan); } cam.rotateY(yaw); cam.rotateX(pit); cam.updateMatrixWorld(); cam.matrixWorld.extractBasis(right, up, fwd);
    cam.position.addScaledVector(right, dx).addScaledVector(up, dy); cam.updateMatrixWorld();
    cam.aspect = F.w / F.h; cam.fov = 2 * Math.atan(F.h / 2 / s.f) * 180 / Math.PI; cam.updateProjectionMatrix(); const e = cam.projectionMatrix.elements;
    // diffraction: each sample lands a little off, by the size of the real spot of light for this f-number on this sensor
    const Z = view.z, g = 4.6e-4 * s.N * Z * Math.sqrt(-2 * Math.log(1 - hal(i + 1, 11) * .9999)), w = hal(i + 1, 13) * 6.28318;
    e[8] = Z * (view.x - dx * e[0] / D) + (hal(i + 1, 5) - .5) * 2 / W + g / F.w * Math.cos(w); e[9] = Z * (view.y - dy * e[5] / D) + (hal(i + 1, 7) - .5) * 2 / H + g / F.h * Math.sin(w); e[0] *= Z; e[5] *= Z; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    if (s.light === "free" && s.cloud > .04 && s.cloud < .96) { park.wobble(Math.cos(hal(i + 1, 7) * 6.28318) * Math.sqrt(hal(i + 1, 5)), Math.sin(hal(i + 1, 7) * 6.28318) * Math.sqrt(hal(i + 1, 5)), .08 + s.cloud * .5); gl.shadowMap.needsUpdate = true; }
    gl.setRenderTarget(one); gl.render(park.scene, cam);
    mSum.uniforms.a.value = A.texture; mSum.uniforms.b.value = one.texture; draw(mSum, B); [A, B] = [B, A]; n++;
  }
  function clear() { gl.setRenderTarget(A); gl.setClearColor(0, 0); gl.clear(); gl.setClearColor(0, 1); n = 0; }
  function kelvin(K) { const t = K / 100, c = v => Math.max(.02, Math.min(1, v / 255)) ** 2.2; return [c(t <= 66 ? 255 : 329.7 * (t - 60) ** -.1332), c(t <= 66 ? 99.47 * Math.log(t) - 161.1 : 288.1 * (t - 60) ** -.0755), c(t >= 66 ? 255 : t <= 19 ? 0 : 138.5 * Math.log(t - 10) - 305)]; }
  function develop(to) {
    const U = mOut.uniforms, F = frame(), L = LIGHTS[s.light]; mCopy.uniforms.a.value = A.texture; if (s.mist) draw(mCopy, soft);
    U.a.value = A.texture; U.s.value = soft.texture; U.gain.value = 2 ** (evScene() - evCam()); U.view.value.set(.5 + view.x / 2, .5 + view.y / 2, view.z); U.mist.value = s.mist; U.gnd.value = s.gnd; U.res.value.set(W, H); U.vig.value = Math.max(0, .5 - (s.N - 1.2) * .22);
    place(); const pitch = Math.asin(-cam.getWorldDirection(new V3()).y); U.hy.value = .5 + Math.tan(pitch) / (F.h / s.f);
    U.iso.value = s.iso / 100 * 864 / (F.w * F.h); U.seed.value = (s.iso % 97) + (live ? frames % 50 : 0); U.clipShow.value = to ? 0 : clips ? 1 : 0;
    // white balance: 0 means automatic, which keeps a little of the evening warmth, as cameras do
    const want = s.wb || (s.light === "day" ? 5500 : s.light === "golden" ? 5000 : s.light === "free" ? (s.shade || s.cloud > .8 ? 6100 : 5200) : 3400), ref = kelvin(want), sc = kelvin(5500), g = ref.map((v, i) => sc[i] / v), m = g[1]; U.wb.value.set(g[0] / m, 1, g[2] / m);
    draw(mOut, to || null);
  }
  function histogram() { develop(read); gl.readRenderTargetPixels(read, 0, 0, 96, 64, rgb); const h = [new Uint16Array(64), new Uint16Array(64), new Uint16Array(64)]; let hi = 0, lo = 0; for (let i = 0; i < rgb.length; i += 4) { for (let c = 0; c < 3; c++) h[c][rgb[i + c] >> 2]++; const m = Math.max(rgb[i], rgb[i + 1], rgb[i + 2]); if (m >= 254) hi++; if (m <= 5) lo++; } return { h, hi: hi / 6144, lo: lo / 6144 }; }

  function size() {
    if (!host) return; const F = frame(), r = host.getBoundingClientRect(); if (r.width < 20 || r.height < 20) return;
    const as = F.w / F.h; let w = r.width, h = w / as; if (h > r.height) { h = r.height; w = h * as; } canvas.style.width = Math.floor(w) + "px"; canvas.style.height = Math.floor(h) + "px";
    const px = Math.min(devicePixelRatio, phone ? 1.6 : 1.5), k = Math.min(1, (phone ? 760 : 1280) / Math.max(w * px, h * px)), nw = Math.round(w * px * k), nh = Math.round(h * px * k);
    if (nw === W && nh === H) return; W = nw; H = nh; gl.setSize(W, H, false); [one, A, B, soft].forEach(x => x.setSize(W, H)); redo();
  }
  function redo(meter = true) { if (meter) needMeter = true; n = 0; redo.dirty = true; wake(); }
  function wake() { if (running && !raf) { last = 0; raf = requestAnimationFrame(tick); } }
  function tick(now) {
    raf = 0; if (!running || !host) return; const dt = last ? now - last : 16; last = now; frames++;
    if (dt > 34 && per > 1) per--; else if (dt < 21 && per < (phone ? 8 : 14) && frames % 6 === 0) per++;
    if (tween) { const k = Math.min(1, (now - tween.t0) / tween.ms), e = k * k * (3 - 2 * k); for (const p in tween.to) s[p] = tween.from[p] + (tween.to[p] - tween.from[p]) * e; if ("sunAz" in tween.to) sunny(); needMeter = k === 1; redo.dirty = true; if (k === 1) tween = null; tell("set"); }
    if (live) { liveT += Math.min(dt, 60) / 1000; s.moment = liveT; redo.dirty = true; if (frames % 20 === 0) needMeter = true; }
    if (needMeter) { readMeter(); auto(); tell("set"); }
    if (redo.dirty) { redo.dirty = false; clear(); zoomIn(); sample.D = focusAt(); }
    const goal = TARGET(), m = Math.min(live || tween ? Math.max(per, 5) : per, goal - n); for (let i = 0; i < m; i++) sample(n, one, s.moment);
    develop(); const done = n >= goal; if (done || frames % 8 === 0) tell("frame"); if (done) tell("done");
    if (!done || live || tween || needMeter) raf = requestAnimationFrame(tick);
  }
  const GEO = new Set(["iso", "wb", "nd", "gnd", "mist", "ec"]);   // changes that only need the picture developed again
  const api = { canvas, state: s, on: f => (subs.add(f), () => subs.delete(f)),
    set(p, quiet) {
      if (p.who && p.who !== s.who) s.who = p.who, person(); const lt = (p.light && p.light !== s.light) || ["sunAz", "sunEl", "cloud", "refl", "shade"].some(k => k in p && p[k] !== s[k]); Object.assign(s, p); s.N = Math.max(s.N, fastest(s.f, s.sensor)); if ("focus" in p && !p.tap) spot = null; delete s.tap; if (lt) sunny();
      const cheap = Object.keys(p).every(k => GEO.has(k)); if (cheap && s.mode === "M") { wake(); if (running && !raf) tick(performance.now()); develop(); } else { needMeter = true; if (cheap) { readMeter(); if (auto()) redo(false); else { develop(); wake(); } } else redo(); }
      if ("sensor" in p || "tall" in p) size(); if (!quiet) tell("set"); },
    reset(p = {}) { live = false; peep = false; Object.assign(s, DEF, { ox: 0, who: s.who }, p); sunny(); api.set(p); size(); redo(); },
    glide(to, ms = 900) { const from = {}; for (const k in to) from[k] = +s[k] || 0; tween = { from, to, ms, t0: performance.now() }; wake(); },
    mount(el) { host = el; el.prepend(canvas); running = true; if (!loading) { sunny(); loading = person(); } W = 0; size(); api.ro?.disconnect(); api.ro = new ResizeObserver(size); api.ro.observe(el); redo(); return loading; },
    stop() { running = false; live = false; tween = null; cancelAnimationFrame(raf); raf = 0; api.ro?.disconnect(); host = null; canvas.remove(); },
    info() { const D = focusAt(), d = dof(s, D); return { D, ...d, off: evScene() + metered - evCam(), ev: evCam(), n, goal: TARGET(), crop: cropOf(s.sensor), rick: rickX(s.moment) }; },
    peep(v) { if (v !== undefined && v !== peep) { peep = v; redo(false); tell("set"); } return peep; },
    sees(x, y, z) { place(); const F = frame(); cam.aspect = F.w / F.h; cam.fov = 2 * Math.atan(F.h / 2 / s.f) * 180 / Math.PI; cam.updateProjectionMatrix(); const q = new V3(x, y, z).project(cam); return Math.abs(q.x) < .95 && Math.abs(q.y) < .95 && q.z < 1; },
    live(v) { if (v !== undefined) { live = v; liveT = s.moment; redo(); tell("set"); } return live; }, clips(v) { clips = v; develop(); wake(); }, histogram, begun: () => n > 0,
    focusAt(px, py) {   // tap to focus: how far away is the thing under the finger?
      place(); park.setTime(s.moment); const F = frame(); cam.aspect = F.w / F.h; cam.fov = 2 * Math.atan(F.h / 2 / s.f) * 180 / Math.PI; cam.updateProjectionMatrix(); const rc = new THREE.Raycaster(); const at = new THREE.Vector2(view.x + (px * 2 - 1) / view.z, view.y + (1 - py * 2) / view.z); rc.setFromCamera(at, cam);
      const hit = rc.intersectObjects(park.scene.children, true).find(h => h.distance > .2 && h.object.type !== "Line" && h.distance < 1400); const D = hit ? hit.point.clone().sub(base).dot(fwd) : 1e4; spot = { x: at.x, y: at.y }; api.set({ focus: D > 900 ? "inf" : +D.toFixed(2), tap: 1 }); return D; },
    picture(max = 900) { develop(); const k = Math.min(1, max / Math.max(W, H)), c = document.createElement("canvas"); c.width = Math.round(W * k); c.height = Math.round(H * k); c.getContext("2d").drawImage(canvas, 0, 0, c.width, c.height); return c; },
    burst() { if (needMeter) { readMeter(); auto(); } if (redo.dirty) { redo.dirty = false; clear(); zoomIn(); sample.D = focusAt(); } const g = TARGET(); while (n < g) sample(n, one, s.moment); develop(); tell("set"); tell("frame"); },   // the whole photo at once, for when the page is not being animated
    finish: () => new Promise(r => { if (n >= TARGET() && !redo.dirty) return r(); const off = api.on(k => { if (k === "done") { off(); r(); } }); wake(); }) };
  async function person() { try { const who = s.who, p = await loadPerson(who); if (who !== s.who) return; if (subject) park.person.remove(subject); subject = p.obj; eye = p.eye; park.person.add(subject); gl.shadowMap.needsUpdate = true; redo(); tell("person"); } catch (e) { console.warn("The model could not load", e); tell("person"); } }
  return api;
}
