import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { AfterimagePass } from 'three/addons/postprocessing/AfterimagePass.js';
import { config } from './config.js';
import { getLoopTime, getTimelineState } from './timeline.js';
import { applyCameraPath } from './cameraPath.js';
import { createTunnelBlocks } from './tunnelBlocks.js';
import { createImageFrameLayer, updateImageFrameLayer } from './imageFrames.js';

const app = document.querySelector('#app');
const hud = document.querySelector('#hud');
const hudTime = document.querySelector('#hudTime');
const hudPhase = document.querySelector('#hudPhase');
const hudStats = document.querySelector('#hudStats');

const params = new URLSearchParams(window.location.search);
const fixedTimeParam = params.get('t');
const fixedTime = fixedTimeParam === null ? null : Number(fixedTimeParam);
const showHud = params.get('hud') !== '0';
hud.hidden = !showHud;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);
scene.fog = new THREE.FogExp2(0x000000, 0.008);

const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 260);

const renderer = new THREE.WebGLRenderer({
  antialias: false,
  alpha: false,
  powerPreference: 'high-performance'
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = config.exposureBase;
app.appendChild(renderer.domElement);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));

const bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), config.bloomBase, 0.48, 0.1);
composer.addPass(bloomPass);

const afterimagePass = new AfterimagePass(0.86);
composer.addPass(afterimagePass);

const [particleVertex, particleFragment] = await Promise.all([
  fetch('./src/shaders/particleVertex.glsl').then((response) => response.text()),
  fetch('./src/shaders/particleFragment.glsl').then((response) => response.text())
]);

const particleMaterial = new THREE.ShaderMaterial({
  vertexShader: particleVertex,
  fragmentShader: particleFragment,
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  uniforms: {
    uTime: { value: 0 },
    uDuration: { value: config.duration },
    uFlatWeight: { value: 1 },
    uTunnelWeight: { value: 0 },
    uFunnelWeight: { value: 0 },
    uColumnWeight: { value: 0 },
    uThinStemWeight: { value: 0 },
    uCanopyWeight: { value: 0 },
    uGreenReturnWeight: { value: 0 },
    uPrepareCompression: { value: 0 },
    uCalmWeight: { value: 0 },
    uMaxRadius: { value: config.maxRadius },
    uFadeRadiusStart: { value: config.fadeRadiusStart },
    uFadeRadiusEnd: { value: config.fadeRadiusEnd },
    uPointSizeBase: { value: config.pointSizeBase },
    uPointSizeMin: { value: config.pointSizeMin },
    uPointSizeMax: { value: config.pointSizeMax },
    uOuterSpinSpeed: { value: config.outerSpinSpeed },
    uInnerSpinExtra: { value: config.innerSpinExtra },
    uRadialCompressFlat: { value: config.radialCompressFlat },
    uRadialCompressPrepare: { value: config.radialCompressPrepare },
    uGroundWaveAmp: { value: config.groundWaveAmp },
    uGroundWaveFreqX: { value: config.groundWaveFreqX },
    uGroundWaveFreqZ: { value: config.groundWaveFreqZ },
    uFunnelDepth: { value: config.funnelDepth },
    uFunnelThroatRadius: { value: config.funnelThroatRadius },
    uFunnelOuterRetain: { value: config.funnelOuterRetain },
    uFunnelTwist: { value: config.funnelTwist },
    uFunnelNoiseAmp: { value: config.funnelNoiseAmp },
    uColumnRadiusMin: { value: config.columnRadiusMin },
    uColumnRadiusMax: { value: config.columnRadiusMax },
    uColumnDepth: { value: config.columnDepth },
    uColumnSpinSpeed: { value: config.columnSpinSpeed },
    uColumnTwistByY: { value: config.columnTwistByY },
    uColumnNoiseAmp: { value: config.columnNoiseAmp },
    uThinStemRadiusMin: { value: config.thinStemRadiusMin },
    uThinStemRadiusMax: { value: config.thinStemRadiusMax },
    uThinStemDepth: { value: config.thinStemDepth },
    uThinStemSpinSpeed: { value: config.thinStemSpinSpeed },
    uCanopyRadiusMin: { value: config.canopyRadiusMin },
    uCanopyRadiusMax: { value: config.canopyRadiusMax },
    uCanopyYMin: { value: config.canopyYMin },
    uCanopyYMax: { value: config.canopyYMax },
    uCanopyCurveStrength: { value: config.canopyCurveStrength },
    uCanopySpinSpeed: { value: config.canopySpinSpeed },
    uCanopyTurbulence: { value: config.canopyTurbulence }
  }
});

const particles = createParticleSystem();
particles.renderOrder = 0;
scene.add(particles);

const tunnelBlocks = await createTunnelBlocks();
scene.add(tunnelBlocks);

const imageFrameLayer = await createImageFrameLayer();
scene.add(imageFrameLayer.group);

