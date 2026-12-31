/* Keshav Reddy Studios — Studio Planner: how light behaves
   Teaches the 3D engine four things a real studio light does that it doesn't do on its own:
   1. A big light wraps: the edge between light and shadow on a round face is as gradual as the light is large.
   2. Shadows start sharp where they touch and spread with distance (penumbra), again by the size of the light.
   3. Brightness close to a big light falls off more gently than from a bare bulb.
   4. Light enters skin and comes out nearby, slightly redder, so shadow edges on skin are warm, not grey.
   Must be imported before any material is drawn. */
import * as THREE from "three";

const C = THREE.ShaderChunk;
const swap = (chunk, from, to) => {
  if (!C[chunk].includes(from)) { console.warn("optics: couldn't adjust", chunk); return; }
  C[chunk] = C[chunk].replace(from, to);
};

/* Each SpotLight carries the radius of its real source in `decay` (metres). Negative = a soft modifier, whose highlight is drawn
   by the matching area light instead, in the modifier's real shape. */
swap("common", "bool visible;\n};", "bool visible;\n\tfloat size;\n\tbool soft;\n};");
swap("lights_pars_begin", "float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );",
  "float distanceFalloff = 1.0 / ( lightDistance * lightDistance + decayExponent * decayExponent + 0.0004 );");
swap("lights_pars_begin", "light.color = spotLight.color * spotAttenuation;",
  `light.color = spotLight.color * spotAttenuation;
			light.soft = spotLight.decay < 0.0;
			light.size = min( abs( spotLight.decay ) / sqrt( lightDistance * lightDistance + spotLight.decay * spotLight.decay ), 0.95 );`);
swap("lights_pars_begin", "light.color = vec3( 0.0 );\n\t\t\tlight.visible = false;", "light.color = vec3( 0.0 );\n\t\t\tlight.visible = false;\n\t\t\tlight.size = 0.0;\n\t\t\tlight.soft = false;");

/* Light reaching a surface from a round source that is partly below its horizon (s = sine of the source's angular radius) */
swap("lights_physical_pars_fragment", "void RE_Direct_Physical(", `
float wrapNL( const in float c, const in float s ) {
	if ( c >= s ) return c;
	if ( c <= - s ) return 0.0;
	return ( c + s ) * ( c + s ) / ( 4.0 * max( s, 1e-4 ) );
}
void RE_Direct_Physical(`);
swap("lights_physical_pars_fragment", "vec3 irradiance = dotNL * directLight.color;", `
	float cosNL = dot( geometryNormal, directLight.direction ), srcS = directLight.size;
	vec3 hardIrradiance = directLight.soft ? vec3( 0.0 ) : dotNL * directLight.color;
	#ifdef SKIN_SCATTER
		vec3 irradiance = directLight.color * vec3( wrapNL( cosNL, min( srcS + 0.2, 0.98 ) ), wrapNL( cosNL, min( srcS + 0.07, 0.98 ) ), wrapNL( cosNL, min( srcS + 0.035, 0.98 ) ) );
	#elif defined( HAIR_SCATTER )
		vec3 irradiance = directLight.color * wrapNL( cosNL, min( srcS + 0.45, 0.98 ) );
	#else
		vec3 irradiance = directLight.color * wrapNL( cosNL, srcS );
	#endif`);
swap("lights_physical_pars_fragment", "vec3 ccIrradiance = dotNLcc * directLight.color;", "vec3 ccIrradiance = directLight.soft ? vec3( 0.0 ) : dotNLcc * directLight.color;");
swap("lights_physical_pars_fragment", "reflectedLight.directSpecular += irradiance * BRDF_GGX(", "reflectedLight.directSpecular += hardIrradiance * BRDF_GGX(");
/* The area light draws only the highlight; the shaded, shadowed part comes from the spot above */
swap("lights_physical_pars_fragment", "vec3 normal = geometryNormal;\n\t\tvec3 viewDir = geometryViewDir;\n\t\tvec3 position = geometryPosition;",
  "if ( rectAreaLight.color.r + rectAreaLight.color.g + rectAreaLight.color.b <= 0.0 ) return;\n\t\tvec3 normal = geometryNormal;\n\t\tvec3 viewDir = geometryViewDir;\n\t\tvec3 position = geometryPosition;");
