// Project symbols: procedural line geometry (always facing the camera so the silhouette stays readable),
// a small orbiting particle halo, and a reveal/hover/selection state. Built from the registry.
import * as THREE from "three";
import type { SymbolKind } from "../config/projects.ts";
import type { Placed } from "../simulation/layout.ts";
import { rng } from "../simulation/layout.ts";

type Seg = { a: [number, number]; b: [number, number]; t: number; c: 0 | 1 };

function circle(segs: Seg[], cx: number, cy: number, r: number, t: number, c: 0 | 1, n = 48) {
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
    segs.push({ a: [cx + r * Math.cos(a0), cy + r * Math.sin(a0)], b: [cx + r * Math.cos(a1), cy + r * Math.sin(a1)], t: t + (i / n) * 0.08, c });
  }
}
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

/** Ford circles C(p/q): centre (p/q, 1/2q²), radius 1/2q², tangent to the line and to their Farey neighbours. */
function fordSymbol(): Seg[] {
  const segs: Seg[] = [], S = 1.9, X = (x: number) => (x - 0.5) * S, Y = (y: number) => y * S - 0.62;
  segs.push({ a: [X(-0.05), Y(0)], b: [X(1.05), Y(0)], t: 0, c: 1 });
  const centres = new Map<string, [number, number]>();
  for (let q = 1; q <= 7; q++) for (let p = 0; p <= q; p++) {
    if (gcd(p, q) !== 1) continue;
    const r = 1 / (2 * q * q), cx = p / q;
    centres.set(`${p}/${q}`, [X(cx), Y(r)]);
    const n = Math.max(16, Math.round(64 * Math.sqrt(r * 2)));
    for (let i = 0; i < n; i++) {   // keep only the part above the line and inside the frame
      const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
      const pa: [number, number] = [X(cx + r * Math.cos(a0)), Y(r + r * Math.sin(a0))], pb: [number, number] = [X(cx + r * Math.cos(a1)), Y(r + r * Math.sin(a1))];
      if (Math.abs(pa[0]) > S * 0.55 || Math.abs(pb[0]) > S * 0.55) continue;
      segs.push({ a: pa, b: pb, t: 0.1 + q * 0.1 + (i / n) * 0.05, c: q <= 2 ? 0 : 1 });
    }
  }
  // Stern–Brocot branching: each fraction links to the two Farey parents whose mediant it is
  for (const [k, c] of centres) {
    const [p, q] = k.split("/").map(Number);
    if (q < 2) continue;
    for (let q2 = 1; q2 < q; q2++) for (let p2 = 0; p2 <= q2; p2++) {
      if (gcd(p2, q2) !== 1 || Math.abs(p * q2 - p2 * q) !== 1) continue;
      const parent = centres.get(`${p2}/${q2}`);
      // the larger-denominator parent is the Stern–Brocot tree parent
      if (parent && q - q2 <= q2) segs.push({ a: parent, b: c, t: 0.75 + q * 0.03, c: 0 });
    }
  }
  return segs;
}

function triviatureSymbol(): Seg[] {
  const segs: Seg[] = [];
  const pts: [number, number][] = [];
  for (let i = 0; i <= 40; i++) { const a = Math.PI * 0.95 - (i / 40) * Math.PI * 1.45; pts.push([0.33 * Math.cos(a), 0.3 + 0.33 * Math.sin(a)]); }
  const end = pts[pts.length - 1];
  for (let i = 1; i <= 10; i++) { const k = i / 10; pts.push([end[0] * (1 - k), end[1] + (-0.12 - end[1]) * k]); }
  pts.push([0, -0.3]);
  // drawn as three parallel strokes so the mark reads at a distance (WebGL lines are 1px)
  for (const off of [-0.014, 0, 0.014]) for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], l = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / l * off, ny = (bx - ax) / l * off;
    segs.push({ a: [ax + nx, ay + ny], b: [bx + nx, by + ny], t: (i / pts.length) * 0.55, c: 0 });
  }
  circle(segs, 0, -0.5, 0.05, 0.56, 0, 16);
  circle(segs, 0, -0.5, 0.03, 0.56, 0, 12);
  // knowledge graph ring (short chords only, so the centre stays clear for the mark)
  const R = rng(3), nodes: [number, number][] = [];
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2 + 0.3, r = 0.85 + R() * 0.12; nodes.push([r * Math.cos(a), r * Math.sin(a)]); }
  nodes.forEach((n, i) => { circle(segs, n[0], n[1], 0.055, 0.6 + i * 0.03, 1, 14); });
  nodes.forEach((n, i) => { segs.push({ a: n, b: nodes[(i + 1) % 7], t: 0.8, c: 1 }); if (i % 2 === 0) segs.push({ a: n, b: nodes[(i + 2) % 7], t: 0.88, c: 1 }); });
  return segs;
}

