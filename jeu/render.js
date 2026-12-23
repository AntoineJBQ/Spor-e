/* Sporée : affichage. La grille plate est enroulée autour d'une sphère centrée sur la caméra,
   donc la planète est toujours vue « du dessus » et les règles restent en 2D. */
(function () {
'use strict';
const T3 = THREE, { N, wrap, wd, heightAt } = Sim;
let R = 40, atmo; // rayon apparent : grand de près (sol presque plat), petit de loin (planète entière)
const COL = ['#3f7de8', '#e23b2e', '#b9a68a'];
const cam = { x: 34, z: 36, yaw: 0, dist: 30, h: 2, tx: null };
let renderer, scene, camera, sun, tex, data, g, terrain, water, uni, inst = {}, ghosts = {}, parts = [], partMesh, bolts = [], time = 0, shake = 0, flash;

/* ---------- Projection carte vers sphère ---------- */
const m4 = new T3.Matrix4(), qa = new T3.Quaternion(), qb = new T3.Quaternion(), v = new T3.Vector3(), sv = new T3.Vector3(), ax = new T3.Vector3(), UP = new T3.Vector3(0, 1, 0);
function project(x, z, h, out) {
  const dx = wd(cam.x, x), dz = wd(cam.z, z), d = Math.hypot(dx, dz), t = d / R, r = R + h, k = d > 1e-4 ? Math.sin(t) * r / d : r / R;
  return out.set(dx * k, r * Math.cos(t) - R, dz * k);
}
function matrix(x, z, h, yaw, sx, sy, sz, lean) {
  const dx = wd(cam.x, x), dz = wd(cam.z, z), d = Math.hypot(dx, dz);
  project(x, z, h, v); if (d > 1e-4) ax.set(dz / d, 0, -dx / d); else ax.set(1, 0, 0);
  qa.setFromAxisAngle(ax, d / R); qb.setFromAxisAngle(UP, yaw); qa.multiply(qb);
  if (lean) { qb.setFromAxisAngle(ax.set(1, 0, 0), lean); qa.multiply(qb); }
  return m4.compose(v, qa, sv.set(sx, sy, sz));
}

/* ---------- Petites formes low-poly fusionnées ---------- */
const cyl = (a, b, h, n = 7) => new T3.CylinderGeometry(a, b, h, n), dome = (r, n = 8) => new T3.SphereGeometry(r, n, 4, 0, Math.PI * 2, 0, Math.PI / 2), box = (a, b, c) => new T3.BoxGeometry(a, b, c), ball = r => new T3.IcosahedronGeometry(r, 0), cone = (r, h, n = 7) => new T3.ConeGeometry(r, h, n);
function merge(list) { // [forme, couleur, teinte de tribu 0/1, x, y, z, échelle, rx, rz]
  const P = [], C = [], T = [], c = new T3.Color(), nrm = [];
  for (const [geo, col, tint, x = 0, y = 0, z = 0, s = [1, 1, 1], rx = 0, rz = 0] of list) {
    const q = geo.index ? geo.toNonIndexed() : geo; q.applyMatrix4(new T3.Matrix4().compose(new T3.Vector3(x, y, z), new T3.Quaternion().setFromEuler(new T3.Euler(rx, 0, rz)), new T3.Vector3(...s)));
    q.computeVertexNormals(); const p = q.attributes.position; c.set(col);
    for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); C.push(c.r, c.g, c.b); T.push(tint); nrm.push(q.attributes.normal.getX(i), q.attributes.normal.getY(i), q.attributes.normal.getZ(i)); }
  }
  const o = new T3.BufferGeometry(); o.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new T3.Float32BufferAttribute(nrm, 3)); o.setAttribute('color', new T3.Float32BufferAttribute(C, 3)); o.setAttribute('tint', new T3.Float32BufferAttribute(T, 1)); return o;
}
const CREAM = '#f3e3c3', DARK = '#3b2620', WOOD = '#8a5a35', WHITE = '#fff8e8', STONE = '#a59b93';
const eyes = (y, z, s = 0.045) => [[ball(s), '#1c1210', 0, -0.09, y, z], [ball(s), '#1c1210', 0, 0.09, y, z]];
const spots = (r, y, l) => l.map(([a, e, s]) => [ball(s), WHITE, 0, Math.cos(a) * Math.cos(e) * r, y + Math.sin(e) * r * 0.8, Math.sin(a) * Math.cos(e) * r]);
const SHAPES = {
  brave: () => [[cyl(0.16, 0.22, 0.5), CREAM, 0, 0, 0.25], [dome(0.38), '#fff', 1, 0, 0.45, 0, [1, 0.85, 1]], ...spots(0.36, 0.45, [[0.5, 0.7, 0.07], [2.4, 0.5, 0.08], [4.4, 0.8, 0.07]]), ...eyes(0.33, 0.18)],
  wild: () => [[cyl(0.15, 0.2, 0.45), '#d9c7a6', 0, 0, 0.22], [cone(0.32, 0.4), '#8d7657', 0, 0, 0.6], ...eyes(0.3, 0.17)],
  warrior: () => [[cyl(0.2, 0.27, 0.6), CREAM, 0, 0, 0.3], [cyl(0.2, 0.52, 0.26, 8), '#fff', 1, 0, 0.7], [cyl(0.03, 0.03, 1.2, 5), WOOD, 0, 0.36, 0.6, 0.1], [cone(0.09, 0.28, 4), '#dfe3e6', 0, 0.36, 1.3, 0.1], [cyl(0.2, 0.2, 0.06, 8), WOOD, 0, -0.32, 0.4, 0.14, [1, 1, 1], 1.57], ...eyes(0.42, 0.2)],
  fire: () => [[cyl(0.16, 0.24, 0.6), CREAM, 0, 0, 0.3], [cone(0.4, 0.62, 8), '#fff', 1, 0, 0.86], [ball(0.13), '#ffb52e', 0, 0, 1.22], [ball(0.1), '#ff7a1a', 0, 0.3, 0.42, 0.16], ...eyes(0.42, 0.18)],
  preacher: () => [[cone(0.34, 0.95, 8), WHITE, 0, 0, 0.47], [dome(0.3), '#fff', 1, 0, 0.8], [cyl(0.42, 0.42, 0.05, 10), '#f2c84b', 0, 0, 1.2], ...eyes(0.68, 0.17)],
  shaman: () => [[cyl(0.17, 0.36, 0.9, 8), '#fff', 1, 0, 0.45], [cyl(0.15, 0.17, 0.26), CREAM, 0, 0, 0.98], [dome(0.52, 10), '#fff', 1, 0, 1.08, 0, [1, 0.75, 1]], [cyl(0.53, 0.5, 0.06, 10), '#f2c84b', 0, 0, 1.08], ...spots(0.5, 1.08, [[0.5, 0.6, 0.1], [2, 0.5, 0.09], [3.6, 0.6, 0.1], [5.1, 0.5, 0.09], [1, 1.4, 0.1]]), [cyl(0.035, 0.035, 1.6, 5), WOOD, 0, 0.46, 0.8, 0.1], [ball(0.15), '#8ff0dc', 0, 0.46, 1.68, 0.1], ...eyes(0.98, 0.14)],
  hut: () => [[cyl(0.95, 1.2, 1.3, 9), CREAM, 0, 0, 0.65], [dome(1.75, 10), '#fff', 1, 0, 1.15, 0, [1, 0.8, 1]], [cyl(1.72, 1.3, 0.16, 10), '#e6cfa6', 0, 0, 1.12], ...spots(1.7, 1.15, [[0.3, 0.5, 0.24], [1.7, 0.75, 0.2], [2.9, 0.4, 0.26], [4.3, 0.7, 0.22], [5.4, 0.35, 0.2]]), [box(0.5, 0.8, 0.12), DARK, 0, 0, 0.4, 1.14], [box(0.24, 0.24, 0.1), '#ffd36b', 0, 0.62, 0.72, 0.95]],
  war: () => [[cyl(1.5, 1.7, 0.95, 8), WOOD, 0, 0, 0.48], [cyl(0.7, 2.1, 0.8, 8), '#fff', 1, 0, 1.3], [box(0.8, 0.8, 0.2), DARK, 0, 0, 0.4, 1.6], ...[0, 1, 2, 3, 4, 5].map(i => [cone(0.13, 1.1, 5), '#5d3b24', 0, Math.cos(i * 1.05 + 0.5) * 2, 0.5, Math.sin(i * 1.05 + 0.5) * 2]), [cyl(0.05, 0.05, 1.6, 5), WOOD, 0, 0, 2.3], [box(0.7, 0.42, 0.05), '#fff', 1, 0.36, 2.85]],
  pit: () => [[cyl(1.6, 1.9, 0.7, 9), STONE, 0, 0, 0.35], [cyl(1.25, 1.25, 0.1, 9), '#ff6a1a', 0, 0, 0.72], [cone(0.6, 1.5, 6), '#ffb52e', 0, 0, 1.4], [cone(0.36, 1, 5), '#ff7a1a', 0, 0.5, 1.1, 0.2], ...[0, 1, 2, 3].map(i => [cyl(0.16, 0.2, 1.7, 6), CREAM, 0, Math.cos(i * 1.57 + 0.78) * 1.7, 0.85, Math.sin(i * 1.57 + 0.78) * 1.7]), ...[0, 1, 2, 3].map(i => [dome(0.44), '#fff', 1, Math.cos(i * 1.57 + 0.78) * 1.7, 1.62, Math.sin(i * 1.57 + 0.78) * 1.7])],
  temple: () => [[cyl(1.5, 1.8, 0.4, 8), STONE, 0, 0, 0.2], [cyl(0.8, 1.05, 1.7, 8), WHITE, 0, 0, 1.2], [dome(1.6, 9), '#fff', 1, 0, 1.7, 0, [1, 0.45, 1]], [cyl(0.4, 0.55, 0.9, 8), WHITE, 0, 0, 2.6], [dome(0.95, 9), '#fff', 1, 0, 2.9, 0, [1, 0.6, 1]], [cyl(0.5, 0.5, 0.08, 10), '#f2c84b', 0, 0, 3.75], [box(0.55, 0.95, 0.14), DARK, 0, 0, 0.8, 1]],
  tower: () => [[cyl(0.42, 0.75, 3, 7), CREAM, 0, 0, 1.5], [cyl(1.1, 0.6, 0.35, 8), WOOD, 0, 0, 3], [cyl(1.15, 1.15, 0.14, 8), '#fff', 1, 0, 3.22], [box(0.35, 0.6, 0.12), DARK, 0, 0, 0.35, 0.68]],
  circle: () => [...Array(10)].flatMap((_, i) => { const a = i * 0.628, c = Math.cos(a) * 2.1, s = Math.sin(a) * 2.1; return [[cyl(0.12, 0.17, 0.5, 6), CREAM, 0, c, 0.25, s], [dome(0.34 + (i % 3) * 0.06, 7), '#fff', 1, c, 0.45, s]]; }).concat([[cyl(1.5, 1.6, 0.1, 12), '#8ff0dc', 0, 0, 0.05]]),
  totem: () => [[cyl(1.3, 1.6, 0.4, 7), STONE, 0, 0, 0.2], [box(1.3, 3, 1.1), '#8f857e', 0, 0, 1.8], [dome(1.35, 8), '#c9743a', 0, 0, 3.2, 0, [1, 0.7, 1]], [box(0.26, 0.3, 0.1), '#ffb52e', 0, -0.32, 2.5, 0.56], [box(0.26, 0.3, 0.1), '#ffb52e', 0, 0.32, 2.5, 0.56], [box(0.7, 0.18, 0.1), DARK, 0, 0, 1.7, 0.56]],
  tree: () => [[cyl(0.1, 0.16, 0.6, 5), '#6b4429', 0, 0, 0.3], [cone(0.72, 1.1, 6), '#2f7a4c', 0, 0, 0.95], [cone(0.54, 0.95, 6), '#3a8f57', 0, 0, 1.5], [cone(0.34, 0.75, 6), '#4ba566', 0, 0, 2]],
  log: () => [[cyl(0.09, 0.09, 0.7, 5), WOOD, 0, 0, 0, 0, [1, 1, 1], 0, 1.57]]
};
const BSHAPE = { hut: 'hut', war: 'war', fire: 'pit', temple: 'temple', tower: 'tower', circle: 'circle' };

