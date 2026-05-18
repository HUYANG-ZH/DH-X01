import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { inflateSync } from 'node:zlib';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'screenshots');
const port = Number(process.env.PORT || 4173);
const width = Number(process.env.WIDTH || 1280);
const height = Number(process.env.HEIGHT || 720);
const stage = process.argv[2] || 'stage1';
const chromePath =
  process.env.CHROME_PATH ||
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const stageSets = {
  stage1: [
    { time: 0.0, name: 'opening', checks: ['visible', 'warm', 'centerGlow'] },
    { time: 1.8, name: 'low-camera-placeholder', checks: ['visible', 'warm'] },
    { time: 3.5, name: 'rebuild', checks: ['visible', 'warm', 'wide'] }
  ],
  stage2: [
    { time: 1.8, name: 'tunnel-1', checks: ['visible', 'warm', 'sideBlocks'] },
    { time: 18.5, name: 'tunnel-2', checks: ['visible', 'green', 'sideBlocks', 'bright'] }
  ],
  stage3: [
    { time: 5.8, name: 'funnel-birth', checks: ['visible', 'warm', 'vertical'] },
    { time: 7.4, name: 'inverted-cone', checks: ['visible', 'red', 'vertical'] },
    { time: 9.5, name: 'red-column', checks: ['visible', 'red', 'vertical'] }
  ],
  stage4: [
    { time: 12.5, name: 'violet-stem-canopy', checks: ['visible', 'violet', 'vertical'] },
    { time: 14.0, name: 'quiet-thin-stem', checks: ['visible', 'violet', 'thinCenter'] },
    { time: 16.4, name: 'cyan-canopy', checks: ['visible', 'cyan', 'wide'] }
  ],
  stage5: [
    { time: 0.0, name: 'accept-00-opening', checks: ['visible', 'warm', 'centerGlow'] },
    { time: 1.8, name: 'accept-018-tunnel1', checks: ['visible', 'warm', 'sideBlocks'] },
    { time: 5.8, name: 'accept-058-funnel', checks: ['visible', 'warm', 'vertical'] },
    { time: 7.4, name: 'accept-074-cone', checks: ['visible', 'red', 'vertical'] },
    { time: 9.5, name: 'accept-095-column', checks: ['visible', 'red', 'vertical'] },
    { time: 12.5, name: 'accept-125-stem-canopy', checks: ['visible', 'violet', 'vertical'] },
    { time: 14.0, name: 'accept-140-quiet', checks: ['visible', 'violet', 'thinCenter'] },
    { time: 16.4, name: 'accept-164-cyan', checks: ['visible', 'cyan', 'wide'] },
    { time: 18.5, name: 'accept-185-tunnel2', checks: ['visible', 'green', 'sideBlocks', 'bright'] },
    { time: 20.8, name: 'accept-208-return', checks: ['visible', 'green', 'wide'] }
  ],
  frames1: [
    { time: 0.55, name: 'frame-1-born', checks: ['visible', 'photoFrame', 'brightFrame'] },
    { time: 0.95, name: 'frame-1-full', checks: ['visible', 'photoFrame', 'brightFrame'] },
    { time: 3.9, name: 'frame-1-shrink', checks: ['visible', 'photoFrame'] }
  ],
  frames2: [
    { time: 5.25, name: 'frame-2-born', checks: ['visible', 'photoFrame', 'brightFrame'] },
    { time: 6.1, name: 'frame-2-full', checks: ['visible', 'photoFrame', 'brightFrame'] },
    { time: 7.85, name: 'frame-2-shrink', checks: ['visible', 'photoFrame'] }
  ],
  frames3: [
    { time: 9.25, name: 'frame-3-born', checks: ['visible', 'photoFrame', 'brightFrame'] },
    { time: 10.2, name: 'frame-3-full', checks: ['visible', 'photoFrame', 'brightFrame'] },
    { time: 11.85, name: 'frame-3-shrink', checks: ['visible', 'photoFrame'] }
  ],
  frames4: [
    { time: 13.05, name: 'frame-4-born', checks: ['visible', 'photoFrame', 'brightFrame'] },
    { time: 14.0, name: 'frame-4-full', checks: ['visible', 'photoFrame', 'brightFrame'] },
    { time: 15.75, name: 'frame-4-shrink', checks: ['visible', 'photoFrame'] }
  ],
  frames5: [
    { time: 16.25, name: 'frame-5-born', checks: ['visible', 'photoFrame', 'brightFrame'] },
    { time: 17.1, name: 'frame-5-full', checks: ['visible', 'photoFrame', 'brightFrame'] },
    { time: 19.55, name: 'frame-5-shrink', checks: ['visible', 'photoFrame'] }
  ],
  framesAll: [
    { time: 0.95, name: 'all-frame-1', checks: ['visible', 'photoFrame', 'brightFrame'] },
    { time: 6.1, name: 'all-frame-2', checks: ['visible', 'photoFrame', 'brightFrame'] },
    { time: 10.2, name: 'all-frame-3', checks: ['visible', 'photoFrame', 'brightFrame'] },
    { time: 14.0, name: 'all-frame-4', checks: ['visible', 'photoFrame', 'brightFrame'] },
    { time: 17.1, name: 'all-frame-5', checks: ['visible', 'photoFrame', 'brightFrame'] }
  ]
};

