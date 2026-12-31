/* Keshav Reddy Studios — Studio Planner: glass, gemstones and shiny table tops
   1. Bottles are traced for real: every ray bends into the glass, through the liquid and out again, and loses colour on the way.
   2. The same maths follows the light of each flash through the bottle to the table, which gives the coloured glow and the bright
      curved lines (caustics) a real bottle throws. Big lights blur them, small lights keep them sharp, as on set.
   3. Cut stones are traced from facet to facet, with a little splitting of colours, so they sparkle from the lights you place.
   4. The table mirrors what stands on it, sharper where it touches and softer further away on rougher tops.
   Lengths inside the shaders are centimetres, measured from the middle of the bottle's foot. */
import * as THREE from "three";
import { ConvexGeometry } from "three/addons/geometries/ConvexGeometry.js";

export const TABLE_W = 1.1, TABLE_D = .7;
const one = (r, g, b) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.needsUpdate = true; return t; };
const white = one(255, 255, 255), black = one(0, 0, 0);

/* A sharp picture of the studio all round the product, for what glass and stones show */
const cubeRT = new THREE.WebGLCubeRenderTarget(512, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
const cubeCam = new THREE.CubeCamera(.02, 40, cubeRT);
const shared = { env: { value: cubeRT.texture }, cubeAt: { value: new THREE.Vector3(0, .8, 0) }, ty: { value: .75 }, frame: { value: 0 }, bright: { value: 1e4 } };

const COMMON = `
uniform samplerCube env; uniform vec3 cubeAt; uniform float ty, frame, bright;
float fres( float c, float n1, float n2 ) {
	c = clamp( c, 0.0, 1.0 ); float s2 = ( n1 / n2 ) * ( n1 / n2 ) * ( 1.0 - c * c ); if ( s2 >= 1.0 ) return 1.0;
	float t = sqrt( 1.0 - s2 ), a = ( n1 * c - n2 * t ) / ( n1 * c + n2 * t ), b = ( n1 * t - n2 * c ) / ( n1 * t + n2 * c ); return 0.5 * ( a * a + b * b );
}
// what a ray leaving point O (metres, in the room) in direction D sees; the table is close, so aim at the right spot on it
vec3 look( vec3 O, vec3 D, float lod ) {
	float t = 1.2; if ( D.y < -0.001 ) t = min( ( ty - O.y ) / D.y, 1.2 );
	return min( textureLod( env, O + D * max( t, 0.0 ) - cubeAt, lod ).rgb, vec3( bright ) );	// much brighter than white makes no difference, except speckles
}`;

/* ---------- bottles ---------- */
const SDF = `
float rbox( vec3 p, vec3 b, float r ) { vec3 q = abs( p ) - b + r; return length( max( q, 0.0 ) ) + min( max( q.x, max( q.y, q.z ) ), 0.0 ) - r; }
float rcyl( float d, float h, float R, float H, float r ) { vec2 q = vec2( d - R + r, abs( h ) - H + r ); return min( max( q.x, q.y ), 0.0 ) + length( max( q, 0.0 ) ) - r; }
uniform float level, nGlass, nLiquid, frost; uniform vec3 inkGlass, inkLiquid; uniform vec4 cap, label;
SHAPE
vec3 gO( vec3 p ) { const vec2 e = vec2( 0.004, -0.004 ); return normalize( e.xyy * outer( p + e.xyy ) + e.yyx * outer( p + e.yyx ) + e.yxy * outer( p + e.yxy ) + e.xxx * outer( p + e.xxx ) ); }
vec3 gI( vec3 p ) { const vec2 e = vec2( 0.004, -0.004 ); return normalize( e.xyy * inner( p + e.xyy ) + e.yyx * inner( p + e.yyx ) + e.yxy * inner( p + e.yxy ) + e.xxx * inner( p + e.xxx ) ); }
// the cap stops light: x = radius, y..z = height range
bool capHit( vec3 o, vec3 d ) {
	float a = dot( d.xz, d.xz ), b = dot( o.xz, d.xz ), c = dot( o.xz, o.xz ) - cap.x * cap.x, h = b * b - a * c; if ( h < 0.0 || a < 1e-7 ) return false;
	h = sqrt( h ); float t0 = ( - b - h ) / a, t1 = ( - b + h ) / a; if ( t1 < 0.0 ) return false;
	float y0 = o.y + d.y * max( t0, 0.0 ), y1 = o.y + d.y * t1; return max( min( y0, y1 ), cap.y ) < min( max( y0, y1 ), cap.z );
}
bool onLabel( vec3 p ) { return label.x > 0.0 && p.z > 0.0 && abs( p.x ) < label.x && p.y > label.y && p.y < label.z; }
// follow one ray from the outside of the bottle until it comes out again. thr = how much of each colour is left
bool through( inout vec3 p, inout vec3 d, vec3 n, inout vec3 thr ) {
	thr *= 1.0 - fres( - dot( d, n ), 1.0, nGlass ); d = refract( d, n, 1.0 / nGlass ); p -= n * 0.006;
	int med = 1;	// 1 glass, 2 liquid, 3 the air above it
	for ( int ev = 0; ev < 8; ev ++ ) {
		float t = 0.0, h = 0.0;
		for ( int s = 0; s < 44; s ++ ) { vec3 q = p + d * t; h = med == 1 ? min( - outer( q ), inner( q ) ) : - inner( q ); if ( h < 0.002 ) break; t += h; }
		bool top = false; if ( med != 1 && abs( d.y ) > 1e-4 ) { float tl = ( level - p.y ) / d.y; if ( tl > 1e-3 && tl < t ) { t = tl; top = true; } }
		thr *= exp( - t * ( med == 1 ? inkGlass : med == 2 ? inkLiquid : vec3( 0.0 ) ) ); p += d * t;
		float n1 = med == 1 ? nGlass : med == 2 ? nLiquid : 1.0, n2; int to; vec3 m;
		if ( top ) { m = vec3( 0.0, - sign( d.y ), 0.0 ); to = 5 - med; n2 = to == 2 ? nLiquid : 1.0; }
		else if ( med == 1 ) { if ( - outer( p ) < inner( p ) ) { m = - gO( p ); to = 0; n2 = 1.0; } else { m = gI( p ); to = p.y < level ? 2 : 3; n2 = to == 2 ? nLiquid : 1.0; } }
		else { m = - gI( p ); to = 1; n2 = nGlass; }
		vec3 r = refract( d, m, n1 / n2 );
		if ( dot( r, r ) < 0.5 ) { d = reflect( d, m ); p += m * 0.006; }
		else { thr *= 1.0 - fres( - dot( d, m ), n1, n2 ); d = r; p -= m * 0.006; if ( to == 0 ) return true; med = to; }
	}
	return false;
}
float rnd( vec3 p ) { p = fract( p * vec3( 0.1031, 0.1030, 0.0973 ) ); p += dot( p, p.yxz + 33.33 ); return fract( ( p.x + p.y ) * p.z ); }`;

const planesGL = (name, P) => `float ${name}( vec3 p ) { float d = -1e3; ${P.map(([x, y, z, w]) => `d = max( d, dot( p, vec3( ${[x, y, z].map(v => v.toFixed(6)).join(", ")} ) ) - ${w.toFixed(5)} );`).join(" ")} return d; }`;
const ring = (n, tilt, dist, off = 0) => [...Array(n)].map((_, i) => { const a = (i + off) / n * Math.PI * 2, s = Math.cos(tilt), c = Math.sin(tilt); return [Math.cos(a) * s, c, Math.sin(a) * s, dist]; });
// outer faces of the cut-glass bottle: eight tall sides, and slanted cuts above and below
const CUT = [[0, 1, 0, 8.2], [0, -1, 0, 0], ...ring(8, 0, 3.05), ...ring(8, .62, 6.55, .5).map(([x, y, z, w]) => [x, y, z, w]), ...ring(8, -.42, 2.35, .5)];
export const BOTTLES = {
  slab:  { size: [7.2, 9, 3.6], r: .8, code: "float outer( vec3 p ) { return rbox( p - vec3( 0.0, 4.5, 0.0 ), vec3( 3.6, 4.5, 1.8 ), 0.8 ); } float inner( vec3 p ) { return rbox( p - vec3( 0.0, 4.95, 0.0 ), vec3( 3.0, 3.6, 1.2 ), 0.6 ); }", top: 9, level: 7.5 },
  disc:  { code: "float outer( vec3 p ) { return max( rcyl( length( p.xy - vec2( 0.0, 4.2 ) ), p.z, 4.45, 1.75, 1.1 ), - p.y ); } float inner( vec3 p ) { return rcyl( length( p.xy - vec2( 0.0, 4.5 ) ), p.z, 3.55, 1.1, 0.7 ); }", top: 8.6, level: 6.7 },
  cut:   { planes: CUT, code: planesGL("outer", CUT) + " float inner( vec3 p ) { return rcyl( length( p.xz ), p.y - 4.6, 2.1, 2.9, 0.5 ); }", top: 8.2, level: 6.4 },
  tall:  { lathe: [2.1, 6, .35], code: "float outer( vec3 p ) { return rcyl( length( p.xz ), p.y - 6.0, 2.1, 6.0, 0.35 ); } float inner( vec3 p ) { return rcyl( length( p.xz ), p.y - 6.5, 1.65, 5.05, 0.4 ); }", top: 12, level: 9.8 },
  pebble:{ size: [7, 7.4, 4.8], r: 2.2, code: "float outer( vec3 p ) { return rbox( p - vec3( 0.0, 3.7, 0.0 ), vec3( 3.5, 3.7, 2.4 ), 2.2 ); } float inner( vec3 p ) { return rbox( p - vec3( 0.0, 3.95, 0.0 ), vec3( 2.9, 3.0, 1.8 ), 1.7 ); }", top: 7.35, level: 5.6 },
  mist:  { lathe: [2.35, 6.2, 1.2], code: "float outer( vec3 p ) { return rcyl( length( p.xz ), p.y - 6.2, 2.35, 6.2, 1.2 ); } float inner( vec3 p ) { return rcyl( length( p.xz ), p.y - 6.2, 2.24, 6.09, 1.1 ); }", top: 12.4, level: 10.4 },
};
const VERT_B = `varying vec3 vP, vCam; varying mat3 vRot; varying vec3 vAt;
void main() { vP = position * 100.0; vCam = ( inverse( modelMatrix ) * vec4( cameraPosition, 1.0 ) ).xyz * 100.0; vRot = mat3( modelMatrix ); vAt = modelMatrix[ 3 ].xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }`;
const FRAG_B = `varying vec3 vP, vCam; varying mat3 vRot; varying vec3 vAt;
void main() {
	vec3 p = vP, d = normalize( p - vCam ), n = gO( p ); p -= n * outer( p );
	vec3 g = n, p0 = p, d0 = d, sum = vec3( 0.0 ); float lod = frost * 9.0; int N = frost > 0.1 ? 5 : 1;	// a frosted surface scatters: average a few rays
	for ( int i = 0; i < N; i ++ ) {
		vec3 seed = vec3( gl_FragCoord.xy, frame * 7.0 + float( i ) * 31.0 ); p = p0; d = d0; n = g;
		if ( frost > 0.0 ) n = normalize( n + frost * ( vec3( rnd( seed ), rnd( seed + 11.0 ), rnd( seed + 23.0 ) ) - 0.5 ) );
		if ( dot( n, d ) > -0.02 ) n = normalize( n - d * ( dot( n, d ) + 0.02 ) );
		vec3 col = fres( - dot( d, n ), 1.0, nGlass ) * look( vAt + vRot * p * 0.01, vRot * reflect( d, n ), lod ), thr = vec3( 1.0 );
		bool out_ = through( p, d, n, thr );
		if ( frost > 0.1 ) d = normalize( d + 1.5 * frost * ( vec3( rnd( seed + 37.0 ), rnd( seed + 41.0 ), rnd( seed + 53.0 ) ) - 0.5 ) );
		sum += col + thr * ( capHit( p, d ) ? vec3( 0.0 ) : look( vAt + vRot * p * 0.01, vRot * d, lod ) ) * ( out_ ? 1.0 : 0.35 );
	}
	gl_FragColor = vec4( sum / float( N ), 1.0 );
}`;
const ink = (hex, cm) => { const c = new THREE.Color(hex); return new THREE.Vector3(...[c.r, c.g, c.b].map(v => -Math.log(Math.max(.004, Math.min(.999, v))) / cm)); };
const bottleU = o => ({ ...shared, level: { value: o.level ?? BOTTLES[o.shape].level }, nGlass: { value: o.nGlass || 1.5 }, nLiquid: { value: 1.36 }, frost: { value: o.frost || 0 },
  inkGlass: { value: ink(o.glass || "#f6fbfa", o.glassCm || 4) }, inkLiquid: { value: ink(o.liquid || "#ffffff", o.liquidCm || 3) }, cap: { value: new THREE.Vector4(...(o.cap || [0, 0, 0]), 0) }, label: { value: new THREE.Vector4(...(o.label || [0, 0, 0]), 0) } });
const made = new Map();
export function bottleMaterial(id, o) {
  if (made.has(id)) return made.get(id);
  const m = new THREE.ShaderMaterial({ uniforms: bottleU(o), vertexShader: VERT_B, fragmentShader: COMMON + SDF.replace("SHAPE", BOTTLES[o.shape].code).replace("ev < 8", o.shape === "cut" ? "ev < 6" : "ev < 8").replace("s < 44", o.shape === "cut" ? "s < 28" : "s < 44") + FRAG_B, toneMapped: false });
  m.userData.bottle = o; made.set(id, m); return m;
}

/* ---------- light through a bottle, on to the table ---------- */
const CW = 1024, CH = 652, BATCH = 64;
const causRT = new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
const N = matchMedia("(max-width: 900px)").matches ? 24000 : 48000;
const rays = (() => {
  const g = new THREE.BufferGeometry(), a = new Float32Array(N * 3), k = .7548776662, l = .5698402910;   // evenly spread, never repeating
  for (let i = 0; i < N; i++) { a[i * 3] = (.5 + i * k) % 1; a[i * 3 + 1] = (.5 + i * l) % 1; a[i * 3 + 2] = Math.random(); }
  g.setAttribute("position", new THREE.BufferAttribute(a, 3)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); return g;
})();
const VERT_C = `uniform vec3 lp, lx, ly, la, li, ctr; uniform float ch, cp, R, disc; uniform vec4 seed; uniform mat4 inv; varying vec3 vE;
void main() {
	gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 ); gl_PointSize = 4.0; vE = vec3( 0.0 );
	vec2 a = fract( position.xy + seed.xy ), b = fract( vec2( rnd( position * 917.0 + 3.0 ), rnd( position.zxy * 613.0 + 7.0 ) ) + seed.zw );
	vec2 q = disc > 0.5 ? sqrt( b.x ) * vec2( cos( 6.2831853 * b.y ), sin( 6.2831853 * b.y ) ) : b * 2.0 - 1.0;
	vec3 s = lp + lx * q.x + ly * q.y, w = ctr - s; float D = length( w ); w /= D;
	vec3 u = normalize( cross( abs( w.y ) < 0.95 ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 ), w ) ), v = cross( w, u );
	vec3 rd = normalize( ctr + R * sqrt( a.x ) * ( cos( 6.2831853 * a.y ) * u + sin( 6.2831853 * a.y ) * v ) - s );
	float att = smoothstep( ch, cp, dot( rd, la ) ); if ( att <= 0.0 ) return;
	vec3 o = ( inv * vec4( s, 1.0 ) ).xyz * 100.0, d = normalize( mat3( inv ) * rd ), c = ( inv * vec4( ctr, 1.0 ) ).xyz * 100.0;
	float rc = R * 100.0, h = 0.0, t = max( 0.0, dot( c - o, d ) - rc ), far = t + 2.2 * rc; bool hit = false;
	for ( int i = 0; i < 60; i ++ ) { h = outer( o + d * t ); if ( h < 0.003 ) { hit = true; break; } t += h; if ( t > far ) break; }
	if ( ! hit || capHit( o, d ) ) return;
	vec3 p = o + d * t, n = gO( p ), thr = vec3( 1.0 ); if ( onLabel( p ) || p.y < 0.02 ) return;
	if ( frost > 0.0 ) n = normalize( n + frost * ( vec3( rnd( position * 311.0 + seed.x ), rnd( position * 127.0 + seed.y ), rnd( position * 733.0 + seed.z ) ) - 0.5 ) );
	if ( dot( n, d ) > -0.01 ) return;
	if ( position.z < 0.15 ) { thr *= fres( - dot( d, n ), 1.0, nGlass ) / 0.15; d = reflect( d, n ); }
	else { thr /= 0.85; if ( ! through( p, d, n, thr ) || onLabel( p ) || capHit( p, d ) ) return;
		if ( frost > 0.0 ) d = normalize( d + 0.6 * frost * ( vec3( rnd( position * 171.0 + seed.y ), rnd( position * 227.0 + seed.z ), rnd( position * 533.0 + seed.x ) ) - 0.5 ) ); }
	if ( d.y > -0.03 ) return;
	vec3 g = p - d * p.y / d.y; vec2 uv = g.xz / vec2( ${(TABLE_W * 100).toFixed(1)}, ${(TABLE_D * 100).toFixed(1)} );
	if ( abs( uv.x ) > 0.5 || abs( uv.y ) > 0.5 ) return;
	vE = thr * li * att * 3.14159265 * R * R / ( D * D ); gl_Position = vec4( uv * 2.0, 0.0, 1.0 );
}`;
const causMats = new Map(), causScene = new THREE.Scene(), causPts = new THREE.Points(rays), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
causScene.add(causPts); causPts.frustumCulled = false;
const AREA = 1 / (N * BATCH * 4.18879 * (TABLE_W / CW) * (TABLE_D / CH));
function causMaterial(o) {
  if (causMats.has(o.shape)) return causMats.get(o.shape);
  const m = new THREE.ShaderMaterial({ uniforms: { ...bottleU(o), lp: { value: new THREE.Vector3() }, lx: { value: new THREE.Vector3() }, ly: { value: new THREE.Vector3() }, la: { value: new THREE.Vector3() }, li: { value: new THREE.Vector3() }, ctr: { value: new THREE.Vector3() },
    ch: { value: 0 }, cp: { value: 1 }, R: { value: .1 }, disc: { value: 0 }, seed: { value: new THREE.Vector4() }, inv: { value: new THREE.Matrix4() } },
    vertexShader: COMMON.replace(/return min\( textureLod[^;]+;/, "return vec3( 0.0 );") + SDF.replace("SHAPE", BOTTLES[o.shape].code) + VERT_C,
    fragmentShader: `varying vec3 vE; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float w = max( 0.0, 1.0 - dot( q, q ) ); gl_FragColor = vec4( vE * w * w * ${AREA.toExponential(6)}, 1.0 ); }`,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false, transparent: true, toneMapped: false });
  causMats.set(o.shape, m); return m;
}
let batches = 0, bottle = null, lamps = [];
/* list: [{ pos, ax, ay (half sizes along the light's face), dir, half, pen, I, color, disc }] */
export function setCaustics(mesh, list) { bottle = mesh; lamps = mesh ? list.sort((a, b) => b.w - a.w).slice(0, 5) : []; batches = 0; topU.causK.value = 0; }
export function stepCaustics(renderer, n = 1) {
  if (!bottle || !lamps.length || batches >= BATCH) return;
  const o = bottle.material.userData.bottle, m = causMaterial(o), u = m.uniforms, src = bottle.material.uniforms;
  for (const k of ["level", "nGlass", "nLiquid", "frost", "inkGlass", "inkLiquid", "cap", "label"]) u[k].value = src[k].value;
  causPts.material = m; bottle.updateMatrixWorld(); u.inv.value.copy(bottle.matrixWorld).invert();
  if (!bottle.geometry.boundingSphere) bottle.geometry.computeBoundingSphere();
  u.ctr.value.copy(bottle.geometry.boundingSphere.center).applyMatrix4(bottle.matrixWorld); u.R.value = bottle.geometry.boundingSphere.radius * 1.02;
  const old = renderer.getRenderTarget(), ac = renderer.autoClear, su = renderer.shadowMap.needsUpdate, cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(); renderer.shadowMap.needsUpdate = false;
  renderer.setRenderTarget(causRT); renderer.autoClear = false; if (!batches) { renderer.setClearColor(0, 0); renderer.clear(); renderer.setClearColor(cc, ca); }
  for (let b = 0; b < n && batches < BATCH; b++, batches++) for (const l of lamps) {
    u.lp.value.copy(l.pos); u.lx.value.copy(l.ax); u.ly.value.copy(l.ay); u.la.value.copy(l.dir); u.li.value.set(l.color.r, l.color.g, l.color.b).multiplyScalar(l.I);
    u.ch.value = Math.cos(l.half); u.cp.value = Math.cos(l.half * (1 - l.pen)); u.disc.value = l.disc ? 1 : 0;
    u.seed.value.set((batches * .61803399 + .13) % 1, (batches * .75487767 + .37) % 1, (batches * .56984029 + .71) % 1, (batches * .43015971 + .29) % 1);
    renderer.render(causScene, flat);
  }
  renderer.setRenderTarget(old); renderer.autoClear = ac; renderer.shadowMap.needsUpdate = su;
  topU.causK.value = BATCH / batches;
}

export const causticsBusy = () => !!bottle && lamps.length > 0 && batches < BATCH;

/* ---------- the table top ---------- */
const mirRT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
mirRT.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
const topU = { caus: { value: causRT.texture }, causK: { value: 0 }, mir: { value: mirRT.texture }, mirZ: { value: mirRT.depthTexture }, mirM: { value: new THREE.Matrix4() }, mirK: { value: 0 }, mirP: { value: new THREE.Vector4() }, mirC: { value: new THREE.Vector4() }, mirCap: { value: 1e4 }, grain: { value: white }, frame: shared.frame };
export function tableMaterial(mat) {
  mat.defines = { ...mat.defines, TABLE_TOP: "" };
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, topU);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vTW, vTL; varying float vTop;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvTW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz; vTL = position; vTop = normal.y;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
varying vec3 vTW, vTL; varying float vTop; uniform sampler2D caus, mir, mirZ, grain; uniform float causK, mirK, mirCap, frame; uniform mat4 mirM; uniform vec4 mirP, mirC;
// how far the mirrored thing is from the eye (the mirror picture is cut off exactly at the table, which bends its depth values)
float mirDist( vec2 u ) { vec2 q = u * 2.0 - 1.0; return mirC.w / ( texture2D( mirZ, u ).x * 2.0 - 1.0 - dot( mirC.xyz, vec3( q.x / mirP.z, q.y / mirP.w, -1.0 ) ) ); }`)
      .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb *= texture2D( grain, vTL.xz * vec2( 0.9, 1.4 ) + 0.5 ).rgb;")
      .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
	if ( vTop > 0.9 ) {
		reflectedLight.directDiffuse += causK * texture2D( caus, vTL.xz / vec2( ${TABLE_W}, ${TABLE_D} ) + 0.5 ).rgb * BRDF_Lambert( diffuseColor.rgb );
		if ( mirK > 0.0 ) {
			vec4 mc = mirM * vec4( vTW, 1.0 ); vec2 mu = mc.xy / mc.w;
			float turn = 6.2831853 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) + frame * 0.61803399 ), al = roughness * roughness, far = 0.0;
			float r0 = min( al * mirP.y * 0.12 / mc.w, 0.1 );
			for ( int i = 0; i < 4; i ++ ) { float a = turn + float( i ) * 2.39996; far += 0.25 * max( 0.0, min( abs( mirDist( clamp( mu + r0 * sqrt( ( float( i ) + 0.5 ) / 4.0 ) * vec2( cos( a ) / mirP.x, sin( a ) ), 0.001, 0.999 ) ) ), 20.0 ) - mc.w ); }
			float r = min( al * mirP.y * far / ( mc.w + far ), 0.3 ); vec3 sum = vec3( 0.0 );
			for ( int i = 0; i < 14; i ++ ) { float a = turn + 1.3 + float( i ) * 2.39996; sum += min( texture2D( mir, clamp( mu + r * sqrt( ( float( i ) + 0.5 ) / 14.0 ) * vec2( cos( a ) / mirP.x, sin( a ) ), 0.001, 0.999 ) ).rgb, vec3( mirCap ) ); }
			float cv = saturate( dot( normalize( vNormal ), normalize( vViewPosition ) ) );
			reflectedLight.indirectSpecular += mirK * ( 0.045 + 0.955 * pow( 1.0 - cv, 5.0 ) * ( 1.0 - 0.75 * roughness ) ) * ( 1.0 - 0.6 * smoothstep( 0.3, 0.75, roughness ) ) * sum / 14.0;
		}
	}`);
  };
  mat.customProgramCacheKey = () => "table-top"; return mat;
}
const plane = new THREE.Plane(), vcam = new THREE.PerspectiveCamera(), q4 = new THREE.Vector4(), cp4 = new THREE.Vector4();
const flip = new THREE.Matrix4();
/* draw what the table mirrors, seen from this camera. hidden: the table itself */
export function drawMirror(renderer, scene, cam, w, h, hidden, ty, k = 0) {
  if (!hidden.length || !cam.isPerspectiveCamera || cam.getWorldPosition(plane.normal).y < ty + .005) { topU.mirK.value = 0; return; }
  w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h)); if (mirRT.width !== w || mirRT.height !== h) mirRT.setSize(w, h);
  cam.updateMatrixWorld();
  flip.makeScale(1, -1, 1).setPosition(0, 2 * ty, 0);
  // mirror the eye below the table; flipping it once more left-right keeps triangles facing the right way
  vcam.matrixAutoUpdate = false; vcam.matrixWorldAutoUpdate = false; vcam.near = cam.near; vcam.far = cam.far; vcam.layers.mask = cam.layers.mask;
  vcam.matrixWorld.multiplyMatrices(flip, cam.matrixWorld).multiply(new THREE.Matrix4().makeScale(-1, 1, 1)); vcam.matrixWorldInverse.copy(vcam.matrixWorld).invert();
  vcam.projectionMatrix.copy(cam.projectionMatrix); vcam.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
  if (k) { const e = vcam.projectionMatrix.elements; e[8] += 2 * ((k * .7548777) % 1 - .5) / w; e[9] += 2 * ((k * .5698403) % 1 - .5) / h; }   // tiny shifts smooth the edges over the frames
  topU.mirM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(vcam.projectionMatrix).multiply(vcam.matrixWorldInverse);
  const e = vcam.projectionMatrix.elements; topU.mirP.value.set(cam.aspect, .5 * e[5], e[0], e[5]);
  plane.set(plane.normal.set(0, 1, 0), -(ty + .0004)).applyMatrix4(vcam.matrixWorldInverse);   // nothing below the table top gets in
  cp4.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
  q4.set((Math.sign(cp4.x) + e[8]) / e[0], (Math.sign(cp4.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cp4.multiplyScalar(2 / cp4.dot(q4));
  e[2] = cp4.x; e[6] = cp4.y; e[10] = cp4.z + 1; e[14] = cp4.w; topU.mirC.value.set(e[2], e[6], e[10], e[14]);
  topU.mirK.value = 0; topU.mirCap.value = 6 / renderer.toneMappingExposure;
  hidden.forEach(o => o.visible = false);
  const old = renderer.getRenderTarget(), ac = renderer.autoClear; renderer.autoClear = true; renderer.setRenderTarget(mirRT); renderer.render(scene, vcam);
  renderer.setRenderTarget(old); renderer.autoClear = ac; hidden.forEach(o => o.visible = true); topU.mirK.value = 1;
}
export const mirrorOff = () => { topU.mirK.value = 0; };
export const setGrain = t => { topU.grain.value = t || white; };
export const setFrame = (k, exposure) => { shared.frame.value = k; shared.bright.value = 5 / exposure; };

/* ---------- cut stones ---------- */
const polar = (n, th, off, x, y) => [...Array(n)].map((_, i) => { const a = (i + off) / n * Math.PI * 2, s = Math.sin(th), c = Math.cos(th), up = th > 0 ? 1 : -1; return [Math.cos(a) * Math.abs(s), c * up, Math.sin(a) * Math.abs(s), Math.abs(s) * x + c * up * y]; });
const D = Math.PI / 180;
const step = (hx, hz, cut, th, y) => { const o = [], s = Math.abs(Math.sin(th)), c = Math.cos(th) * Math.sign(th); for (const [x, z, h] of [[1, 0, hx], [-1, 0, hx], [0, 1, hz], [0, -1, hz], ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [a * Math.SQRT1_2, b * Math.SQRT1_2, (hx + hz - cut) * Math.SQRT1_2])]) o.push([x * s, c, z * s, h * s + c * y]); return o; };
export const CUTS = {   // girdle radius 1, table up
  brilliant: [[0, 1, 0, .33], ...polar(8, 34.5 * D, 0, 1, .03), ...polar(16, 42 * D, .5, .985, .03), ...polar(8, -40.75 * D, 0, 1, -.03), ...polar(16, -42.3 * D, .5, .985, -.03)],
  small: [[0, 1, 0, .33], ...polar(8, 35 * D, 0, 1, .02), ...polar(8, -41 * D, .5, 1, -.02)],
  emerald: [[0, 1, 0, .34], ...step(.78, 1.05, .32, 32 * D, .1), ...step(.78, 1.05, .32, 48 * D, .02), ...step(.78, 1.05, .32, -52 * D, -.02), ...step(.7, .97, .3, -40 * D, -.16)],
};
export function planesGeometry(P, scale = 1) {
  const pts = [], M3 = new THREE.Matrix3(), v = new THREE.Vector3();
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) for (let k = j + 1; k < P.length; k++) {
    const [a, b, c] = [P[i], P[j], P[k]]; M3.set(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); if (Math.abs(M3.determinant()) < 1e-4) continue;
    v.set(a[3], b[3], c[3]).applyMatrix3(M3.invert());
    if (P.every(p => p[0] * v.x + p[1] * v.y + p[2] * v.z <= p[3] + 1e-5) && !pts.some(q => q.distanceToSquared(v) < 1e-7)) pts.push(v.clone());
  }
  return new ConvexGeometry(pts.map(p => p.multiplyScalar(scale)));
}
const gemGeos = new Map();
export const gemGeometry = cut => { if (!gemGeos.has(cut)) gemGeos.set(cut, planesGeometry(CUTS[cut])); return gemGeos.get(cut).clone(); };
export function gemMaterial(cut, { ior = 2.42, split = .022, tint = "#ffffff" } = {}) {
  const id = [cut, ior, split, tint].join(); if (made.has(id)) return made.get(id);
  const n = CUTS[cut].length;
  const m = new THREE.ShaderMaterial({ uniforms: { ...shared, ior: { value: ior }, split: { value: split }, inkG: { value: ink(tint, 1.6) }, pl: { value: CUTS[cut].map(p => new THREE.Vector4(...p)) } }, toneMapped: false,
    vertexShader: `varying vec3 vP; flat varying vec3 vCam, vAt; flat varying mat3 vRot; flat varying float vS;
void main() { mat4 M = modelMatrix;
#ifdef USE_INSTANCING
	M = modelMatrix * instanceMatrix;
#endif
	vP = position; vS = length( M[ 0 ].xyz ); vRot = mat3( M ) / vS; vAt = M[ 3 ].xyz; vCam = ( inverse( M ) * vec4( cameraPosition, 1.0 ) ).xyz; gl_Position = projectionMatrix * viewMatrix * M * vec4( position, 1.0 ); }`,
    fragmentShader: COMMON + `uniform float ior, split; uniform vec3 inkG; uniform vec4 pl[ ${n} ]; varying vec3 vP; flat varying vec3 vCam, vAt; flat varying mat3 vRot; flat varying float vS;
vec3 walk( vec3 p, vec3 d, vec3 n, float r ) {
	vec3 thr = vec3( 1.0 - fres( - dot( d, n ), 1.0, r ) ), col = vec3( 0.0 ); d = refract( d, n, 1.0 / r );
	for ( int b = 0; b < 7; b ++ ) {
		float t = 1e3; vec3 m = vec3( 0.0 );
		for ( int i = 0; i < ${n}; i ++ ) { float c = dot( pl[ i ].xyz, d ); if ( c > 1e-4 ) { float s = ( pl[ i ].w - dot( pl[ i ].xyz, p ) ) / c; if ( s < t ) { t = s; m = pl[ i ].xyz; } } }
		t = max( t, 0.0 ); p += d * t; thr *= exp( - inkG * t );
		float F = fres( dot( d, m ), r, 1.0 ); if ( F < 1.0 ) col += thr * ( 1.0 - F ) * look( vAt + vRot * p * vS, vRot * refract( d, - m, r ), 0.0 );
		thr *= F; if ( thr.x + thr.y + thr.z < 0.02 ) break; d = reflect( d, m );
	}
	return col;
}
void main() {
	vec3 d = normalize( vP - vCam ), n = vec3( 0.0, 1.0, 0.0 ); float near = 1e3;
	for ( int i = 0; i < ${n}; i ++ ) { float e = abs( pl[ i ].w - dot( pl[ i ].xyz, vP ) ) + ( dot( pl[ i ].xyz, d ) > 0.0 ? 1.0 : 0.0 ); if ( e < near ) { near = e; n = pl[ i ].xyz; } }
	vec3 col = fres( - dot( d, n ), 1.0, ior ) * look( vAt + vRot * vP * vS, vRot * reflect( d, n ), 0.0 );
	if ( split > 0.0 ) col += vec3( walk( vP, d, n, ior - split ).r, walk( vP, d, n, ior ).g, walk( vP, d, n, ior + split ).b ); else col += walk( vP, d, n, ior );
	gl_FragColor = vec4( col, 1.0 );
}` });
  made.set(id, m); return m;
}

/* what the product's surroundings look like, for bottles and stones (call with the product hidden and the table visible) */
export function drawSurroundings(renderer, scene, at) { shared.cubeAt.value.copy(at); mirrorOff(); cubeCam.position.copy(at); cubeCam.update(renderer, scene); }
