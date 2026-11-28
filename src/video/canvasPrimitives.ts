import type { VideoFormat } from './types';

export const TOTAL_SEC = 42.0;
export const ACT_BOUNDARIES = [0, 6.0, 12.5, 18.0, 24.5, 30.5, 36.5, 42.0] as const;

export const LIGHT_PALETTE = {
  bg: '#FFFFFF',
  surface: '#F8FAFC',
  surfaceWarm: '#F4F7FA',
  ink: '#0F172A',
  muted: '#475569',
  subtle: '#64748B',
  hairline: '#E2E8F0',
  teal: '#0D9488',
  tealBright: '#28C7C4',
  tealSoft: 'rgba(13, 148, 136, 0.11)',
  indigo: '#4F46E5',
  indigoSoft: 'rgba(79, 70, 229, 0.1)',
  orange: '#F97316',
  orangeDeep: '#EA580C',
  orangeSoft: 'rgba(249, 115, 22, 0.11)',
};

export function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function easeOutExpo(t: number): number {
  const x = clamp01(t);
  return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
}

export function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function easeOutBack(t: number): number {
  const x = clamp01(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

export function subProgress(time: number, start: number, end: number): number {
  if (end <= start) return time >= end ? 1 : 0;
  return clamp01((time - start) / (end - start));
}

export function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function fillRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string | CanvasGradient
) {
  roundRectPath(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

export function strokeRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  stroke: string,
  lineWidth = 1.5
) {
  roundRectPath(ctx, x, y, w, h, r);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}

export function drawLogoMark(
  ctx: CanvasRenderingContext2D,
  logoImg: HTMLImageElement | null,
  x: number,
  y: number,
  size: number,
  alpha = 1
) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  if (logoImg && logoImg.complete && logoImg.naturalWidth > 0) {
    ctx.drawImage(logoImg, x, y, size, size);
  } else {
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
    ctx.fillStyle = LIGHT_PALETTE.tealBright;
    ctx.fill();
  }
  ctx.restore();
}

export function drawCheckCircle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  fill: string,
  checkColor = '#FFFFFF'
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx - r * 0.42, cy + r * 0.02);
  ctx.lineTo(cx - r * 0.1, cy + r * 0.34);
  ctx.lineTo(cx + r * 0.44, cy - r * 0.3);
  ctx.strokeStyle = checkColor;
  ctx.lineWidth = Math.max(2, r * 0.22);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

export interface SceneCam {
  visible: boolean;
  alpha: number;
  offsetX: number;
  offsetY: number;
  scale: number;
  localT: number;
}

export function getSceneCam(
  actIdx: number,
  timeSec: number,
  width: number,
  height: number,
  format: VideoFormat
): SceneCam {
  const start = ACT_BOUNDARIES[actIdx];
  const end = ACT_BOUNDARIES[actIdx + 1];
  const enterOverlap = actIdx === 0 ? 0 : 0.65;
  const exitOverlap = actIdx === 6 ? 0 : 0.65;

  if (timeSec < start - enterOverlap || timeSec > end + exitOverlap) {
    return { visible: false, alpha: 0, offsetX: 0, offsetY: 0, scale: 1, localT: 0 };
  }

  const isPortrait = format === 'portrait';
  const enterP =
    actIdx === 0
      ? 1
      : easeInOutCubic(subProgress(timeSec, start - enterOverlap, start + 0.28));
  const exitP =
    actIdx === 6
      ? 0
      : easeInOutCubic(subProgress(timeSec, end - 0.32, end + exitOverlap));

  const alpha = clamp01(enterP * (1 - exitP));
  if (alpha <= 0.008) {
    return { visible: false, alpha: 0, offsetX: 0, offsetY: 0, scale: 1, localT: 0 };
  }

  const enterOffsetX = isPortrait ? 0 : (1 - enterP) * width * 0.05;
  const enterOffsetY = isPortrait ? (1 - enterP) * height * 0.04 : 0;
  const exitOffsetX = isPortrait ? 0 : -exitP * width * 0.04;
  const exitOffsetY = isPortrait ? -exitP * height * 0.035 : 0;
  const scale = lerp(0.96, 1.0, enterP) * lerp(1.0, 1.022, exitP);

  return {
    visible: true,
    alpha,
    offsetX: enterOffsetX + exitOffsetX,
    offsetY: enterOffsetY + exitOffsetY,
    scale,
    localT: clamp01((timeSec - start) / (end - start)),
  };
}

