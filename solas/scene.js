/* Solas: the little park the simulator photographs.
   Everything that moves is a function of time, so an exposure can ask "where is it at 12.034 s?" as often as it needs. */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export const LIGHTS = {
  day:    { label: "Midday",      ev: 14.7, k: 5500, sun: [.5, .8, .5],   sunC: [1, .97, .92], sunI: 2.7, hemi: .95, sky: [.62, .78, 1], gnd: [.42, .4, .3],
            zen: [.085, .2, .52], hor: [.5, .66, .86], cloud: [.98, .98, 1], bulb: 1.6, lamp: 0, stars: 0, fog: [.52, .64, .8] },
  golden: { label: "Golden hour", ev: 12,   k: 4000, sun: [-.78, .3, .5], sunC: [1, .68, .38], sunI: 2.9, hemi: .8,  sky: [.62, .66, .86], gnd: [.5, .38, .24],
            zen: [.13, .2, .42],  hor: [.98, .56, .3],  cloud: [1.1, .68, .45], bulb: 7, lamp: 2, stars: 0, fog: [.8, .5, .34] },
  night:  { label: "Night",       ev: 5,    k: 3000, sun: [.4, .7, .3],   sunC: [.5, .6, 1],   sunI: .06, hemi: .1,  sky: [.35, .45, .9], gnd: [.3, .22, .16],
            zen: [.004, .007, .02], hor: [.05, .035, .045], cloud: [.03, .03, .045], bulb: 45, lamp: 15, stars: 1, fog: [.03, .027, .04] },
};
/* The movable sun of the Reading light lesson. az: 0 is straight in front of the face, 90 to one side, 180 behind.
   el: height above the horizon in degrees, below 0 after sunset. cloud: 0 clear to 1 overcast. */
const BLUE = { ev: 7, sun: [0, 0, 1], sunC: [.5, .5, .7], sunI: 0, hemi: .8, sky: [.45, .58, 1], gnd: [.28, .29, .38], zen: [.05, .1, .3], hor: [.42, .36, .46], cloud: [.2, .22, .36], bulb: 22, lamp: 7, stars: 0, fog: [.2, .23, .36] };
const LOW = { ev: 10.3, sunC: [1, .52, .22], sunI: 2.4, hemi: .72, sky: [.6, .6, .86], gnd: [.44, .34, .26], zen: [.1, .16, .38], hor: [1, .44, .22], cloud: [1.05, .5, .34], bulb: 11, lamp: 4, stars: 0, fog: [.7, .4, .3] };
export function freeLight(az, el, cloud) {
  const K = [[-6, BLUE], [3, LOW], [18, LIGHTS.golden], [48, LIGHTS.day]]; let i = 0; while (i < 2 && el > K[i + 1][0]) i++;
  const [a, A] = K[i], [b, B] = K[i + 1], k = Math.max(0, Math.min(1, (el - a) / (b - a))), m = (x, y, q = k) => Array.isArray(x) ? x.map((v, j) => v + (y[j] - v) * q) : x + (y - x) * q;
  const L = { label: "Your own sun" }; for (const p of ["ev", "sunC", "sunI", "hemi", "sky", "gnd", "zen", "hor", "cloud", "bulb", "lamp", "fog"]) L[p] = m(A[p], B[p]); L.stars = 0;
  const grey = c => { const g = (c[0] + c[1] + c[2]) / 3; return [g * .97, g, g * 1.06]; }, c = cloud, g = .5 * (L.hor[1] + L.zen[1]) + .18;
  L.sunI *= 1.25 * (1 - c) ** 1.2; L.hemi *= el < 0 ? 1 : .5 + c * .95; L.sky = m(L.sky, grey(L.sky), c); L.gnd = m(L.gnd, grey(L.gnd), c); L.fog = m(L.fog, [g, g, g * 1.05], c); L.zen = m(L.zen, [g * .85, g * .88, g * .95], c); L.hor = m(L.hor, [g, g * 1.02, g * 1.05], c); L.cloud = m(L.cloud, [g, g, g * 1.04], c); L.glow = 1 - c; L.ev -= c * 2;
  const r = Math.PI / 180, e = Math.max(el, 1.5) * r; L.sun = [Math.sin(az * r) * Math.cos(e), Math.sin(e), Math.cos(az * r) * Math.cos(e)]; return L;
}
export const SKY_GLSL = `
uniform vec3 uSun, uZen, uHor, uCloud, uSunC; uniform float uStars, uPol;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=p*2.03+7.1; a*=.5; } return s; }
vec3 skyColor(vec3 d){
  float h=max(d.y,0.), sd=max(dot(d,uSun),0.);
  vec3 c=mix(uHor,uZen,pow(h,.5));
  c+=uSunC*(pow(sd,12.)*.22+pow(sd,180.)*1.5)*(1.-uStars);
  // blue sky is polarised most at a right angle to the sun: this is what the filter darkens
  float cg=dot(d,uSun), pz=(1.-cg*cg)/(1.+cg*cg);
  c*=1.-uPol*pz*.72;
  float cl=smoothstep(.5,.78,fbm(d.xz/(h+.14)*1.1+3.))*smoothstep(.015,.16,h);
  c=mix(c,uCloud,cl*.75);
  if(uStars>.5&&d.y>.02){ vec2 g=d.xz/(d.y+.35)*70.,i=floor(g); float r=h21(i); if(r>.972){ vec2 o=fract(g)-.5-(vec2(h21(i+3.),h21(i+9.))-.5)*.6; c+=vec3(.9,.95,1.)*smoothstep(.1,.0,length(o))*(r-.972)*40.; } }
  return c;
}`;

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const rng = s => () => (s = s * 16807 % 2147483647) / 2147483647;
export const ROAD_Z = -11, RICK_V = 7;                       // the rickshaw does 7 m/s, about 25 km/h
export const rickX = t => ((t * RICK_V + 24.2) % 44 + 44) % 44 - 22;

