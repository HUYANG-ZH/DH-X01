import * as THREE from 'three';
import { smoothstep } from './utils/easing.js';

const frameSpecs = [
  {
    id: 'frame-1-drawing',
    url: './微信图片_2026-05-17_221152_337.png',
    start: 0.15,
    inEnd: 0.75,
    outStart: 3.35,
    end: 3.95,
    color: 0xb5ff3a,
    paperMode: 1,
    lateral: -0.08,
    vertical: 0.08,
    distance: 47,
    maxParticles: 7200,
    opacity: 0.56,
    fullScale: 0.72,
    fillStrength: 0.48
  },
  {
    id: 'frame-2-gold-model',
    url: './微信图片_2026-05-17_221135_233.png',
    start: 4.25,
    inEnd: 4.85,
    outStart: 7.55,
    end: 8.15,
    color: 0xff8c28,
    paperMode: 0,
    lateral: 0.1,
    vertical: -0.02,
    distance: 49,
    maxParticles: 7200,
    opacity: 0.42,
    fullScale: 0.68,
    fillStrength: 0.34
  },
  {
    id: 'frame-3-flow',
    url: './微信图片_2026-05-17_221156_727.png',
    start: 8.35,
    inEnd: 8.95,
    outStart: 11.65,
    end: 12.05,
    color: 0xff4fb5,
    paperMode: 1,
    lateral: -0.06,
    vertical: 0.03,
    distance: 51,
    maxParticles: 7800,
    opacity: 0.43,
    fullScale: 0.68,
    fillStrength: 0.38
  },
  {
    id: 'frame-4-ring',
    url: './微信图片_2026-05-17_221147_457.png',
    start: 12.15,
    inEnd: 12.75,
    outStart: 15.45,
    end: 16.05,
    color: 0x8a6cff,
    paperMode: 1,
    lateral: 0.08,
    vertical: 0.02,
    distance: 53,
    maxParticles: 7200,
    opacity: 0.38,
    fullScale: 0.64,
    fillStrength: 0.28
  },
  {
    id: 'frame-5-manta',
    url: './image.png',
    start: 15.95,
    inEnd: 16.55,
    outStart: 19.25,
    end: 19.85,
    color: 0x39ff9a,
    paperMode: 0,
    lateral: -0.02,
    vertical: -0.03,
    distance: 43,
    maxParticles: 7600,
    opacity: 0.34,
    fullScale: 0.62,
    fillStrength: 0.3
  }
];