const SPH = `uniform sampler2D uMap; uniform ivec2 uBase; uniform vec2 uFrac; uniform float uTime; uniform float uR; varying vec4 vD; varying vec2 vLoc; varying vec2 vMap; varying vec3 vW;
vec3 sph(vec2 l, float h){ float d=length(l), t=d/uR, r=uR+h; float k=d>1e-4?sin(t)*r/d:r/uR; return vec3(l.x*k, r*cos(t)-uR, l.y*k); }
`;
function patch(mat, vert, frag, extra) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, uni); s.vertexShader = SPH + s.vertexShader.replace('#include <begin_vertex>', `vLoc=position.xz-uFrac; ivec2 ic=(ivec2(position.xz)+uBase)&127; vMap=vec2(ivec2(position.xz)+uBase); vD=texelFetch(uMap,ic,0); ${vert} vW=transformed;`);
    s.fragmentShader = `uniform float uTime; uniform float uR; uniform vec4 uCur; uniform vec3 uCurCol; uniform vec4 uRange; varying vec4 vD; varying vec2 vLoc; varying vec2 vMap; varying vec3 vW;
    float hs(vec2 p){ p=mod(p,128.); return fract(sin(dot(p,vec2(12.98,78.23)))*43758.54); }
    ` + s.fragmentShader.replace('#include <color_fragment>', frag).replace('#include <emissivemap_fragment>', extra || '');
  };
}
function init(canvas) {
  renderer = new T3.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T3.PCFSoftShadowMap;
  scene = new T3.Scene(); scene.background = new T3.Color('#231226'); camera = new T3.PerspectiveCamera(46, 1, 0.5, 400);
  scene.add(new T3.HemisphereLight('#ffeedd', '#6a4a6e', 1.5));
  sun = new T3.DirectionalLight('#fff0cf', 2.6); sun.position.set(-38, 52, 26); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.far = 140; sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.12; scene.add(sun);
  flash = new T3.PointLight('#cfe6ff', 0, 40, 1.2); scene.add(flash);

  data = new Float32Array(N * N * 4); tex = new T3.DataTexture(data, N, N, T3.RGBAFormat, T3.FloatType);
  uni = { uMap: { value: tex }, uBase: { value: new Int32Array([0, 0]) }, uFrac: { value: new T3.Vector2() }, uTime: { value: 0 }, uR: { value: 40 }, uCur: { value: new T3.Vector4(0, 0, 0, 0) }, uCurCol: { value: new T3.Color('#fff') }, uRange: { value: new T3.Vector4(0, 0, 0, 0) } };
  const M = 129, P = new Float32Array(M * M * 3), Nn = new Float32Array(M * M * 3), ix = [];
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const k = (j * M + i) * 3; P[k] = i - 64; P[k + 2] = j - 64; Nn[k + 1] = 1; if (i < 128 && j < 128) { const a = j * M + i; ix.push(a, a + M, a + 1, a + 1, a + M, a + M + 1); } }
  const geo = new T3.BufferGeometry(); geo.setAttribute('position', new T3.BufferAttribute(P, 3)); geo.setAttribute('normal', new T3.BufferAttribute(Nn, 3)); geo.setIndex(ix);
  const mt = new T3.MeshLambertMaterial({ flatShading: true });
  patch(mt, 'vec3 transformed=sph(vLoc, vD.r+vD.g*.4);', `
    vec3 fn=normalize(cross(dFdx(vW),dFdy(vW))); float sl=abs(dot(fn,normalize(vW+vec3(0.,uR,0.)))); float h=vD.r; float r=hs(floor(vMap))*.5+hs(floor(vMap/3.)+7.)*.5;
    vec3 col=mix(vec3(.93,.77,.48),vec3(.98,.86,.6),r);
    vec3 grass=mix(vec3(.36,.62,.27),vec3(.52,.74,.32),r); grass=mix(grass,vec3(.66,.7,.36),smoothstep(3.,4.6,h));
    col=mix(col,grass,smoothstep(.28,.6,h+r*.15)); vec3 rock=mix(vec3(.5,.42,.4),vec3(.62,.53,.48),r);
    col=mix(col,rock,smoothstep(.86,.74,sl)*step(.1,h)); col=mix(col,rock*1.12,smoothstep(4.8,6.2,h)); col=mix(col,vec3(.2,.42,.45),smoothstep(0.,-1.8,h));
    col=mix(col,vec3(.17,.12,.13),vD.b*.85*(1.-.3*r)); float sw=smoothstep(0.,.3,vD.a); col=mix(col,mix(vec3(.3,.36,.12),vec3(.45,.26,.5),step(.6,r)),sw);
    diffuseColor.rgb=pow(col,vec3(2.2));`, `
    float lv=smoothstep(.05,.45,vD.g); totalEmissiveRadiance+=lv*mix(vec3(1.4,.22,.02),vec3(2.2,1.1,.15),smoothstep(.3,1.4,vD.g)+.25*sin(uTime*3.+vMap.x*2.+vMap.y));
    if(uCur.w>0.){ float d=length(vLoc-uCur.xy); float a=smoothstep(.16,.04,abs(d-uCur.z))+.13*step(d,uCur.z); diffuseColor.rgb=mix(diffuseColor.rgb,uCurCol,min(1.,a)); totalEmissiveRadiance+=uCurCol*a*.45; }
    if(uRange.w>0.){ float d=length(vLoc-uRange.xy); float a=smoothstep(.14,.03,abs(d-uRange.z)); totalEmissiveRadiance+=vec3(.55,.9,.8)*a*.8; }`);
  terrain = new T3.Mesh(geo, mt); terrain.frustumCulled = false; terrain.receiveShadow = true; scene.add(terrain);
  const mw = new T3.MeshPhongMaterial({ flatShading: true, transparent: true, shininess: 60, specular: '#8fd8d0', depthWrite: false });
  patch(mw, 'float ww=.05*sin(vMap.x*.785+uTime*1.3)+.05*sin(vMap.y*.982-uTime)+.03*sin((vMap.x+vMap.y)*1.571+uTime*1.9); vec3 transformed=sph(vLoc, ww-.02);', `
    float dp=clamp(-vD.r/2.2,0.,1.); vec3 col=mix(vec3(.3,.78,.74),vec3(.06,.36,.5),dp); float foam=smoothstep(-.42,-.08,vD.r+.07*sin(uTime*1.6+vMap.x)); col=mix(col,vec3(.93,.98,.95),foam*.8); diffuseColor=vec4(pow(col,vec3(2.2)), mix(.62,.93,dp)+foam*.2);`);
  water = new T3.Mesh(geo, mw); water.frustumCulled = false; water.receiveShadow = true; scene.add(water);
  // Atmosphère et étoiles
  const at = new T3.Mesh(new T3.SphereGeometry(R + 4.5, 48, 32), new T3.ShaderMaterial({ side: T3.BackSide, transparent: true, depthWrite: false, blending: T3.AdditiveBlending, vertexShader: 'varying vec3 n; varying vec3 e; void main(){ n=normalize(normalMatrix*normal); vec4 p=modelViewMatrix*vec4(position,1.); e=normalize(-p.xyz); gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec3 n; varying vec3 e; void main(){ float f=pow(clamp(-dot(n,e),0.,1.)*2.1,2.2); gl_FragColor=vec4(vec3(1.,.62,.5)*f*.55,1.); }' })); atmo = at; scene.add(at);
  const st = new Float32Array(900 * 3); for (let i = 0; i < 900; i++) { v.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(260); st.set([v.x, v.y, v.z], i * 3); }
  const sg = new T3.BufferGeometry(); sg.setAttribute('position', new T3.BufferAttribute(st, 3)); scene.add(new T3.Points(sg, new T3.PointsMaterial({ color: '#ffd9c2', size: 1.7, sizeAttenuation: false, transparent: true, opacity: 0.75 })));

  const im = new T3.MeshLambertMaterial({ vertexColors: true });
  im.onBeforeCompile = s => { s.vertexShader = 'attribute float tint;\n' + s.vertexShader.replace('#include <color_vertex>', 'vColor=color;\n#ifdef USE_INSTANCING_COLOR\nvColor*=mix(vec3(1.),instanceColor,tint);\n#endif'); };
  const mk = (name, max) => { const m = new T3.InstancedMesh(merge(SHAPES[name]()), im, max); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.setColorAt(0, new T3.Color('#fff')); m.count = 0; scene.add(m); inst[name] = m; };
  for (const k of ['brave', 'warrior', 'fire', 'preacher', 'wild']) mk(k, 260);
  mk('shaman', 4); for (const k of ['hut', 'war', 'pit', 'temple', 'tower', 'circle']) mk(k, 60); mk('totem', 1); mk('tree', 300); mk('log', 120);
  for (const k in BSHAPE) { const m = new T3.Mesh(inst[BSHAPE[k]].geometry, new T3.MeshBasicMaterial({ transparent: true, opacity: 0.55, depthWrite: false })); m.visible = false; m.matrixAutoUpdate = false; m.frustumCulled = false; scene.add(m); ghosts[k] = m; }
  const rg = new T3.RingGeometry(0.5, 0.64, 18).rotateX(-Math.PI / 2).translate(0, 0.12, 0); inst.ring = new T3.InstancedMesh(rg, new T3.MeshBasicMaterial({ depthWrite: false, transparent: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), 260); inst.ring.frustumCulled = false; inst.ring.setColorAt(0, new T3.Color('#fff')); scene.add(inst.ring);
  partMesh = new T3.InstancedMesh(new T3.OctahedronGeometry(0.16, 0), new T3.MeshBasicMaterial(), 900); partMesh.frustumCulled = false; partMesh.setColorAt(0, new T3.Color('#fff')); scene.add(partMesh);
  const tm = new T3.InstancedMesh(new T3.TorusGeometry(1, 0.32, 5, 9).rotateX(Math.PI / 2), new T3.MeshLambertMaterial({ color: '#d9cdd8', transparent: true, opacity: 0.5, flatShading: true }), 80); tm.frustumCulled = false; scene.add(tm); inst.wind = tm;
  resize();
}
function resize() { const c = renderer.domElement, w = c.clientWidth, h = c.clientHeight; if (!w || !h) return; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, quality ? 2 : 1)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 62 : 46; camera.updateProjectionMatrix(); }
let quality = 1, slow = 0;

