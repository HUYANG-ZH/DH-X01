export function clamp(value, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}

export function smoothstep(edge0, edge1, value) {
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function smootherstep(edge0, edge1, value) {
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

export function windowInOut(t, fadeInStart, fadeInEnd, fadeOutStart, fadeOutEnd) {
  return smoothstep(fadeInStart, fadeInEnd, t) * (1.0 - smoothstep(fadeOutStart, fadeOutEnd, t));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function interpolateKeyframes(frames, time, lerpValue = lerp) {
  if (time <= frames[0].time) return frames[0].value;
  const last = frames[frames.length - 1];
  if (time >= last.time) return last.value;

  let index = 0;
  while (index < frames.length - 1 && time > frames[index + 1].time) index += 1;

  const a = frames[index];
  const b = frames[index + 1];
  const span = Math.max(0.0001, b.time - a.time);
  const t = smootherstep(0, 1, (time - a.time) / span);
  return lerpValue(a.value, b.value, t);
}
