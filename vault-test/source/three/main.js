// Cinematic 3D Documentary — the three.js half of the hybrid pipeline.
// Loads the GLBs Blender built (same geometry, same PBR maps), reads cameras/lens/lights from ../spec.json,
// and renders with the library's post chain (MSAA + GTAO + thin-lens DOF + bloom) plus accumulated motion blur.
// ?shot=s2|s4  &ssaa=2  &mb=6 (sub-frames over a 180° shutter)  &fast=1 (look-dev: no AO, 1 sub-frame)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { makePost } from '/core/three/post.js';
import { cameraAt, toThree, aperturePx, kelvinRGB, ease } from './paths.js';

const Q = new URLSearchParams(location.search);
const SHOT = Q.get('shot') || 's4', FAST = Q.get('fast') === '1';
const SPEC = await (await fetch('../spec.json')).json();
const W = SPEC.render.w, H = SPEC.render.h, FPS = SPEC.render.fps;
const SS = +(Q.get('ssaa') || (FAST ? 1 : 2)), MB = FAST ? 1 : +(Q.get('mb') || 6);
const S = SPEC.shots[SHOT], C = S.camera, LT = SPEC.light;
RectAreaLightUniformsLib.init();

const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(SS); renderer.setSize(W, H);
renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = 1.0;   // AgX: the same view transform Blender uses
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
const out = document.getElementById('out'); out.width = W; out.height = H; const ctx = out.getContext('2d');

const scene = new THREE.Scene(); scene.background = new THREE.Color(0x050505);
// physical camera: 36 mm sensor, focal length from spec; three's fov is vertical
const camera = new THREE.PerspectiveCamera(30, W / H, C.near || .05, C.far || 600);
camera.filmGauge = 36; camera.setFocalLength(C.lens);
const post = makePost(renderer, scene, camera, W, H, { ssaa: SS, ao: !FAST, aoRadius: .45, aoThickness: .6, aoScale: 1.6, aoAmt: .9 });
post.vig.uniforms.amt.value = 0; post.vig.uniforms.contrast.value = 0;   // the grade happens once, for every engine, in tools/grade.sh
post.bloom.strength = .12; post.bloom.threshold = 2.5;

// ── environment: the same Poly Haven HDRI the Blender shots use, for reflections and bounce ──
const pmrem = new THREE.PMREMGenerator(renderer);
const hdr = await new RGBELoader().loadAsync(`../build/env/${LT.hdri_interior}.hdr`);
scene.environment = pmrem.fromEquirectangular(hdr).texture; scene.environmentIntensity = .12;

