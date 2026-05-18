attribute vec3 instanceBase;
attribute vec3 instanceScale;
attribute float instanceAngle;
attribute float instanceSpeed;
attribute float instanceLane;
attribute float instanceRandom;
attribute float instanceColorSeed;

uniform float uTime;
uniform float uTunnel1;
uniform float uTunnel2;
uniform float uZNear;
uniform float uZFar;
uniform float uSecondScaleMultiplier;

varying vec3 vColor;
varying float vAlpha;
varying float vGlow;

vec3 hsl2rgb(vec3 c) {
  vec3 rgb = clamp(abs(mod(c.x * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
  return c.z + c.y * (rgb - 0.5) * (1.0 - abs(2.0 * c.z - 1.0));
}

mat3 rotateY(float a) {
  float s = sin(a);
  float c = cos(a);
  return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c);
}

mat3 rotateZ(float a) {
  float s = sin(a);
  float c = cos(a);
  return mat3(c, -s, 0.0, s, c, 0.0, 0.0, 0.0, 1.0);
}

void main() {
  float weight = max(uTunnel1, uTunnel2);
  float secondMix = smoothstep(0.05, 0.95, uTunnel2);
  float travelRange = uZFar - uZNear;
  float cycle = fract(instanceRandom + uTime * instanceSpeed / travelRange);
  float travelZ = uZFar - cycle * travelRange;
  float z = -travelZ;

  float laneSign = instanceLane < 0.5 ? -1.0 : 1.0;
  float sideSpread = mix(12.0, mix(72.0, 88.0, secondMix), pow(instanceBase.x, 0.7));
  float x = laneSign * sideSpread;
  x += sin(uTime * 2.4 + instanceRandom * 8.0) * 2.5;
  float y = instanceBase.y + sin(uTime * 1.7 + instanceColorSeed * 12.0) * 0.8;

  vec3 scale = instanceScale;
  scale *= mix(0.72, uSecondScaleMultiplier * 0.82, secondMix);
  scale.z *= mix(1.0, 1.12, secondMix);

  vec3 local = position * scale;
  float tangentAngle = instanceAngle + laneSign * 0.16 + sin(instanceRandom * 7.0 + uTime) * 0.08;
  local = rotateY(tangentAngle) * rotateZ((instanceRandom - 0.5) * 0.7) * local;

  vec3 world = vec3(x, y, z) + local;
  vec4 mvPosition = modelViewMatrix * vec4(world, 1.0);
  gl_Position = projectionMatrix * mvPosition;

  float nearBoost = 1.0 - smoothstep(uZNear, uZFar, travelZ);
  float farFade = 1.0 - smoothstep(uZFar - 8.0, uZFar, travelZ);
  float nearFade = smoothstep(uZNear - 3.0, uZNear + 10.0, travelZ);
  float edgeFade = farFade * nearFade;
  float channel = smoothstep(7.0, 18.0, abs(x));
  float alphaBase = weight * edgeFade * channel;

  float hue = mix(0.18 + instanceColorSeed * 0.05, 0.34 + instanceColorSeed * 0.08, secondMix);
  float light = mix(0.48, 0.62, nearBoost) + secondMix * 0.12;
  vColor = hsl2rgb(vec3(hue, 0.9, light));
  vGlow = 0.42 + nearBoost * 0.62 + secondMix * 0.12;
  vAlpha = alphaBase * mix(0.14, 0.42, nearBoost) * (1.0 + secondMix * 0.08);
}
