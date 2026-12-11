uniform float uDt;
void main() {
  vec2 uv = gl_FragCoord.xy / resolution.xy;
  vec3 disp = texture2D(tDisp, uv).xyz + texture2D(tVel, uv).xyz * uDt;
  float l = length(disp);
  if (l > 1.4) disp *= 1.4 / l;                // keep the structure recognisable under heavy stirring
  gl_FragColor = vec4(disp, 1.0);
}