function slimeSymbol(): Seg[] {
  const segs: Seg[] = [], R = rng(11);
  const blob = (a: number) => 0.82 + 0.1 * Math.sin(a * 3 + 0.4) + 0.06 * Math.sin(a * 5 + 1.3);
  for (let i = 0; i < 72; i++) {
    const a0 = (i / 72) * Math.PI * 2, a1 = ((i + 1) / 72) * Math.PI * 2;
    segs.push({ a: [blob(a0) * Math.cos(a0), blob(a0) * Math.sin(a0)], b: [blob(a1) * Math.cos(a1), blob(a1) * Math.sin(a1)], t: (i / 72) * 0.3, c: 0 });
  }
  // branching network grows from the centre: t follows path distance so the growth reads as a front
  const tips: [number, number][] = [];
  const grow = (x: number, y: number, ang: number, len: number, depth: number, dist: number) => {
    const nx = x + Math.cos(ang) * len, ny = y + Math.sin(ang) * len;
    if (Math.hypot(nx, ny) > blob(Math.atan2(ny, nx)) * 0.92) { tips.push([x, y]); return; }
    segs.push({ a: [x, y], b: [nx, ny], t: 0.3 + dist * 0.75, c: 1 });
    if (depth >= 5) { tips.push([nx, ny]); return; }
    const k = R() < 0.75 ? 2 : 1;
    for (let j = 0; j < k; j++) grow(nx, ny, ang + (k === 1 ? 0 : (j ? 1 : -1)) * (0.35 + R() * 0.35) + (R() - 0.5) * 0.3, len * (0.72 + R() * 0.12), depth + 1, dist + len);
  };
  for (let i = 0; i < 4; i++) grow(0, 0, (i / 4) * Math.PI * 2 + 0.5, 0.26, 0, 0);
  // a few cross-links (anastomoses), the loops that make the network fault tolerant
  for (let i = 0; i < tips.length; i += 3) { const a = tips[i], b = tips[(i + 2) % tips.length]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.45) segs.push({ a, b, t: 0.97, c: 1 }); }
  return segs;
}

function genericSymbol(): Seg[] {
  const segs: Seg[] = [];
  circle(segs, 0, 0, 0.7, 0, 0, 6);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; segs.push({ a: [0, 0], b: [0.7 * Math.cos(a), 0.7 * Math.sin(a)], t: 0.5 + i * 0.05, c: 1 }); }
  return segs;
}

const BUILD: Record<SymbolKind, () => Seg[]> = { ford: fordSymbol, triviature: triviatureSymbol, slime: slimeSymbol, generic: genericSymbol };

