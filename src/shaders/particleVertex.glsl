attribute vec3 aBasePosition;
attribute float aRandom;
attribute float aScale;
attribute float aType;
attribute float aColorSeed;
attribute float aPhase;

uniform float uTime;
uniform float uDuration;
uniform float uFlatWeight;
uniform float uTunnelWeight;
uniform float uFunnelWeight;
uniform float uColumnWeight;
uniform float uThinStemWeight;
uniform float uCanopyWeight;
uniform float uGreenReturnWeight;
uniform float uPrepareCompression;
uniform float uCalmWeight;
uniform float uMaxRadius;
uniform float uFadeRadiusStart;
uniform float uFadeRadiusEnd;
uniform float uPointSizeBase;
uniform float uPointSizeMin;
uniform float uPointSizeMax;
uniform float uOuterSpinSpeed;
uniform float uInnerSpinExtra;
uniform float uRadialCompressFlat;
uniform float uRadialCompressPrepare;
uniform float uGroundWaveAmp;
uniform float uGroundWaveFreqX;
uniform float uGroundWaveFreqZ;
uniform float uFunnelDepth;
uniform float uFunnelThroatRadius;
uniform float uFunnelOuterRetain;
uniform float uFunnelTwist;
uniform float uFunnelNoiseAmp;
uniform float uColumnRadiusMin;
uniform float uColumnRadiusMax;
uniform float uColumnDepth;
uniform float uColumnSpinSpeed;
uniform float uColumnTwistByY;
uniform float uColumnNoiseAmp;
uniform float uThinStemRadiusMin;
uniform float uThinStemRadiusMax;
uniform float uThinStemDepth;
uniform float uThinStemSpinSpeed;
uniform float uCanopyRadiusMin;
uniform float uCanopyRadiusMax;
uniform float uCanopyYMin;
uniform float uCanopyYMax;
uniform float uCanopyCurveStrength;
uniform float uCanopySpinSpeed;
uniform float uCanopyTurbulence;

varying vec3 vColor;
varying float vAlpha;
varying float vGlow;
varying float vType;

float saturate(float value) {
  return clamp(value, 0.0, 1.0);
}

