import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import * as simpleIcons from 'simple-icons';
import subsetFont from 'subset-font';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(__dirname, 'config.json');
const DATA_PATH = path.join(__dirname, 'data', 'github.json');
const CARDS_DIR = path.join(__dirname, 'cards');
const README_PATH = path.join(ROOT_DIR, 'README.md');
const FONT_DIR = path.join(ROOT_DIR, 'node_modules', '@fontsource', 'jetbrains-mono', 'files');

const FONT_400_PATH = path.join(FONT_DIR, 'jetbrains-mono-latin-400-normal.woff2');
const FONT_700_PATH = path.join(FONT_DIR, 'jetbrains-mono-latin-700-normal.woff2');

// Custom minimal SVG paths for icons not present in newer simple-icons releases
const CUSTOM_ICONS = {
  linkedin:
    'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z',
  globe:
    'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm7.93 9h-3.02a15.3 15.3 0 0 0-1.22-5.05A8.03 8.03 0 0 1 19.93 11zM12 4.04c.96 1.24 1.77 3.24 2.13 5.96H9.87c.36-2.72 1.17-4.72 2.13-5.96zM8.31 5.95A15.3 15.3 0 0 0 7.09 11H4.07a8.03 8.03 0 0 1 4.24-5.05zM4.07 13h3.02a15.3 15.3 0 0 0 1.22 5.05A8.03 8.03 0 0 1 4.07 13zm7.93 6.96c-.96-1.24-1.77-3.24-2.13-5.96h4.26c-.36 2.72-1.17 4.72-2.13 5.96zm3.69-1.91A15.3 15.3 0 0 0 16.91 13h3.02a8.03 8.03 0 0 1-4.24 5.05z',
  code:
    'M8.7 15.9 4.8 12l3.9-3.9L7.3 6.7 2 12l5.3 5.3 1.4-1.4zm6.6 0 3.9-3.9-3.9-3.9 1.4-1.4L22 12l-5.3 5.3-1.4-1.4z',
  mail:
    'M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 4.24-8 5-8-5V6l8 5 8-5v2.24z',
};

// 5x7 pixel font for header name (uppercase A-Z, digits 0-9, space, hyphen, dot)
const PIXEL_FONT = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '10000', '11110', '00001', '00001', '11110'],
  '6': ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function shortHash(text) {
  return crypto.createHash('sha1').update(text).digest('hex').slice(0, 7);
}

function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function getIconPath(key) {
  if (!key) return CUSTOM_ICONS.code;
  if (simpleIcons[key]?.path) return simpleIcons[key].path;
  if (CUSTOM_ICONS[key]) return CUSTOM_ICONS[key];
  return CUSTOM_ICONS.code;
}

