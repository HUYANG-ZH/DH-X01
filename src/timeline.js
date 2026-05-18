import { config } from './config.js';
import { clamp, lerp, smoothstep, windowInOut } from './utils/easing.js';

export function getLoopTime(seconds) {
  return ((seconds % config.duration) + config.duration) % config.duration;
}

export function getTimelineState(seconds) {
  const t = getLoopTime(seconds);

  const tunnel1 = windowInOut(t, config.tunnelFirstStart, config.tunnelFirstPeakStart, config.tunnelFirstPeakEnd, config.tunnelFirstEnd);
  const tunnel2 = windowInOut(t, config.tunnelSecondStart, config.tunnelSecondPeakStart, config.tunnelSecondPeakEnd, config.tunnelSecondEnd);
  const tunnelWeight = clamp(tunnel1 + tunnel2);

  const funnelWeight = windowInOut(t, 5.2, 6.55, 7.75, 8.4);
  const columnWeight = windowInOut(t, 7.8, 9.35, 11.15, 12.0);
  const thinStemWeight = windowInOut(t, 11.35, 12.75, 15.45, 16.25);
  const canopyWeight = windowInOut(t, 10.55, 12.2, 17.35, 18.15);
  const greenReturnWeight = smoothstep(19.2, 20.6, t) * (1 - smoothstep(21.55, 21.7, t));

  const nonFlat = clamp(
    funnelWeight * 0.85 +
      columnWeight * 0.9 +
      thinStemWeight * 0.75 +
      canopyWeight * 0.55 +
      tunnelWeight * 0.12
  );
  const flatWeight = clamp(1 - nonFlat + greenReturnWeight * 0.8);

  const prepareCompression = smoothstep(2.4, 5.2, t) * (1 - smoothstep(5.2, 6.1, t));
  const calmWeight = windowInOut(t, 12.9, 13.2, 14.25, 14.55);

  const bloomStrength =
    config.bloomBase +
    tunnel1 * (config.bloomTunnel1 - config.bloomBase) +
    tunnel2 * (config.bloomTunnel2 - config.bloomBase) +
    columnWeight * 0.18 +
    thinStemWeight * 0.18;

  const exposure =
    config.exposureBase +
    tunnel1 * 0.05 +
    tunnel2 * 0.1 +
    columnWeight * 0.18 +
    greenReturnWeight * 0.12;

  const phase = getPhaseName(t);

  return {
    time: t,
    phase,
    flatWeight,
    tunnelWeight,
    tunnel1,
    tunnel2,
    funnelWeight,
    columnWeight,
    thinStemWeight,
    canopyWeight,
    greenReturnWeight,
    prepareCompression,
    calmWeight,
    bloomStrength,
    exposure: lerp(config.exposureBase, config.exposureMax, clamp((exposure - config.exposureBase) / 0.5)),
    cameraShake:
      tunnel1 * config.cameraShakeTunnel1 +
      tunnel2 * config.cameraShakeTunnel2 +
      (1 - tunnelWeight) * config.cameraShakeNormal
  };
}

function getPhaseName(t) {
  if (t < 0.95) return 'opening vortex';
  if (t < 2.8) return 'low tunnel 1';
  if (t < 5.2) return 'vortex rebuild';
  if (t < 6.6) return 'funnel birth';
  if (t < 8.0) return 'inverted cone';
  if (t < 11.5) return 'red column';
  if (t < 13.0) return 'thin stem rising';
  if (t < 14.4) return 'quiet violet stem';
  if (t < 17.0) return 'blue canopy flow';
  if (t < 18.2) return 'canopy descent';
  if (t < 19.5) return 'low tunnel 2';
  if (t < 20.3) return 'tunnel exit';
  return 'green return';
}