/* ---------- Particules ---------- */
function puff(n, x, z, y, col, o = {}) { for (let i = 0; i < n && parts.length < 890; i++) { const a = Math.random() * 6.3, s = (o.s || 2) * (0.4 + Math.random()); parts.push({ x, z, y: y + Math.random() * 0.4, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: (o.up || 2) * (0.5 + Math.random()), g: o.g == null ? 7 : o.g, life: (o.life || 0.8) * (0.6 + Math.random() * 0.6), t: 0, sz: (o.sz || 1) * (0.6 + Math.random() * 0.8), c: Array.isArray(col) ? col[i % col.length] : col }); } }
function fx(e) {
  const h = e.x == null ? 0 : Math.max(0, heightAt(g, e.x, e.z));
  switch (e.t) {
    case 'blast': puff(40, e.x, e.z, h + 0.3, ['#bff7ff', '#fff', '#7fe0f0'], { s: 8, up: 2, life: 0.5, sz: 1.3 }); shake = Math.max(shake, 0.25); break;
    case 'convert': puff(e.small ? 14 : 60, e.x, e.z, h, ['#ffe27a', '#fff', '#ffb8d8'], { s: e.small ? 1 : 3, up: 5, g: 1, life: 1.2 }); break;
    case 'bolt': { bolts.push({ x: e.x, z: e.z, life: 0.35, mesh: null }); puff(30, e.x, e.z, h, ['#fff', '#bcd8ff', '#ffd27a'], { s: 6, up: 6, life: 0.6 }); shake = Math.max(shake, 0.5); break; }
    case 'dust': puff(6, e.x, e.z, h, ['#c9ab84', '#a98a6b'], { s: 2, up: 3, life: 0.7, sz: 1.4 }); break;
    case 'quake': shake = Math.max(shake, e.big ? 1 : 0.4); puff(26, e.x, e.z, h, ['#c9ab84', '#8c725c'], { s: 5, up: 5, sz: 1.6 }); break;
    case 'lava': puff(9, e.x, e.z, h + 0.5, ['#ffd23c', '#ff7a1a', '#e23b12'], { s: 3.4, up: 11, g: 12, life: 1.5, sz: 1.8 }); break;
    case 'boom': puff(24, e.x, e.z, h, ['#ffd23c', '#ff7a1a', '#5b4540'], { s: 5, up: 6, sz: 1.7 }); shake = Math.max(shake, 0.3); break;
    case 'burn': puff(4, e.x, e.z, h + 0.5, ['#ffb52e', '#ff6a1a', '#4a3a38'], { s: 0.8, up: 3, g: -1, life: 0.6 }); break;
    case 'swamp': puff(30, e.x, e.z, h, ['#8a9a3a', '#7b4a86'], { s: 4, up: 3 }); break;
    case 'bubble': puff(3, e.x, e.z, h, ['#9db04a', '#7b4a86'], { s: 0.6, up: 2, g: 1 }); break;
    case 'hit': puff(3, e.x, e.z, h + 0.6, '#fff3d0', { s: 2, up: 2, life: 0.3, sz: 0.7 }); break;
    case 'wood': puff(5, e.x, e.z, h + 0.5, ['#8a5a35', '#c89a63'], { s: 2.5, up: 4 }); break;
    case 'die': puff(12, e.x, e.z, h + 0.4, [COL[e.tribe], '#f3e3c3'], { s: 1.4, up: 3, g: 2, life: 1 }); break;
    case 'splash': puff(12, e.x, e.z, 0.1, ['#dff7f2', '#7fd0cc'], { s: 1.6, up: 4 }); break;
    case 'fall': puff(50, e.x, e.z, h + 0.6, ['#8a5a35', COL[e.tribe], '#f3e3c3', '#b9a08a'], { s: 4, up: 6, sz: 2 }); shake = Math.max(shake, 0.35); break;
    case 'built': puff(24, e.x, e.z, h + 1.5, ['#ffe27a', '#fff'], { s: 3, up: 4, g: 3 }); break;
    case 'born': case 'trained': puff(8, e.x, e.z, h + 1, ['#fff', '#ffe27a'], { s: 1, up: 3, g: 2 }); break;
    case 'preach': puff(4, e.x, e.z, h + 1, '#ffe27a', { s: 0.5, up: 2, g: 0 }); break;
    case 'totem': puff(80, e.x, e.z, h + 3, ['#ffb52e', '#ff7a1a', '#fff'], { s: 5, up: 8, sz: 1.6, life: 1.4 }); break;
  }
}

