import { mkdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const assetRoot = join(root, 'apps', 'mobile', 'assets');
const storeRoot = join(root, 'store-assets');
const palette = {
  navy: '#0B1030',
  purple: '#1A0F3D',
  gold: '#F2C14E',
  red: '#E53935',
  blue: '#2475D5',
  green: '#219B59',
  yellow: '#E8AC16',
  white: '#F5F7FF',
};

function colorBytes(hex) {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function createCanvas(width, height, topColor = palette.navy, bottomColor = palette.purple) {
  const data = Buffer.alloc(width * height * 4);
  const top = colorBytes(topColor);
  const bottom = colorBytes(bottomColor);
  for (let y = 0; y < height; y += 1) {
    const ratio = height > 1 ? y / (height - 1) : 0;
    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * 4;
      for (let channel = 0; channel < 3; channel += 1) {
        data[offset + channel] = Math.round(top[channel] + (bottom[channel] - top[channel]) * ratio);
      }
      data[offset + 3] = 255;
    }
  }
  return { width, height, data };
}

function blendPixel(canvas, x, y, color, alpha = 1) {
  const px = Math.round(x);
  const py = Math.round(y);
  if (px < 0 || py < 0 || px >= canvas.width || py >= canvas.height) return;
  const offset = (py * canvas.width + px) * 4;
  const source = colorBytes(color);
  const amount = Math.max(0, Math.min(1, alpha));
  for (let channel = 0; channel < 3; channel += 1) {
    canvas.data[offset + channel] = Math.round(
      canvas.data[offset + channel] * (1 - amount) + source[channel] * amount,
    );
  }
}

function roundedRect(canvas, x, y, width, height, radius, fill, stroke, strokeWidth = 1) {
  const left = Math.floor(x);
  const top = Math.floor(y);
  const right = Math.ceil(x + width);
  const bottom = Math.ceil(y + height);
  const innerRadius = Math.max(0, radius - strokeWidth);
  for (let py = top; py < bottom; py += 1) {
    for (let px = left; px < right; px += 1) {
      const dx = Math.max(x + radius - px, 0, px - (x + width - radius));
      const dy = Math.max(y + radius - py, 0, py - (y + height - radius));
      if (dx * dx + dy * dy > radius * radius) continue;
      const innerX = Math.max(x + radius - px, 0, px - (x + width - radius));
      const innerY = Math.max(y + radius - py, 0, py - (y + height - radius));
      const inInner = px >= x + strokeWidth && px < x + width - strokeWidth &&
        py >= y + strokeWidth && py < y + height - strokeWidth &&
        innerX * innerX + innerY * innerY <= innerRadius * innerRadius;
      blendPixel(canvas, px, py, inInner ? fill : stroke, 1);
    }
  }
}

function line(canvas, x1, y1, x2, y2, color, thickness = 1, alpha = 1) {
  const dx = Math.abs(x2 - x1);
  const dy = Math.abs(y2 - y1);
  const steps = Math.max(1, Math.ceil(Math.max(dx, dy)));
  const radius = Math.max(0, Math.floor(thickness / 2));
  for (let step = 0; step <= steps; step += 1) {
    const ratio = step / steps;
    const x = Math.round(x1 + (x2 - x1) * ratio);
    const y = Math.round(y1 + (y2 - y1) * ratio);
    for (let oy = -radius; oy <= radius; oy += 1) {
      for (let ox = -radius; ox <= radius; ox += 1) {
        blendPixel(canvas, x + ox, y + oy, color, alpha);
      }
    }
  }
}

function circle(canvas, cx, cy, radius, fill, stroke, strokeWidth = 1) {
  const left = Math.floor(cx - radius);
  const right = Math.ceil(cx + radius);
  const top = Math.floor(cy - radius);
  const bottom = Math.ceil(cy + radius);
  for (let y = top; y <= bottom; y += 1) {
    for (let x = left; x <= right; x += 1) {
      const distance = Math.hypot(x - cx, y - cy);
      if (distance <= radius) {
        blendPixel(canvas, x, y, distance >= radius - strokeWidth ? stroke : fill);
      }
    }
  }
}

function drawRotatedCard(canvas, cx, cy, width, height, angle, fill, stroke, thickness) {
  const halfWidth = width / 2;
  const halfHeight = height / 2;
  const extentX = Math.ceil(Math.abs(halfWidth * Math.cos(angle)) + Math.abs(halfHeight * Math.sin(angle)));
  const extentY = Math.ceil(Math.abs(halfWidth * Math.sin(angle)) + Math.abs(halfHeight * Math.cos(angle)));
  const corner = Math.min(width, height) * 0.12;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  for (let y = Math.floor(cy - extentY); y <= cy + extentY; y += 1) {
    for (let x = Math.floor(cx - extentX); x <= cx + extentX; x += 1) {
      const dx = (x - cx) * cos + (y - cy) * sin;
      const dy = -(x - cx) * sin + (y - cy) * cos;
      const ax = Math.max(Math.abs(dx) - (halfWidth - corner), 0);
      const ay = Math.max(Math.abs(dy) - (halfHeight - corner), 0);
      if (ax * ax + ay * ay > corner * corner) continue;
      const edge = Math.abs(dx) > halfWidth - thickness || Math.abs(dy) > halfHeight - thickness ||
        ax * ax + ay * ay > Math.max(0, corner - thickness) ** 2;
      blendPixel(canvas, x, y, edge ? stroke : fill);
    }
  }
}

function drawEmblem(canvas, cx, cy, size) {
  const cardWidth = size * 0.49;
  const cardHeight = size * 0.68;
  drawRotatedCard(canvas, cx - size * 0.15, cy + size * 0.035, cardWidth, cardHeight, -0.2, palette.blue, palette.gold, size * 0.025);
  drawRotatedCard(canvas, cx + size * 0.15, cy + size * 0.035, cardWidth, cardHeight, 0.2, palette.red, palette.gold, size * 0.025);
  drawRotatedCard(canvas, cx, cy, cardWidth, cardHeight, 0, palette.navy, palette.gold, size * 0.032);
  roundedRect(
    canvas,
    cx - cardWidth * 0.36,
    cy - cardHeight * 0.39,
    cardWidth * 0.72,
    cardHeight * 0.78,
    size * 0.045,
    palette.purple,
    palette.gold,
    size * 0.012,
  );
  const mark = [
    [cx - size * 0.105, cy - size * 0.12],
    [cx + size * 0.095, cy - size * 0.17],
    [cx + size * 0.11, cy - size * 0.015],
    [cx - size * 0.095, cy + size * 0.045],
    [cx - size * 0.09, cy + size * 0.17],
    [cx + size * 0.105, cy + size * 0.11],
  ];
  for (let index = 0; index < mark.length - 1; index += 1) {
    line(canvas, ...mark[index], ...mark[index + 1], palette.gold, Math.max(2, size * 0.035));
  }
  const dotRadius = size * 0.028;
  [
    [-0.145, -0.245, palette.red],
    [0.145, -0.245, palette.blue],
    [-0.145, 0.245, palette.green],
    [0.145, 0.245, palette.yellow],
  ].forEach(([dx, dy, color]) => {
    circle(canvas, cx + size * dx, cy + size * dy, dotRadius, color, palette.white, Math.max(1, size * 0.006));
  });
}

function addTexture(canvas) {
  for (let y = 12; y < canvas.height; y += 37) {
    for (let x = (y * 17) % 31; x < canvas.width; x += 43) {
      blendPixel(canvas, x, y, palette.white, 0.075);
    }
  }
}

const crcTable = new Uint32Array(256);
for (let index = 0; index < crcTable.length; index += 1) {
  let value = index;
  for (let bit = 0; bit < 8; bit += 1) {
    value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  }
  crcTable[index] = value >>> 0;
}

function crc32(data) {
  let crc = 0xffffffff;
  for (const byte of data) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type, payload) {
  const name = Buffer.from(type, 'ascii');
  const length = Buffer.alloc(4);
  length.writeUInt32BE(payload.length);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(Buffer.concat([name, payload])));
  return Buffer.concat([length, name, payload, checksum]);
}

