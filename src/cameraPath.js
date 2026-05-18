import * as THREE from 'three';
import { interpolateKeyframes, lerp } from './utils/easing.js';

const positionFrames = [
  { time: 0.0, value: [0, 58, 105] },
  { time: 0.9, value: [0, 55, 95] },
  { time: 1.0, value: [0, 7, 95] },
  { time: 1.8, value: [-4, 6, 75] },
  { time: 2.4, value: [-10, 7, 55] },
  { time: 3.5, value: [10, 34, 85] },
  { time: 5.2, value: [14, 45, 92] },
  { time: 6.8, value: [8, 36, 85] },
  { time: 8.8, value: [0, 23, 82] },
  { time: 10.5, value: [-8, 18, 92] },
  { time: 12.4, value: [0, 18, 118] },
  { time: 13.8, value: [0, 16, 125] },
  { time: 15.8, value: [8, 20, 105] },
  { time: 17.2, value: [4, 17, 82] },
  { time: 18.2, value: [0, 7, 72] },
  { time: 18.7, value: [8, 6, 55] },
  { time: 19.2, value: [5, 8, 50] },
  { time: 20.3, value: [0, 42, 92] },
  { time: 21.7, value: [0, 58, 105] }
];

const lookFrames = [
  { time: 0.0, value: [0, -2, 0] },
  { time: 0.9, value: [0, -2, 0] },
  { time: 1.0, value: [0, 1, 0] },
  { time: 1.8, value: [0, 0, -18] },
  { time: 2.4, value: [0, 0, -22] },
  { time: 3.5, value: [0, -2, 0] },
  { time: 5.2, value: [0, -6, 0] },
  { time: 6.8, value: [0, -24, 0] },
  { time: 8.8, value: [0, -34, 0] },
  { time: 10.5, value: [0, -28, 0] },
  { time: 12.4, value: [0, -26, 0] },
  { time: 13.8, value: [0, -24, 0] },
  { time: 15.8, value: [0, -18, 0] },
  { time: 17.2, value: [0, -8, -12] },
  { time: 18.2, value: [0, 1, -24] },
  { time: 18.7, value: [0, 1, -45] },
  { time: 19.2, value: [0, 0, -30] },
  { time: 20.3, value: [0, -2, 0] },
  { time: 21.7, value: [0, -2, 0] }
];

const scratchPosition = new THREE.Vector3();
const scratchLook = new THREE.Vector3();
const scratchUp = new THREE.Vector3();

function lerpVectorArray(a, b, t) {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

function shakeOffset(time, amount) {
  scratchUp.set(
    Math.sin(time * 29.1) * amount,
    Math.sin(time * 35.7 + 1.7) * amount * 0.55,
    Math.cos(time * 25.3) * amount
  );
  return scratchUp;
}

export function applyCameraPath(camera, time, timelineState) {
  const position = interpolateKeyframes(positionFrames, time, lerpVectorArray);
  const look = interpolateKeyframes(lookFrames, time, lerpVectorArray);

  scratchPosition.fromArray(position);
  scratchLook.fromArray(look);

  const shake = shakeOffset(time, timelineState.cameraShake || 0);
  camera.position.copy(scratchPosition).add(shake);
  camera.lookAt(scratchLook);
}