swap("lights_physical_pars_fragment", "reflectedLight.directDiffuse += lightColor * material.diffuseColor * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );", "");
swap("lights_physical_pars_fragment", "vec3 lightColor = rectAreaLight.color;", `vec3 lightColor = rectAreaLight.color;
		#ifdef USE_ENVMAP
			lightColor *= 0.4;	// shiny things already mirror the light panels
		#endif
		#ifdef TABLE_TOP
			return;	// the table mirrors the light panels themselves (glass.js)
		#endif
		#ifdef HAIR_SCATTER
			lightColor *= 0.45;
		#endif`);

/* Shadows. shadowRadius holds (source radius ÷ shadow width at 1 m) ÷ near plane, because the depth map stores 1 ÷ distance:
   radius × (depth of this point − depth of what blocks it) is then the exact width of the penumbra here.
   shadowIntensity holds 1 + the frame number, so still pictures average many differently-sampled frames into a clean one. */
const shadowBody = `
	float shadowNoise( const in vec2 p ) { return fract( 52.9829189 * fract( dot( p, vec2( 0.06711056, 0.00583715 ) ) ) ); }
	vec2 vogel( const in int i, const in float n, const in float turn ) {
		float r = sqrt( ( float( i ) + 0.5 ) / n ), a = float( i ) * 2.39996323 + turn;
		return r * vec2( cos( a ), sin( a ) );
	}
	float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
		shadowCoord.xyz /= shadowCoord.w;
		float zr = shadowCoord.z + shadowBias;
		if ( shadowCoord.w <= 0.0 || shadowCoord.x < 0.0 || shadowCoord.x > 1.0 || shadowCoord.y < 0.0 || shadowCoord.y > 1.0 || zr > 1.0 ) return 1.0;
		float texel = 1.0 / shadowMapSize.x, k = shadowIntensity - 1.0;
		float turn = 6.2831853 * fract( shadowNoise( gl_FragCoord.xy ) + k * 0.61803399 );
		float search = clamp( shadowRadius * zr, texel, 0.11 ), sum = 0.0, hits = 0.0;
		for ( int i = 0; i < 12; i ++ ) {
			float d = unpackRGBAToDepth( textureLod( shadowMap, shadowCoord.xy + vogel( i, 12.0, turn ) * search, 0.0 ) );
			if ( d < zr ) { sum += d; hits += 1.0; }
		}
		if ( hits < 0.5 ) return 1.0;
		float width = clamp( shadowRadius * ( zr - sum / hits ), texel * 1.2, 0.11 ), lit = 0.0;
		for ( int i = 0; i < 16; i ++ ) lit += step( zr, unpackRGBAToDepth( textureLod( shadowMap, shadowCoord.xy + vogel( i, 16.0, turn + 1.7 ) * width, 0.0 ) ) );
		return lit / 16.0;
	}
`;
{
  const s = C.shadowmap_pars_fragment, a = s.indexOf("float getShadow("), b = s.indexOf("vec2 cubeToUV(");
  if (a > 0 && b > a) C.shadowmap_pars_fragment = s.slice(0, a) + shadowBody + s.slice(b); else console.warn("optics: couldn't adjust the shadows");
}
swap("lights_fragment_begin", "directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;",
  `if ( directLight.visible && receiveShadow ) {
			float lit = getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] );
			#ifdef SKIN_SCATTER
				directLight.color *= pow( vec3( lit ), vec3( 0.78, 1.0, 1.06 ) );
			#elif defined( HAIR_SCATTER )
				directLight.color *= mix( 0.3, 1.0, lit );	// light filters through hair instead of stopping at the first strand
			#else
				directLight.color *= lit;
			#endif
		}`);
/* Work lights show you round the set; the subject keeps the light of the flashes (light number 1 is the work light) */
swap("lights_fragment_begin", "irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );",
  `#if defined( SUBJECT ) && UNROLLED_LOOP_INDEX == 1
				irradiance += 0.12 * getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
			#else
				irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
			#endif`);
