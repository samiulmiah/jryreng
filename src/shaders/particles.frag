varying vec3 vColor;
varying float vAlpha;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = dot(c, c) * 4.0;
  if (d > 1.0) discard;
  float a = exp(-d * 4.5) + 0.35 * exp(-d * 1.2) * (1.0 - d);
  gl_FragColor = vec4(vColor * a * vAlpha, 1.0);
}
