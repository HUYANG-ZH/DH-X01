import * as THREE from 'three';
import { config } from './config.js';

export async function createTunnelBlocks() {
  const [vertexShader, fragmentShader] = await Promise.all([
    fetch('./src/shaders/tunnelVertex.glsl').then((response) => response.text()),
    fetch('./src/shaders/tunnelFragment.glsl').then((response) => response.text())
  ]);

  const geometry = new THREE.InstancedBufferGeometry();
  const base = new THREE.BoxGeometry(1, 1, 1, 1, 1, 1);
  geometry.index = base.index;
  geometry.attributes.position = base.attributes.position;
  geometry.attributes.normal = base.attributes.normal;

  const count = config.tunnelBlockCount;
  const instanceBase = new Float32Array(count * 3);
  const instanceScale = new Float32Array(count * 3);
  const instanceAngle = new Float32Array(count);
  const instanceSpeed = new Float32Array(count);
  const instanceLane = new Float32Array(count);
  const instanceRandom = new Float32Array(count);
  const instanceColorSeed = new Float32Array(count);

  for (let i = 0; i < count; i += 1) {
    const r0 = seededRandom(i * 3.117);
    const r1 = seededRandom(i * 9.431 + 10.0);
    const r2 = seededRandom(i * 15.913 + 20.0);
    const r3 = seededRandom(i * 28.741 + 30.0);
    const r4 = seededRandom(i * 37.12 + 40.0);
    const r5 = seededRandom(i * 51.33 + 50.0);
    const side = r0 < 0.5 ? 0 : 1;

    instanceBase[i * 3] = Math.pow(r1, 1.12);
    instanceBase[i * 3 + 1] = config.tunnelYMin + Math.pow(r2, 1.45) * (config.tunnelYMax - config.tunnelYMin + 4.0);
    instanceBase[i * 3 + 2] = r3;

    instanceScale[i * 3] = 0.35 + r2 * 1.85;
    instanceScale[i * 3 + 1] = 0.12 + Math.pow(r4, 1.4) * 0.95;
    instanceScale[i * 3 + 2] = 3.5 + Math.pow(r5, 0.75) * 12.5;
    instanceAngle[i] = (side === 0 ? -0.09 : 0.09) + (r3 - 0.5) * 0.74;
    instanceSpeed[i] = config.tunnelSpeedMin + Math.pow(r4, 0.65) * (config.tunnelSpeedMax - config.tunnelSpeedMin);
    instanceLane[i] = side;
    instanceRandom[i] = r5;
    instanceColorSeed[i] = seededRandom(i * 71.7 + 60.0);
  }

  geometry.setAttribute('instanceBase', new THREE.InstancedBufferAttribute(instanceBase, 3));
  geometry.setAttribute('instanceScale', new THREE.InstancedBufferAttribute(instanceScale, 3));
  geometry.setAttribute('instanceAngle', new THREE.InstancedBufferAttribute(instanceAngle, 1));
  geometry.setAttribute('instanceSpeed', new THREE.InstancedBufferAttribute(instanceSpeed, 1));
  geometry.setAttribute('instanceLane', new THREE.InstancedBufferAttribute(instanceLane, 1));
  geometry.setAttribute('instanceRandom', new THREE.InstancedBufferAttribute(instanceRandom, 1));
  geometry.setAttribute('instanceColorSeed', new THREE.InstancedBufferAttribute(instanceColorSeed, 1));
  geometry.instanceCount = count;
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 8, -62), 210);

  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uTunnel1: { value: 0 },
      uTunnel2: { value: 0 },
      uZNear: { value: config.tunnelZNear },
      uZFar: { value: config.tunnelZFar },
      uSecondScaleMultiplier: { value: config.tunnelSecondScaleMultiplier }
    }
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.renderOrder = 10;
  mesh.frustumCulled = false;
  return mesh;
}

function seededRandom(n) {
  return THREE.MathUtils.euclideanModulo(Math.sin(n * 12.9898) * 43758.5453, 1);
}