await fs.mkdir(outDir, { recursive: true });

const server = await startServer();
let chrome;
try {
  chrome = spawn(chromePath, [
    '--headless=new',
    '--disable-gpu=false',
    '--use-angle=default',
    '--allow-file-access-from-files',
    '--remote-debugging-port=9222',
    `--window-size=${width},${height}`,
    '--hide-scrollbars',
    '--no-first-run',
    '--no-default-browser-check',
    'about:blank'
  ], { stdio: ['ignore', 'ignore', 'ignore'] });

  await waitForJson('http://127.0.0.1:9222/json/version', 10000);
  const targets = stageSets[stage];
  if (!targets) throw new Error(`Unknown stage "${stage}"`);

  const results = [];
  for (const target of targets) {
    const result = await captureTarget(target);
    results.push(result);
    console.log(formatResult(result));
  }

  const failed = results.filter((result) => !result.ok);
  if (failed.length > 0) {
    process.exitCode = 1;
    console.error(`Visual check failed for ${failed.map((item) => item.name).join(', ')}`);
  }
} finally {
  chrome?.kill();
  server.close();
}

async function startServer() {
  const mime = new Map([
    ['.html', 'text/html; charset=utf-8'],
    ['.js', 'text/javascript; charset=utf-8'],
    ['.mjs', 'text/javascript; charset=utf-8'],
    ['.css', 'text/css; charset=utf-8'],
    ['.json', 'application/json; charset=utf-8'],
    ['.glsl', 'text/plain; charset=utf-8']
  ]);

  const server = http.createServer(async (req, res) => {
    const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
    const target = path.normalize(path.join(root, urlPath === '/' ? '/index.html' : urlPath));
    if (!target.startsWith(root)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }

    try {
      const data = await fs.readFile(target);
      res.writeHead(200, {
        'Content-Type': mime.get(path.extname(target).toLowerCase()) || 'application/octet-stream',
        'Cache-Control': 'no-store'
      });
      res.end(data);
    } catch {
      res.writeHead(404);
      res.end('Not found');
    }
  });

  server.listen(port, '127.0.0.1');
  await once(server, 'listening');
  return server;
}