export function buildScene() {
  const scene = new THREE.Scene(), r = rng(77);
  scene.fog = new THREE.Fog(0xffffff, 60, 900);
  const skyU = { uSun: { value: V(0, 1, 0) }, uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uCloud: { value: new THREE.Color() }, uSunC: { value: new THREE.Color() }, uStars: { value: 0 }, uPol: { value: 0 }, uTime: { value: 0 }, uLamp: { value: 0 } };
  const lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
  const add = (geo, mat, x = 0, y = 0, z = 0, p = scene, sh = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = sh; p.add(m); return m; };

  // sky
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: "varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: "varying vec3 vD;" + SKY_GLSL + "void main(){ gl_FragColor=vec4(skyColor(normalize(vD)),1.); }" }));
  dome.frustumCulled = false; dome.renderOrder = -1; scene.add(dome);

  // lights
  const sun = new THREE.DirectionalLight(0xffffff, 1), hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -10, near: 1, far: 80 });
  const lamps = [[1.7, 2.7, 1.5], [-2.2, 3, -2], [2.6, 3, -6]].map(p => { const l = new THREE.PointLight(0xffb469, 0, 22, 2); l.position.set(...p); scene.add(l); return l; });
  scene.add(sun, sun.target, hemi);

  // ground: grass, with a stone path that leads the eye to the monument
  const tex = (w, h, rep, draw) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; return t; };
  const grass = tex(256, 256, [260, 260], (g, w, h) => { g.fillStyle = "#66713f"; g.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { g.fillStyle = `hsl(${66 + r() * 30},${20 + r() * 20}%,${21 + r() * 24}%)`; g.fillRect(r() * w, r() * h, 1 + r() * 1.5, 2 + r() * 6); } });
  const stone = tex(256, 256, [1, 70], (g, w, h) => { g.fillStyle = "#8d8474"; g.fillRect(0, 0, w, h); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = `hsl(${34 + r() * 10},${10 + r() * 8}%,${58 + r() * 12}%)`; g.fillRect(((x + (y % 2) * .5) * 64) % 256 + 2, y * 64 + 2, 60, 60); } });
  const ground = add(new THREE.PlaneGeometry(1800, 1800), lam(0xffffff, { map: grass }), 0, 0, 0); ground.rotation.x = -Math.PI / 2; ground.castShadow = false;
  const path = add(new THREE.PlaneGeometry(2.6, 190), lam(0xffffff, { map: stone }), .35, .012, -84); path.rotation.x = -Math.PI / 2; path.castShadow = false;
  const road = add(new THREE.PlaneGeometry(240, 3.6), lam(0x4a4a4e), 0, .02, ROAD_Z); road.rotation.x = -Math.PI / 2; road.castShadow = false;
  for (let i = -30; i < 30; i++) { const d = add(new THREE.PlaneGeometry(1.2, .1), lam(0xd8d6cc), i * 3.4, .03, ROAD_Z, scene, false); d.rotation.x = -Math.PI / 2; }

  // hills
  for (const [z, hh, c, seed] of [[-620, 95, 0x5d6b78, 3], [-420, 48, 0x4f5f52, 9]]) {
    const q = rng(seed * 991), pts = [], a = [q() * 6, q() * 6, q() * 6]; for (let i = 0; i <= 120; i++) { const u = i / 120 * 1500 - 750; pts.push([u, hh * (.42 + .3 * Math.sin(u * .008 + a[0]) + .16 * Math.sin(u * .021 + a[1]) + .07 * Math.sin(u * .06 + a[2]))]); }
    const s = new THREE.Shape(); s.moveTo(-750, -10); pts.forEach(p => s.lineTo(...p)); s.lineTo(750, -10); add(new THREE.ShapeGeometry(s), lam(c, { side: 2 }), 0, 0, z, scene, false);
  }

  // a simple Charminar, 190 m away: the same building looks tiny at 24 mm and enormous at 300 mm
  const mon = new THREE.Group(); mon.position.set(.35, 0, -190); scene.add(mon);
  const sandy = lam(0xd9b78a), sandD = lam(0x9c7d58), dark = lam(0x3a2c20);
  const wall = new THREE.Shape(); wall.moveTo(-9, 0); wall.lineTo(-9, 22); wall.lineTo(9, 22); wall.lineTo(9, 0); wall.lineTo(5.4, 0); wall.lineTo(5.4, 8); wall.quadraticCurveTo(5, 13, 0, 16.4); wall.quadraticCurveTo(-5, 13, -5.4, 8); wall.lineTo(-5.4, 0);
  for (let i = 0; i < 4; i++) { const w = add(new THREE.ExtrudeGeometry(wall, { depth: 1.6, bevelEnabled: false }), sandy, 0, 0, 0, mon, false); w.rotation.y = i * Math.PI / 2; w.translateZ(7.4); }
  add(new THREE.BoxGeometry(19, 1, 19), sandD, 0, 22.4, 0, mon, false); add(new THREE.BoxGeometry(16.5, 5, 16.5), sandy, 0, 25.4, 0, mon, false); add(new THREE.BoxGeometry(19, .8, 19), sandD, 0, 28.3, 0, mon, false);
  for (let i = -3; i <= 3; i++) add(new THREE.BoxGeometry(1.3, 3, .3), dark, i * 2.2, 25.2, 8.3, mon, false);
  for (const [x, z] of [[-9.4, -9.4], [9.4, -9.4], [-9.4, 9.4], [9.4, 9.4]]) {
    add(new THREE.CylinderGeometry(1.55, 2, 48, 12), sandy, x, 24, z, mon, false);
    for (const y of [22, 32, 40, 47.5]) add(new THREE.CylinderGeometry(2.6, 1.8, 1.4, 12), sandD, x, y, z, mon, false);
    const d = add(new THREE.SphereGeometry(2, 14, 10), sandy, x, 50, z, mon, false); d.scale.y = 1.25; add(new THREE.ConeGeometry(.35, 4, 8), sandD, x, 54, z, mon, false);
  }

  // trees and hedges, each one merged blob cluster
  const leaf = [0x4a5a34, 0x596a3c, 0x414f31].map(c => lam(c, { flatShading: true })), bark = lam(0x5a4634), blob = new THREE.IcosahedronGeometry(1, 1);
  const tree = (x, z, s) => { const g = new THREE.Group(); g.position.set(x, 0, z); add(new THREE.CylinderGeometry(.13 * s, .2 * s, 2.4 * s, 7), bark, 0, 1.2 * s, 0, g); for (let i = 0; i < 9; i++) { const b = add(blob, leaf[i % 3], (r() - .5) * 2.4 * s, (2.6 + r() * 1.7) * s, (r() - .5) * 2.2 * s, g); b.scale.setScalar((.75 + r() * .5) * s); b.rotation.set(r() * 6, r() * 6, 0); } scene.add(g); };
  [[-7.5, -15, 1.3], [7, -16, 1.45], [-13, -19, 1.7], [12.5, -21, 1.6], [-5.5, -30, 1.6], [6.6, -34, 1.7], [-19, -28, 2], [20, -30, 2], [-9, -52, 2], [10, -56, 2.1], [6.2, -6.5, .95], [-8, -7, 1.05], [-26, -14, 1.7], [27, -15, 1.7], [-7, 9, 1.4], [8, 10, 1.4]].forEach(t => tree(...t));

  // marigolds in the foreground, to throw out of focus
  const mari = new THREE.Group(); mari.position.set(-.72, 0, .95); scene.add(mari);
  for (let i = 0; i < 26; i++) { const x = (r() - .5) * .75, z = (r() - .5) * .45, h = .62 + r() * .42; add(new THREE.CylinderGeometry(.005, .007, h, 5), leaf[1], x, h / 2, z, mari); const f = add(new THREE.IcosahedronGeometry(.036 + r() * .016, 1), lam([0xf59a12, 0xf7b91c, 0xe8730f][i % 3], { flatShading: true }), x, h, z, mari); f.scale.y = .75; for (let k = 0; k < 3; k++) { const l = add(blob, leaf[k], x + (r() - .5) * .1, h * (.3 + r() * .5), z + (r() - .5) * .1, mari); l.scale.set(.05, .018, .03); l.rotation.y = r() * 6; } }

  // a string of bulbs behind the subject: they turn into bokeh discs
  const bulbM = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), bulbG = new THREE.SphereGeometry(.035, 8, 6), wire = new THREE.LineBasicMaterial({ color: 0x1b1a18 }), pole = lam(0x3c3a37);
  for (const [z, y, x0, x1, n] of [[-5.2, 3, -5.5, 5.5, 17], [-7.2, 2.75, -6.5, 6.5, 19], [-9, 3.3, -7.5, 7.5, 21]]) {
    const pts = []; for (let i = 0; i <= n; i++) { const u = i / n, s = (u * 3) % 1; const p = V(x0 + (x1 - x0) * u, y - .75 * 4 * s * (1 - s), z); pts.push(p); add(bulbG, bulbM, p.x, p.y - .05, p.z, scene, false); }
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wire));
    for (const x of [x0, x1]) add(new THREE.CylinderGeometry(.04, .05, y, 7), pole, x, y / 2, z);
  }

  // pond: a polariser removes the sky's reflection and shows the fish
  const water = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.ShaderMaterial({ uniforms: skyU, vertexShader: "varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }",
    fragmentShader: "varying vec3 vW; uniform float uTime,uLamp;" + SKY_GLSL + `
    float fish(vec2 p,float k){ float a=uTime*(.25+.07*k)+k*2.1; vec2 c=vec2(-3.1,-2.9)+vec2(cos(a)*(1.5-.25*k),sin(a)*(1.-.15*k)); vec2 d=vec2(-sin(a),cos(a)); vec2 q=p-c; q=vec2(dot(q,d),dot(q,vec2(-d.y,d.x))); q.y+=sin(q.x*9.-uTime*6.)*.02; float b=length(q/vec2(.24,.075)); float t=length((q+vec2(.27,0))/vec2(.08,.09)); return 1.-smoothstep(.85,1.05,min(b,t)); }
    void main(){
      vec3 v=normalize(cameraPosition-vW); vec2 p=vW.xz;
      float e=.02; vec2 q=p*5.; float t=uTime*1.6;
      float a=fbm(q+vec2(t,.3*t)), bx=fbm(q+vec2(e*5.+t,.3*t)), bz=fbm(q+vec2(t,e*5.+.3*t));
      float ring=length(p-vec2(-1.9,-3.6)); vec2 rp=normalize(p-vec2(-1.9,-3.6)+1e-4)*sin(ring*26.-uTime*11.)*.09/(1.+ring*2.2);
      vec3 n=normalize(vec3(-(bx-a)*1.1-rp.x,1.,-(bz-a)*1.1-rp.y));
      float ci=max(dot(v,n),.02), st2=(1.-ci*ci)/1.77, ct=sqrt(1.-st2);
      float rs=pow((ci-1.33*ct)/(ci+1.33*ct),2.), rp2=pow((ct-1.33*ci)/(ct+1.33*ci),2.);
      float R=mix(.5*(rs+rp2),rp2,uPol);                       // the filter keeps only the light that is not polarised by the bounce
      vec3 rd=reflect(-v,n); rd.y=abs(rd.y);
      float lit=(uStars>.5?.12:1.);
      vec3 bed=mix(vec3(.05,.13,.11),vec3(.16,.2,.13),fbm(p*7.))*lit; bed=mix(bed,vec3(.85,.3,.06)*lit,max(fish(p,0.),max(fish(p,1.),fish(p,2.))));
      vec3 c=bed*(1.-R)+skyColor(rd)*R*1.6; c+=vec3(1.,.6,.3)*uLamp*.5*pow(max(rd.y,0.),40.);
      gl_FragColor=vec4(c,1.);
    }` }));
  water.rotation.x = -Math.PI / 2; water.scale.set(2.5, 2.1, 1); water.position.set(-3, .06, -3); scene.add(water);
  const rim = add(new THREE.TorusGeometry(1, .055, 8, 60), lam(0xb8ab97), -3, .06, -3); rim.rotation.x = -Math.PI / 2; rim.scale.set(2.52, 2.12, 2);
  add(new THREE.CylinderGeometry(.1, .16, .62, 12), lam(0xb8ab97), -1.9, .31, -3.6);

  // fountain: every drop follows a real throw, so 1/1000 s shows beads and 1 s shows silk
  const N = 520, drop = new THREE.InstancedBufferGeometry().copy(new THREE.IcosahedronGeometry(1, 0)); drop.instanceCount = N;
  const sd = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) sd[i] = r(); drop.setAttribute("seed", new THREE.InstancedBufferAttribute(sd, 4));
  const fU = { uT: { value: 0 }, uC: { value: new THREE.Color() } };
  const fountain = new THREE.Mesh(drop, new THREE.ShaderMaterial({ uniforms: fU, vertexShader: `attribute vec4 seed; uniform float uT; varying float vS;
    void main(){ float per=1.02+.12*seed.y, a=fract(uT/per+seed.x), t=a*per, an=6.2832*seed.z+floor(uT/per+seed.x)*2.4; float sp=.34+.3*seed.w;
      vec3 c=vec3(-1.9,.62,-3.6)+vec3(cos(an)*sp*t, (4.5+.5*seed.y)*t-4.905*t*t, sin(an)*sp*t); float s=.011+.013*seed.w; if(c.y<.05) s=0.; vS=.75+.5*normal.y;
      gl_Position=projectionMatrix*viewMatrix*vec4(c+position*s,1.); }`,
    fragmentShader: "uniform vec3 uC; varying float vS; void main(){ gl_FragColor=vec4(uC*vS,1.); }" }));
  fountain.frustumCulled = false; scene.add(fountain);

  // pinwheel
  const pin = new THREE.Group(); pin.position.set(.98, 1.32, -.35); scene.add(pin); add(new THREE.CylinderGeometry(.012, .012, 1.32, 8), lam(0xe8e2d4), .98, .66, -.37);
  ["#e23a2e", "#f5b81c", "#1f8f6a", "#2a63c4", "#e23a2e", "#f5b81c", "#1f8f6a", "#2a63c4"].forEach((c, i) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(.045, .1); s.quadraticCurveTo(.1, .2, .02, .245); s.lineTo(0, 0); const b = add(new THREE.ShapeGeometry(s), lam(c, { side: 2 }), 0, 0, i % 2 * .004, pin); b.rotation.z = i * Math.PI / 4; });
  add(new THREE.SphereGeometry(.018, 10, 8), lam(0xf4efe4), 0, 0, .015, pin);

  // auto-rickshaw
  const rick = new THREE.Group(); scene.add(rick); const yel = lam(0xf2b705), grn = lam(0x1d6b3c), blk = lam(0x17171a), glassy = lam(0x9fb4c0);
  const side = new THREE.Shape(); side.moveTo(-1.25, .35); side.lineTo(-1.3, 1.1); side.quadraticCurveTo(-1.28, 1.72, -.95, 1.76); side.lineTo(.45, 1.76); side.quadraticCurveTo(.8, 1.7, .95, 1.1); side.lineTo(1.25, .95); side.quadraticCurveTo(1.42, .7, 1.35, .35); side.lineTo(-1.25, .35);
  const holeA = new THREE.Path(); holeA.moveTo(-.98, 1); holeA.lineTo(-.95, 1.58); holeA.lineTo(-.28, 1.58); holeA.lineTo(-.28, 1); const holeB = new THREE.Path(); holeB.moveTo(-.12, .62); holeB.lineTo(-.12, 1.58); holeB.lineTo(.42, 1.58); holeB.lineTo(.72, 1.05); holeB.lineTo(.68, .62); side.holes.push(holeA, holeB);
  for (const z of [-.62, .57]) add(new THREE.ExtrudeGeometry(side, { depth: .05, bevelEnabled: false }), yel, 0, 0, z, rick, false);
  add(new THREE.BoxGeometry(1.5, .06, 1.2), blk, -.25, 1.77, 0, rick, false); add(new THREE.BoxGeometry(2.55, .34, 1.18), grn, .02, .5, 0, rick, false); add(new THREE.BoxGeometry(.06, .62, 1.05), glassy, .82, 1.36, 0, rick, false).rotation.z = .3; add(new THREE.BoxGeometry(.5, .5, 1), blk, -.8, .92, 0, rick, false);
  const driver = add(new THREE.CapsuleGeometry(.17, .42, 4, 8), lam(0x9a8a66), .2, 1.05, 0, rick, false); add(new THREE.SphereGeometry(.115, 12, 10), lam(0x8a5a3c), .22, 1.48, 0, rick, false); driver.rotation.z = -.12;
  const head = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }); add(new THREE.SphereGeometry(.075, 10, 8), head, 1.36, .74, 0, rick, false); const tail = new THREE.MeshBasicMaterial({ color: 0xff2200, fog: false }); add(new THREE.SphereGeometry(.05, 8, 6), tail, -1.28, .62, .4, rick, false);
  const wheels = [[1.02, 0], [-.85, .52], [-.85, -.52]].map(([x, z]) => { const w = new THREE.Group(); w.position.set(x, .24, z); add(new THREE.TorusGeometry(.19, .055, 8, 20), blk, 0, 0, 0, w, false); for (let i = 0; i < 3; i++) { const s = add(new THREE.BoxGeometry(.36, .035, .03), glassy, 0, 0, 0, w, false); s.rotation.z = i * Math.PI / 3; } rick.add(w); return w; });
  const blobS = add(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .45 }), 0, .04, 0, rick, false); blobS.rotation.x = -Math.PI / 2; blobS.scale.set(1.5, .7, 1);

  // birds
  const birds = [], bm = new THREE.MeshBasicMaterial({ color: 0x14161a, side: 2 }); const wing = new THREE.BufferGeometry(); wing.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, .14, 0, 0, -.16, .62, 0, -.1], 3));
  for (let i = 0; i < 9; i++) { const b = new THREE.Group(), l = new THREE.Mesh(wing, bm), q = new THREE.Mesh(wing, bm); q.scale.x = -1; b.add(l, q); b.userData = { l, q, a: r() * 9, x: r() * 46, y: 9 + r() * 7, z: -34 - r() * 16, v: 6 + r() * 1.5 }; b.rotation.y = -Math.PI / 2; scene.add(b); birds.push(b); }

  // everything that never moves is melted into one mesh per material: a photo needs well over a hundred renders of this scene
  scene.updateMatrixWorld(true);
  const moving = new Set([pin, rick, ...birds]), sets = new Map(), gone = [];
  const walk = o => { if (moving.has(o)) return; if (o.isMesh && o.material.isMeshLambertMaterial || o.material === bulbM) { const k = o.material.uuid + o.castShadow; if (!sets.has(k)) sets.set(k, { m: o.material, sh: o.castShadow, g: [] }); let g = o.geometry.clone().applyMatrix4(o.matrixWorld); if (g.index) g = g.toNonIndexed(); sets.get(k).g.push(g); gone.push(o); } o.children.forEach(walk); };
  walk(scene); gone.forEach(o => o.parent.remove(o));
  for (const { m, sh, g } of sets.values()) { const q = new THREE.Mesh(mergeGeometries(g), m); q.castShadow = sh; q.receiveShadow = m.isMeshLambertMaterial; q.frustumCulled = false; scene.add(q); }

  // a reflector held low on the shadow side, and a leafy branch overhead that puts the person in open shade
  const card = new THREE.DirectionalLight(0xffffff, 0), shadeM = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide })); shadeM.raycast = () => {}; shadeM.castShadow = true; shadeM.visible = false; scene.add(card, card.target, shadeM); card.target.position.set(0, 1.4, 0);
  const person = new THREE.Group(); scene.add(person);
  const api = { scene, sun, skyU, person, light: "golden", subject: null,
    setLight(id) {
      const L = LIGHTS[id]; api.light = id; const s = V(...L.sun).normalize();
      skyU.uSun.value.copy(s); skyU.uZen.value.setRGB(...L.zen); skyU.uHor.value.setRGB(...L.hor); skyU.uCloud.value.setRGB(...L.cloud); skyU.uSunC.value.setRGB(...L.sunC.map(v => v * (L.glow ?? 1))); skyU.uStars.value = L.stars; skyU.uLamp.value = L.lamp / 15;
      sun.position.copy(s).multiplyScalar(30); sun.color.setRGB(...L.sunC); sun.intensity = L.sunI; hemi.color.setRGB(...L.sky); hemi.groundColor.setRGB(...L.gnd); hemi.intensity = L.hemi * Math.PI * .55;
      lamps.forEach((l, i) => { l.intensity = L.lamp * [1, .8, 1][i]; }); scene.fog.color.setRGB(...L.fog); bulbM.color.setRGB(L.bulb, L.bulb * .62, L.bulb * .26);
      const n = L.stars; head.color.setRGB(n ? 30 : 2.5, n ? 26 : 2.4, n ? 18 : 2); tail.color.setRGB(n ? 8 : 1, .05, .02); fU.uC.value.setRGB(...(n ? [.5, .4, .3] : [1.05, 1.02, 1])); if (id === "golden") fU.uC.value.setRGB(1.25, .95, .7);
    },
    // helpers that only the Reading light lesson switches on
    extras(refl, shade) { const p = sun.position.clone().normalize(), L = LIGHTS[api.light]; card.intensity = refl ? (L.sunI * .3 + L.hemi * .22) * (shade ? .8 : 1) : 0; card.color.copy(sun.color).lerp(new THREE.Color(1, 1, 1), .5); card.position.set(-p.x * 3 + .01, .5, Math.max(.8, Math.abs(p.z) * 3)); shadeM.visible = !!shade; shadeM.position.set(0, 1.1, 0).addScaledVector(p, 4.2); shadeM.lookAt(0, 1.1, 0); },
    // clouds make the sun a wide lamp: each sample of the picture sees another point of it, and the shadows go soft
    wobble(x, y, r) { const p = V(...LIGHTS[api.light].sun).normalize(), a = V(p.z, 0, -p.x).normalize(), b = V(0, 0, 0).crossVectors(p, a); sun.position.copy(p).addScaledVector(a, x * r).addScaledVector(b, y * r); if (sun.position.y < .03) sun.position.y = .03; sun.position.normalize().multiplyScalar(30); },
    setTime(t) {
      skyU.uTime.value = fU.uT.value = t; pin.rotation.z = -t * 9; const x = rickX(t); rick.position.set(x, .03 + Math.sin(t * 21) * .006, ROAD_Z); wheels.forEach(w => { w.rotation.z = -t * RICK_V / .24; });
      person.position.set(Math.sin(t * .9) * .006 + Math.sin(t * .37) * .008, 0, Math.sin(t * .6) * .006); person.rotation.y = Math.sin(t * .5) * .012;   // nobody stands perfectly still for 10 seconds
      for (const b of birds) { const u = b.userData; b.position.set(((u.x + t * u.v) % 60 + 60) % 60 - 30, u.y + Math.sin(t + u.a) * .3, u.z); const f = Math.sin(t * 13 + u.a) * .75; u.l.rotation.z = f; u.q.rotation.z = -f; }
    } };
  return api;
}