function wrapText(text, maxChars, maxLines = 3) {
  const words = text.trim().split(/\s+/);
  const lines = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (candidate.length <= maxChars) {
      line = candidate;
    } else {
      if (line) lines.push(line);
      line = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  if (lines.length === maxLines) {
    const used = lines.join(' ').split(/\s+/).length;
    if (used < words.length) {
      const last = lines[maxLines - 1];
      lines[maxLines - 1] = last.length > maxChars - 1 ? `${last.slice(0, maxChars - 1)}…` : `${last}…`;
    }
  }
  return lines;
}

function truncateText(text, maxChars) {
  if (text.length <= maxChars) return text;
  return `${text.slice(0, maxChars - 1).trimEnd()}…`;
}

function formatDateShort(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

function formatRange(start, end) {
  if (!start || !end) return 'no active run';
  if (start === end) return formatDateShort(start);
  return `${formatDateShort(start)} – ${formatDateShort(end)}`;
}

// Deterministic sample data used only when profile/data/github.json is absent
function buildSampleData(username) {
  const rng = seededRandom(42);
  const today = new Date();
  const weeks = [];
  const start = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
  start.setUTCDate(start.getUTCDate() - (52 * 7 + start.getUTCDay()));

  let total = 0;
  for (let w = 0; w < 53; w += 1) {
    const days = [];
    for (let d = 0; d < 7; d += 1) {
      const cur = new Date(start);
      cur.setUTCDate(start.getUTCDate() + w * 7 + d);
      if (cur > today) break;
      const inLongest = w >= 28 && w <= 30 && !(w === 30 && d > 2);
      const r = rng();
      let level = 0;
      let count = 0;
      if (inLongest) {
        level = 1 + Math.floor(rng() * 4);
        count = level * 2 + 1;
      } else if (r > 0.56) {
        level = r > 0.9 ? 4 : r > 0.8 ? 3 : r > 0.69 ? 2 : 1;
        count = level * 2;
      }
      total += count;
      days.push({ date: cur.toISOString().slice(0, 10), count, level });
    }
    if (days.length) weeks.push(days);
  }

  return {
    isSample: true,
    username,
    stats: { commits: 248, prs: 14, issues: 9, stars: 18, repos: 8, followers: 12 },
    languages: [
      { name: 'Python', pct: 46, color: '#3572A5' },
      { name: 'TypeScript', pct: 28, color: '#3178c6' },
      { name: 'HTML', pct: 14, color: '#e34c26' },
      { name: 'CSS', pct: 7, color: '#663399' },
      { name: 'JavaScript', pct: 5, color: '#f1e05a' },
    ],
    calendar: { totalContributions: total, weeks },
    streaks: {
      current: { count: 4, start: weeks.at(-1)?.[0]?.date ?? null, end: weeks.at(-1)?.at(-1)?.date ?? null },
      longest: { count: 17, start: weeks[28]?.[0]?.date ?? null, end: weeks[30]?.[2]?.date ?? null },
    },
  };
}

const font400Buf = await fs.readFile(FONT_400_PATH);
const font700Buf = await fs.readFile(FONT_700_PATH);

async function buildFontCss(text, needBold = true) {
  const unique = [...new Set(`${text} -./:%0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ`)].join('');
  const s400 = await subsetFont(font400Buf, unique, { targetFormat: 'woff2' });
  let css = `@font-face{font-family:'JBMono';font-style:normal;font-weight:400;font-display:block;src:url(data:font/woff2;base64,${s400.toString('base64')}) format('woff2');}`;
  if (needBold) {
    const s700 = await subsetFont(font700Buf, unique, { targetFormat: 'woff2' });
    css += `@font-face{font-family:'JBMono';font-style:normal;font-weight:700;font-display:block;src:url(data:font/woff2;base64,${s700.toString('base64')}) format('woff2');}`;
  }
  return css;
}

function wrapSvg({ width, height, title, theme, extraCss = '', textForFont = '', body }) {
  return buildFontCss(textForFont).then((fontCss) => {
    const baseCss = `
${fontCss}
* { box-sizing: border-box; }
.mono { font-family: 'JBMono', ui-monospace, SFMono-Regular, Menlo, monospace; }
.card-bg { fill: ${theme.card}; stroke: ${theme.border}; stroke-width: 1.5; }
.primary { fill: ${theme.text}; }
.secondary { fill: ${theme.secondary}; }
.accent { fill: ${theme.squares[3]}; }
${extraCss}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation: none !important;
    transition: none !important;
  }
}
`.trim();

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}">
  <title>${esc(title)}</title>
  <style><![CDATA[
${baseCss}
  ]]></style>
  <rect class="card-bg" x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="14"/>
  ${body}
</svg>
`;
  });
}

function sampleBadge(x, y, theme) {
  return `
  <g transform="translate(${x}, ${y})">
    <rect x="0" y="0" width="84" height="20" rx="5" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1"/>
    <text class="mono secondary" x="42" y="13.5" font-size="9.5" text-anchor="middle">Sample data</text>
  </g>`;
}

function cardHeaderBar(width, label, cmd, rightText, theme, isSample = false) {
  const sampleX = rightText ? width - 196 : width - 116;
  return `
  <rect x="28" y="24" width="11" height="11" rx="2.5" fill="${theme.squares[3]}"/>
  <text class="mono primary" x="47" y="34" font-size="13.5" font-weight="700">${esc(label)}</text>
  ${cmd ? `<text class="mono secondary" x="${58 + label.length * 8.4 + 10}" y="34" font-size="12">${esc(cmd)}</text>` : ''}
  ${isSample ? sampleBadge(sampleX, 19, theme) : ''}
  ${rightText ? `<text class="mono secondary" x="${width - 28}" y="34" font-size="11.5" text-anchor="end">${esc(rightText)}</text>` : ''}
  <line x1="28" y1="49" x2="${width - 28}" y2="49" stroke="${theme.border}" stroke-width="1"/>`;
}

// Load and quantize portrait to 40x40 grid with 7 accent shades
async function loadPortraitGrid(avatarPath) {
  const fallbackPath = path.join(ROOT_DIR, 'profile', 'avatar.jpg');
  let imgPath = path.resolve(ROOT_DIR, avatarPath || 'profile/avatar.png');
  try {
    await fs.access(imgPath);
  } catch {
    imgPath = fallbackPath;
  }

  const size = 40;
  const { data, info } = await sharp(imgPath)
    .resize(size, size, { fit: 'cover', position: 'north' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const cells = [];
  let hasAlpha = false;
  for (let i = 0; i < data.length; i += info.channels) {
    if (data[i + 3] < 200) {
      hasAlpha = true;
      break;
    }
  }

  // Sample corner average as background reference if JPEG / opaque background
  const cornerIdx = [0, size - 1, size * (size - 1), size * size - 1];
  let bgR = 0, bgG = 0, bgB = 0;
  for (const idx of cornerIdx) {
    bgR += data[idx * info.channels];
    bgG += data[idx * info.channels + 1];
    bgB += data[idx * info.channels + 2];
  }
  bgR /= 4; bgG /= 4; bgB /= 4;

  const fgLum = [];
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const i = (y * size + x) * info.channels;
      const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
      const dist = Math.hypot(r - bgR, g - bgG, b - bgB);
      const isBg = hasAlpha ? a < 100 : dist < 34;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      cells.push({ x, y, isBg, lum });
      if (!isBg) fgLum.push(lum);
    }
  }

  // Stretch foreground luminance using 4th–96th percentile so features stay crisp
  fgLum.sort((a, b) => a - b);
  const pLow = fgLum[Math.floor(fgLum.length * 0.04)] ?? 0;
  const pHigh = fgLum[Math.floor(fgLum.length * 0.96)] ?? 255;
  const span = Math.max(1, pHigh - pLow);

  return cells.map((cell) => {
    if (cell.isBg) return { x: cell.x, y: cell.y, shade: -1 };
    const norm = Math.max(0, Math.min(1, (cell.lum - pLow) / span));
    // Slight gamma lift so facial midtones separate clearly from hair/sunglasses
    const shaped = Math.pow(norm, 0.85);
    const shade = Math.min(6, Math.max(0, Math.floor(shaped * 7)));
    return { x: cell.x, y: cell.y, shade };
  });
}

// 1. HEADER CARD (1280x420)
async function renderHeader(config, theme, mode, portraitCells) {
  const W = 1280, H = 420;
  const name = (config.header.name || config.username).toUpperCase().slice(0, 8);
  const role = config.header.role;
  const location = config.header.location;
  const handle = `github.com/${config.username}`;

  // Portrait 40x40 on left
  const pPitch = 8.9, pSize = 7.3, pX0 = 36, pY0 = 32;
  const portraitRects = [];
  for (const c of portraitCells) {
    const cx = (pX0 + c.x * pPitch).toFixed(1);
    const cy = (pY0 + c.y * pPitch).toFixed(1);
    if (c.shade < 0) {
      portraitRects.push(
        `<rect x="${cx}" y="${cy}" width="${pSize}" height="${pSize}" rx="1.6" fill="${theme.squares[0]}" opacity="0.48"/>`
      );
    } else {
      // Light mode: dark features (low lum = shade 0) -> deepest ink (index 6)
      // Dark mode: bright skin (high lum = shade 6) -> brightest coral (index 6)
      const colorIdx = mode === 'light' ? 6 - c.shade : c.shade;
      const fill = theme.portrait[colorIdx];
      const diag = (c.x + c.y) / 78;
      const wave = Math.floor(diag * 7);
      portraitRects.push(
        `<rect class="pw pw-${wave}" x="${cx}" y="${cy}" width="${pSize}" height="${pSize}" rx="1.6" fill="${fill}"/>`
      );
    }
  }

  // Name 5x7 pixel font matrix on right
  const letterW = 5, letterH = 7, gapCols = 1;
  const wordCols = name.length * letterW + Math.max(0, name.length - 1) * gapCols;
  const padX = 2, padY = 2;
  const gridCols = wordCols + padX * 2;
  const gridRows = letterH + padY * 2;
  const areaX = 434, areaW = 806;
  const nPitch = Math.min(15.2, Math.floor((areaW / gridCols) * 10) / 10);
  const nSize = +(nPitch * 0.82).toFixed(1);
  const gridW = gridCols * nPitch;
  const nX0 = areaX + (areaW - gridW) / 2;
  const nY0 = 96;

  const isLetter = Array.from({ length: gridRows }, () => Array(gridCols).fill(false));
  for (let i = 0; i < name.length; i += 1) {
    const ch = name[i];
    const glyph = PIXEL_FONT[ch] || PIXEL_FONT[' '];
    const colBase = padX + i * (letterW + gapCols);
    for (let r = 0; r < letterH; r += 1) {
      for (let c = 0; c < letterW; c += 1) {
        if (glyph[r][c] === '1') {
          isLetter[padY + r][colBase + c] = true;
        }
      }
    }
  }

  const rng = seededRandom(1337);
  const nameRects = [];
  const bgDimColors = mode === 'dark' ? ['#1E0D0D', '#2A1111', '#381314'] : ['#F4E7E2', '#EED9D3', '#E8CBC4'];
  const letterLit = mode === 'dark' ? '#FF4D52' : '#D91218';
  const letterPeak = mode === 'dark' ? '#FF7578' : '#9A0B10';
  const letterAlt = mode === 'dark' ? '#E1141A' : '#E1141A';

  for (let r = 0; r < gridRows; r += 1) {
    for (let c = 0; c < gridCols; c += 1) {
      const rx = (nX0 + c * nPitch).toFixed(1);
      const ry = (nY0 + r * nPitch).toFixed(1);
      if (isLetter[r][c]) {
        const colBucket = Math.min(7, Math.floor((c / gridCols) * 8));
        const fill = r <= 1 ? letterPeak : r >= 7 ? letterAlt : letterLit;
        nameRects.push(
          `<rect class="nm nm-${colBucket}" x="${rx}" y="${ry}" width="${nSize}" height="${nSize}" rx="2.4" fill="${fill}"/>`
        );
      } else {
        const rnd = rng();
        const fill = rnd > 0.85 ? bgDimColors[2] : rnd > 0.45 ? bgDimColors[1] : bgDimColors[0];
        nameRects.push(
          `<rect x="${rx}" y="${ry}" width="${nSize}" height="${nSize}" rx="2.4" fill="${fill}" opacity="${mode === 'dark' ? '0.9' : '0.8'}"/>`
        );
      }
    }
  }

  const sweepClipId = `hdr-clip-${mode}`;
  const gradId = `hdr-sweep-${mode}`;
  const gridH = gridRows * nPitch;

  const extraCss = `
.pw { transform-box: fill-box; transform-origin: center; }
${Array.from({ length: 8 }, (_, i) => {
    const t0 = 1 + i * 1.4;
    const t1 = t0 + 6;
    return `.pw-${i} { animation: pPop 12s cubic-bezier(0.22,1,0.36,1) infinite; animation-delay: ${((i * 0.04)).toFixed(2)}s; }`;
  }).join('\n')}
@keyframes pPop {
  0% { opacity: 0.12; transform: scale(0.4); }
  10% { opacity: 1; transform: scale(1.06); }
  15%, 86% { opacity: 1; transform: scale(1); }
  94%, 100% { opacity: 0.12; transform: scale(0.4); }
}
.nm { transform-box: fill-box; transform-origin: center; }
${Array.from({ length: 8 }, (_, i) => {
    const s = 4 + i * 1.6;
    const e = s + 6;
    return `@keyframes nm${i} {
  0%, ${s}% { fill: ${theme.squares[1]}; opacity: 0.38; transform: scale(0.75); }
  ${e}% { opacity: 1; transform: scale(1.08); }
  ${e + 4}%, 85% { opacity: 1; transform: scale(1); }
  93%, 100% { fill: ${theme.squares[1]}; opacity: 0.38; transform: scale(0.75); }
}
.nm-${i} { animation: nm${i} 12s ease-out infinite; }`;
  }).join('\n')}
.sweep { opacity: 0; animation: sweepMove 12s ease-in-out infinite; }
@keyframes sweepMove {
  0%, 26% { transform: translateX(-220px); opacity: 0; }
  30% { opacity: 0.55; }
  52% { opacity: 0.55; }
  58%, 100% { transform: translateX(${(gridW + 220).toFixed(0)}px); opacity: 0; }
}
.hdr-sub { animation: fadeHold 12s ease-out infinite; }
@keyframes fadeHold {
  0%, 10% { opacity: 0; transform: translateY(6px); }
  22%, 86% { opacity: 1; transform: translateY(0); }
  94%, 100% { opacity: 0; transform: translateY(6px); }
}
`;

  const roleY = Math.round(nY0 + gridH + 46);
  const body = `
  <defs>
    <clipPath id="${sweepClipId}">
      <rect x="${nX0.toFixed(1)}" y="${nY0.toFixed(1)}" width="${gridW.toFixed(1)}" height="${gridH.toFixed(1)}" rx="6"/>
    </clipPath>
    <linearGradient id="${gradId}" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0"/>
      <stop offset="50%" stop-color="${mode === 'dark' ? '#FFD7D8' : '#FFFFFF'}" stop-opacity="${mode === 'dark' ? '0.45' : '0.6'}"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
    </linearGradient>
  </defs>

  <!-- Left 40x40 portrait frame -->
  <rect x="${pX0 - 8}" y="${pY0 - 8}" width="${(40 * pPitch + 16).toFixed(1)}" height="${(40 * pPitch + 16).toFixed(1)}" rx="10" fill="${mode === 'dark' ? '#0D0607' : '#F6ECE4'}" stroke="${theme.border}" stroke-width="1"/>
  ${portraitRects.join('')}

  <!-- Right top micro status bar -->
  <rect x="${nX0.toFixed(1)}" y="52" width="10" height="10" rx="2" fill="${theme.squares[3]}"/>
  <text class="mono secondary" x="${(nX0 + 18).toFixed(1)}" y="61" font-size="12">${esc(handle)}</text>
  <text class="mono secondary" x="${(nX0 + gridW).toFixed(1)}" y="61" font-size="11.5" text-anchor="end">40×40 px · README.md</text>
  <line x1="${nX0.toFixed(1)}" y1="74" x2="${(nX0 + gridW).toFixed(1)}" y2="74" stroke="${theme.border}" stroke-width="1"/>

  <!-- Name pixel grid -->
  ${nameRects.join('')}
  <g clip-path="url(#${sweepClipId})">
    <g transform="translate(${nX0.toFixed(1)}, ${(nY0 - 10).toFixed(1)}) skewX(-18)">
      <rect class="sweep" x="0" y="0" width="140" height="${(gridH + 20).toFixed(1)}" fill="url(#${gradId})"/>
    </g>
  </g>

  <!-- Role & location -->
  <g class="hdr-sub">
    <text class="mono primary" x="${nX0.toFixed(1)}" y="${roleY}" font-size="19" font-weight="700">${esc(role)}</text>
    <text class="mono secondary" x="${nX0.toFixed(1)}" y="${roleY + 30}" font-size="13.5">${esc(location)}</text>
    <g transform="translate(${(nX0 + gridW - 176).toFixed(1)}, ${roleY + 15})">
      <rect x="0" y="0" width="176" height="24" rx="5" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1"/>
      <rect x="10" y="8" width="8" height="8" rx="1.5" fill="${theme.squares[3]}"/>
      <text class="mono secondary" x="26" y="15.5" font-size="10.5">open to opportunities</text>
    </g>
  </g>
`;

  return wrapSvg({
    width: W,
    height: H,
    title: `${name} — ${role}, ${location}`,
    theme,
    extraCss,
    textForFont: `${handle} ${role} ${location} 40×40 px · README.md open to opportunities`,
    body,
  });
}

// 2. ABOUT CARD (git log --graph)
async function renderAbout(config, theme) {
  const W = 1280;
  const rows = config.about;
  const rowH = 44;
  const startY = 82;
  const H = startY + rows.length * rowH + 24;
  const lineLen = (rows.length - 1) * rowH;
  const branchX = 48;

  const items = rows.map((entry, idx) => {
    const y = startY + idx * rowH;
    const hash = shortHash(`${entry.message}|${entry.date}`);
    const isHead = idx === 0;
    const msg = truncateText(entry.message, isHead ? 72 : 84);
    const delay = (idx * 0.25).toFixed(2);
    const pill = isHead
      ? `<g transform="translate(154, ${y - 12})"><rect x="0" y="0" width="118" height="21" rx="4" fill="${theme.squares[0]}" stroke="${theme.squares[3]}" stroke-width="1"/><text class="mono accent" x="59" y="14" font-size="10.5" font-weight="700" text-anchor="middle">HEAD → main</text></g>`
      : '';
    const msgX = isHead ? 286 : 154;

    return `
  <g class="commit commit-${idx}" style="animation-delay:${delay}s">
    <rect x="${branchX - 6}" y="${y - 6}" width="12" height="12" rx="3" fill="${isHead ? theme.squares[4] : theme.squares[3]}" stroke="${theme.card}" stroke-width="2"/>
    <text class="mono accent" x="78" y="${y + 4.5}" font-size="13" font-weight="700">${hash}</text>
    ${pill}
    <text class="mono primary" x="${msgX}" y="${y + 4.5}" font-size="13.5">${esc(msg)}</text>
    <text class="mono secondary" x="${W - 32}" y="${y + 4.5}" font-size="12" text-anchor="end">${esc(entry.date)}</text>
  </g>`;
  });

  const extraCss = `
.branch-line {
  stroke-dasharray: ${lineLen};
  stroke-dashoffset: 0;
  animation: drawBranch 12.5s ease-out infinite;
}
@keyframes drawBranch {
  0% { stroke-dashoffset: ${lineLen}; }
  22%, 86% { stroke-dashoffset: 0; }
  94%, 100% { stroke-dashoffset: ${lineLen}; }
}
.commit { animation: cIn 12.5s ease-out infinite; }
@keyframes cIn {
  0% { opacity: 0; transform: translateX(-8px); }
  12%, 86% { opacity: 1; transform: translateX(0); }
  94%, 100% { opacity: 0; transform: translateX(-8px); }
}
`;

  const body = `
  ${cardHeaderBar(W, 'about', 'git log --graph --oneline', `${rows.length} commits`, theme)}
  <line class="branch-line" x1="${branchX}" y1="${startY}" x2="${branchX}" y2="${startY + lineLen}" stroke="${theme.squares[2]}" stroke-width="2.5" stroke-linecap="round"/>
  ${items.join('')}
`;

  const allText =
    `about git log --graph --oneline ${rows.length} commits HEAD → main ` +
    rows.map((r) => `${shortHash(`${r.message}|${r.date}`)} ${r.message} ${r.date}`).join(' ');

  return wrapSvg({
    width: W,
    height: H,
    title: 'About — git log',
    theme,
    extraCss,
    textForFont: allText,
    body,
  });
}

// 3. STACK CARD (8 square tiles per row)
async function renderStack(config, theme, mode) {
  const W = 1280;
  const cols = 8;
  const stack = config.stack.slice(0, 16);
  const rows = Math.ceil(stack.length / cols);
  const tileW = 140, tileH = 92, gap = 14;
  const padX = Math.round((W - (cols * tileW + (cols - 1) * gap)) / 2);
  const startY = 72;
  const H = startY + rows * tileH + (rows - 1) * gap + 28;

  const tiles = stack.map((item, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = padX + col * (tileW + gap);
    const y = startY + row * (tileH + gap);
    const iconD = getIconPath(item.icon);
    const delay = (i * 0.065).toFixed(3);
    const iconFill = mode === 'dark' ? theme.text : theme.squares[4];

    return `
  <g class="tile" style="animation-delay:${delay}s">
    <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="10" fill="${mode === 'dark' ? '#1C0E10' : '#F6ECE4'}" stroke="${theme.border}" stroke-width="1"/>
    <rect x="${x + 10}" y="${y + 10}" width="6" height="6" rx="1.2" fill="${theme.squares[2]}"/>
    <g transform="translate(${x + tileW / 2 - 14}, ${y + 21}) scale(${(28 / 24).toFixed(3)})">
      <path d="${iconD}" fill="${iconFill}"/>
    </g>
    <text class="mono primary" x="${x + tileW / 2}" y="${y + 74}" font-size="11.5" font-weight="700" text-anchor="middle">${esc(truncateText(item.name, 14))}</text>
  </g>`;
  });

  const extraCss = `
.tile {
  transform-box: fill-box;
  transform-origin: center;
  animation: tileFlip 13s cubic-bezier(0.22,1,0.36,1) infinite;
}
@keyframes tileFlip {
  0% { opacity: 0; transform: scaleX(0.08); }
  11%, 86% { opacity: 1; transform: scaleX(1); }
  94%, 100% { opacity: 0; transform: scaleX(0.08); }
}
`;

  const body = `
  ${cardHeaderBar(W, 'stack', 'ls ~/stack | wc -l', `${stack.length}`, theme)}
  ${tiles.join('')}
`;

  return wrapSvg({
    width: W,
    height: H,
    title: `Tech Stack (${stack.length} tools)`,
    theme,
    extraCss,
    textForFont: `stack ls ~/stack | wc -l ${stack.length} ` + stack.map((s) => s.name).join(' '),
    body,
  });
}

// 4. STATS CARD (630x336, half width — towers of stacked blocks, log scale)
async function renderStats(config, data, theme) {
  const W = 630, H = 336;
  const metrics = [
    { label: 'Commits', value: data.stats.commits },
    { label: 'PRs', value: data.stats.prs },
    { label: 'Issues', value: data.stats.issues },
    { label: 'Stars', value: data.stats.stars },
    { label: 'Repos', value: data.stats.repos },
  ];

  const maxSlots = 10;
  const blockW = 54, blockH = 14, gapY = 4;
  const baseLineY = 266;
  const maxVal = Math.max(10, ...metrics.map((m) => m.value));
  const colSpacing = 108;
  const startX = 72;

  const towers = metrics.map((m, colIdx) => {
    const x = startX + colIdx * colSpacing;
    // Log scale so small real counts (1 issue, 8 repos, 16 commits) still show nicely; 0 stays 0
    const litBlocks =
      m.value === 0
        ? 0
        : Math.max(1, Math.min(maxSlots, Math.round((Math.log10(m.value + 1) / Math.log10(maxVal + 1)) * maxSlots)));

    const blocks = [];
    for (let s = 0; s < maxSlots; s += 1) {
      const y = baseLineY - (s + 1) * (blockH + gapY);
      if (s < litBlocks) {
        const shadeIdx = Math.min(4, 1 + Math.floor((s / Math.max(1, litBlocks - 1)) * 3));
        const delay = (colIdx * 0.08 + s * 0.045).toFixed(3);
        blocks.push(
          `<rect class="blk" style="animation-delay:${delay}s" x="${x}" y="${y}" width="${blockW}" height="${blockH}" rx="3" fill="${theme.squares[shadeIdx]}"/>`
        );
      } else {
        blocks.push(
          `<rect x="${x}" y="${y}" width="${blockW}" height="${blockH}" rx="3" fill="${theme.squares[0]}" opacity="0.55"/>`
        );
      }
    }

    const numY = m.value === 0 ? baseLineY - blockH - 12 : baseLineY - litBlocks * (blockH + gapY) - 10;
    return `
  ${blocks.join('')}
  <text class="mono primary stat-num" x="${x + blockW / 2}" y="${numY}" font-size="16" font-weight="700" text-anchor="middle">${m.value}</text>
  <text class="mono secondary" x="${x + blockW / 2}" y="${baseLineY + 22}" font-size="11.5" text-anchor="middle">${esc(m.label)}</text>`;
  });

  const extraCss = `
.blk {
  transform-box: fill-box;
  transform-origin: center;
  animation: dropIn 11.5s cubic-bezier(0.22,1,0.36,1) infinite;
}
@keyframes dropIn {
  0% { opacity: 0; transform: translateY(-28px); }
  12%, 86% { opacity: 1; transform: translateY(0); }
  94%, 100% { opacity: 0; transform: translateY(10px); }
}
.stat-num { animation: numFade 11.5s ease-out infinite; }
@keyframes numFade {
  0%, 10% { opacity: 0; }
  20%, 86% { opacity: 1; }
  94%, 100% { opacity: 0; }
}
`;

  const body = `
  ${cardHeaderBar(W, 'stats', 'log scale', data.isSample ? '' : `@${config.username}`, theme, data.isSample)}
  ${towers.join('')}
  <text class="mono secondary" x="28" y="314" font-size="10.5">followers: ${data.stats.followers} · owned non-fork repos</text>
`;

  return wrapSvg({
    width: W,
    height: H,
    title: 'GitHub Stats',
    theme,
    extraCss,
    textForFont: `stats log scale @${config.username} Sample data Commits PRs Issues Stars Repos followers: ${data.stats.followers} owned non-fork repos 0123456789`,
    body,
  });
}

// 5. LANGUAGES CARD (630x336, half width — 10x10 grid where each square is 1%)
async function renderLanguages(data, theme, mode) {
  const W = 630, H = 336;
  const langs = data.languages || [];

  // Monochrome-red ramp with high separation for up to 6 entries
  const swatchColors =
    mode === 'dark'
      ? ['#FF5A5E', '#E1141A', '#A81820', '#6E1218', '#D9A09B', '#4A2528']
      : ['#9A0B10', '#E1141A', '#F07167', '#F4A9A0', '#B07069', '#D6B9B4'];

  const cellLang = [];
  langs.forEach((lang, idx) => {
    for (let k = 0; k < lang.pct && cellLang.length < 100; k += 1) {
      cellLang.push({ idx, color: swatchColors[idx % swatchColors.length] });
    }
  });
  while (cellLang.length < 100) {
    cellLang.push({ idx: -1, color: theme.squares[0] });
  }

  const gX0 = 36, gY0 = 76, pitch = 22.5, sq = 18.5;
  const rects = [];
  for (let i = 0; i < 100; i += 1) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const x = (gX0 + c * pitch).toFixed(1);
    const y = (gY0 + r * pitch).toFixed(1);
    const cell = cellLang[i];
    if (cell.idx < 0) {
      rects.push(`<rect x="${x}" y="${y}" width="${sq}" height="${sq}" rx="3.2" fill="${theme.squares[0]}"/>`);
    } else {
      const delay = (i * 0.014).toFixed(3);
      rects.push(
        `<rect class="lsq" style="animation-delay:${delay}s" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="3.2" fill="${cell.color}"/>`
      );
    }
  }

  const legX = 292;
  const legendItems = langs.length
    ? langs.slice(0, 6).map((lang, idx) => {
        const y = 96 + idx * 34;
        const color = swatchColors[idx % swatchColors.length];
        return `
  <g transform="translate(${legX}, ${y})">
    <rect x="0" y="-11" width="14" height="14" rx="3" fill="${color}"/>
    <text class="mono primary" x="24" y="0.5" font-size="13" font-weight="700">${esc(truncateText(lang.name, 14))}</text>
    <text class="mono secondary" x="306" y="0.5" font-size="13" text-anchor="end">${lang.pct}%</text>
    <line x1="0" y1="13" x2="306" y2="13" stroke="${theme.border}" stroke-width="1" opacity="0.65"/>
  </g>`;
      })
    : [
        `<text class="mono secondary" x="${legX}" y="160" font-size="12.5">No language data yet.</text>`,
      ];

  const extraCss = `
.lsq {
  transform-box: fill-box;
  transform-origin: center;
  animation: lPop 12s cubic-bezier(0.22,1,0.36,1) infinite;
}
@keyframes lPop {
  0% { opacity: 0.15; transform: scale(0.35); }
  12%, 86% { opacity: 1; transform: scale(1); }
  94%, 100% { opacity: 0.15; transform: scale(0.35); }
}
`;

  const body = `
  ${cardHeaderBar(W, 'languages', '10×10 grid', '1 square = 1%', theme, data.isSample)}
  ${rects.join('')}
  ${legendItems.join('')}
  <text class="mono secondary" x="36" y="315" font-size="10.5">measured by repository bytes</text>
`;

  return wrapSvg({
    width: W,
    height: H,
    title: 'Languages',
    theme,
    extraCss,
    textForFont:
      'languages 10×10 grid 1 square = 1% Sample data measured by repository bytes No language data yet. ' +
      langs.map((l) => `${l.name} ${l.pct}%`).join(' '),
    body,
  });
}

// 6. STREAK CARD (1280x294 — full year graph + longest streak day-by-day highlight)
async function renderStreak(data, theme, mode) {
  const W = 1280, H = 294;
  const weeks = data.calendar?.weeks || [];
  const streaks = data.streaks || { current: { count: 0 }, longest: { count: 0 } };
  const lStart = streaks.longest?.start;
  const lEnd = streaks.longest?.end;

  const gX0 = 36, gY0 = 96, pitch = 15.6, sq = 12.6;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthLabels = [];
  let prevMonth = -1;
  let lastLabelX = -100;

  const cells = [];
  let streakDayIdx = 0;

  weeks.forEach((week, wIdx) => {
    const firstDate = week[0]?.date;
    if (firstDate) {
      const m = new Date(`${firstDate}T00:00:00Z`).getUTCMonth();
      const lx = gX0 + wIdx * pitch;
      if (m !== prevMonth && lx - lastLabelX >= 32) {
        prevMonth = m;
        lastLabelX = lx;
        monthLabels.push(
          `<text class="mono secondary" x="${lx.toFixed(1)}" y="${gY0 - 11}" font-size="10.5">${months[m]}</text>`
        );
      } else if (m !== prevMonth) {
        prevMonth = m;
      }
    }

    week.forEach((day, dIdx) => {
      const x = (gX0 + wIdx * pitch).toFixed(1);
      const y = (gY0 + dIdx * pitch).toFixed(1);
      const inLongest = lStart && lEnd && day.date >= lStart && day.date <= lEnd && day.count > 0;
      const baseFill = theme.squares[Math.min(4, Math.max(0, day.level || 0))];

      if (inLongest) {
        const delay = (0.8 + streakDayIdx * 0.08).toFixed(2);
        streakDayIdx += 1;
        cells.push(
          `<rect class="stk-day" style="animation-delay:${delay}s" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.5" fill="${mode === 'dark' ? '#FF5A5E' : '#9A0B10'}" stroke="${mode === 'dark' ? '#FBF3EC' : '#1E0B0C'}" stroke-width="1"/>`
        );
      } else {
        const waveDelay = ((wIdx / Math.max(1, weeks.length)) * 0.65).toFixed(2);
        cells.push(
          `<rect class="cal-sq" style="animation-delay:${waveDelay}s" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.5" fill="${baseFill}"/>`
        );
      }
    });
  });

  // Legend scale under calendar
  const legY = gY0 + 7 * pitch + 20;
  const legendScale = [0, 1, 2, 3, 4]
    .map(
      (lvl, idx) =>
        `<rect x="${gX0 + 38 + idx * 15}" y="${legY - 9}" width="11" height="11" rx="2" fill="${theme.squares[lvl]}"/>`
    )
    .join('');

  // Right metrics panel
  const panelX = 894;
  const total = data.calendar?.totalContributions || 0;
  const statsBlocks = [
    {
      label: 'TOTAL CONTRIBUTIONS',
      value: `${total}`,
      sub: 'past 12 months',
      accent: false,
    },
    {
      label: 'CURRENT STREAK',
      value: `${streaks.current?.count || 0}d`,
      sub: formatRange(streaks.current?.start, streaks.current?.end),
      accent: false,
    },
    {
      label: 'LONGEST STREAK',
      value: `${streaks.longest?.count || 0}d`,
      sub: formatRange(streaks.longest?.start, streaks.longest?.end),
      accent: true,
    },
  ];

  const metricsSvg = statsBlocks
    .map((b, i) => {
      const y = 76 + i * 67;
      return `
  <g transform="translate(${panelX}, ${y})">
    <text class="mono secondary" x="0" y="12" font-size="10.5">${b.label}</text>
    <text class="mono ${b.accent ? 'accent' : 'primary'}" x="0" y="42" font-size="28" font-weight="700">${esc(b.value)}</text>
    <text class="mono secondary" x="350" y="40" font-size="11.5" text-anchor="end">${esc(b.sub)}</text>
    ${i < 2 ? `<line x1="0" y1="56" x2="350" y2="56" stroke="${theme.border}" stroke-width="1"/>` : ''}
  </g>`;
    })
    .join('');

  const extraCss = `
.cal-sq {
  animation: calIn 13s ease-out infinite;
}
@keyframes calIn {
  0% { opacity: 0.12; }
  8%, 86% { opacity: 1; }
  94%, 100% { opacity: 0.12; }
}
.stk-day {
  transform-box: fill-box;
  transform-origin: center;
  animation: stkGlow 13s cubic-bezier(0.22,1,0.36,1) infinite;
}
@keyframes stkGlow {
  0%, 10% { opacity: 0.25; transform: scale(0.7); stroke-opacity: 0; }
  18% { opacity: 1; transform: scale(1.22); stroke-opacity: 1; }
  24%, 86% { opacity: 1; transform: scale(1); stroke-opacity: 0.85; }
  94%, 100% { opacity: 0.25; transform: scale(0.7); stroke-opacity: 0; }
}
`;

  const body = `
  ${cardHeaderBar(W, 'streak', '53 weeks · longest run highlighted', `${total} total`, theme, data.isSample)}
  ${monthLabels.join('')}
  ${cells.join('')}
  <text class="mono secondary" x="${gX0}" y="${legY}" font-size="10">Less</text>
  ${legendScale}
  <text class="mono secondary" x="${gX0 + 120}" y="${legY}" font-size="10">More</text>
  <rect x="${gX0 + 185}" y="${legY - 9}" width="11" height="11" rx="2" fill="${mode === 'dark' ? '#FF5A5E' : '#9A0B10'}" stroke="${mode === 'dark' ? '#FBF3EC' : '#1E0B0C'}" stroke-width="1"/>
  <text class="mono secondary" x="${gX0 + 202}" y="${legY}" font-size="10">Longest streak</text>
  <line x1="${panelX - 28}" y1="68" x2="${panelX - 28}" y2="270" stroke="${theme.border}" stroke-width="1"/>
  ${metricsSvg}
`;

  return wrapSvg({
    width: W,
    height: H,
    title: 'Contribution Streak',
    theme,
    extraCss,
    textForFont: `streak 53 weeks · longest run highlighted ${total} total Sample data Less More Longest streak TOTAL CONTRIBUTIONS CURRENT STREAK LONGEST STREAK past 12 months ${months.join(' ')} ${statsBlocks.map((b) => `${b.value} ${b.sub}`).join(' ')}`,
    body,
  });
}