const photoParticleVertexShader = `
  attribute vec3 aTarget;
  attribute vec3 aSpawn;
  attribute vec3 aColor;
  attribute vec4 aFlow;
  attribute float aSize;
  attribute float aSeed;
  attribute float aEdge;
  attribute float aSignal;
  attribute float aDetail;

  uniform float uTime;
  uniform float uIn;
  uniform float uOut;
  uniform float uOpacity;
  uniform float uFull;
  uniform vec3 uTint;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vEdge;
  varying float vDetail;
  varying float vSignal;

  float saturate(float value) {
    return clamp(value, 0.0, 1.0);
  }

  void main() {
    float easeIn = uIn * uIn * (3.0 - 2.0 * uIn);
    float easeOut = uOut * uOut * (3.0 - 2.0 * uOut);
    float loose = 1.0 - uFull;
    float detail = saturate(aDetail);
    float signal = saturate(aSignal);
    float flowAngle = aFlow.x + uTime * (0.72 + aFlow.w * 1.34);
    float flowRadius = aFlow.y;
    vec2 radial = vec2(cos(flowAngle), sin(flowAngle));
    vec2 tangent = vec2(-radial.y, radial.x);

    float breathe = sin(uTime * 1.6 + aSeed * 9.7) * (0.08 + detail * 0.18);
    vec3 target = aTarget;
    target.xy += tangent * sin(uTime * 1.2 + aSeed * 12.0) * loose * (0.08 + (1.0 - detail) * 0.34);
    target.z += breathe * (0.26 + aEdge * 0.74);
    target.xy += vec2(
      sin(uTime * 1.15 + aSeed * 12.0),
      cos(uTime * 0.95 + aSeed * 10.0)
    ) * loose * (0.08 + (1.0 - detail) * 0.2);

    vec3 flow = aSpawn;
    flow.xy += radial * (sin(uTime * 2.6 + aSeed * 17.0) * 1.2 + flowRadius * 0.04);
    flow.xy += tangent * cos(uTime * 1.9 + aSeed * 13.0) * (0.7 + loose * 1.5);
    flow.z += sin(uTime * 2.9 + aSeed * 7.0) * 1.5;

    vec3 stream = vec3(
      radial.x * flowRadius + tangent.x * aFlow.z * 0.9,
      aTarget.y * 0.36 + radial.y * flowRadius * 0.28 + sin(flowAngle * 1.7 + aSeed * 8.0) * 1.7,
      -7.0 - aFlow.z * 3.2 - (1.0 - detail) * 4.2
    );
    vec3 exitFlow = vec3(
      radial.x * (flowRadius * 1.18 + 4.5 + aFlow.w * 5.0),
      aTarget.y * 0.24 + radial.y * flowRadius * 0.36 + cos(flowAngle + uTime * 1.4) * 2.2,
      -9.0 - aFlow.z * 4.8 - aFlow.w * 5.0
    );

    vec3 pos = mix(mix(flow, stream, 0.58), target, easeIn);
    pos = mix(pos, exitFlow, easeOut);
    pos.xy += tangent * (sin(uTime * 3.2 + aSeed * 21.0) * loose * (0.16 + (1.0 - detail) * 0.55));
    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    float streamBoost = 1.0 + (1.0 - detail) * loose * 0.42 + easeOut * 0.38;
    gl_PointSize = aSize * mix(1.14, 0.72, uFull) * streamBoost * (96.0 / max(22.0, -mvPosition.z));

    vec3 mapped = mix(uTint * 0.74 + aColor * 0.22, aColor * 0.55 + uTint * 0.48, detail * 0.72);
    vColor = mapped * (0.42 + detail * 0.46 + signal * 0.16);
    float skeleton = 0.035 + detail * 0.84 + aEdge * 0.24;
    float life = (0.22 + easeIn * 0.78) * (1.0 - easeOut * 0.55);
    vAlpha = uOpacity * life * skeleton * (0.28 + signal * 0.32);
    vAlpha *= mix(0.72, 1.0, uFull);
    vEdge = aEdge;
    vDetail = detail;
    vSignal = signal;
  }
`;

const photoParticleFragmentShader = `
  precision highp float;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vEdge;
  varying float vDetail;
  varying float vSignal;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    float core = smoothstep(0.5, 0.05, d);
    float halo = smoothstep(0.5, 0.22, d) * (0.16 + vEdge * 0.22);
    float alpha = vAlpha * max(core, halo);
    if (alpha < 0.01) discard;
    float glow = 0.46 + vDetail * 0.44 + vSignal * 0.18;
    gl_FragColor = vec4(vColor * glow, alpha);
  }
`;

export async function createImageFrameLayer() {
  const loader = new THREE.ImageLoader();
  const group = new THREE.Group();
  group.name = 'image-particle-layer';
  group.renderOrder = 22;

  const items = [];
  for (const spec of frameSpecs) {
    const image = await loader.loadAsync(spec.url);
    const sampled = sampleImageParticles(image, spec);
    const color = new THREE.Color(spec.color);

    const material = new THREE.ShaderMaterial({
      vertexShader: photoParticleVertexShader,
      fragmentShader: photoParticleFragmentShader,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
      uniforms: {
        uTime: { value: 0 },
        uIn: { value: 0 },
        uOut: { value: 0 },
        uOpacity: { value: 0 },
        uFull: { value: 0 },
        uTint: { value: color }
      }
    });

    const points = new THREE.Points(sampled.geometry, material);
    points.name = spec.id;
    points.visible = false;
    points.renderOrder = 24;
    points.frustumCulled = false;
    group.add(points);

    items.push({
      spec,
      points,
      material,
      width: sampled.width,
      height: sampled.height
    });
  }

  return { group, items, specs: frameSpecs };
}

