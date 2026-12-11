// Shared by the simulation and the particle renderer: where a particle "wants" to be at time t.
// sphere state (uMix = 0) -> curved outward expansion -> galaxy state (uMix = 1), same particle throughout.
uniform sampler2D tSphere;   // xyz rest, w orbit speed
uniform sampler2D tAxis;     // xyz orbit axis, w seed
uniform sampler2D tGal;      // r, theta0, y, kind
uniform float uTime;
uniform float uMix;          // 0 sphere .. 1 galaxy
uniform float uContract;     // 0..1 energy gathering in the core
uniform float uSwallow;      // 0..1 pulled toward the black hole
uniform float uPattern;      // spiral pattern speed (rad/s)

const float PI = 3.14159265;

vec3 rotAxis(vec3 p, vec3 k, float a) {
  float c = cos(a), s = sin(a);
  return p * c + cross(k, p) * s + k * dot(k, p) * (1.0 - c);
}

vec3 spherePos(vec4 S, vec4 A, float t) {
  vec3 p = rotAxis(S.xyz, normalize(A.xyz), t * S.w);
  float c = cos(t * 0.09), s = sin(t * 0.09);
  p.xz = mat2(c, -s, s, c) * p.xz;
  float tl = sin(t * 0.05) * 0.35;
  p.yz = mat2(cos(tl), -sin(tl), sin(tl), cos(tl)) * p.yz;
  float r = length(p);
  // slow turbulence: three phase-shifted waves, scaled with radius so the core stays tight
  p += 0.035 * r * vec3(sin(t * 0.7 + p.y * 3.1 + A.w * 6.0), sin(t * 0.6 + p.z * 2.9 + A.w * 5.0), sin(t * 0.8 + p.x * 3.3 + A.w * 4.0));
  return p * (1.0 - 0.28 * uContract * smoothstep(0.1, 1.4, r));
}

// cylindrical (r, theta, y) in the galaxy
vec3 galaxyCyl(vec4 G, float seed, float t) {
  float r = G.x, kind = G.w, th;
  if (kind > 0.5 && kind < 1.5 || kind > 3.5) {
    // arm stars ride the rotating pattern and stream back and forth along their orbit, so arms never wind up
    th = G.y + uPattern * t + 0.18 / (0.6 + r) * sin(t * (0.25 + 0.5 / (0.5 + r)) + seed * 6.283);
  } else if (kind > 2.5 && kind < 3.5) {
    th = G.y + 0.004 * t;
  } else {
    th = G.y + t * 0.55 / (0.5 + r);          // differential rotation in the bulge and disk
  }
  // swallowed: spiral in toward the horizon
  float sw = uSwallow * smoothstep(14.0, 0.0, r);
  r = mix(r, 0.25, sw * 0.85);
  th += sw * 3.0 / (0.3 + r);
  return vec3(r, th, G.z * (1.0 - sw));
}

float easeInOut(float x) { return x < 0.5 ? 4.0 * x * x * x : 1.0 - pow(-2.0 * x + 2.0, 3.0) / 2.0; }

vec3 basePos(vec2 uv) {
  vec4 S = texture2D(tSphere, uv), A = texture2D(tAxis, uv), G = texture2D(tGal, uv);
  float t = uTime;
  vec3 g = galaxyCyl(G, A.w, t);
  vec3 gp = vec3(g.x * cos(g.y), g.z, g.x * sin(g.y));
  if (uMix <= 0.0) return spherePos(S, A, t);
  if (uMix >= 1.0) return gp;
  vec3 s = spherePos(S, A, t);
  // staggered per particle: inner particles leave first
  float e = easeInOut(clamp((uMix - A.w * 0.3) / 0.7, 0.0, 1.0));
  float rs = length(s.xz), ths = atan(s.z, s.x);
  float dth = mod(g.y - ths + PI, 2.0 * PI) - PI;       // shortest way round
  float th = ths + dth * e + 2.2 * e * (1.0 - e);        // outward paths curl into rotation
  float burst = 1.0 + 1.6 * sin(PI * e) * (1.0 - e);     // overshoot outward, then settle
  float r = mix(rs, g.x, e) * burst;
  float y = mix(s.y, g.z, smoothstep(0.0, 0.8, e)) * (1.0 + 0.6 * sin(PI * e));
  return vec3(r * cos(th), y, r * sin(th));
}