const lineVert = `
attribute float aT; attribute vec3 color; varying float vT; varying vec3 vC;
void main() { vT = aT; vC = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const lineFrag = `
uniform float uReveal; uniform float uHover; uniform float uTime; varying float vT; varying vec3 vC;
void main() {
  if (vT > uReveal) discard;
  float front = smoothstep(0.08, 0.0, uReveal - vT) * step(uReveal, 0.999);          // bright growth front
  float pulse = 0.85 + 0.15 * sin(uTime * 2.2 - vT * 9.0);
  gl_FragColor = vec4(vC * (0.85 + 0.7 * uHover + 1.4 * front) * pulse, 1.0);
}`;
const haloVert = `
uniform float uTime; uniform float uHover; uniform float uPixelRatio; attribute vec3 aOrb; varying float vA;
void main() {
  float a = aOrb.x + uTime * aOrb.z * (1.0 + uHover * 1.5);
  float r = aOrb.y * (1.0 - 0.18 * uHover);
  vec4 mv = modelViewMatrix * vec4(r * cos(a), r * sin(a) * 0.45, r * sin(a) * 0.9, 1.0);
  vA = 0.55 + 0.45 * sin(aOrb.x * 7.0 + uTime);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = (2.0 + uHover * 1.5) * uPixelRatio * 6.0 / -mv.z;
}`;
const haloFrag = `
uniform vec3 uColor; uniform float uReveal; varying float vA;
void main() { vec2 c = gl_PointCoord - 0.5; float d = dot(c, c) * 4.0; if (d > 1.0) discard; gl_FragColor = vec4(uColor * exp(-d * 3.0) * vA * uReveal, 1.0); }`;

export interface Node {
  placed: Placed;
  group: THREE.Group;
  pos: THREE.Vector3;
  hover: number;           // eased 0..1
  hoverTarget: number;
  u: { uReveal: { value: number }; uHover: { value: number }; uTime: { value: number } };
}

export class ProjectNodes {
  readonly root = new THREE.Group();
  readonly nodes: Node[] = [];
  private haloU = { uPixelRatio: { value: 1 } };

  constructor(placed: Placed[]) {
    for (const pl of placed) {
      const segs = BUILD[pl.project.symbol]();
      const c0 = new THREE.Color(pl.project.palette.primary), c1 = new THREE.Color(pl.project.palette.secondary);
      const pos = new Float32Array(segs.length * 6), col = new Float32Array(segs.length * 6), at = new Float32Array(segs.length * 2);
      segs.forEach((s, i) => {
        pos.set([s.a[0], s.a[1], 0, s.b[0], s.b[1], 0], i * 6);
        const c = s.c ? c1 : c0;
        col.set([c.r, c.g, c.b, c.r, c.g, c.b], i * 6);
        at.set([s.t, s.t], i * 2);
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      g.setAttribute("color", new THREE.BufferAttribute(col, 3));
      g.setAttribute("aT", new THREE.BufferAttribute(at, 1));
      const u = { uReveal: { value: 0 }, uHover: { value: 0 }, uTime: { value: 0 } };
      const lines = new THREE.LineSegments(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: lineVert, fragmentShader: lineFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      // halo of small particles orbiting the symbol
      const R = rng(pl.project.id.length * 97), n = 90, orb = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) orb.set([R() * Math.PI * 2, 0.95 + R() * 0.6, (0.2 + R() * 0.5) * (R() < 0.5 ? 1 : -1)], i * 3);
      const hg = new THREE.BufferGeometry();
      hg.setAttribute("aOrb", new THREE.BufferAttribute(orb, 3));
      hg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      const halo = new THREE.Points(hg, new THREE.ShaderMaterial({
        uniforms: { ...u, ...this.haloU, uColor: { value: c0 } }, vertexShader: haloVert, fragmentShader: haloFrag,
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      }));
      halo.frustumCulled = false;
      const group = new THREE.Group();
      const symbol = new THREE.Group();
      symbol.add(lines);
      group.add(symbol, halo);
      group.scale.setScalar(0.8);
      this.root.add(group);
      this.nodes.push({ placed: pl, group, pos: new THREE.Vector3(), hover: 0, hoverTarget: 0, u });
    }
  }

  /** world position of a placed project at time t */
  static positionAt(pl: Placed, t: number, out = new THREE.Vector3()) {
    const a = pl.angle + pl.speed * t;
    return out.set(pl.radius * Math.cos(a), pl.y + 0.08 * Math.sin(t * 0.6 + pl.angle), pl.radius * Math.sin(a));
  }

  update(t: number, dt: number, camera: THREE.Camera, reveal: number, pixelRatio: number) {
    this.haloU.uPixelRatio.value = pixelRatio;
    this.nodes.forEach((n, i) => {
      ProjectNodes.positionAt(n.placed, t, n.pos);
      n.group.position.copy(n.pos);
      const symbol = n.group.children[0];
      symbol.quaternion.copy(camera.quaternion);                     // billboard: the silhouette never turns edge-on
      n.hover += (n.hoverTarget - n.hover) * Math.min(1, dt * 7);
      n.u.uHover.value = n.hover;
      n.u.uTime.value = t;
      n.u.uReveal.value = THREE.MathUtils.clamp(reveal * 1.6 - i * 0.2, 0, 1.001);
      n.group.scale.setScalar(0.8 * (1 + 0.25 * n.hover) * (0.6 + 0.4 * Math.min(1, reveal * 2)));
      n.group.visible = reveal > 0.001;
    });
  }
}