// 7a. PROJECTS HEADING CARD (1280x64)
async function renderProjectsHeading(config, theme) {
  const W = 1280, H = 64;
  const count = String(config.projects.slice(0, 4).length).padStart(2, '0');
  const bars = Array.from({ length: 8 }, (_, i) => {
    const fill = i % 2 === 0 ? theme.squares[3] : theme.squares[1];
    return `<rect class="pdot" style="animation-delay:${(i * 0.08).toFixed(2)}s" x="${W - 140 + i * 11}" y="27" width="8" height="8" rx="1.5" fill="${fill}"/>`;
  }).join('');

  const extraCss = `
.pdot { animation: pd 10s ease-in-out infinite; }
@keyframes pd {
  0%, 100% { opacity: 0.35; }
  12%, 85% { opacity: 1; }
}
`;

  const body = `
  <rect x="28" y="26" width="11" height="11" rx="2.5" fill="${theme.squares[3]}"/>
  <text class="mono primary" x="47" y="36" font-size="13.5" font-weight="700">projects</text>
  <text class="mono secondary" x="136" y="36" font-size="12">ls ~/repos --featured</text>
  ${bars}
  <text class="mono secondary" x="${W - 28}" y="36" font-size="11.5" text-anchor="end">${count}</text>
`;

  return wrapSvg({
    width: W,
    height: H,
    title: 'Featured Projects',
    theme,
    extraCss,
    textForFont: `projects ls ~/repos --featured ${count}`,
    body,
  });
}