const startMs = performance.now();
let frameCount = 0;
let lastHudUpdate = 0;

function createParticleSystem() {
  const total = config.gridSize * config.gridSize;
  const geometry = new THREE.BufferGeometry();
  const basePositions = new Float32Array(total * 3);
  const random = new Float32Array(total);
  const scale = new Float32Array(total);
  const type = new Float32Array(total);
  const colorSeed = new Float32Array(total);
  const phase = new Float32Array(total);

  let index = 0;
  for (let ix = 0; ix < config.gridSize; ix += 1) {
    for (let iz = 0; iz < config.gridSize; iz += 1) {
      const x = (ix - config.gridSize / 2) * config.gridSpacing;
      const z = (iz - config.gridSize / 2) * config.gridSpacing;
      const seed = seededRandom(ix * 9176 + iz * 131.13);
      const seed2 = seededRandom(seed * 891.7 + ix);
      const seed3 = seededRandom(seed2 * 311.1 + iz);

      basePositions[index * 3] = x;
      basePositions[index * 3 + 1] = 0;
      basePositions[index * 3 + 2] = z;
      random[index] = seed;
      scale[index] = 0.65 + seed2 * 1.2;
      type[index] =
        seed3 < 0.4 ? seed3 * 0.35 : seed3 < 0.78 ? 0.45 + seed3 * 0.25 : 0.82 + seed3 * 0.18;
      colorSeed[index] = seededRandom(seed * 17.4 + seed2 * 9.1);
      phase[index] = seed3 * Math.PI * 2;
      index += 1;
    }
  }

  geometry.setAttribute('position', new THREE.BufferAttribute(basePositions, 3));
  geometry.setAttribute('aBasePosition', new THREE.BufferAttribute(basePositions, 3));
  geometry.setAttribute('aRandom', new THREE.BufferAttribute(random, 1));
  geometry.setAttribute('aScale', new THREE.BufferAttribute(scale, 1));
  geometry.setAttribute('aType', new THREE.BufferAttribute(type, 1));
  geometry.setAttribute('aColorSeed', new THREE.BufferAttribute(colorSeed, 1));
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 130);

  return new THREE.Points(geometry, particleMaterial);
}

function seededRandom(n) {
  return THREE.MathUtils.euclideanModulo(Math.sin(n * 12.9898) * 43758.5453, 1);
}

function updateUniforms(state) {
  const uniforms = particleMaterial.uniforms;
  uniforms.uTime.value = state.time;
  uniforms.uFlatWeight.value = state.flatWeight;
  uniforms.uTunnelWeight.value = state.tunnelWeight;
  uniforms.uFunnelWeight.value = state.funnelWeight;
  uniforms.uColumnWeight.value = state.columnWeight;
  uniforms.uThinStemWeight.value = state.thinStemWeight;
  uniforms.uCanopyWeight.value = state.canopyWeight;
  uniforms.uGreenReturnWeight.value = state.greenReturnWeight;
  uniforms.uPrepareCompression.value = state.prepareCompression;
  uniforms.uCalmWeight.value = state.calmWeight;

  tunnelBlocks.material.uniforms.uTime.value = state.time;
  tunnelBlocks.material.uniforms.uTunnel1.value = state.tunnel1;
  tunnelBlocks.material.uniforms.uTunnel2.value = state.tunnel2;

  bloomPass.strength = state.bloomStrength;
  bloomPass.radius = 0.38 + state.tunnelWeight * 0.08;
  bloomPass.threshold = 0.11;
  renderer.toneMappingExposure = state.exposure;
  afterimagePass.uniforms.damp.value = fixedTime === null ? 0.82 + state.tunnelWeight * 0.03 : 0.0;
}

function updateHud(time, state) {
  if (!showHud || performance.now() - lastHudUpdate < 120) return;
  lastHudUpdate = performance.now();
  hudTime.textContent = `t ${time.toFixed(2)}s / ${config.duration}s`;
  hudPhase.textContent = `phase ${state.phase}`;
  hudStats.textContent = `particles ${config.particleCount.toLocaleString('en-US')}`;
}

function render(now) {
  const elapsed = fixedTime === null ? (now - startMs) / 1000 : fixedTime;
  const time = getLoopTime(elapsed);
  const state = getTimelineState(time);
  updateUniforms(state);
  applyCameraPath(camera, time, state);
  updateImageFrameLayer(imageFrameLayer, time, camera);
  updateHud(time, state);
  composer.render();
  frameCount += 1;

  if (fixedTime === null) {
    requestAnimationFrame(render);
  } else if (frameCount < 6) {
    requestAnimationFrame(render);
  } else {
    window.__VORTEX_READY__ = true;
  }
}

function handleResize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
  composer.setSize(width, height);
  bloomPass.setSize(width, height);
}

window.addEventListener('resize', handleResize);
window.__VORTEX_CONFIG__ = config;
requestAnimationFrame(render);