// ── geometry from Blender ──
const loader = new GLTFLoader();
const [fac, crate] = await Promise.all([loader.loadAsync('../build/facility_interior.glb'), loader.loadAsync('../build/crate.glb')]);
scene.add(fac.scene, crate.scene);
const lum = new THREE.Vector3(.2126, .7152, .0722);
function adopt(root) {   // re-apply what the glTF format could not carry (cdoc.pbr extras), turn on shadows
  root.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = true;
    const m = o.material, x = m.userData.cdoc ? JSON.parse(m.userData.cdoc) : null;
    if (m.map) m.map.anisotropy = 8;
    if (m.name === 'canvas_hero' && !m.userData.done) {   // the exporter cannot follow the canvas node graph: give three the painting directly
      m.userData.done = true; m.metalnessMap = m.roughnessMap = null; m.metalness = 0; m.roughness = .5; m.clearcoat = 0;
      m.map = new THREE.TextureLoader().load('../assets/painting_coast_7_albedo.jpg'); m.map.colorSpace = THREE.SRGBColorSpace; m.map.flipY = false; m.color.set(1, 1, 1);
      m.needsUpdate = true; return;
    }
    if (!x || m.userData.done) return; m.userData.done = true;
    if (m.map && (x.val !== 1 || x.sat !== 1 || x.tint)) {
      const v = x.val, sat = x.sat, tint = x.tint || [1, 1, 1];
      m.onBeforeCompile = sh => {
        sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
          { float l = dot(diffuseColor.rgb, vec3(${lum.x}, ${lum.y}, ${lum.z}));
            diffuseColor.rgb = mix(vec3(l), diffuseColor.rgb, ${sat.toFixed(3)}) * ${v.toFixed(3)} * vec3(${tint.map(t => t.toFixed(3)).join(',')}); }`);
      };
    }
    if (m.name === 'pe_foam') { m.sheen = 0; m.color.multiplyScalar(.8); }
    if (m.roughnessMap) m.roughness = Math.min(1, (x.rough_mul ?? 1) + (x.rough_add || 0));
    else if (x.rough != null) m.roughness = x.rough;
  });
}
adopt(fac.scene); adopt(crate.scene);

// ── light: the visible LED fixtures become area lights (same 4000 K), nearest ones only (cost) ──
const kc = new THREE.Color(...kelvinRGB(LT.interior_kelvin));
const fixtures = []; fac.scene.traverse(o => { if (o.isMesh && /^led_.*_diff/.test(o.name)) fixtures.push(o); });
function areaFrom(mesh, nits) {
  const b = new THREE.Box3().setFromObject(mesh), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
  const l = new THREE.RectAreaLight(kc, nits, Math.max(s.x, .05), Math.max(s.z, .05));
  l.position.copy(c).y -= .01; l.lookAt(c.x, c.y - 5, c.z); scene.add(l); return l;
}
const camStart = new THREE.Vector3(...toThree(cameraAt(SPEC, SHOT, 0).p));
fixtures.map(f => [f, new THREE.Box3().setFromObject(f).getCenter(new THREE.Vector3()).distanceTo(camStart)])
  .sort((a, b) => a[1] - b[1]).slice(0, SHOT === 's2' ? 22 : 10).forEach(([f]) => areaFrom(f, 34));
// shadow-casting ceiling lights: the fixtures nearest the subject get a soft spot so objects ground on the floor
function spot(pos, tgt, intensity, kelvin, angle = .9, size = .6) {
  const l = new THREE.SpotLight(new THREE.Color(...kelvinRGB(kelvin)), intensity, 0, angle, .8, 2);
  l.position.set(...pos); l.target.position.set(...tgt); scene.add(l, l.target);
  l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.radius = 6; l.shadow.bias = -.0004; l.shadow.normalBias = .02;
  l.shadow.camera.near = .3; l.shadow.camera.far = 20; return l;
}

// ── shot set-ups ──
const parts = [];
if (SHOT === 's4') {
  // key / fill / rim, all motivated: a work light on a stand (key), the bounce off the dock wall (fill), a ceiling strip behind (rim)
  const tgt = toThree([5.0, 4.3, .8]);
  const key = new THREE.RectAreaLight(kc, 95, 1.0, .6); key.position.set(...toThree([2.6, 2.2, 2.6])); key.lookAt(...tgt); scene.add(key);
  spot(toThree([2.6, 2.2, 2.6]), tgt, 40, LT.interior_kelvin, .7);
  const fill = new THREE.RectAreaLight(kc, 10, 2.5, 2.5); fill.position.set(...toThree([7.8, 2.0, 1.6])); fill.lookAt(...tgt); scene.add(fill);
  const rim = new THREE.RectAreaLight(kc, 140, 1.6, .2); rim.position.set(...toThree([5.0, 6.6, 2.4])); rim.lookAt(...tgt); scene.add(rim);
  crate.scene.traverse(o => {
    const e = o.userData.explode; if (!e) return;
    if (o.parent && o.parent.userData.explode) return;       // children of an exploding group ride with it
    parts.push({ o, home: o.position.clone(), d: new THREE.Vector3(...toThree(e)), order: o.userData.order || 0, bolt: /^bolt_/.test(o.name), q: o.quaternion.clone() });
  });
} else if (SHOT === 's2') {
  const p0 = cameraAt(SPEC, SHOT, .5);
  spot(toThree([p0.p[0] + 3, 11.4, 4.4]), toThree([p0.p[0] + 3, 11.4, 0]), 30, LT.interior_kelvin, 1.1);
  spot(toThree([p0.p[0] + 7, 11.4, 4.4]), toThree([p0.p[0] + 7, 11.4, 0]), 30, LT.interior_kelvin, 1.1);
}

// explode choreography: each order group starts .45 s after the previous, 1.3 s eased travel; bolts back out with a spin
function explode(T) {
  for (const p of parts) {
    const t0 = .5 + p.order * .45, u = ease((T - t0) / 1.3, 'inout');
    p.o.position.copy(p.home).addScaledVector(p.d, u);
    if (p.bolt) { p.o.quaternion.copy(p.q); p.o.rotateY(u * Math.PI * 6); }
  }
}

function place(T) {
  const c = cameraAt(SPEC, SHOT, T / S.dur);
  camera.position.set(...toThree(c.p)); camera.up.set(0, 1, 0); camera.lookAt(...toThree(c.g));
  if (c.roll) camera.rotateZ(c.roll * Math.PI / 180);
  camera.updateMatrixWorld();
  post.dof.focus = c.focus; post.dof.aper = aperturePx(C.lens, C.fstop, c.focus, W); post.dof.maxCoc = 28;
  explode(T);
}

// render(t): t in seconds of the shot. Motion blur = MB sub-frames spread over the open shutter, averaged.
const shutter = SPEC.render.shutter / FPS;
async function render(t) {
  for (let i = 0; i < MB; i++) {
    const T = MB === 1 ? t : t - shutter / 2 + shutter * i / (MB - 1);
    place(T); post.composer.render();
    ctx.globalAlpha = 1 / (i + 1); ctx.drawImage(renderer.domElement, 0, 0, W, H);
  }
  ctx.globalAlpha = 1;
}
window.render = render; window.DUR = S.dur; window.EV = [];
window.DBG = { scene, camera, post, renderer, parts };
place(0); post.composer.render();   // warm-up: one sub-frame compiles every shader (a full MB×SSAA frame can exceed the loader's 180 s limit)
window.READY = true;