// 7b. PROJECT CARD (630x194, half width, clickable link wrapper in README)
async function renderProjectCard(project, index, theme) {
  const W = 630, H = 194;
  const descLines = wrapText(project.description, 56, 3);
  const topSquares = Array.from({ length: 14 }, (_, i) => {
    const delay = (index * 0.15 + i * 0.04).toFixed(2);
    const fill = i < 4 ? theme.squares[4] : i < 9 ? theme.squares[3] : theme.squares[1];
    return `<rect class="ptop" style="animation-delay:${delay}s" x="${28 + i * 11}" y="18" width="8" height="4" rx="1" fill="${fill}"/>`;
  }).join('');

  // Right-aligned tag pills
  let tagX = W - 28;
  const tagSvgs = [];
  for (let i = Math.min(project.tags.length, 3) - 1; i >= 0; i -= 1) {
    const tag = project.tags[i];
    const tw = Math.max(46, Math.round(tag.length * 6.8 + 18));
    tagX -= tw;
    tagSvgs.push(
      `<rect x="${tagX}" y="148" width="${tw}" height="22" rx="5" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1"/>
       <text class="mono secondary" x="${tagX + tw / 2}" y="162.5" font-size="10.5" text-anchor="middle">${esc(tag)}</text>`
    );
    tagX -= 8;
  }

  const extraCss = `
.ptop { animation: pt 11s ease-out infinite; }
@keyframes pt {
  0% { opacity: 0.15; }
  12%, 86% { opacity: 1; }
  94%, 100% { opacity: 0.15; }
}
`;

  const body = `
  ${topSquares}
  <text class="mono primary" x="28" y="54" font-size="17" font-weight="700">${esc(truncateText(project.name, 34))}</text>
  <text class="mono accent" x="${W - 28}" y="53" font-size="17" font-weight="700" text-anchor="end">↗</text>
  ${descLines
    .map(
      (line, i) =>
        `<text class="mono secondary" x="28" y="${84 + i * 21}" font-size="12.5">${esc(line)}</text>`
    )
    .join('')}
  <line x1="28" y1="136" x2="${W - 28}" y2="136" stroke="${theme.border}" stroke-width="1"/>
  <circle cx="34" cy="159" r="5" fill="${project.languageColor || theme.squares[3]}"/>
  <text class="mono primary" x="47" y="163" font-size="12">${esc(project.language || 'Code')}</text>
  ${tagSvgs.join('')}
`;

  return wrapSvg({
    width: W,
    height: H,
    title: `${project.name} — ${project.description}`,
    theme,
    extraCss,
    textForFont: `${project.name} ↗ ${descLines.join(' ')} ${project.language} ${project.tags.join(' ')}`,
    body,
  });
}