/* The camera's picture style: a little contrast round middle grey, then a soft shoulder for the highlights */
swap("tonemapping_pars_fragment", "vec3 CustomToneMapping( vec3 color ) { return color; }", `vec3 CustomToneMapping( vec3 color ) {
	float e = toneMappingExposure, y = max( dot( color, vec3( 0.2126, 0.7152, 0.0722 ) ) * e, 1e-5 );
	return NeutralToneMapping( color * clamp( pow( y / 0.08, 0.12 ), 0.5, 1.3 ) );
}`);

export const markSubject = (mat, kind) => { mat.defines = { ...mat.defines, SUBJECT: "", ...(kind ? { [kind + "_SCATTER"]: "" } : {}) }; return mat; };

/* A picture that sharpens while nothing moves: every frame is averaged into the last ones, with the shadows and edges sampled a little differently */
const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quadGeo = new THREE.PlaneGeometry(2, 2);
const vs = "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }";
const mixMat = new THREE.ShaderMaterial({ vertexShader: vs, uniforms: { t: { value: null }, a: { value: 1 }, cap: { value: 1e4 } }, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
  fragmentShader: "uniform sampler2D t; uniform float a, cap; varying vec2 vUv; void main() { gl_FragColor = vec4( min( texture2D( t, vUv ).rgb, vec3( cap ) ), a ); }" });
const showMat = new THREE.ShaderMaterial({ vertexShader: vs, uniforms: { t: { value: null } }, depthTest: false, depthWrite: false,
  fragmentShader: "uniform sampler2D t; varying vec2 vUv; void main() { gl_FragColor = vec4( texture2D( t, vUv ).rgb, 1.0 );\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}" });
const mixQuad = new THREE.Mesh(quadGeo, mixMat), showQuad = new THREE.Mesh(quadGeo, showMat);
mixQuad.frustumCulled = showQuad.frustumCulled = false;
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };

export class Picture {
  constructor(frames = 20, samples = 4) {
    const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.one = new THREE.WebGLRenderTarget(4, 4, { ...o, samples });
    this.sum = new THREE.WebGLRenderTarget(4, 4, { ...o, depthBuffer: false });
    this.frames = frames; this.n = 0;
  }
  size(w, h) {
    w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h));
    if (this.one.width === w && this.one.height === h) return;
    this.one.setSize(w, h); this.sum.setSize(w, h); this.n = 0;
  }
  get done() { return this.n >= this.frames; }
  reset() { this.n = 0; }
  // draw one more frame of the scene and average it in
  add(renderer, scene, cam, lights) {
    const w = this.one.width, h = this.one.height, k = this.n;
    for (const l of lights) l.shadow.intensity = 1 + k;
    if (k) cam.setViewOffset(w, h, halton(k, 2) - .5, halton(k, 3) - .5, w, h);
    const tm = renderer.toneMapping, ac = renderer.autoClear, st = renderer.getScissorTest();
    renderer.setScissorTest(false); renderer.autoClear = true;
    renderer.setRenderTarget(this.one); renderer.render(scene, cam);
    if (k) cam.clearViewOffset();
    renderer.autoClear = false;
    mixMat.uniforms.t.value = this.one.texture; mixMat.uniforms.a.value = 1 / (k + 1); mixMat.uniforms.cap.value = Math.min(6e4, 2.5 / renderer.toneMappingExposure);   // anything brighter is white anyway: capping it keeps edges smooth
    renderer.setRenderTarget(this.sum); renderer.render(mixQuad, quadCam);
    renderer.setRenderTarget(null); renderer.autoClear = ac; renderer.toneMapping = tm; renderer.setScissorTest(st);
    this.n++;
  }
  // put it on the screen (inside the viewport set by the caller)
  show(renderer) { showMat.uniforms.t.value = this.sum.texture; renderer.render(showQuad, quadCam); }
  dispose() { this.one.dispose(); this.sum.dispose(); }
}