async function captureTarget(target) {
  const page = await createPage(`http://127.0.0.1:${port}/?t=${target.time}&hud=0`);
  const ws = page.webSocketDebuggerUrl;
  const client = await createCdpClient(ws);

  try {
    await client.call('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: false
    });
    await client.call('Page.enable');
    await client.call('Runtime.enable');
    await client.call('Page.navigate', { url: `http://127.0.0.1:${port}/?t=${target.time}&hud=0` });
    await client.waitFor('Page.loadEventFired', 10000);
    await waitForReady(client);
    const shot = await client.call('Page.captureScreenshot', { format: 'png', fromSurface: true });
    const fileName = `${stage}-${target.name}-${String(target.time).replace('.', '_')}s.png`;
    const filePath = path.join(outDir, fileName);
    const buffer = Buffer.from(shot.data, 'base64');
    await fs.writeFile(filePath, buffer);

    const metrics = analyzePng(buffer);
    const checkResults = target.checks.map((check) => [check, runCheck(check, metrics)]);
    return {
      ...target,
      path: filePath,
      metrics,
      checks: checkResults,
      ok: checkResults.every(([, ok]) => ok)
    };
  } finally {
    client.close();
  }
}

async function createPage(url) {
  const response = await fetch('http://127.0.0.1:9222/json/new?' + encodeURIComponent(url), {
    method: 'PUT'
  });
  return response.json();
}

async function waitForReady(client) {
  const deadline = Date.now() + 10000;
  while (Date.now() < deadline) {
    const result = await client.call('Runtime.evaluate', {
      expression: 'window.__VORTEX_READY__ === true',
      returnByValue: true
    });
    if (result.result.value === true) return;
    await sleep(120);
  }
  throw new Error('Timed out waiting for __VORTEX_READY__');
}

function createCdpClient(wsUrl) {
  const socket = new WebSocket(wsUrl);
  let id = 1;
  const pending = new Map();
  const listeners = new Map();

  socket.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      const { resolve, reject } = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) reject(new Error(message.error.message));
      else resolve(message.result || {});
      return;
    }

    const queue = listeners.get(message.method);
    if (queue?.length) queue.shift()(message.params || {});
  });

  return new Promise((resolve, reject) => {
    socket.addEventListener('open', () => {
      resolve({
        call(method, params = {}) {
          const callId = id++;
          socket.send(JSON.stringify({ id: callId, method, params }));
          return new Promise((resolveCall, rejectCall) => {
            pending.set(callId, { resolve: resolveCall, reject: rejectCall });
          });
        },
        waitFor(method, timeout = 5000) {
          return new Promise((resolveWait, rejectWait) => {
            const timer = setTimeout(() => rejectWait(new Error(`Timed out waiting for ${method}`)), timeout);
            const queue = listeners.get(method) || [];
            queue.push((params) => {
              clearTimeout(timer);
              resolveWait(params);
            });
            listeners.set(method, queue);
          });
        },
        close() {
          socket.close();
        }
      });
    });
    socket.addEventListener('error', reject);
  });
}