// 8. LINK BUTTON CARD (300x76, 4 across at 23%)
async function renderLinkCard(link, index, theme, mode) {
  const W = 300, H = 76;
  const iconD = getIconPath(link.icon);
  const iconFill = mode === 'dark' ? theme.text : theme.squares[4];
  const delay = (index * 0.12).toFixed(2);

  const extraCss = `
.lbtn {
  transform-box: fill-box;
  transform-origin: center;
  animation: lbtnIn 12s ease-out infinite;
  animation-delay: ${delay}s;
}
@keyframes lbtnIn {
  0% { opacity: 0.35; }
  12%, 86% { opacity: 1; }
  94%, 100% { opacity: 0.35; }
}
`;

  const body = `
  <g class="lbtn">
    <rect x="16" y="16" width="44" height="44" rx="9" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1"/>
    <g transform="translate(27, 27) scale(${(22 / 24).toFixed(3)})">
      <path d="${iconD}" fill="${iconFill}"/>
    </g>
    <text class="mono primary" x="74" y="34" font-size="14.5" font-weight="700">${esc(link.label)}</text>
    <text class="mono secondary" x="74" y="53" font-size="10.5">${esc(truncateText(link.sub, 25))}</text>
    <text class="mono accent" x="${W - 18}" y="43" font-size="14" font-weight="700" text-anchor="end">→</text>
  </g>
`;

  return wrapSvg({
    width: W,
    height: H,
    title: `${link.label} — ${link.sub}`,
    theme,
    extraCss,
    textForFont: `${link.label} ${link.sub} →`,
    body,
  });
}