function writePng(filePath, width, height, rgbaBuffer) {
  if (rgbaBuffer.length !== width * height * 4) {
    throw new Error(`Invalid RGBA buffer for ${width}x${height}`);
  }
  const scanlines = Buffer.alloc(height * (width * 4 + 1));
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (width * 4 + 1);
    scanlines[rowStart] = 0;
    rgbaBuffer.copy(scanlines, rowStart + 1, y * width * 4, (y + 1) * width * 4);
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 6;
  header[10] = 0;
  header[11] = 0;
  header[12] = 0;
  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', header),
    pngChunk('IDAT', deflateSync(scanlines)),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
  mkdirSync(dirname(filePath), { recursive: true });
  writeFileSync(filePath, png);
}

function makeIcon(width, height, safeZone = 1) {
  const canvas = createCanvas(width, height);
  addTexture(canvas);
  const emblemSize = Math.min(width, height) * 0.72 * safeZone;
  drawEmblem(canvas, width / 2, height / 2, emblemSize);
  return canvas;
}

function makeSplash(width, height) {
  const canvas = createCanvas(width, height);
  addTexture(canvas);
  const emblemSize = width * 0.54;
  drawEmblem(canvas, width / 2, height * 0.46, emblemSize);
  const lineWidth = width * 0.34;
  const centerY = height * 0.68;
  line(canvas, width / 2 - lineWidth / 2, centerY, width / 2 + lineWidth / 2, centerY, palette.gold, Math.max(2, width * 0.008));
  const stripeWidth = width * 0.42;
  [palette.red, palette.blue, palette.green, palette.yellow].forEach((color, index) => {
    roundedRect(canvas, width / 2 - stripeWidth / 2 + index * stripeWidth / 4, centerY + height * 0.034, stripeWidth / 4, height * 0.014, height * 0.008, color, color, 0);
  });
  return canvas;
}

