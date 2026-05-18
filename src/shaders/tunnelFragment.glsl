precision highp float;

varying vec3 vColor;
varying float vAlpha;
varying float vGlow;

void main() {
  if (vAlpha < 0.01) discard;
  vec3 color = vColor * vGlow;
  gl_FragColor = vec4(color, vAlpha);
}
