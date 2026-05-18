precision highp float;

varying vec3 vColor;
varying float vAlpha;
varying float vGlow;
varying float vType;

void main() {
  vec2 uv = gl_PointCoord - 0.5;
  float d = length(uv);
  float core = smoothstep(0.5, 0.04, d);
  float halo = smoothstep(0.5, 0.18, d) * 0.45;

  float lineMask = 1.0;
  if (vType > 0.42) {
    float blade = smoothstep(0.5, 0.08, abs(uv.y)) * smoothstep(0.52, 0.0, abs(uv.x));
    lineMask = max(core * 0.75, blade);
  }
  if (vType > 0.78) {
    float rect = smoothstep(0.48, 0.42, abs(uv.x)) * smoothstep(0.24, 0.18, abs(uv.y));
    lineMask = max(lineMask, rect);
  }

  float alpha = vAlpha * max(core + halo, lineMask * 0.92);
  if (alpha < 0.01) discard;

  vec3 color = vColor * (0.24 + vGlow * 0.68);
  gl_FragColor = vec4(color, alpha);
}