export function drawGoogleWordmark(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  fontSize: number
) {
  const letters: [string, string][] = [
    ['G', '#4285F4'],
    ['o', '#EA4335'],
    ['o', '#FBBC05'],
    ['g', '#4285F4'],
    ['l', '#34A853'],
    ['e', '#EA4335'],
  ];
  ctx.save();
  ctx.font = `600 ${fontSize}px "Outfit", sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const totalW = letters.reduce((acc, [ch]) => acc + ctx.measureText(ch).width, 0);
  let x = cx - totalW / 2;
  for (const [ch, color] of letters) {
    ctx.fillStyle = color;
    ctx.fillText(ch, x, cy);
    x += ctx.measureText(ch).width;
  }
  ctx.restore();
}

export function drawGoogleSearchBar(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  bw: number,
  bh: number,
  fontSz: number,
  typedText: string,
  showCursor: boolean
) {
  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.08)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 7;
  fillRoundedRect(ctx, bx, by, bw, bh, bh / 2, '#FFFFFF');
  ctx.restore();
  strokeRoundedRect(ctx, bx, by, bw, bh, bh / 2, '#DFE1E5', 2);

  const magX = bx + bh * 0.46;
  const magY = by + bh / 2;
  ctx.save();
  ctx.strokeStyle = '#9AA0A6';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(magX - 3, magY - 3, bh * 0.16, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(magX + bh * 0.08, magY + bh * 0.08);
  ctx.lineTo(magX + bh * 0.2, magY + bh * 0.2);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.font = `500 ${fontSz}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillStyle = '#202124';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const tx = bx + bh * 0.85;
  ctx.fillText(typedText, tx, by + bh / 2);
  if (showCursor) {
    const tw = ctx.measureText(typedText).width;
    ctx.fillStyle = LIGHT_PALETTE.indigo;
    ctx.fillRect(tx + tw + 4, by + bh * 0.24, 3, bh * 0.52);
  }
  ctx.restore();
}

export function drawLightStudioBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timeSec: number,
  format: VideoFormat,
  primaryWash: string,
  secondaryWash: string
) {
  const isPortrait = format === 'portrait';

  ctx.fillStyle = LIGHT_PALETTE.bg;
  ctx.fillRect(0, 0, width, height);

  const w1x = width * (0.78 + Math.sin(timeSec * 0.24) * 0.1);
  const w1y = height * (0.18 + Math.cos(timeSec * 0.2) * 0.08);
  const g1 = ctx.createRadialGradient(w1x, w1y, 20, w1x, w1y, width * 0.65);
  g1.addColorStop(0, primaryWash);
  g1.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, width, height);

  const w2x = width * (0.2 + Math.cos(timeSec * 0.18) * 0.1);
  const w2y = height * (0.82 + Math.sin(timeSec * 0.22) * 0.08);
  const g2 = ctx.createRadialGradient(w2x, w2y, 20, w2x, w2y, width * 0.55);
  g2.addColorStop(0, secondaryWash);
  g2.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, width, height);

  // Subtle architectural grid lines
  ctx.save();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.035)';
  ctx.lineWidth = 1;
  const gap = isPortrait ? 108 : 120;
  const pan = (timeSec * 14) % gap;
  for (let gx = gap - pan; gx < width; gx += gap) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, height);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawBrandHeaderAndProgress(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timeSec: number,
  activeAct: number,
  padX: number,
  format: VideoFormat,
  logoImg: HTMLImageElement | null,
  tagLabel: string
) {
  const isPortrait = format === 'portrait';

  ctx.save();
  const topY = isPortrait ? 78 : 50;
  const logoSize = isPortrait ? 44 : 36;
  drawLogoMark(ctx, logoImg, padX, topY, logoSize, 1);

  ctx.font = `600 ${isPortrait ? 34 : 28}px "Outfit", sans-serif`;
  ctx.fillStyle = LIGHT_PALETTE.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    'shuleni.co.ke',
    padX + topLogoPad(isPortrait, logoSize),
    topY + logoSize / 2
  );

  ctx.font = `500 ${isPortrait ? 24 : 18}px "JetBrains Mono", monospace`;
  ctx.fillStyle = LIGHT_PALETTE.subtle;
  ctx.textAlign = 'right';
  ctx.fillText(
    `${tagLabel} · 0${activeAct + 1}/07`,
    width - padX,
    topY + logoSize / 2
  );
  ctx.restore();

  const totalP = clamp01(timeSec / TOTAL_SEC);
  const barH = isPortrait ? 8 : 6;
  const barY = height - barH;
  ctx.fillStyle = LIGHT_PALETTE.hairline;
  ctx.fillRect(0, barY, width, barH);
  const pGrad = ctx.createLinearGradient(0, 0, width, 0);
  pGrad.addColorStop(0, LIGHT_PALETTE.teal);
  pGrad.addColorStop(0.55, LIGHT_PALETTE.indigo);
  pGrad.addColorStop(1, LIGHT_PALETTE.orange);
  ctx.fillStyle = pGrad;
  ctx.fillRect(0, barY, width * totalP, barH);
}

function topLogoPad(isPortrait: boolean, logoSize: number): number {
  return logoSize + (isPortrait ? 16 : 14);
}