/* ---------- Rendu d'une image ---------- */
const colT = COL.map(c => new T3.Color(c)), hot = new T3.Color('#ffffff'), tmpC = new T3.Color(), v2 = new T3.Vector3();
function put(name, x, z, h, yaw, sx, sy, sz, col, lean) { const m = inst[name]; if (m.count >= m.instanceMatrix.count) return; m.setMatrixAt(m.count, matrix(x, z, h, yaw, sx, sy, sz, lean)); if (col) m.setColorAt(m.count, col); m.count++; }
function draw(game, dt, view) {
  g = game; time += dt; uni.uTime.value = time; if (dt > 0.034) { if (++slow > 90 && quality) { quality = 0; sun.shadow.mapSize.set(1024, 1024); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } resize(); } } else slow = Math.max(0, slow - 1);
  if (cam.tx != null) { const k = 1 - Math.exp(-dt * 7), dx = wd(cam.x, cam.tx), dz = wd(cam.z, cam.tz); cam.x = wrap(cam.x + dx * k); cam.z = wrap(cam.z + dz * k); if (Math.hypot(dx, dz) < 0.1) cam.tx = null; }
  if (g.texDirty) { g.texDirty = false; for (let i = 0; i < N * N; i++) { const k = i * 4; data[k] = g.H[i]; data[k + 1] = g.L[i]; data[k + 2] = g.S[i]; data[k + 3] = g.W[i]; } tex.needsUpdate = true; }
  const bx = Math.floor(cam.x), bz = Math.floor(cam.z); uni.uBase.value[0] = bx; uni.uBase.value[1] = bz; uni.uFrac.value.set(cam.x - bx, cam.z - bz);
  const zr = Sim.clamp((cam.dist - 22) / 55, 0, 1); R = 74 - 34 * zr * zr * (3 - 2 * zr); uni.uR.value = R; atmo.position.y = -R; atmo.scale.setScalar(R / 40);
  const c = view.cursor; uni.uCur.value.set(c ? wd(cam.x, c.x) : 0, c ? wd(cam.z, c.z) : 0, c ? c.r : 0, c ? 1 : 0); if (c) uni.uCurCol.value.set(c.col);
  const r = view.range; uni.uRange.value.set(r ? wd(cam.x, r.x) : 0, r ? wd(cam.z, r.z) : 0, r ? r.r : 0, r ? 1 : 0);

  for (const k in inst) inst[k].count = 0;
  for (const u of g.units) {
    if (u.inB && u.st !== 'man') continue;
    const h = heightAt(g, u.x, u.z) + (u.st === 'drown' ? u.y : Math.max(0, u.y)) + (u.inB ? 3.25 : 0), hop = u.moving ? Math.abs(Math.sin(u.walkT * 11)) * 0.16 : u.act ? Math.abs(Math.sin(time * 9 + u.id)) * 0.1 : u.st === 'listen' ? 0 : Math.sin(time * 2 + u.id) * 0.02;
    const s = u.st === 'listen' ? 0.75 : 1, lean = u.air ? time * 9 : u.moving ? 0.12 : u.act ? Math.sin(time * 9 + u.id) * 0.22 : 0;
    put(u.k, u.x, u.z, h + hop, u.yaw, 1.25, 1.25 * s * (1 + hop * 0.5), 1.25, u.hitT > 0 ? hot : colT[u.t], lean);
    if (u.carry) put('log', u.x, u.z, h + 1.4, u.yaw, 1, 1, 1);
    if (view.sel.has(u)) { const f = u.hp / Sim.KIND[u.k].hp; put('ring', u.x, u.z, heightAt(g, u.x, u.z), 0, u.k === 'shaman' ? 1.6 : 1.15, 1, u.k === 'shaman' ? 1.6 : 1.15, tmpC.setHSL(f * 0.33, 0.9, 0.6)); }
  }
  for (const b of g.buildings) { const s = b.type === 'hut' ? 0.8 + b.lvl * 0.12 : 1, k = b.done >= 1 ? 1 : 0.12 + b.done * 0.88, sh = b.hitT > 0 ? Math.sin(time * 60) * 0.03 : 0; put(BSHAPE[b.type], b.x, b.z, heightAt(g, b.x, b.z) - 0.08, b.rot, s, s * k, s, colT[b.t], sh + (1 - Math.min(1, b.hp / b.max)) * 0.14); if (view.selB === b) put('ring', b.x, b.z, heightAt(g, b.x, b.z), 0, b.r * 2, 1, b.r * 2, tmpC.set('#fff')); }
  if (g.totem) put('totem', g.totem.x, g.totem.z, heightAt(g, g.totem.x, g.totem.z), 0.4, 1, g.totem.left ? 1 : 0.6, 1);
  for (const t of g.trees) if (Math.hypot(wd(cam.x, t.x), wd(cam.z, t.z)) < 66) { const s = 0.45 + Math.min(4, t.size) * 0.17; put('tree', t.x, t.z, heightAt(g, t.x, t.z) - 0.05, t.rot, s, s * (1 + Math.sin(time + t.id) * 0.015), s); }
  for (const t of g.tornados) for (let i = 0; i < 11; i++) { const k = i / 10, w = Math.min(1, t.life) * Math.min(1, (9 - t.life) * 2 + 0.1), rad = (0.3 + k * k * 1.5) * w; put('wind', t.x + Math.sin(time * 5 + i * 0.7) * 0.35 * k, t.z + Math.cos(time * 5 + i * 0.7) * 0.35 * k, heightAt(g, t.x, t.z) + 0.3 + i * 0.62, time * 12 + i, rad, 0.7, rad); }
  for (const s of g.shots) { const m = s.kind === 'meteor'; if (Math.random() < (m ? 0.9 : 0.5)) puff(1, s.x, s.z, s.y, ['#ff7a1a'], { s: 0.5, up: 1, life: 0.35, sz: m ? 2 : 1, g: 0 }); }
  let n = 0;
  const pp = (x, z, y, s, col) => { if (n >= 900) return; partMesh.setMatrixAt(n, matrix(x, z, y, time * 5 + n, s, s, s)); partMesh.setColorAt(n++, tmpC.set(col)); };
  for (const s of g.shots) pp(s.x, s.z, s.y, s.kind === 'meteor' ? 4 : 1.8, '#ffd23c');
  for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.t += dt; if (p.t > p.life) { parts[i] = parts[parts.length - 1]; parts.pop(); continue; } p.vy -= p.g * dt; p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt; pp(p.x, p.z, p.y, p.sz * (1 - p.t / p.life), p.c); }
  partMesh.count = n; partMesh.instanceMatrix.needsUpdate = true; partMesh.instanceColor.needsUpdate = true;
  for (const k in inst) { inst[k].instanceMatrix.needsUpdate = true; if (inst[k].instanceColor) inst[k].instanceColor.needsUpdate = true; }
  for (const k in ghosts) ghosts[k].visible = false;
  if (view.ghost) { const q = ghosts[view.ghost.type]; q.visible = true; q.matrix.copy(matrix(view.ghost.x, view.ghost.z, Math.max(0, heightAt(g, view.ghost.x, view.ghost.z)), 0, 1, 1, 1)); q.material.color.set(view.ghost.ok ? '#8dffb0' : '#ff6a5e'); }
  // Éclairs
  flash.intensity = 0;
  for (let i = bolts.length - 1; i >= 0; i--) { const b = bolts[i]; b.life -= dt; if (b.mesh) { scene.remove(b.mesh); b.mesh.geometry.dispose(); } if (b.life <= 0) { bolts.splice(i, 1); continue; }
    const p = [], h0 = heightAt(g, b.x, b.z); let X = 0, Z = 0; for (let k = 0; k <= 12; k++) { p.push(project(b.x + X, b.z + Z, h0 + k * 2, new T3.Vector3())); X += (Math.random() - 0.5) * 1.6; Z += (Math.random() - 0.5) * 1.6; }
    b.mesh = new T3.Mesh(new T3.TubeGeometry(new T3.CatmullRomCurve3(p, false, 'catmullrom', 0), 24, 0.13, 4), boltMat); scene.add(b.mesh); project(b.x, b.z, h0 + 6, flash.position); flash.intensity = 90 * b.life; }
  // Caméra
  let gh = 0; for (const [i, j] of [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]]) gh += Math.max(0, heightAt(g, cam.x + i, cam.z + j)) / 5; cam.h += (gh - cam.h) * (1 - Math.exp(-dt * 4));
  const t = Sim.clamp((cam.dist - 12) / 80, 0, 1), pitch = 0.72 + t * 0.62; shake = Math.max(0, shake - dt * 1.4); const k = matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : shake * shake * 0.5;
  camera.position.set(Math.sin(cam.yaw) * Math.cos(pitch) * cam.dist + (Math.random() - 0.5) * k, cam.h + Math.sin(pitch) * cam.dist + (Math.random() - 0.5) * k, Math.cos(cam.yaw) * Math.cos(pitch) * cam.dist); camera.lookAt(0, cam.h, 0);
  const S = Math.min(46, 14 + cam.dist * 0.8), sc = sun.shadow.camera; if (Math.abs(sc.right - S) > 1) { sc.left = sc.bottom = -S; sc.right = sc.top = S; sc.updateProjectionMatrix(); }
  renderer.render(scene, camera);
}
const boltMat = new T3.MeshBasicMaterial({ color: '#eaf4ff' });