vec3 hsl2rgb(vec3 c) {
  vec3 rgb = clamp(abs(mod(c.x * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
  return c.z + c.y * (rgb - 0.5) * (1.0 - abs(2.0 * c.z - 1.0));
}

float hash(float n) {
  return fract(sin(n) * 43758.5453123);
}

float waveNoise(float theta, float y, float randomSeed) {
  return sin(theta * 5.0 + uTime * 1.7 + randomSeed * 7.0) * 0.55 +
    cos(theta * 9.0 - y * 0.12 + uTime * 2.3 + randomSeed * 5.0) * 0.32 +
    sin(theta * 13.0 + y * 0.07 - uTime * 1.1) * 0.18;
}

vec3 palette(float t, float r, float y, float center) {
  float hue = 0.22;
  hue = mix(hue, 0.10, smoothstep(0.0, 5.2, t));
  hue = mix(hue, 0.04, smoothstep(5.2, 8.8, t));
  hue = mix(hue, 0.82, smoothstep(9.8, 13.0, t));
  hue = mix(hue, 0.70, smoothstep(13.0, 15.6, t));
  hue = mix(hue, 0.52, smoothstep(15.0, 16.8, t));
  hue = mix(hue, 0.46, smoothstep(16.2, 18.2, t));
  hue = mix(hue, 0.34, smoothstep(18.2, 20.5, t));
  hue = mix(hue, 0.22, smoothstep(21.2, 21.7, t));

  hue += r * 0.0016 + y * 0.0025 + (aColorSeed - 0.5) * 0.055;
  float saturation = mix(0.72, 0.98, center) + aRandom * 0.08;
  float lightness = mix(0.42, 0.68, center) + uTunnelWeight * 0.12 + uGreenReturnWeight * 0.1;
  return hsl2rgb(vec3(fract(hue), saturate(saturation), saturate(lightness)));
}

void main() {
  vec2 baseXZ = aBasePosition.xz;
  float r = length(baseXZ);
  float theta = atan(baseXZ.y, baseXZ.x);
  float center = 1.0 - smoothstep(0.0, uMaxRadius, r);
  float outerFade = 1.0 - smoothstep(uFadeRadiusStart, uFadeRadiusEnd, r);

  float compression = uRadialCompressFlat + uPrepareCompression * (uRadialCompressPrepare - uRadialCompressFlat);
  float flatTheta = theta + uTime * (uOuterSpinSpeed + center * uInnerSpinExtra);
  flatTheta += sin(r * 0.14 - uTime * 1.7 + aPhase) * 0.16 * center;
  float armWave = sin(theta * 4.0 + r * 0.115 - uTime * 2.2);
  float flatRadius = mix(r, r * (1.0 - compression), center);
  flatRadius += armWave * 2.3 * center * (1.0 - center) * (1.0 + uPrepareCompression);
  float groundWave = (
    sin(aBasePosition.x * uGroundWaveFreqX + uTime * 1.15 + aPhase) +
    cos(aBasePosition.z * uGroundWaveFreqZ - uTime * 0.8)
  ) * uGroundWaveAmp * (0.45 + center);

  vec3 flatPos = vec3(cos(flatTheta) * flatRadius, groundWave, sin(flatTheta) * flatRadius);

  float funnelCore = pow(center, 1.72);
  float funnelTheta = theta + uTime * (0.42 + center * 3.8) + funnelCore * uFunnelTwist;
  float funnelRadius = mix(r, uFunnelThroatRadius + r * uFunnelOuterRetain, funnelCore);
  float funnelNoise = waveNoise(theta, -funnelCore * uFunnelDepth, aRandom) * uFunnelNoiseAmp * center;
  funnelRadius += funnelNoise;
  float funnelY = -pow(center, 2.08) * uFunnelDepth;
  funnelY += sin(r * 0.16 + uTime * 2.0 + aPhase) * 1.5 * center;
  vec3 funnelPos = vec3(cos(funnelTheta) * funnelRadius, funnelY, sin(funnelTheta) * funnelRadius);

  float columnBand = smoothstep(0.04, 0.86, center);
  float columnY = -mix(6.0, uColumnDepth, pow(center, 0.92));
  columnY += sin(aRandom * 11.0 + uTime * 2.6 + center * 5.0) * 2.0 * columnBand;
  float columnRadiusEnvelope = mix(uColumnRadiusMax + 5.0, uColumnRadiusMin, pow(center, 0.65));
  columnRadiusEnvelope = mix(columnRadiusEnvelope, uColumnRadiusMax, smoothstep(0.38, 0.72, center));
  float columnNoise = waveNoise(theta, columnY, aRandom) * uColumnNoiseAmp * (0.45 + columnBand);
  float columnRadius = max(1.2, columnRadiusEnvelope + columnNoise);
  float columnTheta = theta + uTime * uColumnSpinSpeed + columnY * uColumnTwistByY + center * 4.0;
  vec3 columnPos = vec3(cos(columnTheta) * columnRadius, columnY, sin(columnTheta) * columnRadius);

  float thinCore = pow(center, 1.18);
  float thinY = -mix(8.0, uThinStemDepth, thinCore);
  thinY += sin(uTime * 1.2 + aPhase) * 0.55 * (1.0 - uCalmWeight);
  float thinRadius = mix(r * 0.18, mix(uThinStemRadiusMax, uThinStemRadiusMin, thinCore), thinCore);
  thinRadius += waveNoise(theta, thinY, aRandom) * 0.32 * (1.0 - uCalmWeight) * center;
  float thinTheta = theta + uTime * uThinStemSpinSpeed * (1.0 - uCalmWeight * 0.45) + center * 5.3;
  vec3 thinStemPos = vec3(cos(thinTheta) * thinRadius, thinY, sin(thinTheta) * thinRadius);

  float canopyOuter = 1.0 - center;
  float canopyBand = smoothstep(0.06, 0.92, canopyOuter);
  float canopyTheta = theta + uTime * (uCanopySpinSpeed + canopyBand * 0.85) + sin(r * 0.08 + uTime) * 0.2;
  float canopyRadius = mix(uCanopyRadiusMin, uCanopyRadiusMax, pow(canopyOuter, 0.72));
  canopyRadius = mix(canopyRadius, r * 0.92, smoothstep(0.78, 1.0, canopyOuter) * 0.3);
  float canopyCurve = mix(uCanopyYMin, uCanopyYMax, pow(canopyOuter, 0.62));
  canopyCurve -= pow(1.0 - abs(canopyOuter - 0.55) * 1.8, 2.0) * (uCanopyCurveStrength * 0.42);
  float canopyNoise = waveNoise(theta, canopyCurve, aRandom) * uCanopyTurbulence * (0.25 + canopyBand) * (1.0 - uCalmWeight * 0.65);
  canopyRadius += canopyNoise;
  canopyCurve += sin(theta * 6.0 + uTime * 1.4 + aPhase) * uCanopyTurbulence * 0.55 * canopyBand;
  vec3 canopyPos = vec3(cos(canopyTheta) * canopyRadius, canopyCurve, sin(canopyTheta) * canopyRadius);

  float total = uFlatWeight + uFunnelWeight + uColumnWeight + uThinStemWeight + uCanopyWeight;
  vec3 finalPos = (
    flatPos * uFlatWeight +
    funnelPos * uFunnelWeight +
    columnPos * uColumnWeight +
    thinStemPos * uThinStemWeight +
    canopyPos * uCanopyWeight
  ) / max(total, 0.0001);

  vec4 mvPosition = modelViewMatrix * vec4(finalPos, 1.0);
  gl_Position = projectionMatrix * mvPosition;

  float typeBoost = mix(1.0, 1.55, step(0.42, aType));
  float centerSize = mix(1.0, 2.2, pow(center, 1.8));
  centerSize += uFunnelWeight * center * 0.55 + uColumnWeight * columnBand * 0.48;
  centerSize += uThinStemWeight * center * mix(0.18, 0.55, 1.0 - uCalmWeight);
  centerSize += uCanopyWeight * canopyBand * 0.45;
  float tunnelSize = 1.0 - uTunnelWeight * 0.22;
  float size = uPointSizeBase * aScale * centerSize * tunnelSize * typeBoost;
  size = clamp(size, uPointSizeMin, uPointSizeMax);
  gl_PointSize = size * (86.0 / max(24.0, -mvPosition.z));

  vColor = palette(uTime, r, finalPos.y, center);
  vAlpha = outerFade * mix(0.11, 0.46, center) * (0.78 + 0.22 * sin(uTime * 4.0 + aPhase));
  vAlpha *= 1.0 + uFunnelWeight * center * 0.45 + uColumnWeight * columnBand * 0.28;
  vAlpha *= mix(1.0, 0.72, uColumnWeight * smoothstep(0.74, 1.0, center));
  vAlpha *= 1.0 + uThinStemWeight * center * 0.35 + uCanopyWeight * canopyBand * 0.5;
  vAlpha *= mix(1.0, 0.68, uCalmWeight * smoothstep(0.55, 1.0, canopyBand));
  vAlpha *= mix(1.0, 0.26, uTunnelWeight);
  vGlow = mix(0.28, 0.82, center) + uGreenReturnWeight * 0.18;
  vGlow += uThinStemWeight * center * 0.34 + uCanopyWeight * canopyBand * 0.22;
  vType = aType;
}