export function updateImageFrameLayer(layer, time, camera) {
  if (!layer) return;

  const cameraDirection = new THREE.Vector3();
  const right = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  camera.getWorldDirection(cameraDirection);
  right.crossVectors(cameraDirection, up).normalize();
  if (right.lengthSq() < 0.001) right.set(1, 0, 0);

  for (const item of layer.items) {
    const { spec, points, material } = item;
    const state = getFrameState(time, spec);
    const active = state.opacity > 0.001;
    points.visible = active;
    if (!active) continue;

    const base = camera.position.clone().addScaledVector(cameraDirection, spec.distance + state.outFlow * 4.0);
    base.addScaledVector(right, spec.lateral * 22.0);
    base.y += spec.vertical * 26.0 + Math.sin(time * 0.9 + spec.start) * 0.18 * state.full;

    points.position.copy(base);
    points.quaternion.copy(camera.quaternion);
    const scalePulse = 0.96 + Math.sin(time * 1.4) * 0.018 * state.full;
    points.scale.setScalar(state.scale * scalePulse);

    material.uniforms.uTime.value = time;
    material.uniforms.uIn.value = state.inFlow;
    material.uniforms.uOut.value = state.outFlow;
    material.uniforms.uOpacity.value = state.opacity;
    material.uniforms.uFull.value = state.full;
  }
}

function getFrameState(time, spec) {
  const inFlow = smoothstep(spec.start, spec.inEnd, time);
  const outFlow = smoothstep(spec.outStart, spec.end, time);
  const appear = inFlow * (1.0 - outFlow);
  const full = smoothstep(spec.inEnd, spec.inEnd + 0.22, time) * (1.0 - smoothstep(spec.outStart - 0.28, spec.outStart + 0.08, time));
  const fullScale = spec.fullScale ?? 0.78;
  return {
    appear,
    inFlow,
    outFlow,
    full,
    scale: (0.24 + inFlow * (fullScale - 0.24)) * (1.0 - outFlow * 0.18),
    opacity: appear * (spec.opacity ?? 0.55)
  };
}