/* ---------- Souris vers carte, carte vers écran ---------- */
const ray = new T3.Raycaster(), nd = new T3.Vector2();
function pick(px, py) {
  const c = renderer.domElement; nd.set(px / c.clientWidth * 2 - 1, 1 - py / c.clientHeight * 2); ray.setFromCamera(nd, camera);
  const o = ray.ray.origin, d = ray.ray.direction, at = s => { const x = o.x + d.x * s, y = o.y + d.y * s + R, z = o.z + d.z * s, r = Math.hypot(x, y, z), th = Math.acos(y / r), l = Math.hypot(x, z) || 1; return { x: wrap(cam.x + x / l * th * R), z: wrap(cam.z + z / l * th * R), a: r - R }; };
  let prev = 0; for (let s = 1; s < 220; s += 0.5) { const p = at(s); if (p.a < 14 && p.a <= Math.max(0, heightAt(g, p.x, p.z))) { let a = prev, b = s; for (let i = 0; i < 8; i++) { const m = (a + b) / 2, q = at(m); q.a <= Math.max(0, heightAt(g, q.x, q.z)) ? b = m : a = m; } return at(b); } prev = s; }
  return null;
}
function toScreen(x, z, h) { // null si derrière l'horizon
  project(x, z, h, v2); const nx = v2.x, ny = v2.y + R, nz = v2.z, l = Math.hypot(nx, ny, nz); const p = camera.position; if ((p.x - v2.x) * nx / l + (p.y - v2.y) * ny / l + (p.z - v2.z) * nz / l < 0) return null;
  v2.project(camera); const c = renderer.domElement; return { x: (v2.x + 1) / 2 * c.clientWidth, y: (1 - v2.y) / 2 * c.clientHeight };
}
window.View = { init, resize, draw, fx, pick, toScreen, cam, COL, focus(x, z) { cam.tx = x; cam.tz = z; }, clear() { parts = []; for (const b of bolts) if (b.mesh) scene.remove(b.mesh); bolts = []; } };
})();