function analyzePng(buffer) {
  const decoded = decodePng(buffer);
  const { pixels, width: w, height: h } = decoded;
  let brightPixels = 0;
  let nonBlackPixels = 0;
  let totalBrightness = 0;
  let maxBrightness = 0;
  let redScore = 0;
  let greenScore = 0;
  let blueScore = 0;
  let warmScore = 0;
  let violetScore = 0;
  let cyanScore = 0;
  let centerBrightness = 0;
  let centerCount = 0;
  let leftBrightness = 0;
  let rightBrightness = 0;
  let midBrightness = 0;
  let topBrightness = 0;
  let bottomBrightness = 0;
  let centralNonBlack = 0;
  let centralBright = 0;
  let centralColorVariance = 0;

  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const offset = (y * w + x) * 4;
      const r = pixels[offset];
      const g = pixels[offset + 1];
      const b = pixels[offset + 2];
      const brightness = (r + g + b) / 3;
      totalBrightness += brightness;
      maxBrightness = Math.max(maxBrightness, brightness);
      if (brightness > 10) nonBlackPixels += 1;
      if (brightness > 70) brightPixels += 1;

      redScore += Math.max(0, r - Math.max(g, b) * 0.72);
      greenScore += Math.max(0, g - Math.max(r, b) * 0.62);
      blueScore += Math.max(0, b - Math.max(r, g) * 0.62);
      warmScore += Math.max(0, r + g * 0.75 - b * 1.1);
      violetScore += Math.max(0, r * 0.65 + b - g * 1.12);
      cyanScore += Math.max(0, g * 0.8 + b - r * 1.05);

      const nx = (x / w) * 2 - 1;
      const ny = (y / h) * 2 - 1;
      const center = Math.sqrt(nx * nx + ny * ny);
      if (center < 0.28) {
        centerBrightness += brightness;
        centerCount += 1;
      }
      if (Math.abs(nx) < 0.58 && Math.abs(ny) < 0.5) {
        if (brightness > 18) centralNonBlack += 1;
        if (brightness > 105) centralBright += 1;
        centralColorVariance += Math.abs(r - g) + Math.abs(g - b) + Math.abs(b - r);
      }
      if (x < w * 0.28) leftBrightness += brightness;
      else if (x > w * 0.72) rightBrightness += brightness;
      else midBrightness += brightness;

      if (y < h * 0.4) topBrightness += brightness;
      if (y > h * 0.6) bottomBrightness += brightness;
    }
  }

  const pixelCount = w * h;
  return {
    width: w,
    height: h,
    nonBlackRatio: nonBlackPixels / pixelCount,
    brightRatio: brightPixels / pixelCount,
    avgBrightness: totalBrightness / pixelCount,
    maxBrightness,
    redScore: redScore / pixelCount,
    greenScore: greenScore / pixelCount,
    blueScore: blueScore / pixelCount,
    warmScore: warmScore / pixelCount,
    violetScore: violetScore / pixelCount,
    cyanScore: cyanScore / pixelCount,
    centerBrightness: centerBrightness / Math.max(1, centerCount),
    leftBrightness: leftBrightness / (pixelCount * 0.28),
    rightBrightness: rightBrightness / (pixelCount * 0.28),
    midBrightness: midBrightness / (pixelCount * 0.44),
    topBrightness: topBrightness / (pixelCount * 0.4),
    bottomBrightness: bottomBrightness / (pixelCount * 0.4)
    ,
    centralNonBlackRatio: centralNonBlack / (pixelCount * 0.58 * 0.5),
    centralBrightRatio: centralBright / (pixelCount * 0.58 * 0.5),
    centralColorVariance: centralColorVariance / Math.max(1, pixelCount * 0.58 * 0.5)
  };
}

function runCheck(check, metrics) {
  switch (check) {
    case 'visible':
      return metrics.nonBlackRatio > 0.012 && metrics.maxBrightness > 45;
    case 'bright':
      return metrics.brightRatio > 0.012 || metrics.maxBrightness > 150;
    case 'warm':
      return metrics.warmScore > metrics.blueScore * 0.75;
    case 'red':
      return metrics.redScore > 4.5 || metrics.warmScore > metrics.cyanScore * 1.1;
    case 'green':
      return metrics.greenScore > 1.8 || metrics.cyanScore > metrics.warmScore * 0.7;
    case 'violet':
      return metrics.violetScore > metrics.greenScore * 0.75 || metrics.blueScore > metrics.greenScore;
    case 'cyan':
      return metrics.cyanScore > metrics.warmScore * 0.55;
    case 'centerGlow':
      return metrics.centerBrightness > metrics.avgBrightness * 1.25;
    case 'sideBlocks':
      return metrics.leftBrightness + metrics.rightBrightness > metrics.midBrightness * 0.48;
    case 'vertical':
      return Math.abs(metrics.topBrightness - metrics.bottomBrightness) > metrics.avgBrightness * 0.2 ||
        metrics.centerBrightness > metrics.avgBrightness * 1.2;
    case 'thinCenter':
      return metrics.centerBrightness > metrics.avgBrightness * 1.1 && metrics.nonBlackRatio < 0.22;
    case 'wide':
      return metrics.nonBlackRatio > 0.018;
    case 'photoFrame':
      return metrics.centralNonBlackRatio > 0.16 && metrics.centralColorVariance > 10;
    case 'brightFrame':
      return metrics.centralBrightRatio > 0.035 || metrics.centerBrightness > metrics.avgBrightness * 1.1;
    default:
      return true;
  }
}