function sampleImageParticles(image, spec) {
  const canvas = document.createElement('canvas');
  const sourceWidth = image.naturalWidth || image.width;
  const sourceHeight = image.naturalHeight || image.height;
  const maxSampleWidth = 180;
  const sampleScale = Math.min(1, maxSampleWidth / sourceWidth);
  canvas.width = Math.max(2, Math.round(sourceWidth * sampleScale));
  canvas.height = Math.max(2, Math.round(sourceHeight * sampleScale));
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  const imageData = context.getImageData(0, 0, canvas.width, canvas.height).data;
  const background = estimateBackgroundColor(imageData, canvas.width, canvas.height);
  const aspect = sourceWidth / sourceHeight;
  const worldHeight = aspect > 1.7 ? 13.5 : 15.5;
  const worldWidth = worldHeight * aspect;
  const candidates = [];

  for (let y = 0; y < canvas.height; y += 1) {
    for (let x = 0; x < canvas.width; x += 1) {
      const offset = (y * canvas.width + x) * 4;
      const r = imageData[offset] / 255;
      const g = imageData[offset + 1] / 255;
      const b = imageData[offset + 2] / 255;
      const lum = r * 0.2126 + g * 0.7152 + b * 0.0722;
      const maxChannel = Math.max(r, g, b);
      const minChannel = Math.min(r, g, b);
      const chroma = maxChannel - minChannel;
      const bgDistance = colorDistance({ r, g, b }, background);
      const bgMask = smoothstep(0.045, 0.22, bgDistance);
      const paper = smoothstep(0.68, 0.96, lum);
      const ink = 1.0 - smoothstep(0.2, 0.78, lum);
      const colored = smoothstep(0.045, 0.17, chroma) * (1.0 - paper * 0.18);
      const edgeSignal = edgeAt(imageData, canvas.width, canvas.height, x, y);
      const detailSignal = Math.max(edgeSignal, colored * 0.85, bgMask * 0.38);
      const brightFillPenalty = smoothstep(0.72, 0.98, lum) * (1.0 - edgeSignal) * (1.0 - colored);
      const flatBackgroundPenalty = (1.0 - bgMask) * (1.0 - edgeSignal * 0.7);
      const neutralFill = (1.0 - smoothstep(0.08, 0.24, chroma)) * (1.0 - edgeSignal);
      const fillStrength = spec.fillStrength ?? 0.35;
      const photoSignal = spec.paperMode > 0.5
        ? Math.max(ink * 0.42 * fillStrength, colored * 0.85, edgeSignal * 1.45)
        : Math.max(bgMask * fillStrength, chroma * 1.0, edgeSignal * 1.25) * (0.28 + detailSignal * 1.02);
      const keep = Math.max(photoSignal, edgeSignal * 1.15) *
        (1.0 - brightFillPenalty * 0.82) *
        (1.0 - flatBackgroundPenalty * 0.68) *
        (1.0 - neutralFill * (0.44 + (1.0 - fillStrength) * 0.32));
      const detail = Math.min(1, detailSignal * 1.62 + keep * 0.1);

      if (keep > 0.08) {
        const sparse = seededRandom(x * 41.17 + y * 17.31 + spec.start * 101.0);
        const keepChance = Math.min(1, 0.08 + detail * 0.74 + keep * 0.32);
        if (detail > 0.42 || sparse < keepChance) {
          candidates.push({
            x,
            y,
            r,
            g,
            b,
            lum,
            chroma,
            keep,
            detail,
            edge: Math.max(edgeSignal, ink * 0.25, bgMask * 0.18)
          });
        }
      }
    }
  }

  candidates.sort((a, b) => (b.keep + b.detail * 0.85 + b.edge * 0.5) - (a.keep + a.detail * 0.85 + a.edge * 0.5));
  const selected = candidates.slice(0, spec.maxParticles);
  const count = selected.length;
  const target = new Float32Array(count * 3);
  const spawn = new Float32Array(count * 3);
  const color = new Float32Array(count * 3);
  const flow = new Float32Array(count * 4);
  const size = new Float32Array(count);
  const seed = new Float32Array(count);
  const edge = new Float32Array(count);
  const signal = new Float32Array(count);
  const detail = new Float32Array(count);

  for (let i = 0; i < count; i += 1) {
    const p = selected[i];
    const s = seededRandom(i * 19.17 + p.x * 0.31 + p.y * 0.73);
    const s2 = seededRandom(i * 29.41 + p.x * 0.11);
    const s3 = seededRandom(i * 37.73 + p.y * 0.17);
    const nx = (p.x / (canvas.width - 1) - 0.5) * worldWidth;
    const ny = (0.5 - p.y / (canvas.height - 1)) * worldHeight;
    const flowSide = s < 0.5 ? -1 : 1;

    target[i * 3] = nx + (s - 0.5) * 0.045;
    target[i * 3 + 1] = ny + (s2 - 0.5) * 0.045;
    target[i * 3 + 2] = (s3 - 0.5) * (0.45 + p.edge * 1.0);

    const radiusSeed = Math.hypot(nx / Math.max(1, worldWidth), ny / Math.max(1, worldHeight));
    const flowRadius = worldWidth * (0.34 + s2 * 0.38 + radiusSeed * 0.26);
    const flowAngle = Math.atan2(ny, nx || 0.0001) + flowSide * (1.1 + s3 * 1.9);
    spawn[i * 3] = Math.cos(flowAngle) * flowRadius + flowSide * worldWidth * (0.08 + s * 0.1);
    spawn[i * 3 + 1] = ny * 0.24 + Math.sin(flowAngle) * worldHeight * (0.22 + s3 * 0.16);
    spawn[i * 3 + 2] = -6.0 - s * 9.0;

    flow[i * 4] = flowAngle;
    flow[i * 4 + 1] = flowRadius;
    flow[i * 4 + 2] = 0.4 + s3 * 1.2 + p.detail * 0.45;
    flow[i * 4 + 3] = s2;

    const mapped = mapParticleColor(p, spec);
    color[i * 3] = mapped.r;
    color[i * 3 + 1] = mapped.g;
    color[i * 3 + 2] = mapped.b;
    size[i] = 0.72 + p.keep * 1.8 + p.edge * 1.35 + p.detail * 0.58;
    seed[i] = s;
    edge[i] = Math.min(1, p.edge * 1.7 + p.keep * 0.35);
    signal[i] = p.keep;
    detail[i] = p.detail;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('aTarget', new THREE.BufferAttribute(target, 3));
  geometry.setAttribute('aSpawn', new THREE.BufferAttribute(spawn, 3));
  geometry.setAttribute('aColor', new THREE.BufferAttribute(color, 3));
  geometry.setAttribute('aFlow', new THREE.BufferAttribute(flow, 4));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  geometry.setAttribute('aEdge', new THREE.BufferAttribute(edge, 1));
  geometry.setAttribute('aSignal', new THREE.BufferAttribute(signal, 1));
  geometry.setAttribute('aDetail', new THREE.BufferAttribute(detail, 1));
  geometry.setAttribute('position', new THREE.BufferAttribute(target, 3));
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), Math.max(worldWidth, worldHeight) * 2.2);

  return { geometry, width: worldWidth, height: worldHeight };
}