// 9. FOOTER CARD (1280x92 — git push origin main progress bar)
async function renderFooter(theme) {
  const W = 1280, H = 92;
  const barCount = 40;
  const barX0 = 268;
  const pitch = 18.2, sq = 14.5;

  const squares = Array.from({ length: barCount }, (_, i) => {
    const x = (barX0 + i * pitch).toFixed(1);
    const pctStart = 8 + (i / barCount) * 44;
    const pctDone = pctStart + 4;
    const fill = i > barCount - 6 ? theme.squares[4] : i > barCount - 14 ? theme.squares[3] : theme.squares[2];
    return `<rect class="fb-${i}" x="${x}" y="39" width="${sq}" height="${sq}" rx="3" fill="${fill}"/>`;
  }).join('');

  const barCss = Array.from({ length: barCount }, (_, i) => {
    const s = (4 + (i / barCount) * 32).toFixed(1);
    const e = (parseFloat(s) + 3).toFixed(1);
    return `@keyframes fb${i} {
  0%, ${s}% { fill: ${theme.squares[0]}; }
  ${e}%, 88% { fill: ${i > barCount - 6 ? theme.squares[4] : i > barCount - 14 ? theme.squares[3] : theme.squares[2]}; }
  95%, 100% { fill: ${theme.squares[0]}; }
}
.fb-${i} { animation: fb${i} 11s ease-out infinite; }`;
  }).join('\n');

  const extraCss = `
${barCss}
.done-txt { animation: donePop 11s ease-out infinite; }
@keyframes donePop {
  0%, 37% { opacity: 0; transform: translateX(6px); }
  44%, 88% { opacity: 1; transform: translateX(0); }
  95%, 100% { opacity: 0; transform: translateX(6px); }
}
`;

  const body = `
  <text class="mono accent" x="30" y="51" font-size="14" font-weight="700">$</text>
  <text class="mono primary" x="48" y="51" font-size="14" font-weight="700">git push origin main</text>
  ${squares}
  <g class="done-txt">
    <text class="mono primary" x="${W - 30}" y="51" font-size="13.5" font-weight="700" text-anchor="end">Everything up-to-date ✓</text>
  </g>
`;

  return wrapSvg({
    width: W,
    height: H,
    title: 'git push origin main — Everything up-to-date',
    theme,
    extraCss,
    textForFont: '$ git push origin main Everything up-to-date ✓',
    body,
  });
}