function formatResult(result) {
  const rel = path.relative(root, result.path);
  const checks = result.checks.map(([name, ok]) => `${name}:${ok ? 'ok' : 'fail'}`).join(' ');
  const m = result.metrics;
  return [
    `${result.ok ? 'PASS' : 'FAIL'} ${stage}/${result.name} ${result.time}s -> ${rel}`,
    `  ${checks}`,
    `  nonBlack=${m.nonBlackRatio.toFixed(4)} bright=${m.brightRatio.toFixed(4)} avg=${m.avgBrightness.toFixed(2)} max=${m.maxBrightness.toFixed(1)} warm=${m.warmScore.toFixed(2)} green=${m.greenScore.toFixed(2)} cyan=${m.cyanScore.toFixed(2)} violet=${m.violetScore.toFixed(2)} frame=${m.centralNonBlackRatio.toFixed(3)}/${m.centralBrightRatio.toFixed(3)}`
  ].join('\n');
}

function decodePng(buffer) {
  if (buffer.toString('ascii', 1, 4) !== 'PNG') throw new Error('Not a PNG');
  let offset = 8;
  let width = 0;
  let height = 0;
  let channels = 4;
  const idat = [];

  while (offset < buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.toString('ascii', offset + 4, offset + 8);
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    const data = buffer.subarray(dataStart, dataEnd);

    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      const bitDepth = data[8];
      const colorType = data[9];
      if (bitDepth !== 8 || (colorType !== 2 && colorType !== 6)) {
        throw new Error(`Unsupported PNG bitDepth=${bitDepth} colorType=${colorType}`);
      }
      channels = colorType === 6 ? 4 : 3;
    } else if (type === 'IDAT') {
      idat.push(data);
    } else if (type === 'IEND') {
      break;
    }
    offset = dataEnd + 4;
  }

  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const pixels = Buffer.alloc(width * height * 4);
  let src = 0;
  let prev = Buffer.alloc(stride);

  for (let y = 0; y < height; y += 1) {
    const filter = raw[src++];
    const row = Buffer.from(raw.subarray(src, src + stride));
    src += stride;
    unfilter(row, prev, filter, channels);
    for (let x = 0; x < width; x += 1) {
      const rowOffset = x * channels;
      const pixelOffset = (y * width + x) * 4;
      pixels[pixelOffset] = row[rowOffset];
      pixels[pixelOffset + 1] = row[rowOffset + 1];
      pixels[pixelOffset + 2] = row[rowOffset + 2];
      pixels[pixelOffset + 3] = channels === 4 ? row[rowOffset + 3] : 255;
    }
    prev = row;
  }

  return { width, height, pixels };
}

function unfilter(row, prev, filter, bpp) {
  for (let i = 0; i < row.length; i += 1) {
    const left = i >= bpp ? row[i - bpp] : 0;
    const up = prev[i] || 0;
    const upLeft = i >= bpp ? prev[i - bpp] || 0 : 0;
    let value = row[i];
    if (filter === 1) value += left;
    else if (filter === 2) value += up;
    else if (filter === 3) value += Math.floor((left + up) / 2);
    else if (filter === 4) value += paeth(left, up, upLeft);
    row[i] = value & 255;
  }
}

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

async function waitForJson(url, timeout) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url);
      if (response.ok) return response.json();
    } catch {
      // keep polling
    }
    await sleep(150);
  }
  throw new Error(`Timed out waiting for ${url}`);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