function makeFeatureGraphic(width, height) {
  const canvas = createCanvas(width, height);
  addTexture(canvas);
  drawEmblem(canvas, width * 0.31, height * 0.48, height * 0.77);
  const left = width * 0.59;
  const stripeWidth = width * 0.27;
  [palette.red, palette.blue, palette.green, palette.yellow].forEach((color, index) => {
    roundedRect(canvas, left, height * (0.32 + index * 0.12), stripeWidth * (1 - index * 0.1), height * 0.055, height * 0.028, color, color, 0);
  });
  line(canvas, left, height * 0.82, width * 0.9, height * 0.82, palette.gold, height * 0.012);
  return canvas;
}

function writeWav(filePath, samplesFloat, sampleRate = 22050) {
  const pcm = Buffer.alloc(samplesFloat.length * 2);
  for (let index = 0; index < samplesFloat.length; index += 1) {
    const sample = Math.max(-1, Math.min(1, samplesFloat[index]));
    pcm.writeInt16LE(Math.round(sample * 32767), index * 2);
  }
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcm.length, 40);
  mkdirSync(dirname(filePath), { recursive: true });
  writeFileSync(filePath, Buffer.concat([header, pcm]));
}

function tone(duration, startHz, endHz = startHz, amplitude = 0.28) {
  const sampleRate = 22050;
  const length = Math.round(duration * sampleRate);
  const samples = new Float32Array(length);
  let phase = 0;
  for (let index = 0; index < length; index += 1) {
    const progress = length > 1 ? index / (length - 1) : 0;
    const frequency = startHz + (endHz - startHz) * progress;
    const fadeIn = Math.min(1, progress * 18);
    const fadeOut = Math.min(1, (1 - progress) * 12);
    const envelope = Math.min(fadeIn, fadeOut);
    samples[index] = Math.sin(phase) * amplitude * envelope;
    phase += (2 * Math.PI * frequency) / sampleRate;
  }
  return samples;
}

function sequence(duration, notes, amplitude = 0.26) {
  const sampleRate = 22050;
  const length = Math.round(duration * sampleRate);
  const samples = new Float32Array(length);
  const noteLength = Math.floor(length / notes.length);
  let phase = 0;
  for (let index = 0; index < length; index += 1) {
    const noteIndex = Math.min(notes.length - 1, Math.floor(index / noteLength));
    const within = (index % noteLength) / noteLength;
    const fade = Math.min(1, within * 12, (1 - within) * 9);
    samples[index] = Math.sin(phase) * amplitude * fade;
    phase += (2 * Math.PI * notes[noteIndex]) / sampleRate;
  }
  return samples;
}

function noiseSweep(duration, startHz, endHz) {
  const samples = tone(duration, startHz, endHz, 0.2);
  let seed = 0x51e5;
  for (let index = 0; index < samples.length; index += 1) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const noise = ((seed / 0xffffffff) * 2 - 1) * 0.045;
    samples[index] += noise * Math.min(1, index / 300, (samples.length - index) / 700);
  }
  return samples;
}

function generateAudio() {
  const errorTone = tone(0.16, 180, 180, 0.22);
  for (let index = 0; index < errorTone.length; index += 1) {
    errorTone[index] += Math.sin(index * 0.45) * 0.06 *
      Math.min(1, index / 200, (errorTone.length - index) / 300);
  }
  const sounds = {
    click: tone(0.04, 880),
    play: tone(0.09, 660, 880),
    draw: tone(0.08, 440, 520),
    flip: noiseSweep(0.07, 300, 600),
    skip: tone(0.12, 500, 300),
    reverse: sequence(0.18, [400, 700, 400]),
    storm: tone(0.35, 200, 600, 0.3),
    shesh: sequence(0.28, [880, 1100, 1320]),
    win: sequence(0.55, [523, 659, 784, 1046], 0.3),
    error: errorTone,
  };
  for (const [name, samples] of Object.entries(sounds)) {
    writeWav(join(assetRoot, 'audio', `${name}.wav`), samples);
  }
}

const outputs = [
  [join(assetRoot, 'icon.png'), 1024, 1024, makeIcon(1024, 1024, 1)],
  [join(assetRoot, 'adaptive-icon.png'), 1024, 1024, makeIcon(1024, 1024, 0.82)],
  [join(assetRoot, 'splash.png'), 1284, 2778, makeSplash(1284, 2778)],
  [join(assetRoot, 'favicon.png'), 48, 48, makeIcon(48, 48, 1)],
  [join(storeRoot, 'icon-512.png'), 512, 512, makeIcon(512, 512, 1)],
  [join(storeRoot, 'feature-graphic-1024x500.png'), 1024, 500, makeFeatureGraphic(1024, 500)],
];

for (const [filePath, width, height, canvas] of outputs) {
  writePng(filePath, width, height, canvas.data);
}
generateAudio();

const generatedFiles = outputs.map(([filePath]) => filePath).concat(
  Object.keys({
    click: true,
    play: true,
    draw: true,
    flip: true,
    skip: true,
    reverse: true,
    storm: true,
    shesh: true,
    win: true,
    error: true,
  }).map((name) => join(assetRoot, 'audio', `${name}.wav`)),
);
for (const filePath of generatedFiles) {
  console.log(`${filePath.slice(root.length + 1)} (${statSync(filePath).size} bytes)`);
}
