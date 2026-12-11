// Mirror of blender/cdoc.py camera_at(): the same spec.json camera evaluates to the same frame in both engines.
// Blender world is Z up; three is Y up: (x, y, z)_blender -> (x, z, -y)_three.
export const toThree = p => [p[0], p[2], -p[1]];

export function catmull(pts, t) {
  const n = pts.length - 1;
  if (n === 0) return pts[0].slice();
  const x = Math.min(Math.max(t, 0), 1) * n, i = Math.min(Math.floor(x), n - 1), u = x - i;
  const P = k => pts[Math.min(Math.max(k, 0), n)];
  const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
  return [0, 1, 2].map(a => .5 * ((2 * p1[a]) + (-p0[a] + p2[a]) * u + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * u * u + (-p0[a] + 3 * p1[a] - 3 * p2[a] + p3[a]) * u * u * u));
}

export function ease(t, kind = 'inout', k = 0) {
  t = Math.min(Math.max(t, 0), 1);
  const e = { inout: t * t * t * (t * (6 * t - 15) + 10), in: t * t, out: 1 - (1 - t) ** 2, linear: t }[kind];
  return e * (1 - k) + t * k;
}

// returns Blender-space position, target, focus distance (m), roll (deg)
export function cameraAt(spec, shot, t) {
  const S = spec.shots[shot], C = S.camera;
  const u = ease(t, C.ease || 'inout', C.linear || 0);
  let p = catmull(C.path, u); const g = catmull(C.target, u), f = C.focus ? catmull(C.focus, u) : g;
  const dr = C.drift || 0;
  if (dr) { const T = t * S.dur; p = [p[0] + Math.sin(T * .71) * dr, p[1] + Math.sin(T * .53 + 1) * dr * .6, p[2] + Math.sin(T * .37 + 2) * dr * .8]; }
  const roll = C.roll || [0, 0];
  return { p, g, focus: Math.hypot(f[0] - p[0], f[1] - p[1], f[2] - p[2]), roll: roll[0] + (roll[1] - roll[0]) * u };
}

// thin-lens circle of confusion as post.js wants it: radius in output pixels per unit of (1/focus - 1/z)
// CoC diameter (m on sensor) = f² s / (N (s - f)) · |1/s - 1/z|; pixels = that / sensor width · image width; radius = half
export function aperturePx(lensMM, fstop, focus, widthPx, sensorMM = 36) {
  const f = lensMM / 1000, s = Math.max(focus, f * 1.01);
  return .5 * (f * f * s / (fstop * (s - f))) / (sensorMM / 1000) * widthPx;
}

// same black-body fit as cdoc.kelvin_rgb
export function kelvinRGB(k) {
  const t = k / 100;
  const r = t <= 66 ? 255 : 329.698727446 * (t - 60) ** -0.1332047592;
  const g = t <= 66 ? 99.4708025861 * Math.log(t) - 161.1195681661 : 288.1221695283 * (t - 60) ** -0.0755148492;
  const b = t >= 66 ? 255 : t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307;
  const c = [r, g, b].map(x => (Math.min(Math.max(x, 0), 255) / 255) ** 2.2), m = Math.max(...c);
  return c.map(x => x / m);
}