function pictureTag(name, alt, width) {
  return `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg"><source media="(prefers-color-scheme: light)" srcset="profile/cards/${name}-light.svg"><img alt="${esc(alt)}" src="profile/cards/${name}-dark.svg" width="${width}"></picture>`;
}

function buildReadme(config) {
  const name = config.header.name;
  const projectRows = [];
  const projects = config.projects.slice(0, 4);
  for (let i = 0; i < projects.length; i += 2) {
    const pair = projects.slice(i, i + 2).map((proj, offset) => {
      const idx = i + offset + 1;
      return `<a href="${proj.url}">${pictureTag(`project-${idx}`, `${proj.name}: ${proj.description}`, '49%')}</a>`;
    });
    projectRows.push(`<p align="center">\n  ${pair.join(' ')}\n</p>`);
  }

  const linkRow = config.links
    .slice(0, 4)
    .map((link, idx) => `<a href="${link.url}">${pictureTag(`link-${idx + 1}`, `${link.label} (${link.sub})`, '23%')}</a>`)
    .join(' ');

  return `<p align="center">
  ${pictureTag('header', `${name} — ${config.header.role}, ${config.header.location}`, '100%')}
</p>

<p align="center">
  ${pictureTag('about', `About ${name} rendered as a git log graph`, '100%')}
</p>

<p align="center">
  ${pictureTag('stack', `Tech stack: ${config.stack.map((s) => s.name).join(', ')}`, '100%')}
</p>

<p align="center">
  ${pictureTag('stats', `${config.username}'s GitHub stats`, '49%')} ${pictureTag('languages', `${config.username}'s top languages grid`, '49%')}
</p>

<p align="center">
  ${pictureTag('streak', `${config.username}'s contribution graph and streaks`, '100%')}
</p>

<p align="center">
  ${pictureTag('projects-heading', 'Featured projects heading', '100%')}
</p>

${projectRows.join('\n\n')}

<p align="center">
  ${linkRow}
</p>

<p align="center">
  ${pictureTag('footer', 'git push origin main — Everything up-to-date', '100%')}
</p>
`;
}

async function main() {
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));

  let data;
  try {
    const raw = await fs.readFile(DATA_PATH, 'utf8');
    data = { ...JSON.parse(raw), isSample: false };
    console.log(`Loaded real GitHub data from profile/data/github.json (${data.fetchedAt}).`);
  } catch {
    data = buildSampleData(config.username);
    console.log('No profile/data/github.json found — rendering with labeled Sample data.');
  }

  const portraitCells = await loadPortraitGrid(config.header.avatar);
  await fs.mkdir(CARDS_DIR, { recursive: true });

  const outputs = [];
  for (const mode of ['light', 'dark']) {
    const theme = config.theme[mode];
    outputs.push([`header-${mode}.svg`, await renderHeader(config, theme, mode, portraitCells)]);
    outputs.push([`about-${mode}.svg`, await renderAbout(config, theme)]);
    outputs.push([`stack-${mode}.svg`, await renderStack(config, theme, mode)]);
    outputs.push([`stats-${mode}.svg`, await renderStats(config, data, theme)]);
    outputs.push([`languages-${mode}.svg`, await renderLanguages(data, theme, mode)]);
    outputs.push([`streak-${mode}.svg`, await renderStreak(data, theme, mode)]);
    outputs.push([`projects-heading-${mode}.svg`, await renderProjectsHeading(config, theme)]);
    for (let i = 0; i < Math.min(4, config.projects.length); i += 1) {
      outputs.push([`project-${i + 1}-${mode}.svg`, await renderProjectCard(config.projects[i], i, theme)]);
    }
    for (let i = 0; i < Math.min(4, config.links.length); i += 1) {
      outputs.push([`link-${i + 1}-${mode}.svg`, await renderLinkCard(config.links[i], i, theme, mode)]);
    }
    outputs.push([`footer-${mode}.svg`, await renderFooter(theme)]);
  }

  await Promise.all(
    outputs.map(([file, svg]) => fs.writeFile(path.join(CARDS_DIR, file), svg, 'utf8'))
  );

  await fs.writeFile(README_PATH, buildReadme(config), 'utf8');
  console.log(`Rendered ${outputs.length} animated SVG cards into profile/cards/ and updated README.md.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