// the people come from the Studio Planner's folder (Microsoft Rocketbox, MIT licence)
const PEOPLE = { female: ["../planner/people/female/Female_Adult_01.fbx", "../planner/people/female/f001"], male: ["../planner/people/male/Male_Adult_01.fbx", "../planner/people/male/m002"] }, loads = {};
export function loadPerson(kind) {
  return loads[kind] ||= (async () => {
    const [file, t] = PEOPLE[kind], { FBXLoader } = await import("three/addons/loaders/FBXLoader.js"), tl = new THREE.TextureLoader();
    const names = ["_body_color.jpg", "_body_normal.jpg", "_head_color.jpg", "_head_normal.jpg", "_opacity_color.webp"], pics = {};
    const [obj] = await Promise.all([new FBXLoader().loadAsync(file), ...names.map(async n => { pics[n] = await tl.loadAsync(t + n); pics[n].anisotropy = 8; if (/color/.test(n)) pics[n].colorSpace = THREE.SRGBColorSpace; })]);
    const M = (a, b, o) => new THREE.MeshStandardMaterial({ map: pics[a], normalMap: b ? pics[b] : null, ...o });
    const body = M("_body_color.jpg", "_body_normal.jpg", { roughness: .8 }), head = M("_head_color.jpg", "_head_normal.jpg", { roughness: .55 }), hair = M("_opacity_color.webp", null, { alphaTest: .4, side: 2, roughness: .6 });
    obj.traverse(m => { if (m.isMesh) { m.material = [].concat(m.material).map(x => /opacity/i.test(x.name) ? hair : /head/i.test(x.name) ? head : body); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; } });
    obj.scale.setScalar(.01); obj.animations = []; obj.updateMatrixWorld(true);
    const bone = {}; obj.traverse(o => { if (o.isBone) bone[o.name.replace(/^Bip01_?/, "")] = o; });
    const wp = o => o.getWorldPosition(V()), aim = (a, b, to) => { const A = bone[a], B = bone[b]; if (!A || !B) return; const q = new THREE.Quaternion().setFromUnitVectors(wp(B).sub(wp(A)).normalize(), to.normalize()), w = A.getWorldQuaternion(new THREE.Quaternion()), p = A.parent.getWorldQuaternion(new THREE.Quaternion()); A.quaternion.copy(p.invert().multiply(q.multiply(w))); obj.updateMatrixWorld(true); };
    for (const k of ["L", "R"]) { const s = Math.sign(wp(bone[k + "_UpperArm"]).x) || 1; aim(k + "_UpperArm", k + "_Forearm", V(.17 * s, -1, -.03)); aim(k + "_Forearm", k + "_Hand", V(.05 * s, -1, .2)); }
    const eye = bone.LEye ? wp(bone.LEye).lerp(wp(bone.REye), .5) : V(0, 1.6, .1);
    return { obj, eye };
  })();
}