function mapParticleColor(pixel, spec) {
  const tint = new THREE.Color(spec.color);
  if (spec.paperMode > 0.5) {
    const line = Math.max(pixel.detail, 1.0 - smoothstep(0.18, 0.78, pixel.lum), smoothstep(0.045, 0.17, pixel.chroma));
    return {
      r: Math.min(1, pixel.r * line * 0.92 + tint.r * 0.34),
      g: Math.min(1, pixel.g * line * 0.92 + tint.g * 0.34),
      b: Math.min(1, pixel.b * line * 0.92 + tint.b * 0.34)
    };
  }

  const detailMix = 0.35 + pixel.detail * 0.55;
  return {
    r: Math.min(1, pixel.r * detailMix + tint.r * (0.22 + pixel.chroma * 0.12)),
    g: Math.min(1, pixel.g * detailMix + tint.g * (0.22 + pixel.chroma * 0.12)),
    b: Math.min(1, pixel.b * detailMix + tint.b * (0.22 + pixel.chroma * 0.12))
  };
}

function estimateBackgroundColor(data, width, height) {
  const samples = [
    [0, 0],
    [width - 1, 0],
    [0, height - 1],
    [width - 1, height - 1],
    [Math.floor(width * 0.5), 0],
    [Math.floor(width * 0.5), height - 1],
    [0, Math.floor(height * 0.5)],
    [width - 1, Math.floor(height * 0.5)]
  ];
  const color = { r: 0, g: 0, b: 0 };
  for (const [x, y] of samples) {
    const offset = (y * width + x) * 4;
    color.r += data[offset] / 255;
    color.g += data[offset + 1] / 255;
    color.b += data[offset + 2] / 255;
  }
  color.r /= samples.length;
  color.g /= samples.length;
  color.b /= samples.length;
  return color;
}

function colorDistance(a, b) {
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

function edgeAt(data, width, height, x, y) {
  const center = luminanceAt(data, width, x, y);
  const right = luminanceAt(data, width, Math.min(width - 1, x + 1), y);
  const down = luminanceAt(data, width, x, Math.min(height - 1, y + 1));
  return Math.min(1, (Math.abs(center - right) + Math.abs(center - down)) * 3.4);
}

function luminanceAt(data, width, x, y) {
  const offset = (y * width + x) * 4;
  return (data[offset] * 0.2126 + data[offset + 1] * 0.7152 + data[offset + 2] * 0.0722) / 255;
}

function seededRandom(n) {
  return THREE.MathUtils.euclideanModulo(Math.sin(n * 12.9898) * 43758.5453, 1);
}
