import { renderTeacherAdFrame } from './teacherRenderer';
import { renderAdminAdFrame } from './adminRenderer';
import {
  type AdEdition,
  type VideoFormat,
  type FormatSpec,
  getVideoFormats,
} from './types';

export type { AdEdition, VideoFormat, FormatSpec };
export { getVideoFormats };

export const VIDEO_FORMATS: Record<VideoFormat, FormatSpec> =
  getVideoFormats('learners');

export const SHULENI_LOGO_SRC =
  '/assets/aistudio/shuleni-favicon-color_a2d158df.png';

let cachedLogo: HTMLImageElement | null = null;
let logoLoadPromise: Promise<HTMLImageElement | null> | null = null;

export function loadShuleniLogo(): Promise<HTMLImageElement | null> {
  if (typeof Image === 'undefined') return Promise.resolve(null);
  if (cachedLogo && cachedLogo.complete && cachedLogo.naturalWidth > 0) {
    return Promise.resolve(cachedLogo);
  }
  if (!logoLoadPromise) {
    logoLoadPromise = new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        cachedLogo = img;
        resolve(img);
      };
      img.onerror = () => {
        resolve(null);
      };
      img.src = SHULENI_LOGO_SRC;
    });
  }
  return logoLoadPromise;
}

// Shuleni Brand Palette: Teal + Indigo + Warm Orange on crisp minimalist light canvas
const COLORS = {
  bg: '#FFFFFF',
  surface: '#F8FAFC',
  surfaceSoft: '#F1F5F9',
  ink: '#0F172A',
  muted: '#475569',
  subtle: '#64748B',
  hairline: '#E2E8F0',
  gridDot: '#CBD5E1',
  teal: '#14B8A6',
  tealBright: '#28C7C4',
  tealDeep: '#0F766E',
  tealTint: 'rgba(20, 184, 166, 0.12)',
  indigo: '#4F46E5',
  indigoDeep: '#3730A3',
  indigoTint: 'rgba(79, 70, 229, 0.11)',
  orange: '#F97316',
  orangeDeep: '#C2410C',
  orangeTint: 'rgba(249, 115, 22, 0.11)',
};

const TOTAL_SEC = 42.0;
// Synchronized 1:1 with adAudio.ts 7-Act progression
const ACT_BOUNDARIES = [0, 6.0, 12.5, 18.0, 24.5, 30.5, 36.5, 42.0] as const;

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function easeOutExpo(t: number): number {
  const x = clamp01(t);
  return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
}

function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function easeOutBack(t: number): number {
  const x = clamp01(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function subProgress(time: number, start: number, end: number): number {
  if (end <= start) return time >= end ? 1 : 0;
  return clamp01((time - start) / (end - start));
}

function roundRectPath(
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

function fillRoundedRect(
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

function strokeRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  stroke: string,
  lineWidth = 2
) {
  roundRectPath(ctx, x, y, w, h, r);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}

function drawLogoMark(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  alpha = 1
) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  if (cachedLogo && cachedLogo.complete && cachedLogo.naturalWidth > 0) {
    ctx.drawImage(cachedLogo, x, y, size, size);
  } else {
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.tealBright;
    ctx.fill();
  }
  ctx.restore();
}

function drawBadge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  height: number,
  bgFill: string,
  textColor: string,
  font: string,
  label: string,
  padX = 20,
  alignRight = false
): number {
  ctx.save();
  ctx.font = font;
  const textW = ctx.measureText(label).width;
  const width = Math.ceil(textW + padX * 2);
  const drawX = alignRight ? x - width : x;
  fillRoundedRect(ctx, drawX, y, width, height, height / 2, bgFill);
  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, drawX + width / 2, y + height / 2 + 1);
  ctx.restore();
  return width;
}

function drawEyebrow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  accentColor: string,
  textColor: string,
  font: string,
  label: string,
  barW = 40
) {
  ctx.save();
  fillRoundedRect(ctx, x, y - 3, barW, 6, 3, accentColor);
  ctx.font = font;
  ctx.fillStyle = textColor;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + barW + 16, y);
  ctx.restore();
}

function drawMaskedLines(
  ctx: CanvasRenderingContext2D,
  lines: { text: string; color?: string }[],
  x: number,
  startY: number,
  lineHeight: number,
  font: string,
  progress: number,
  align: CanvasTextAlign = 'left'
) {
  ctx.save();
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = 'top';

  lines.forEach((line, idx) => {
    const p = easeOutExpo(clamp01((progress - idx * 0.14) / 0.72));
    const y = startY + idx * lineHeight;
    ctx.save();
    ctx.beginPath();
    ctx.rect(-300, y - 12, ctx.canvas.width + 600, lineHeight + 24);
    ctx.clip();

    ctx.globalAlpha *= p;
    ctx.fillStyle = line.color ?? COLORS.ink;
    ctx.fillText(line.text, x, y + (1 - p) * (lineHeight * 0.68));
    ctx.restore();
  });

  ctx.restore();
}

function drawAnimatedCheck(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  progress: number,
  color: string,
  lineWidth: number
) {
  const p = easeOutExpo(progress);
  if (p <= 0.01) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const x1 = cx - size * 0.32;
  const y1 = cy + size * 0.02;
  const x2 = cx - size * 0.06;
  const y2 = cy + size * 0.28;
  const x3 = cx + size * 0.36;
  const y3 = cy - size * 0.24;

  ctx.beginPath();
  ctx.moveTo(x1, y1);
  if (p < 0.45) {
    const seg = p / 0.45;
    ctx.lineTo(lerp(x1, x2, seg), lerp(y1, y2, seg));
  } else {
    const seg = (p - 0.45) / 0.55;
    ctx.lineTo(x2, y2);
    ctx.lineTo(lerp(x2, x3, seg), lerp(y2, y3, seg));
  }
  ctx.stroke();
  ctx.restore();
}

function drawOrbitalMotif(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  baseRadius: number,
  timeSec: number,
  revealProgress: number
) {
  const p = easeOutExpo(revealProgress);
  if (p <= 0.01) return;

  ctx.save();
  ctx.globalAlpha *= p;

  ctx.beginPath();
  ctx.arc(cx, cy, baseRadius * 1.4 * p, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(20, 184, 166, 0.16)';
  ctx.lineWidth = 2;
  ctx.stroke();

  const indigoStart = -Math.PI * 0.72 + timeSec * 0.62;
  ctx.beginPath();
  ctx.arc(cx, cy, baseRadius * 1.2, indigoStart, indigoStart + Math.PI * 1.15);
  ctx.strokeStyle = COLORS.indigo;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.stroke();

  const tealStart = Math.PI * 0.32 - timeSec * 0.5;
  ctx.beginPath();
  ctx.arc(cx, cy, baseRadius * 0.98, tealStart, tealStart + Math.PI * 0.96);
  ctx.strokeStyle = COLORS.teal;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.stroke();

  const dotAngle = -Math.PI * 0.18 + timeSec * 0.85;
  const dotX = cx + Math.cos(dotAngle) * (baseRadius * 1.4);
  const dotY = cy + Math.sin(dotAngle) * (baseRadius * 1.4);
  ctx.beginPath();
  ctx.arc(dotX, dotY, 10, 0, Math.PI * 2);
  ctx.fillStyle = COLORS.orange;
  ctx.fill();

  ctx.restore();
}

function drawBrandRibbon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  y: number,
  width: number,
  height: number,
  progress: number
) {
  const p = easeOutExpo(progress);
  if (p <= 0.01) return;
  const w = width * p;
  const x = cx - w / 2;
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, COLORS.tealBright);
  grad.addColorStop(0.52, COLORS.indigo);
  grad.addColorStop(1, COLORS.orange);

  ctx.save();
  ctx.globalAlpha *= p;
  fillRoundedRect(ctx, x, y, w, height, height / 2, grad);
  ctx.restore();
}

function drawLearnerNode(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  accent: string,
  tint: string,
  roleLabel: string,
  subLabel: string,
  progress: number,
  timeSec: number,
  labelFont: string,
  subFont: string
) {
  const pop = easeOutBack(clamp01(progress));
  if (pop <= 0.01) return;

  ctx.save();
  ctx.globalAlpha *= clamp01(progress * 1.5);

  const pulseRadius = radius * (1.22 + Math.sin(timeSec * 2.4 + cx * 0.01) * 0.04);
  ctx.beginPath();
  ctx.arc(cx, cy, pulseRadius * pop, 0, Math.PI * 2);
  ctx.strokeStyle = tint;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, radius * pop, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.stroke();

  // Minimalist geometric learner figure inside circle
  const s = radius * pop;
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(cx, cy - s * 0.17, s * 0.23, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy + s * 0.44, s * 0.42, Math.PI * 1.12, Math.PI * 1.88);
  ctx.closePath();
  ctx.fill();

  // Labels below node
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.font = labelFont;
  ctx.fillStyle = COLORS.ink;
  ctx.fillText(roleLabel, cx, cy + radius + 22);

  ctx.font = subFont;
  ctx.fillStyle = COLORS.subtle;
  ctx.fillText(subLabel, cx, cy + radius + 58);

  ctx.restore();
}

function drawDownloadOrCheckIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  checkProgress: number
) {
  const cp = clamp01(checkProgress);
  ctx.save();

  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = cp > 0.15 ? COLORS.tealTint : COLORS.surfaceSoft;
  ctx.fill();

  if (cp > 0.15) {
    drawAnimatedCheck(ctx, cx, cy, radius * 1.05, cp, COLORS.tealDeep, 4);
  } else {
    // Clean minimalist download arrow
    ctx.strokeStyle = COLORS.subtle;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const d = radius * 0.38;
    ctx.beginPath();
    ctx.moveTo(cx, cy - d);
    ctx.lineTo(cx, cy + d * 0.65);
    ctx.moveTo(cx - d * 0.55, cy + d * 0.15);
    ctx.lineTo(cx, cy + d * 0.72);
    ctx.lineTo(cx + d * 0.55, cy + d * 0.15);
    ctx.moveTo(cx - d * 0.65, cy + d * 1.05);
    ctx.lineTo(cx + d * 0.65, cy + d * 1.05);
    ctx.stroke();
  }
  ctx.restore();
}

// Continuous overlapping camera motion across 7 Acts (zero hard cuts)
function getSceneCameraState(
  actIndex: number,
  timeSec: number,
  width: number,
  height: number,
  format: VideoFormat
): {
  visible: boolean;
  alpha: number;
  offsetX: number;
  offsetY: number;
  scale: number;
  localT: number;
} {
  const start = ACT_BOUNDARIES[actIndex];
  const end = ACT_BOUNDARIES[actIndex + 1];
  const overlapIn = 0.52;
  const overlapOut = 0.52;

  const isFirst = actIndex === 0;
  const isLast = actIndex === 6;

  const enterWinStart = isFirst ? 0 : start - overlapIn;
  const enterWinEnd = isFirst ? 0.45 : start + overlapIn;
  const exitWinStart = isLast ? TOTAL_SEC + 1 : end - overlapOut;
  const exitWinEnd = isLast ? TOTAL_SEC + 2 : end + overlapOut;

  if (timeSec < enterWinStart || timeSec > exitWinEnd) {
    return {
      visible: false,
      alpha: 0,
      offsetX: 0,
      offsetY: 0,
      scale: 1,
      localT: timeSec - start,
    };
  }

  const enterRaw = isFirst
    ? 1
    : easeOutExpo(subProgress(timeSec, enterWinStart, enterWinEnd));
  const exitRaw = isLast
    ? 0
    : easeInOutCubic(subProgress(timeSec, exitWinStart, exitWinEnd));

  const alpha = clamp01(enterRaw * (1 - exitRaw));
  if (alpha <= 0.005) {
    return {
      visible: false,
      alpha: 0,
      offsetX: 0,
      offsetY: 0,
      scale: 1,
      localT: timeSec - start,
    };
  }

  const isPortrait = format === 'portrait';
  const panDistX = isPortrait ? width * 0.12 : width * 0.1;
  const panDistY = isPortrait ? height * 0.038 : 0;

  const offsetX = (1 - enterRaw) * panDistX - exitRaw * panDistX;
  const offsetY = (1 - enterRaw) * panDistY - exitRaw * panDistY;
  const scale = 1 - (1 - enterRaw) * 0.036 - exitRaw * 0.04;

  return {
    visible: true,
    alpha,
    offsetX,
    offsetY,
    scale,
    localT: Math.max(0, timeSec - start),
  };
}

function renderSceneContent(
  ctx: CanvasRenderingContext2D,
  act: number,
  localT: number,
  timeSec: number,
  width: number,
  height: number,
  format: VideoFormat
) {
  const isPortrait = format === 'portrait';
  const isSquare = format === 'square';
  const padX = isPortrait ? 92 : isSquare ? 80 : 116;
  const floatBob = Math.sin(timeSec * 1.55) * (isPortrait ? 5 : 4);

  ctx.textBaseline = 'top';

  // =========================================================================
  // ACT 1 (0.0–6.0s): HOOK — SMART LEARNING STARTS HERE (STUDENTS & PARENTS)
  // =========================================================================
  if (act === 0) {
    const headP = subProgress(localT, 0.08, 1.25);
    const subCardP = easeOutExpo(subProgress(localT, 0.75, 1.55));
    const n1 = subProgress(localT, 1.1, 1.8);
    const n2 = subProgress(localT, 1.5, 2.2);
    const n3 = subProgress(localT, 1.9, 2.6);

    const headGrad = ctx.createLinearGradient(padX, 0, padX + 580, 0);
    headGrad.addColorStop(0, COLORS.tealDeep);
    headGrad.addColorStop(0.55, COLORS.indigo);
    headGrad.addColorStop(1, COLORS.orange);

    if (isPortrait) {
      drawEyebrow(
        ctx,
        padX,
        244,
        COLORS.orange,
        COLORS.orangeDeep,
        '500 27px "Plus Jakarta Sans", sans-serif',
        'For Parents & Learners',
        42
      );

      drawMaskedLines(
        ctx,
        [
          { text: 'Smart learning' },
          { text: 'starts here.', color: COLORS.indigo },
        ],
        padX,
        302,
        104,
        '600 88px "Outfit", sans-serif',
        headP,
        'left'
      );

      drawBrandRibbon(
        ctx,
        padX + 125,
        544,
        250,
        8,
        subProgress(localT, 0.7, 1.45)
      );

      // Value proposition card replacing clunky dark green bars
      ctx.save();
      ctx.globalAlpha *= subCardP;
      const cardY = 602 + floatBob * 0.25;
      fillRoundedRect(ctx, padX, cardY, width - padX * 2, 186, 26, COLORS.surface);
      strokeRoundedRect(
        ctx,
        padX,
        cardY,
        width - padX * 2,
        186,
        26,
        COLORS.hairline,
        2
      );
      fillRoundedRect(ctx, padX + 34, cardY + 34, 8, 118, 4, headGrad);
      ctx.font = '600 32px "Outfit", sans-serif';
      ctx.fillStyle = COLORS.ink;
      ctx.fillText('Help your child excel with', padX + 64, cardY + 38);
      ctx.fillStyle = COLORS.tealDeep;
      ctx.fillText('smart digital learning tools.', padX + 64, cardY + 92);
      ctx.restore();

      // 3 orbital learner rings
      const nodeY = 1046 + floatBob * 0.45;
      drawLearnerNode(
        ctx,
        235,
        nodeY - 36,
        86,
        COLORS.teal,
        COLORS.tealTint,
        'A Student',
        'CBC & KCSE',
        n1,
        timeSec,
        '600 28px "Outfit", sans-serif',
        '400 22px "Plus Jakarta Sans", sans-serif'
      );
      drawLearnerNode(
        ctx,
        540,
        nodeY + 56,
        92,
        COLORS.indigo,
        COLORS.indigoTint,
        'A Cousin',
        'TVET & Exam Prep',
        n2,
        timeSec,
        '600 28px "Outfit", sans-serif',
        '400 22px "Plus Jakarta Sans", sans-serif'
      );
      drawLearnerNode(
        ctx,
        845,
        nodeY - 36,
        86,
        COLORS.orange,
        COLORS.orangeTint,
        'A Neighbour',
        'University Units',
        n3,
        timeSec,
        '600 28px "Outfit", sans-serif',
        '400 22px "Plus Jakarta Sans", sans-serif'
      );

      const footP = easeOutExpo(subProgress(localT, 2.55, 3.35));
      ctx.save();
      ctx.globalAlpha *= footP;
      ctx.textAlign = 'center';
      ctx.font = '600 32px "Outfit", sans-serif';
      ctx.fillStyle = COLORS.ink;
      ctx.fillText('Everyone is learning something.', width / 2, 1396);
      ctx.font = '500 27px "JetBrains Mono", monospace';
      ctx.fillStyle = COLORS.indigo;
      ctx.fillText('shuleni.co.ke', width / 2, 1456);
      ctx.restore();
    } else if (isSquare) {
      drawEyebrow(
        ctx,
        padX,
        166,
        COLORS.orange,
        COLORS.orangeDeep,
        '500 22px "Plus Jakarta Sans", sans-serif',
        'For Parents & Learners',
        36
      );

      drawMaskedLines(
        ctx,
        [
          { text: 'Smart learning' },
          { text: 'starts here.', color: COLORS.indigo },
        ],
        padX,
        214,
        74,
        '600 64px "Outfit", sans-serif',
        headP,
        'left'
      );

      ctx.save();
      ctx.globalAlpha *= subCardP;
      fillRoundedRect(ctx, padX, 386, width - padX * 2, 92, 18, COLORS.surface);
      strokeRoundedRect(ctx, padX, 386, width - padX * 2, 92, 18, COLORS.hairline, 1.5);
      fillRoundedRect(ctx, padX + 24, 404, 7, 56, 3.5, headGrad);
      ctx.font = '600 25px "Outfit", sans-serif';
      ctx.fillStyle = COLORS.ink;
      ctx.textBaseline = 'middle';
      ctx.fillText(
        'Help your child excel with smart digital learning tools.',
        padX + 48,
        433
      );
      ctx.textBaseline = 'top';
      ctx.restore();

      const nodeY = 640 + floatBob * 0.35;
      drawLearnerNode(
        ctx,
        230,
        nodeY,
        72,
        COLORS.teal,
        COLORS.tealTint,
        'A Student',
        'CBC & KCSE',
        n1,
        timeSec,
        '600 23px "Outfit", sans-serif',
        '400 18px "Plus Jakarta Sans", sans-serif'
      );
      drawLearnerNode(
        ctx,
        540,
        nodeY,
        78,
        COLORS.indigo,
        COLORS.indigoTint,
        'A Cousin',
        'TVET & Exam Prep',
        n2,
        timeSec,
        '600 23px "Outfit", sans-serif',
        '400 18px "Plus Jakarta Sans", sans-serif'
      );
      drawLearnerNode(
        ctx,
        850,
        nodeY,
        72,
        COLORS.orange,
        COLORS.orangeTint,
        'A Neighbour',
        'University',
        n3,
        timeSec,
        '600 23px "Outfit", sans-serif',
        '400 18px "Plus Jakarta Sans", sans-serif'
      );

      const footP = easeOutExpo(subProgress(localT, 2.55, 3.35));
      ctx.save();
      ctx.globalAlpha *= footP;
      ctx.textAlign = 'center';
      ctx.font = '500 23px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = COLORS.muted;
      ctx.fillText('Everyone is learning something · shuleni.co.ke', width / 2, 872);
      ctx.restore();
    } else {
      drawEyebrow(
        ctx,
        padX,
        244,
        COLORS.orange,
        COLORS.orangeDeep,
        '500 24px "Plus Jakarta Sans", sans-serif',
        'For Parents & Learners',
        42
      );

      drawMaskedLines(
        ctx,
        [
          { text: 'Smart learning' },
          { text: 'starts here.', color: COLORS.indigo },
        ],
        padX,
        296,
        94,
        '600 80px "Outfit", sans-serif',
        headP,
        'left'
      );

      drawBrandRibbon(
        ctx,
        padX + 115,
        516,
        230,
        7,
        subProgress(localT, 0.7, 1.45)
      );

      ctx.save();
      ctx.globalAlpha *= subCardP;
      fillRoundedRect(ctx, padX, 566, 760, 140, 22, COLORS.surface);
      strokeRoundedRect(ctx, padX, 566, 760, 140, 22, COLORS.hairline, 2);
      fillRoundedRect(ctx, padX + 28, 594, 7, 84, 3.5, headGrad);
      ctx.font = '600 28px "Outfit", sans-serif';
      ctx.fillStyle = COLORS.ink;
      ctx.fillText('Help your child excel with', padX + 54, 596);
      ctx.fillStyle = COLORS.tealDeep;
      ctx.fillText('smart digital learning tools.', padX + 54, 642);
      ctx.restore();

      const footP = easeOutExpo(subProgress(localT, 2.55, 3.35));
      ctx.save();
      ctx.globalAlpha *= footP;
      ctx.font = '400 24px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = COLORS.muted;
      ctx.fillText(
        'Students revising · Parents supporting · shuleni.co.ke',
        padX,
        754
      );
      ctx.restore();

      const rightCardY = 266 + floatBob * 0.5;
      drawLearnerNode(
        ctx,
        1180,
        rightCardY + 130,
        86,
        COLORS.teal,
        COLORS.tealTint,
        'A Student',
        'CBC & KCSE',
        n1,
        timeSec,
        '600 25px "Outfit", sans-serif',
        '400 20px "Plus Jakarta Sans", sans-serif'
      );
      drawLearnerNode(
        ctx,
        1580,
        rightCardY + 130,
        86,
        COLORS.indigo,
        COLORS.indigoTint,
        'A Cousin',
        'TVET & Revision',
        n2,
        timeSec,
        '600 25px "Outfit", sans-serif',
        '400 20px "Plus Jakarta Sans", sans-serif'
      );
      drawLearnerNode(
        ctx,
        1380,
        rightCardY + 380,
        86,
        COLORS.orange,
        COLORS.orangeTint,
        'A Neighbour',
        'University Units',
        n3,
        timeSec,
        '600 25px "Outfit", sans-serif',
        '400 20px "Plus Jakarta Sans", sans-serif'
      );
    }
  }

  // =========================================================================
  // ACT 2 (6.0–12.5s): WEAK SPOT -> PRACTICE CHANGES THAT
  // =========================================================================
  if (act === 1) {
    const headP = subProgress(localT, 0.1, 1.3);
    const cardP = easeOutExpo(subProgress(localT, 0.25, 0.95));
    // Boost pops at localT = 2.7 (global 8.7s, synced with audio pop!)
    const boostP = easeOutExpo(subProgress(localT, 2.55, 3.65));
    const introFill = easeOutExpo(subProgress(localT, 0.75, 1.9));

    const mathPct = Math.round(lerp(37, 75, boostP) * introFill);
    const engPct = Math.round(lerp(56, 84, boostP) * introFill);
    const bioPct = Math.round(lerp(49, 81, boostP) * introFill);
    const kisPct = Math.round(lerp(62, 88, boostP) * introFill);

    const subjects = [
      {
        name: 'Mathematics',
        pct: mathPct,
        tag: boostP > 0.45 ? 'Improved +38%' : 'Needs practice',
        color: boostP > 0.45 ? COLORS.teal : COLORS.orange,
        tagBg: boostP > 0.45 ? COLORS.tealTint : COLORS.orangeTint,
        tagInk: boostP > 0.45 ? COLORS.tealDeep : COLORS.orangeDeep,
        isFocus: true,
      },
      {
        name: 'English',
        pct: engPct,
        tag: boostP > 0.55 ? '+28% Growth' : 'On track',
        color: COLORS.indigo,
        tagBg: COLORS.indigoTint,
        tagInk: COLORS.indigoDeep,
        isFocus: false,
      },
      {
        name: 'Biology',
        pct: bioPct,
        tag: boostP > 0.65 ? '+32% Growth' : 'Building',
        color: COLORS.teal,
        tagBg: COLORS.tealTint,
        tagInk: COLORS.tealDeep,
        isFocus: false,
      },
      {
        name: 'Kiswahili',
        pct: kisPct,
        tag: boostP > 0.7 ? '+26% Growth' : 'Steady',
        color: COLORS.indigo,
        tagBg: COLORS.indigoTint,
        tagInk: COLORS.indigoDeep,
        isFocus: false,
      },
    ];

    const turnP = easeOutExpo(subProgress(localT, 2.5, 3.35));

    if (isPortrait) {
      drawEyebrow(
        ctx,
        padX,
        246,
        COLORS.orange,
        COLORS.orangeDeep,
        '500 27px "Plus Jakarta Sans", sans-serif',
        'Skill Check',
        42
      );

      drawMaskedLines(
        ctx,
        [
          { text: 'Every learner' },
          { text: 'has a weak spot.', color: COLORS.orange },
        ],
        padX,
        304,
        96,
        '600 76px "Outfit", sans-serif',
        headP,
        'left'
      );

      ctx.save();
      ctx.globalAlpha *= turnP;
      ctx.font = '600 38px "Outfit", sans-serif';
      ctx.fillStyle = COLORS.tealDeep;
      ctx.fillText('Practice changes that.', padX, 534);
      ctx.restore();

      ctx.save();
      ctx.globalAlpha *= cardP;
      const cardY = 636 + floatBob * 0.45;
      const cardW = width - padX * 2;
      fillRoundedRect(ctx, padX, cardY, cardW, 930, 32, COLORS.surface);
      strokeRoundedRect(ctx, padX, cardY, cardW, 930, 32, COLORS.hairline, 2);

      ctx.font = '600 32px "Outfit", sans-serif';
      ctx.fillStyle = COLORS.ink;
      ctx.fillText('Subject Skill Progress', padX + 44, cardY + 46);

      drawBadge(
        ctx,
        width - padX - 44,
        cardY + 40,
        46,
        boostP > 0.45 ? COLORS.tealTint : COLORS.orangeTint,
        boostP > 0.45 ? COLORS.tealDeep : COLORS.orangeDeep,
        '600 22px "JetBrains Mono", monospace',
        boostP > 0.45 ? 'MATH +38% BOOST' : 'DIAGNOSTIC SCAN',
        20,
        true
      );

      subjects.forEach((subj, i) => {
        const ry = cardY + 132 + i * 192;
        fillRoundedRect(
          ctx,
          padX + 40,
          ry,
          cardW - 80,
          164,
          24,
          '#FFFFFF'
        );
        strokeRoundedRect(
          ctx,
          padX + 40,
          ry,
          cardW - 80,
          164,
          24,
          subj.isFocus && boostP > 0.45 ? COLORS.teal : COLORS.hairline,
          subj.isFocus && boostP > 0.45 ? 3 : 2
        );

        ctx.font = '600 30px "Outfit", sans-serif';
        ctx.fillStyle = COLORS.ink;
        ctx.fillText(subj.name, padX + 76, ry + 30);

        drawBadge(
          ctx,
          padX + 76 + ctx.measureText(subj.name).width + 20,
          ry + 25,
          38,
          subj.tagBg,
          subj.tagInk,
          '600 19px "Plus Jakarta Sans", sans-serif',
          subj.tag,
          16,
          false
        );

        ctx.font = '600 34px "JetBrains Mono", monospace';
        ctx.fillStyle = subj.color;
        ctx.textAlign = 'right';
        ctx.fillText(`${subj.pct}%`, width - padX - 76, ry + 28);
        ctx.textAlign = 'left';

        const barW = cardW - 152;
        fillRoundedRect(ctx, padX + 76, ry + 104, barW, 20, 10, COLORS.surfaceSoft);
        fillRoundedRect(
          ctx,
          padX + 76,
          ry + 104,
          Math.max(20, (barW * subj.pct) / 100),
          20,
          10,
          subj.color
        );
      });
      ctx.restore();
    } else if (isSquare) {
      drawEyebrow(
        ctx,
        padX,
        166,
        COLORS.orange,
        COLORS.orangeDeep,
        '500 22px "Plus Jakarta Sans", sans-serif',
        'Skill Check',
        36
      );

      drawMaskedLines(
        ctx,
        [{ text: 'Every learner has a weak spot.', color: COLORS.ink }],
        padX,
        214,
        64,
        '600 54px "Outfit", sans-serif',
        headP,
        'left'
      );

      ctx.save();
      ctx.globalAlpha *= turnP;
      ctx.font = '600 30px "Outfit", sans-serif';
      ctx.fillStyle = COLORS.tealDeep;
      ctx.fillText('Practice changes that.', padX, 294);
      ctx.restore();

      ctx.save();
      ctx.globalAlpha *= cardP;
      const cardY = 368;
      const cardW = width - padX * 2;
      fillRoundedRect(ctx, padX, cardY, cardW, 594, 24, COLORS.surface);
      strokeRoundedRect(ctx, padX, cardY, cardW, 594, 24, COLORS.hairline, 2);

      subjects.forEach((subj, i) => {
        const ry = cardY + 34 + i * 136;
        fillRoundedRect(ctx, padX + 32, ry, cardW - 64, 114, 18, '#FFFFFF');
        strokeRoundedRect(
          ctx,
          padX + 32,
          ry,
          cardW - 64,
          114,
          18,
          subj.isFocus && boostP > 0.45 ? COLORS.teal : COLORS.hairline,
          subj.isFocus && boostP > 0.45 ? 2.5 : 1.5
        );

        ctx.font = '600 25px "Outfit", sans-serif';
        ctx.fillStyle = COLORS.ink;
        ctx.fillText(subj.name, padX + 60, ry + 20);

        drawBadge(
          ctx,
          padX + 60 + ctx.measureText(subj.name).width + 16,
          ry + 17,
          32,
          subj.tagBg,
          subj.tagInk,
          '600 17px "Plus Jakarta Sans", sans-serif',
          subj.tag,
          14,
          false
        );

        ctx.font = '600 28px "JetBrains Mono", monospace';
        ctx.fillStyle = subj.color;
        ctx.textAlign = 'right';
        ctx.fillText(`${subj.pct}%`, width - padX - 60, ry + 20);
        ctx.textAlign = 'left';

        const barW = cardW - 120;
        fillRoundedRect(ctx, padX + 60, ry + 72, barW, 14, 7, COLORS.surfaceSoft);
        fillRoundedRect(
          ctx,
          padX + 60,
          ry + 72,
          Math.max(16, (barW * subj.pct) / 100),
          14,
          7,
          subj.color
        );
      });
      ctx.restore();
    } else {
      drawEyebrow(
        ctx,
        padX,
        250,
        COLORS.orange,
        COLORS.orangeDeep,
        '500 24px "Plus Jakarta Sans", sans-serif',
        'Skill Check',
        42
      );

      drawMaskedLines(
        ctx,
        [
          { text: 'Every learner' },
          { text: 'has a weak spot.', color: COLORS.orange },
        ],
        padX,
        304,
        88,
        '600 72px "Outfit", sans-serif',
        headP,
        'left'
      );

      ctx.save();
      ctx.globalAlpha *= turnP;
      ctx.font = '600 38px "Outfit", sans-serif';
      ctx.fillStyle = COLORS.tealDeep;
      ctx.fillText('Practice changes that.', padX, 524);
      ctx.font = '400 24px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = COLORS.muted;
      ctx.fillText(
        'Spot weak topics early, practise daily, and track growth.',
        padX,
        586
      );
      ctx.restore();

      ctx.save();
      ctx.globalAlpha *= cardP;
      const cardX = 880;
      const cardY = 200 + floatBob * 0.5;
      const cardW = 924;
      fillRoundedRect(ctx, cardX, cardY, cardW, 700, 28, COLORS.surface);
      strokeRoundedRect(ctx, cardX, cardY, cardW, 700, 28, COLORS.hairline, 2);

      ctx.font = '600 28px "Outfit", sans-serif';
      ctx.fillStyle = COLORS.ink;
      ctx.fillText('Subject Skill Progress', cardX + 44, cardY + 42);

      drawBadge(
        ctx,
        cardX + cardW - 44,
        cardY + 36,
        42,
        boostP > 0.45 ? COLORS.tealTint : COLORS.orangeTint,
        boostP > 0.45 ? COLORS.tealDeep : COLORS.orangeDeep,
        '600 19px "JetBrains Mono", monospace',
        boostP > 0.45 ? 'MATH +38% BOOST' : 'DIAGNOSTIC SCAN',
        18,
        true
      );

      subjects.forEach((subj, i) => {
        const ry = cardY + 114 + i * 140;
        fillRoundedRect(ctx, cardX + 38, ry, cardW - 76, 118, 20, '#FFFFFF');
        strokeRoundedRect(
          ctx,
          cardX + 38,
          ry,
          cardW - 76,
          118,
          20,
          subj.isFocus && boostP > 0.45 ? COLORS.teal : COLORS.hairline,
          subj.isFocus && boostP > 0.45 ? 3 : 2
        );

        ctx.font = '600 26px "Outfit", sans-serif';
        ctx.fillStyle = COLORS.ink;
        ctx.fillText(subj.name, cardX + 70, ry + 22);

        drawBadge(
          ctx,
          cardX + 70 + ctx.measureText(subj.name).width + 18,
          ry + 18,
          34,
          subj.tagBg,
          subj.tagInk,
          '600 17px "Plus Jakarta Sans", sans-serif',
          subj.tag,
          14,
          false
        );

        ctx.font = '600 30px "JetBrains Mono", monospace';
        ctx.fillStyle = subj.color;
        ctx.textAlign = 'right';
        ctx.fillText(`${subj.pct}%`, cardX + cardW - 70, ry + 20);
        ctx.textAlign = 'left';

        const barW = cardW - 140;
        fillRoundedRect(ctx, cardX + 70, ry + 78, barW, 16, 8, COLORS.surfaceSoft);
        fillRoundedRect(
          ctx,
          cardX + 70,
          ry + 78,
          Math.max(18, (barW * subj.pct) / 100),
          16,
          8,
          subj.color
        );
      });
      ctx.restore();
    }
  }

  // =========================================================================
  // ACT 3 (12.5–18.0s): BRAND REVEAL — SHULENI LEARNING!
  // =========================================================================
  if (act === 2) {
    const emblemP = easeOutBack(subProgress(localT, 0.05, 0.75));
    const orbitP = subProgress(localT, 0.1, 1.0);
    const headP = subProgress(localT, 0.25, 1.45);
    const subP = easeOutExpo(subProgress(localT, 1.0, 2.0));
    const tagP1 = easeOutExpo(subProgress(localT, 1.8, 2.4));
    const tagP2 = easeOutExpo(subProgress(localT, 2.2, 2.8));
    const tagP3 = easeOutExpo(subProgress(localT, 2.6, 3.2));

    if (isPortrait) {
      const cx = width / 2;
      const cy = 500 + floatBob;
      drawOrbitalMotif(ctx, cx, cy, 154, timeSec, orbitP);
      drawLogoMark(ctx, cx - 98, cy - 98, 196, emblemP);

      drawMaskedLines(
        ctx,
        [
          { text: 'Shuleni' },
          { text: 'Learning!', color: COLORS.indigo },
        ],
        cx,
        800,
        108,
        '600 92px "Outfit", sans-serif',
        headP,
        'center'
      );

      drawBrandRibbon(ctx, cx, 1068, 240, 8, subProgress(localT, 0.85, 1.55));

      ctx.save();
      ctx.globalAlpha *= subP;
      ctx.textAlign = 'center';
      ctx.font = '400 31px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = COLORS.muted;
      ctx.fillText(
        'Centralized repository for past papers,',
        cx,
        1132
      );
      ctx.fillText('revision notes, and smart school tools.', cx, 1180);
      ctx.restore();

      const words = [
        { label: 'Learn', color: COLORS.tealDeep, bg: COLORS.tealTint, p: tagP1, x: 240 },
        { label: 'Practise', color: COLORS.indigo, bg: COLORS.indigoTint, p: tagP2, x: 540 },
        { label: 'Excel', color: COLORS.orangeDeep, bg: COLORS.orangeTint, p: tagP3, x: 840 },
      ];
      words.forEach((w) => {
        ctx.save();
        ctx.globalAlpha *= w.p;
        const wy = 1324 + (1 - w.p) * 24;
        fillRoundedRect(ctx, w.x - 126, wy, 252, 86, 43, w.bg);
        ctx.font = '600 32px "Outfit", sans-serif';
        ctx.fillStyle = w.color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(w.label, w.x, wy + 44);
        ctx.restore();
      });
    } else if (isSquare) {
      const cx = width / 2;
      const cy = 288 + floatBob * 0.7;
      drawOrbitalMotif(ctx, cx, cy, 110, timeSec, orbitP);
      drawLogoMark(ctx, cx - 72, cy - 72, 144, emblemP);

      drawMaskedLines(
        ctx,
        [{ text: 'Shuleni Learning!', color: COLORS.indigo }],
        cx,
        510,
        74,
        '600 68px "Outfit", sans-serif',
        headP,
        'center'
      );

      drawBrandRibbon(ctx, cx, 626, 190, 6, subProgress(localT, 0.85, 1.55));

      ctx.save();
      ctx.globalAlpha *= subP;
      ctx.textAlign = 'center';
      ctx.font = '400 26px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = COLORS.muted;
      ctx.fillText(
        'Past papers, study notes & digital tools to help learners excel.',
        cx,
        686
      );
      ctx.restore();

      const words = [
        { label: 'Learn', color: COLORS.tealDeep, bg: COLORS.tealTint, p: tagP1, x: 260 },
        { label: 'Practise', color: COLORS.indigo, bg: COLORS.indigoTint, p: tagP2, x: 540 },
        { label: 'Excel', color: COLORS.orangeDeep, bg: COLORS.orangeTint, p: tagP3, x: 820 },
      ];
      words.forEach((w) => {
        ctx.save();
        ctx.globalAlpha *= w.p;
        const wy = 796 + (1 - w.p) * 18;
        fillRoundedRect(ctx, w.x - 110, wy, 220, 70, 35, w.bg);
        ctx.font = '600 26px "Outfit", sans-serif';
        ctx.fillStyle = w.color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(w.label, w.x, wy + 36);
        ctx.restore();
      });
    } else {
      const cx = 420;
      const cy = height / 2 + floatBob;
      drawOrbitalMotif(ctx, cx, cy, 166, timeSec, orbitP);
      drawLogoMark(ctx, cx - 106, cy - 106, 212, emblemP);

      drawMaskedLines(
        ctx,
        [
          { text: 'Shuleni' },
          { text: 'Learning!', color: COLORS.indigo },
        ],
        780,
        280,
        104,
        '600 88px "Outfit", sans-serif',
        headP,
        'left'
      );

      drawBrandRibbon(ctx, 886, 530, 210, 7, subProgress(localT, 0.85, 1.55));

      ctx.save();
      ctx.globalAlpha *= subP;
      ctx.font = '400 29px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = COLORS.muted;
      ctx.fillText(
        'Centralized repository for past papers, revision guides,',
        780,
        576
      );
      ctx.fillText('and smart learning tools trusted across Kenya.', 780, 620);
      ctx.restore();

      const words = [
        { label: 'Learn', color: COLORS.tealDeep, bg: COLORS.tealTint, p: tagP1, x: 780 },
        { label: 'Practise', color: COLORS.indigo, bg: COLORS.indigoTint, p: tagP2, x: 1020 },
        { label: 'Excel', color: COLORS.orangeDeep, bg: COLORS.orangeTint, p: tagP3, x: 1275 },
      ];
      words.forEach((w) => {
        ctx.save();
        ctx.globalAlpha *= w.p;
        const wy = 716 + (1 - w.p) * 18;
        fillRoundedRect(ctx, w.x, wy, 212, 68, 34, w.bg);
        ctx.font = '600 26px "Outfit", sans-serif';
        ctx.fillStyle = w.color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(w.label, w.x + 106, wy + 35);
        ctx.restore();
      });
    }
  }

  // =========================================================================
  // ACT 4 (18.0–24.5s): PAST PAPERS & MARKING SCHEMES
  // =========================================================================
  if (act === 3) {
    const headP = subProgress(localT, 0.1, 1.35);
    const cardP = easeOutExpo(subProgress(localT, 0.2, 0.95));

    // Checkmarks pop at localT = 1.8 (19.8s global) and 2.6 (20.6s global)
    const papers = [
      {
        title: 'KCSE 2023 · Mathematics',
        meta: 'Paper 1 & 2 · With marking scheme',
        accent: COLORS.teal,
        tag: 'Offline Saved',
        delay: 0.65,
        checkAt: 1.75,
      },
      {
        title: 'Form 3 · Chemistry',
        meta: 'End Term · Theory & Practical scheme',
        accent: COLORS.indigo,
        tag: 'Offline Saved',
        delay: 1.05,
        checkAt: 2.55,
      },
      {
        title: 'Mock 2 · English',
        meta: 'Paper 1 · Functional Skills & Essays',
        accent: COLORS.orange,
        tag: 'Scheme Ready',
        delay: 1.45,
        checkAt: 3.15,
      },
      {
        title: 'Form 2 · Kiswahili',
        meta: 'Mid Term · Insha & Lugha',
        accent: COLORS.tealDeep,
        tag: 'Scheme Ready',
        delay: 1.85,
        checkAt: 3.7,
      },
    ];

    if (isPortrait) {
      drawEyebrow(
        ctx,
        padX,
        246,
        COLORS.indigo,
        COLORS.indigo,
        '500 27px "Plus Jakarta Sans", sans-serif',
        'Past Papers & Marking Schemes',
        42
      );

      drawMaskedLines(
        ctx,
        [
          { text: 'Practise with' },
          { text: 'real past papers.', color: COLORS.indigo },
        ],
        padX,
        304,
        94,
        '600 74px "Outfit", sans-serif',
        headP,
        'left'
      );

      ctx.save();
      ctx.globalAlpha *= easeOutExpo(subProgress(localT, 0.55, 1.3));
      ctx.font = '400 30px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = COLORS.muted;
      ctx.fillText(
        'Check full marking schemes. Save for offline study.',
        padX,
        526
      );
      ctx.restore();

      ctx.save();
      ctx.globalAlpha *= cardP;
      const cardY = 636 + floatBob * 0.45;
      const cardW = width - padX * 2;
      fillRoundedRect(ctx, padX, cardY, cardW, 930, 32, COLORS.surface);
      strokeRoundedRect(ctx, padX, cardY, cardW, 930, 32, COLORS.hairline, 2);

      papers.forEach((pItem, i) => {
        const rp = easeOutExpo(subProgress(localT, pItem.delay, pItem.delay + 0.55));
        const ry = cardY + 46 + i * 212;
        ctx.save();
        ctx.globalAlpha *= rp;
        const slide = (1 - rp) * 24;

        fillRoundedRect(ctx, padX + 36, ry + slide, cardW - 72, 180, 24, '#FFFFFF');
        strokeRoundedRect(
          ctx,
          padX + 36,
          ry + slide,
          cardW - 72,
          180,
          24,
          COLORS.hairline,
          2
        );

        // Teal/Indigo/Orange accent bar instead of generic red PDF box
        fillRoundedRect(ctx, padX + 64, ry + 34 + slide, 10, 112, 5, pItem.accent);

        ctx.font = '600 30px "Outfit", sans-serif';
        ctx.fillStyle = COLORS.ink;
        ctx.fillText(pItem.title, padX + 98, ry + 36 + slide);

        ctx.font = '400 24px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = COLORS.subtle;
        ctx.fillText(pItem.meta, padX + 98, ry + 86 + slide);

        const chk = subProgress(localT, pItem.checkAt, pItem.checkAt + 0.45);
        drawDownloadOrCheckIcon(
          ctx,
          width - padX - 96,
          ry + 90 + slide,
          30,
          chk
        );
        ctx.restore();
      });
      ctx.restore();
    } else if (isSquare) {
      drawEyebrow(
        ctx,
        padX,
        166,
        COLORS.indigo,
        COLORS.indigo,
        '500 22px "Plus Jakarta Sans", sans-serif',
        'Past Papers & Schemes',
        36
      );

      drawMaskedLines(
        ctx,
        [{ text: 'Practise with real past papers.', color: COLORS.ink }],
        padX,
        214,
        64,
        '600 54px "Outfit", sans-serif',
        headP,
        'left'
      );

      ctx.save();
      ctx.globalAlpha *= easeOutExpo(subProgress(localT, 0.55, 1.3));
      ctx.font = '400 24px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = COLORS.muted;
      ctx.fillText(
        'Check marking schemes · Save any paper for offline revision.',
        padX,
        292
      );
      ctx.restore();

      ctx.save();
      ctx.globalAlpha *= cardP;
      const cardY = 368;
      const cardW = width - padX * 2;
      fillRoundedRect(ctx, padX, cardY, cardW, 594, 24, COLORS.surface);
      strokeRoundedRect(ctx, padX, cardY, cardW, 594, 24, COLORS.hairline, 2);

      papers.forEach((pItem, i) => {
        const rp = easeOutExpo(subProgress(localT, pItem.delay, pItem.delay + 0.5));
        const ry = cardY + 34 + i * 136;
        ctx.save();
        ctx.globalAlpha *= rp;
        fillRoundedRect(ctx, padX + 30, ry, cardW - 60, 114, 18, '#FFFFFF');
        strokeRoundedRect(ctx, padX + 30, ry, cardW - 60, 114, 18, COLORS.hairline, 1.5);
        fillRoundedRect(ctx, padX + 54, ry + 24, 8, 66, 4, pItem.accent);

        ctx.font = '600 25px "Outfit", sans-serif';
        ctx.fillStyle = COLORS.ink;
        ctx.fillText(pItem.title, padX + 82, ry + 22);

        ctx.font = '400 20px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = COLORS.subtle;
        ctx.fillText(pItem.meta, padX + 82, ry + 60);

        const chk = subProgress(localT, pItem.checkAt, pItem.checkAt + 0.45);
        drawDownloadOrCheckIcon(ctx, width - padX - 82, ry + 57, 24, chk);
        ctx.restore();
      });
      ctx.restore();
    } else {
      drawEyebrow(
        ctx,
        padX,
        250,
        COLORS.indigo,
        COLORS.indigo,
        '500 24px "Plus Jakarta Sans", sans-serif',
        'Past Papers & Marking Schemes',
        42
      );

      drawMaskedLines(
        ctx,
        [
          { text: 'Practise with' },
          { text: 'real past papers.', color: COLORS.indigo },
        ],
        padX,
        304,
        88,
        '600 72px "Outfit", sans-serif',
        headP,
        'left'
      );

      ctx.save();
      ctx.globalAlpha *= easeOutExpo(subProgress(localT, 0.55, 1.3));
      ctx.font = '400 26px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = COLORS.muted;
      ctx.fillText(
        'Check worked marking schemes step by step.',
        padX,
        526
      );
      ctx.fillText(
        'Save sets offline and build real exam confidence.',
        padX,
        566
      );
      ctx.restore();

      ctx.save();
      ctx.globalAlpha *= cardP;
      const cardX = 880;
      const cardY = 200 + floatBob * 0.5;
      const cardW = 924;
      fillRoundedRect(ctx, cardX, cardY, cardW, 700, 28, COLORS.surface);
      strokeRoundedRect(ctx, cardX, cardY, cardW, 700, 28, COLORS.hairline, 2);

      papers.forEach((pItem, i) => {
        const rp = easeOutExpo(subProgress(localT, pItem.delay, pItem.delay + 0.5));
        const ry = cardY + 42 + i * 160;
        ctx.save();
        ctx.globalAlpha *= rp;
        const slide = (1 - rp) * 18;

        fillRoundedRect(ctx, cardX + 38, ry + slide, cardW - 76, 134, 20, '#FFFFFF');
        strokeRoundedRect(
          ctx,
          cardX + 38,
          ry + slide,
          cardW - 76,
          134,
          20,
          COLORS.hairline,
          2
        );
        fillRoundedRect(ctx, cardX + 64, ry + 26 + slide, 9, 82, 4.5, pItem.accent);

        ctx.font = '600 27px "Outfit", sans-serif';
        ctx.fillStyle = COLORS.ink;
        ctx.fillText(pItem.title, cardX + 94, ry + 28 + slide);

        ctx.font = '400 21px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = COLORS.subtle;
        ctx.fillText(pItem.meta, cardX + 94, ry + 72 + slide);

        const chk = subProgress(localT, pItem.checkAt, pItem.checkAt + 0.45);
        drawDownloadOrCheckIcon(
          ctx,
          cardX + cardW - 92,
          ry + 67 + slide,
          26,
          chk
        );
        ctx.restore();
      });
      ctx.restore();
    }
  }

  // =========================================================================
  // ACT 5 (24.5–30.5s): NOTES, STUDY SMART & OFFLINE MOBILE EXPERIENCE
  // =========================================================================
  if (act === 4) {
    const headP = subProgress(localT, 0.1, 1.35);
    const phoneP = easeOutExpo(subProgress(localT, 0.25, 1.05));
    const guideP = easeOutExpo(subProgress(localT, 0.9, 1.75));
    const tipP = easeOutExpo(subProgress(localT, 1.6, 2.5));

    const drawMobileScreen = (px: number, py: number, pw: number, ph: number) => {
      fillRoundedRect(ctx, px, py, pw, ph, 38, '#0F172A');
      fillRoundedRect(ctx, px + 10, py + 10, pw - 20, ph - 20, 30, '#FFFFFF');

      // Search bar inside phone
      fillRoundedRect(ctx, px + 28, py + 42, pw - 56, 52, 16, COLORS.surface);
      strokeRoundedRect(ctx, px + 28, py + 42, pw - 56, 52, 16, COLORS.hairline, 1.5);
      ctx.font = '400 20px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = COLORS.subtle;
      ctx.textBaseline = 'middle';
      ctx.fillText('Search papers & notes...', px + 48, py + 69);

      // Offline badge row
      drawBadge(
        ctx,
        px + 28,
        py + 114,
        36,
        COLORS.tealTint,
        COLORS.tealDeep,
        '600 17px "Plus Jakarta Sans", sans-serif',
        'Works offline · Zero data needed',
        16,
        false
      );

      // Mini paper rows inside phone
      const items = [
        { t: 'KCSE 2023 Maths', s: 'Saved offline · 1.4 MB', c: COLORS.teal },
        { t: 'Form 3 Chemistry', s: 'Resume reading · Ch 4', c: COLORS.indigo },
        { t: 'Form 1 Biology', s: 'Study notes · Marked', c: COLORS.orange },
      ];
      items.forEach((it, idx) => {
        const iy = py + 174 + idx * 96;
        fillRoundedRect(ctx, px + 28, iy, pw - 56, 78, 16, COLORS.surface);
        fillRoundedRect(ctx, px + 44, iy + 18, 6, 42, 3, it.c);
        ctx.textBaseline = 'top';
        ctx.font = '600 21px "Outfit", sans-serif';
        ctx.fillStyle = COLORS.ink;
        ctx.fillText(it.t, px + 64, iy + 14);
        ctx.font = '400 17px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = COLORS.subtle;
        ctx.fillText(it.s, px + 64, iy + 44);
      });

      // Bottom share action inside phone
      fillRoundedRect(ctx, px + 28, py + ph - 92, pw - 56, 56, 16, COLORS.tealDeep);
      ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Share Paper on WhatsApp', px + pw / 2, py + ph - 63);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
    };

    if (isPortrait) {
      drawEyebrow(
        ctx,
        padX,
        246,
        COLORS.teal,
        COLORS.tealDeep,
        '500 27px "Plus Jakarta Sans", sans-serif',
        'Notes & Offline Study',
        42
      );

      drawMaskedLines(
        ctx,
        [
          { text: 'Works on any phone,' },
          { text: 'even offline.', color: COLORS.tealDeep },
        ],
        padX,
        304,
        94,
        '600 74px "Outfit", sans-serif',
        headP,
        'left'
      );

      ctx.save();
      ctx.globalAlpha *= phoneP;
      drawMobileScreen(padX, 558 + floatBob * 0.4, width - padX * 2, 590);
      ctx.restore();

      // Two companion cards below phone
      ctx.save();
      ctx.globalAlpha *= guideP;
      const halfW = (width - padX * 2 - 24) / 2;
      fillRoundedRect(ctx, padX, 1196, halfW, 180, 24, COLORS.surface);
      strokeRoundedRect(ctx, padX, 1196, halfW, 180, 24, COLORS.hairline, 2);
      fillRoundedRect(ctx, padX + 28, 1226, 44, 6, 3, COLORS.teal);
      ctx.font = '600 28px "Outfit", sans-serif';
      ctx.fillStyle = COLORS.ink;
      ctx.fillText('Revision Notes', padX + 28, 1248);
      ctx.font = '400 22px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = COLORS.muted;
      ctx.fillText('Clean topic summaries', padX + 28, 1296);

      fillRoundedRect(ctx, padX + halfW + 24, 1196, halfW, 180, 24, COLORS.surface);
      strokeRoundedRect(
        ctx,
        padX + halfW + 24,
        1196,
        halfW,
        180,
        24,
        COLORS.hairline,
        2
      );
      fillRoundedRect(ctx, padX + halfW + 52, 1226, 44, 6, 3, COLORS.indigo);
      ctx.font = '600 28px "Outfit", sans-serif';
      ctx.fillStyle = COLORS.ink;
      ctx.fillText('Study Guides', padX + halfW + 52, 1248);
      ctx.font = '400 22px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = COLORS.muted;
      ctx.fillText('Exam & topic checklists', padX + halfW + 52, 1296);
      ctx.restore();

      // Study Smart tip bar
      ctx.save();
      ctx.globalAlpha *= tipP;
      fillRoundedRect(
        ctx,
        padX,
        1412,
        width - padX * 2,
        172,
        24,
        COLORS.orangeTint
      );
      strokeRoundedRect(
        ctx,
        padX,
        1412,
        width - padX * 2,
        172,
        24,
        'rgba(249, 115, 22, 0.35)',
        2
      );
      ctx.font = '600 24px "Outfit", sans-serif';
      ctx.fillStyle = COLORS.orangeDeep;
      ctx.fillText('STUDY SMART', padX + 34, 1444);
      ctx.font = '600 29px "Outfit", sans-serif';
      ctx.fillStyle = COLORS.ink;
      ctx.fillText(
        'Short daily sessions beat last-minute cramming.',
        padX + 34,
        1492
      );
      ctx.restore();
    } else if (isSquare) {
      drawEyebrow(
        ctx,
        padX,
        166,
        COLORS.teal,
        COLORS.tealDeep,
        '500 22px "Plus Jakarta Sans", sans-serif',
        'Notes & Offline Study',
        36
      );

      drawMaskedLines(
        ctx,
        [{ text: 'Works on any phone, even offline.', color: COLORS.ink }],
        padX,
        214,
        64,
        '600 54px "Outfit", sans-serif',
        headP,
        'left'
      );

      ctx.save();
      ctx.globalAlpha *= phoneP;
      drawMobileScreen(padX, 316, 468, 594);
      ctx.restore();

      const rightX = padX + 498;
      const rightW = width - padX - rightX;

      ctx.save();
      ctx.globalAlpha *= guideP;
      fillRoundedRect(ctx, rightX, 316, rightW, 180, 22, COLORS.surface);
      strokeRoundedRect(ctx, rightX, 316, rightW, 180, 22, COLORS.hairline, 2);
      fillRoundedRect(ctx, rightX + 26, 344, 40, 6, 3, COLORS.teal);
      ctx.font = '600 25px "Outfit", sans-serif';
      ctx.fillStyle = COLORS.ink;
      ctx.fillText('Revision Notes', rightX + 26, 368);
      ctx.font = '400 20px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = COLORS.muted;
      ctx.fillText('Clear CBC & KCSE', rightX + 26, 412);
      ctx.fillText('topic summaries.', rightX + 26, 442);

      fillRoundedRect(ctx, rightX, 518, rightW, 180, 22, COLORS.surface);
      strokeRoundedRect(ctx, rightX, 518, rightW, 180, 22, COLORS.hairline, 2);
      fillRoundedRect(ctx, rightX + 26, 546, 40, 6, 3, COLORS.indigo);
      ctx.font = '600 25px "Outfit", sans-serif';
      ctx.fillStyle = COLORS.ink;
      ctx.fillText('Study Guides', rightX + 26, 570);
      ctx.font = '400 20px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = COLORS.muted;
      ctx.fillText('Structured checklists', rightX + 26, 614);
      ctx.fillText('for faster revision.', rightX + 26, 644);
      ctx.restore();

      ctx.save();
      ctx.globalAlpha *= tipP;
      fillRoundedRect(ctx, rightX, 720, rightW, 190, 22, COLORS.orangeTint);
      strokeRoundedRect(
        ctx,
        rightX,
        720,
        rightW,
        190,
        22,
        'rgba(249, 115, 22, 0.35)',
        2
      );
      ctx.font = '600 20px "Outfit", sans-serif';
      ctx.fillStyle = COLORS.orangeDeep;
      ctx.fillText('STUDY SMART', rightX + 26, 750);
      ctx.font = '600 24px "Outfit", sans-serif';
      ctx.fillStyle = COLORS.ink;
      ctx.fillText('Short daily sessions beat', rightX + 26, 796);
      ctx.fillText('last-minute cramming.', rightX + 26, 832);
      ctx.restore();
    } else {
      ctx.save();
      ctx.globalAlpha *= phoneP;
      drawMobileScreen(padX, 200 + floatBob * 0.5, 620, 640);
      ctx.restore();

      const rx = 820;
      const rw = width - rx - padX;

      drawEyebrow(
        ctx,
        rx,
        244,
        COLORS.teal,
        COLORS.tealDeep,
        '500 24px "Plus Jakarta Sans", sans-serif',
        'Notes & Offline Study',
        42
      );

      drawMaskedLines(
        ctx,
        [
          { text: 'Works on any phone,' },
          { text: 'even offline.', color: COLORS.tealDeep },
        ],
        rx,
        296,
        84,
        '600 68px "Outfit", sans-serif',
        headP,
        'left'
      );

      ctx.save();
      ctx.globalAlpha *= guideP;
      const halfW = (rw - 24) / 2;
      fillRoundedRect(ctx, rx, 504, halfW, 154, 22, COLORS.surface);
      strokeRoundedRect(ctx, rx, 504, halfW, 154, 22, COLORS.hairline, 2);
      fillRoundedRect(ctx, rx + 28, 532, 42, 6, 3, COLORS.teal);
      ctx.font = '600 26px "Outfit", sans-serif';
      ctx.fillStyle = COLORS.ink;
      ctx.fillText('Revision Notes', rx + 28, 554);
      ctx.font = '400 21px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = COLORS.muted;
      ctx.fillText('Clean syllabus summaries', rx + 28, 600);

      fillRoundedRect(ctx, rx + halfW + 24, 504, halfW, 154, 22, COLORS.surface);
      strokeRoundedRect(
        ctx,
        rx + halfW + 24,
        504,
        halfW,
        154,
        22,
        COLORS.hairline,
        2
      );
      fillRoundedRect(ctx, rx + halfW + 52, 532, 42, 6, 3, COLORS.indigo);
      ctx.font = '600 26px "Outfit", sans-serif';
      ctx.fillStyle = COLORS.ink;
      ctx.fillText('Study Guides', rx + halfW + 52, 554);
      ctx.font = '400 21px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = COLORS.muted;
      ctx.fillText('Guided exam checklists', rx + halfW + 52, 600);
      ctx.restore();

      ctx.save();
      ctx.globalAlpha *= tipP;
      fillRoundedRect(ctx, rx, 686, rw, 152, 22, COLORS.orangeTint);
      strokeRoundedRect(
        ctx,
        rx,
        686,
        rw,
        152,
        22,
        'rgba(249, 115, 22, 0.35)',
        2
      );
      ctx.font = '600 21px "Outfit", sans-serif';
      ctx.fillStyle = COLORS.orangeDeep;
      ctx.fillText('STUDY SMART', rx + 32, 718);
      ctx.font = '600 28px "Outfit", sans-serif';
      ctx.fillStyle = COLORS.ink;
      ctx.fillText(
        'Short daily sessions beat last-minute cramming.',
        rx + 32,
        762
      );
      ctx.restore();
    }
  }

  // =========================================================================
  // ACT 6 (30.5–36.5s): ALL LEVELS & WHATSAPP PEER SHARING
  // =========================================================================
  if (act === 5) {
    const headP = subProgress(localT, 0.1, 1.3);
    const levelsP = easeOutExpo(subProgress(localT, 0.35, 1.45));
    // Chat bubbles synced to audio pops at localT = 2.0 (32.5s) and 3.3 (33.8s)
    const msg1P = easeOutExpo(subProgress(localT, 1.9, 2.55));
    const msg2P = easeOutExpo(subProgress(localT, 3.2, 3.85));

    const levels = [
      { title: 'Junior School', sub: 'Grades 7–9 · CBC', accent: COLORS.teal },
      { title: 'Senior School', sub: 'Grades 10–12 · KCSE', accent: COLORS.indigo },
      { title: 'TVET', sub: 'Skills & Trades', accent: COLORS.orange },
      { title: 'University', sub: 'Course Units', accent: COLORS.tealDeep },
    ];

    if (isPortrait) {
      drawEyebrow(
        ctx,
        padX,
        246,
        COLORS.indigo,
        COLORS.indigo,
        '500 27px "Plus Jakarta Sans", sans-serif',
        'Every Level · Share With One Person',
        42
      );

      drawMaskedLines(
        ctx,
        [
          { text: 'Every level.' },
          { text: 'Better when shared.', color: COLORS.tealDeep },
        ],
        padX,
        304,
        94,
        '600 74px "Outfit", sans-serif',
        headP,
        'left'
      );

      // 2x2 Level Grid
      ctx.save();
      ctx.globalAlpha *= levelsP;
      const cellW = (width - padX * 2 - 24) / 2;
      levels.forEach((lv, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const cx = padX + col * (cellW + 24);
        const cy = 548 + row * 176;
        fillRoundedRect(ctx, cx, cy, cellW, 152, 24, COLORS.surface);
        strokeRoundedRect(ctx, cx, cy, cellW, 152, 24, COLORS.hairline, 2);
        fillRoundedRect(ctx, cx + 28, cy + 28, 44, 6, 3, lv.accent);
        ctx.font = '600 30px "Outfit", sans-serif';
        ctx.fillStyle = COLORS.ink;
        ctx.fillText(lv.title, cx + 28, cy + 52);
        ctx.font = '400 22px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = COLORS.muted;
        ctx.fillText(lv.sub, cx + 28, cy + 98);
      });
      ctx.restore();

      // WhatsApp Peer Sharing Preview
      const chatY = 930 + floatBob * 0.4;
      const chatW = width - padX * 2;
      fillRoundedRect(ctx, padX, chatY, chatW, 630, 32, COLORS.surface);
      strokeRoundedRect(ctx, padX, chatY, chatW, 630, 32, COLORS.hairline, 2);

      ctx.font = '600 27px "Outfit", sans-serif';
      ctx.fillStyle = COLORS.ink;
      ctx.fillText('Share it with a relative, friend, or study group', padX + 40, chatY + 42);

      // Outgoing share message
      ctx.save();
      ctx.globalAlpha *= msg1P;
      const b1Y = chatY + 120 + (1 - msg1P) * 18;
      fillRoundedRect(ctx, padX + 100, b1Y, chatW - 140, 214, 24, '#FFFFFF');
      strokeRoundedRect(ctx, padX + 100, b1Y, chatW - 140, 214, 24, COLORS.teal, 2);
      ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = COLORS.tealDeep;
      ctx.fillText('You shared · WhatsApp', padX + 136, b1Y + 28);
      ctx.font = '500 27px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = COLORS.ink;
      ctx.fillText('Found this for your revision:', padX + 136, b1Y + 76);
      ctx.font = '600 27px "Outfit", sans-serif';
      ctx.fillStyle = COLORS.indigo;
      ctx.fillText('shuleni.co.ke · Past papers & schemes', padX + 136, b1Y + 126);
      ctx.restore();

      // Incoming reply message
      ctx.save();
      ctx.globalAlpha *= msg2P;
      const b2Y = chatY + 372 + (1 - msg2P) * 18;
      fillRoundedRect(ctx, padX + 40, b2Y, chatW - 140, 196, 24, COLORS.tealTint);
      strokeRoundedRect(
        ctx,
        padX + 40,
        b2Y,
        chatW - 140,
        196,
        24,
        'rgba(20, 184, 166, 0.4)',
        2
      );
      ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = COLORS.tealDeep;
      ctx.fillText('Study Partner · Reply', padX + 76, b2Y + 28);
      ctx.font = '600 29px "Outfit", sans-serif';
      ctx.fillStyle = COLORS.ink;
      ctx.fillText('This is exactly what I needed!', padX + 76, b2Y + 76);
      ctx.font = '400 24px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = COLORS.muted;
      ctx.fillText('Passing it on to my cousin too.', padX + 76, b2Y + 124);
      ctx.restore();
    } else if (isSquare) {
      drawEyebrow(
        ctx,
        padX,
        166,
        COLORS.indigo,
        COLORS.indigo,
        '500 22px "Plus Jakarta Sans", sans-serif',
        'All Levels · Share With One Person',
        36
      );

      drawMaskedLines(
        ctx,
        [{ text: 'Every level. Better when shared.', color: COLORS.ink }],
        padX,
        214,
        64,
        '600 54px "Outfit", sans-serif',
        headP,
        'left'
      );

      ctx.save();
      ctx.globalAlpha *= levelsP;
      const w4 = (width - padX * 2 - 48) / 4;
      levels.forEach((lv, i) => {
        const cx = padX + i * (w4 + 16);
        fillRoundedRect(ctx, cx, 314, w4, 154, 18, COLORS.surface);
        strokeRoundedRect(ctx, cx, 314, w4, 154, 18, COLORS.hairline, 1.5);
        fillRoundedRect(ctx, cx + 20, 336, 36, 5, 2.5, lv.accent);
        ctx.font = '600 22px "Outfit", sans-serif';
        ctx.fillStyle = COLORS.ink;
        ctx.fillText(lv.title, cx + 20, 358);
        ctx.font = '400 16px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = COLORS.muted;
        ctx.fillText(lv.sub, cx + 20, 404);
      });
      ctx.restore();

      const chatW = width - padX * 2;
      fillRoundedRect(ctx, padX, 504, chatW, 446, 24, COLORS.surface);
      strokeRoundedRect(ctx, padX, 504, chatW, 446, 24, COLORS.hairline, 2);

      ctx.save();
      ctx.globalAlpha *= msg1P;
      fillRoundedRect(ctx, padX + 120, 540, chatW - 156, 168, 20, '#FFFFFF');
      strokeRoundedRect(ctx, padX + 120, 540, chatW - 156, 168, 20, COLORS.teal, 2);
      ctx.font = '500 19px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = COLORS.tealDeep;
      ctx.fillText('You shared · WhatsApp', padX + 152, 566);
      ctx.font = '500 24px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = COLORS.ink;
      ctx.fillText('Found this for your revision:', padX + 152, 606);
      ctx.font = '600 24px "Outfit", sans-serif';
      ctx.fillStyle = COLORS.indigo;
      ctx.fillText('shuleni.co.ke · Past papers & schemes', padX + 152, 648);
      ctx.restore();

      ctx.save();
      ctx.globalAlpha *= msg2P;
      fillRoundedRect(ctx, padX + 36, 738, chatW - 156, 174, 20, COLORS.tealTint);
      strokeRoundedRect(
        ctx,
        padX + 36,
        738,
        chatW - 156,
        174,
        20,
        'rgba(20, 184, 166, 0.4)',
        2
      );
      ctx.font = '500 19px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = COLORS.tealDeep;
      ctx.fillText('Study Partner · Reply', padX + 68, 764);
      ctx.font = '600 25px "Outfit", sans-serif';
      ctx.fillStyle = COLORS.ink;
      ctx.fillText('This is exactly what I needed!', padX + 68, 804);
      ctx.font = '400 21px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = COLORS.muted;
      ctx.fillText('Passing it on to my cousin too.', padX + 68, 848);
      ctx.restore();
    } else {
      drawEyebrow(
        ctx,
        padX,
        244,
        COLORS.indigo,
        COLORS.indigo,
        '500 24px "Plus Jakarta Sans", sans-serif',
        'Every Level · Better Shared',
        42
      );

      drawMaskedLines(
        ctx,
        [
          { text: 'Every level.' },
          { text: 'Better when shared.', color: COLORS.tealDeep },
        ],
        padX,
        296,
        84,
        '600 68px "Outfit", sans-serif',
        headP,
        'left'
      );

      ctx.save();
      ctx.globalAlpha *= levelsP;
      const cellW = 356;
      levels.forEach((lv, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const cx = padX + col * (cellW + 24);
        const cy = 516 + row * 172;
        fillRoundedRect(ctx, cx, cy, cellW, 148, 22, COLORS.surface);
        strokeRoundedRect(ctx, cx, cy, cellW, 148, 22, COLORS.hairline, 2);
        fillRoundedRect(ctx, cx + 26, cy + 28, 42, 6, 3, lv.accent);
        ctx.font = '600 28px "Outfit", sans-serif';
        ctx.fillStyle = COLORS.ink;
        ctx.fillText(lv.title, cx + 26, cy + 52);
        ctx.font = '400 21px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = COLORS.muted;
        ctx.fillText(lv.sub, cx + 26, cy + 96);
      });
      ctx.restore();

      const chatX = 940;
      const chatY = 230 + floatBob * 0.5;
      const chatW = width - chatX - padX;
      fillRoundedRect(ctx, chatX, chatY, chatW, 610, 28, COLORS.surface);
      strokeRoundedRect(ctx, chatX, chatY, chatW, 610, 28, COLORS.hairline, 2);

      ctx.font = '600 25px "Outfit", sans-serif';
      ctx.fillStyle = COLORS.ink;
      ctx.fillText('Share it with a relative, friend, or classmate', chatX + 40, chatY + 40);

      ctx.save();
      ctx.globalAlpha *= msg1P;
      const b1Y = chatY + 112 + (1 - msg1P) * 16;
      fillRoundedRect(ctx, chatX + 100, b1Y, chatW - 140, 200, 22, '#FFFFFF');
      strokeRoundedRect(ctx, chatX + 100, b1Y, chatW - 140, 200, 22, COLORS.teal, 2);
      ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = COLORS.tealDeep;
      ctx.fillText('You shared · WhatsApp', chatX + 136, b1Y + 26);
      ctx.font = '500 26px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = COLORS.ink;
      ctx.fillText('Found this for your revision:', chatX + 136, b1Y + 72);
      ctx.font = '600 26px "Outfit", sans-serif';
      ctx.fillStyle = COLORS.indigo;
      ctx.fillText('shuleni.co.ke · Past papers & schemes', chatX + 136, b1Y + 118);
      ctx.restore();

      ctx.save();
      ctx.globalAlpha *= msg2P;
      const b2Y = chatY + 350 + (1 - msg2P) * 16;
      fillRoundedRect(ctx, chatX + 40, b2Y, chatW - 140, 200, 22, COLORS.tealTint);
      strokeRoundedRect(
        ctx,
        chatX + 40,
        b2Y,
        chatW - 140,
        200,
        22,
        'rgba(20, 184, 166, 0.4)',
        2
      );
      ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = COLORS.tealDeep;
      ctx.fillText('Study Partner · Reply', chatX + 76, b2Y + 26);
      ctx.font = '600 28px "Outfit", sans-serif';
      ctx.fillStyle = COLORS.ink;
      ctx.fillText('This is exactly what I needed!', chatX + 76, b2Y + 72);
      ctx.font = '400 23px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = COLORS.muted;
      ctx.fillText('Pass it on to someone else too.', chatX + 76, b2Y + 122);
      ctx.restore();
    }
  }

  // =========================================================================
  // ACT 7 (36.5–42.0s): FINALE — RECREATED GOOGLE SEARCH FOR SHULENI
  // =========================================================================
  if (act === 6) {
    const searchP = easeOutExpo(subProgress(localT, 0.05, 0.7));
    const typeProgress = clamp01((localT - 0.3) / 0.85);
    const typedText = 'Shuleni'.slice(
      0,
      Math.max(1, Math.round(typeProgress * 7))
    );
    const resultP = easeOutExpo(subProgress(localT, 0.95, 1.75));
    const sitelinkP = easeOutExpo(subProgress(localT, 1.45, 2.35));
    const linkP = easeOutExpo(subProgress(localT, 2.0, 2.8));
    const tapRingP = subProgress(localT, 2.8, 3.65);

    const drawGoogleWordmark = (
      gx: number,
      gy: number,
      fontSize: number
    ): number => {
      const letters = [
        { ch: 'G', color: '#4285F4' },
        { ch: 'o', color: '#EA4335' },
        { ch: 'o', color: '#FBBC05' },
        { ch: 'g', color: '#4285F4' },
        { ch: 'l', color: '#34A853' },
        { ch: 'e', color: '#EA4335' },
      ];
      ctx.save();
      ctx.font = `600 ${fontSize}px "Outfit", sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      let cursorX = gx;
      letters.forEach((l) => {
        ctx.fillStyle = l.color;
        ctx.fillText(l.ch, cursorX, gy);
        cursorX += ctx.measureText(l.ch).width;
      });
      ctx.restore();
      return cursorX - gx;
    };

    const drawGoogleSearchBar = (
      sx: number,
      sy: number,
      sw: number,
      sh: number,
      wordSize: number,
      querySize: number
    ) => {
      ctx.save();
      ctx.globalAlpha *= searchP;

      // Soft elevation shadow + crisp Google border
      ctx.shadowColor = 'rgba(15, 23, 42, 0.08)';
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 8;
      fillRoundedRect(ctx, sx, sy, sw, sh, sh / 2, '#FFFFFF');
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;

      // Crisp border with subtle teal-indigo hint
      const borderGrad = ctx.createLinearGradient(sx, sy, sx + sw, sy);
      borderGrad.addColorStop(0, '#4285F4');
      borderGrad.addColorStop(0.5, COLORS.teal);
      borderGrad.addColorStop(1, COLORS.indigo);
      roundRectPath(ctx, sx, sy, sw, sh, sh / 2);
      ctx.strokeStyle = borderGrad;
      ctx.lineWidth = 3;
      ctx.stroke();

      const innerPadX = sh * 0.42;
      const gW = drawGoogleWordmark(sx + innerPadX, sy + sh / 2 + 1, wordSize);

      // Subtle vertical separator
      const sepX = sx + innerPadX + gW + 22;
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(sepX, sy + sh * 0.25, 2, sh * 0.5);

      // Typed query "Shuleni" + blinking cursor
      ctx.font = `500 ${querySize}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#202124';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const tx = sepX + 22;
      ctx.fillText(typedText, tx, sy + sh / 2 + 1);

      if (localT < 1.55 || Math.floor(timeSec * 3) % 2 === 0) {
        const tw = ctx.measureText(typedText).width;
        fillRoundedRect(
          ctx,
          tx + tw + 5,
          sy + sh * 0.28,
          2.5,
          sh * 0.44,
          1.25,
          '#4285F4'
        );
      }

      // Magnifying glass icon on right
      const mx = sx + sw - sh * 0.52;
      const my = sy + sh * 0.47;
      const mr = sh * 0.16;
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.strokeStyle = '#0D9488';
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(mx + mr * 0.72, my + mr * 0.72);
      ctx.lineTo(mx + mr * 1.45, my + mr * 1.45);
      ctx.lineCap = 'round';
      ctx.stroke();

      ctx.restore();
    };

    const drawChevronCircle = (
      cxPos: number,
      cyPos: number,
      r: number,
      withCircle: boolean
    ) => {
      ctx.save();
      if (withCircle) {
        ctx.beginPath();
        ctx.arc(cxPos, cyPos, r, 0, Math.PI * 2);
        ctx.fillStyle = '#F1F3F4';
        ctx.fill();
      }
      ctx.strokeStyle = '#5F6368';
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const s = r * 0.34;
      ctx.beginPath();
      ctx.moveTo(cxPos - s * 0.4, cyPos - s);
      ctx.lineTo(cxPos + s * 0.6, cyPos);
      ctx.lineTo(cxPos - s * 0.4, cyPos + s);
      ctx.stroke();
      ctx.restore();
    };

    const drawGoogleSerpCard = (
      rx: number,
      ry: number,
      rw: number,
      rh: number,
      compact: boolean,
      showAllRows: boolean
    ) => {
      ctx.save();
      ctx.globalAlpha *= resultP;
      const slideY = (1 - resultP) * 20;
      const pad = compact ? 28 : 36;

      fillRoundedRect(ctx, rx, ry + slideY, rw, rh, 26, '#FFFFFF');
      strokeRoundedRect(
        ctx,
        rx,
        ry + slideY,
        rw,
        rh,
        26,
        COLORS.hairline,
        2
      );

      // 1. Site favicon + Shuleni + https://shuleni.co.ke
      const logoSz = compact ? 38 : 46;
      const headerY = ry + pad + slideY;
      drawLogoMark(ctx, rx + pad, headerY, logoSz, 1);

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = `600 ${compact ? 20 : 24}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#202124';
      ctx.fillText('Shuleni', rx + pad + logoSz + 14, headerY + 1);

      ctx.font = `400 ${compact ? 17 : 19}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#4D5156';
      ctx.fillText(
        'https://shuleni.co.ke',
        rx + pad + logoSz + 14,
        headerY + (compact ? 22 : 26)
      );

      // Three-dot menu icon on right
      for (let d = 0; d < 3; d++) {
        ctx.beginPath();
        ctx.arc(rx + rw - pad - 6, headerY + 12 + d * 7, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = '#5F6368';
        ctx.fill();
      }

      // 2. Classic Google Blue Link Title (#1A0DAB)
      const titleY = headerY + logoSz + (compact ? 14 : 20);
      ctx.font = `600 ${compact ? 26 : 32}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#1A0DAB';
      if (isPortrait) {
        ctx.fillText('Shuleni - School Management System,', rx + pad, titleY);
        ctx.fillText('Past Papers & Learning Resources', rx + pad, titleY + 38);
      } else {
        ctx.fillText(
          'Shuleni - School Management System, Past Papers ...',
          rx + pad,
          titleY
        );
      }

      // Tap highlight pulse on the main title around 2.8s
      if (tapRingP > 0 && tapRingP < 1) {
        const ringAlpha = (1 - tapRingP) * 0.45;
        ctx.save();
        ctx.strokeStyle = `rgba(20, 184, 166, ${ringAlpha})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(
          rx + pad + 180,
          titleY + 18,
          12 + tapRingP * 44,
          0,
          Math.PI * 2
        );
        ctx.stroke();
        ctx.restore();
      }

      // 3. Snippet description (#4D5156)
      const snipY = titleY + (isPortrait ? 86 : 42);
      ctx.font = `400 ${compact ? 18 : 21}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#4D5156';
      ctx.fillText(
        'Shuleni - School Management, centralized repository for school',
        rx + pad,
        snipY
      );
      ctx.fillText(
        'past papers and educational resources to help students excel.',
        rx + pad,
        snipY + (compact ? 25 : 29)
      );

      // 4. Staggered Google Sitelinks rows
      ctx.save();
      ctx.globalAlpha *= sitelinkP;
      let curY = snipY + (compact ? 64 : 78);

      const featuredLinks = [
        {
          title: 'Contact Us',
          sub: 'Reach Shuleni support · centralized repository for schools & learners',
        },
        {
          title: 'Trusted by 500+ Teachers',
          sub: 'Verified past papers, marking schemes & revision notes nationwide',
        },
      ];

      featuredLinks.forEach((item) => {
        ctx.fillStyle = '#DADCE0';
        ctx.fillRect(rx + pad, curY, rw - pad * 2, 1.5);
        curY += compact ? 14 : 18;

        ctx.font = `500 ${compact ? 22 : 25}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillStyle = '#1A0DAB';
        ctx.fillText(item.title, rx + pad + 8, curY);

        ctx.font = `400 ${compact ? 17 : 19}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillStyle = '#4D5156';
        ctx.fillText(
          item.sub,
          rx + pad + 8,
          curY + (compact ? 28 : 33)
        );

        drawChevronCircle(
          rx + rw - pad - 20,
          curY + (compact ? 24 : 28),
          compact ? 16 : 19,
          true
        );
        curY += compact ? 62 : 76;
      });

      const compactLinks = showAllRows
        ? ['Student Login', 'Super Admin Login', 'Donate']
        : ['Student Login', 'Super Admin Login'];

      compactLinks.forEach((label) => {
        ctx.fillStyle = '#DADCE0';
        ctx.fillRect(rx + pad, curY, rw - pad * 2, 1.5);
        curY += compact ? 13 : 16;

        ctx.font = `500 ${compact ? 21 : 24}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillStyle = '#1A0DAB';
        ctx.fillText(label, rx + pad + 8, curY);

        drawChevronCircle(
          rx + rw - pad - 20,
          curY + (compact ? 12 : 14),
          compact ? 14 : 16,
          false
        );
        curY += compact ? 40 : 48;
      });

      ctx.fillStyle = '#DADCE0';
      ctx.fillRect(rx + pad, curY, rw - pad * 2, 1.5);
      curY += compact ? 14 : 18;

      ctx.font = `500 ${compact ? 19 : 22}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#1A0DAB';
      ctx.fillText('More results from shuleni.co.ke »', rx + pad + 8, curY);

      ctx.restore();
      ctx.restore();
    };

    const cx = width / 2;

    if (isPortrait) {
      drawEyebrow(
        ctx,
        padX,
        240,
        COLORS.teal,
        COLORS.tealDeep,
        '500 26px "Plus Jakarta Sans", sans-serif',
        'Find Shuleni on Google',
        40
      );

      drawMaskedLines(
        ctx,
        [{ text: 'Search Shuleni.', color: COLORS.ink }],
        padX,
        292,
        82,
        '600 70px "Outfit", sans-serif',
        subProgress(localT, 0.05, 0.95),
        'left'
      );

      drawGoogleSearchBar(padX, 424, width - padX * 2, 92, 38, 32);
      drawGoogleSerpCard(padX, 544, width - padX * 2, 690, false, true);

      ctx.save();
      ctx.globalAlpha *= linkP;
      ctx.textAlign = 'center';
      ctx.font = '600 32px "Outfit", sans-serif';
      ctx.fillStyle = COLORS.tealDeep;
      ctx.fillText('Learn · Practise · Excel', cx, 1324);

      ctx.font = '400 26px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = COLORS.muted;
      ctx.fillText(
        'Junior School · Senior School · TVET · University',
        cx,
        1376
      );

      const urlText = 'https://shuleni.co.ke';
      ctx.font = '600 50px "JetBrains Mono", monospace';
      ctx.fillStyle = COLORS.indigo;
      const uw = ctx.measureText(urlText).width;
      const urlY = 1468;
      ctx.fillText(urlText, cx, urlY);
      fillRoundedRect(ctx, cx - uw / 2, urlY + 62, uw, 4, 2, COLORS.teal);
      ctx.restore();
    } else if (isSquare) {
      drawMaskedLines(
        ctx,
        [{ text: 'Search Shuleni.', color: COLORS.ink }],
        cx,
        146,
        60,
        '600 52px "Outfit", sans-serif',
        subProgress(localT, 0.05, 0.95),
        'center'
      );

      drawGoogleSearchBar(padX, 224, width - padX * 2, 74, 30, 26);
      drawGoogleSerpCard(padX, 320, width - padX * 2, 466, true, false);

      ctx.save();
      ctx.globalAlpha *= linkP;
      ctx.textAlign = 'center';
      const urlText = 'https://shuleni.co.ke';
      ctx.font = '600 40px "JetBrains Mono", monospace';
      ctx.fillStyle = COLORS.indigo;
      const uw = ctx.measureText(urlText).width;
      const urlY = 842;
      ctx.fillText(urlText, cx, urlY);
      fillRoundedRect(ctx, cx - uw / 2, urlY + 50, uw, 4, 2, COLORS.teal);

      ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = COLORS.tealDeep;
      ctx.fillText('Smart Learning Starts Here · Learn · Practise · Excel', cx, 922);
      ctx.restore();
    } else {
      drawEyebrow(
        ctx,
        padX,
        244,
        COLORS.teal,
        COLORS.tealDeep,
        '500 24px "Plus Jakarta Sans", sans-serif',
        'Find Shuleni on Google',
        42
      );

      drawMaskedLines(
        ctx,
        [
          { text: 'Search Shuleni.' },
          { text: 'Start excelling.', color: COLORS.indigo },
        ],
        padX,
        298,
        90,
        '600 72px "Outfit", sans-serif',
        subProgress(localT, 0.05, 0.95),
        'left'
      );

      drawBrandRibbon(
        ctx,
        padX + 110,
        516,
        220,
        7,
        subProgress(localT, 0.65, 1.35)
      );

      ctx.save();
      ctx.globalAlpha *= linkP;
      ctx.font = '600 26px "Outfit", sans-serif';
      ctx.fillStyle = COLORS.tealDeep;
      ctx.fillText('Learn · Practise · Excel', padX, 560);
      ctx.font = '400 22px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = COLORS.muted;
      ctx.fillText('Junior School · Senior School · TVET · University', padX, 604);

      const urlText = 'https://shuleni.co.ke';
      ctx.font = '600 42px "JetBrains Mono", monospace';
      ctx.fillStyle = COLORS.indigo;
      const uw = ctx.measureText(urlText).width;
      const urlY = 696;
      ctx.fillText(urlText, padX, urlY);
      fillRoundedRect(ctx, padX, urlY + 54, uw, 4, 2, COLORS.teal);
      ctx.restore();

      const rx = 776;
      const rw = width - rx - padX;
      drawGoogleSearchBar(rx, 196, rw, 84, 34, 28);
      drawGoogleSerpCard(rx, 302, rw, 536, true, true);
    }
  }
}

export function renderShuleniAdFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timeSec: number,
  format: VideoFormat,
  edition: AdEdition = 'teachers'
): void {
  if (edition === 'teachers') {
    renderTeacherAdFrame(ctx, width, height, timeSec, format, cachedLogo);
    return;
  }
  if (edition === 'admins') {
    renderAdminAdFrame(ctx, width, height, timeSec, format, cachedLogo);
    return;
  }

  const isPortrait = format === 'portrait';
  const padX = isPortrait ? 92 : format === 'square' ? 80 : 116;

  // 1. Living Minimalist Background + Soft Teal/Indigo/Orange Radial Washes
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, width, height);

  const driftX1 = width * (0.76 + Math.sin(timeSec * 0.25) * 0.14);
  const driftY1 = height * (0.18 + Math.cos(timeSec * 0.22) * 0.1);
  const wash1 = ctx.createRadialGradient(
    driftX1,
    driftY1,
    20,
    driftX1,
    driftY1,
    width * 0.65
  );
  wash1.addColorStop(0, 'rgba(40, 199, 196, 0.09)');
  wash1.addColorStop(0.55, 'rgba(79, 70, 229, 0.04)');
  wash1.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = wash1;
  ctx.fillRect(0, 0, width, height);

  const driftX2 = width * (0.22 + Math.cos(timeSec * 0.2) * 0.12);
  const driftY2 = height * (0.82 + Math.sin(timeSec * 0.18) * 0.1);
  const wash2 = ctx.createRadialGradient(
    driftX2,
    driftY2,
    20,
    driftX2,
    driftY2,
    width * 0.55
  );
  wash2.addColorStop(0, 'rgba(249, 115, 22, 0.06)');
  wash2.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = wash2;
  ctx.fillRect(0, 0, width, height);

  // Continuous gentle camera-panning dot grid
  ctx.save();
  ctx.fillStyle = COLORS.gridDot;
  ctx.globalAlpha = 0.5;
  const spacing = isPortrait ? 44 : 40;
  const panOffset = (timeSec * 14) % spacing;
  for (let gx = spacing - panOffset; gx < width; gx += spacing) {
    for (let gy = spacing; gy < height; gy += spacing) {
      ctx.fillRect(gx, gy, 2, 2);
    }
  }
  ctx.restore();

  // Active Act index
  let activeAct = 6;
  for (let i = 0; i < 7; i++) {
    if (timeSec >= ACT_BOUNDARIES[i] && timeSec < ACT_BOUNDARIES[i + 1]) {
      activeAct = i;
      break;
    }
  }

  // 2. Render Overlapping Scenes with Continuous Camera Glide
  for (let actIdx = 0; actIdx < 7; actIdx++) {
    const cam = getSceneCameraState(actIdx, timeSec, width, height, format);
    if (!cam.visible) continue;

    ctx.save();
    ctx.globalAlpha = cam.alpha;
    ctx.translate(width / 2 + cam.offsetX, height / 2 + cam.offsetY);
    ctx.scale(cam.scale, cam.scale);
    ctx.translate(-width / 2, -height / 2);

    renderSceneContent(
      ctx,
      actIdx,
      cam.localT,
      timeSec,
      width,
      height,
      format
    );
    ctx.restore();
  }

  // 3. Persistent Crisp Top Brand Header
  ctx.save();
  const topY = isPortrait ? 78 : 50;
  const topLogoSize = isPortrait ? 44 : 36;
  drawLogoMark(ctx, padX, topY, topLogoSize, 1);

  ctx.font = `600 ${isPortrait ? 34 : 28}px "Outfit", sans-serif`;
  ctx.fillStyle = COLORS.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    'shuleni.co.ke',
    padX + topLogoSize + (isPortrait ? 16 : 14),
    topY + topLogoSize / 2
  );

  ctx.font = `500 ${isPortrait ? 26 : 20}px "JetBrains Mono", monospace`;
  ctx.fillStyle = COLORS.subtle;
  ctx.textAlign = 'right';
  ctx.fillText(`0${activeAct + 1} / 07`, width - padX, topY + topLogoSize / 2);
  ctx.restore();

  // 4. Smooth Shuleni Teal-Indigo-Orange Bottom Progress Bar
  const totalP = clamp01(timeSec / TOTAL_SEC);
  const barH = isPortrait ? 8 : 6;
  const barY = height - barH;
  ctx.fillStyle = COLORS.hairline;
  ctx.fillRect(0, barY, width, barH);
  const progressGrad = ctx.createLinearGradient(0, 0, width, 0);
  progressGrad.addColorStop(0, COLORS.teal);
  progressGrad.addColorStop(0.55, COLORS.indigo);
  progressGrad.addColorStop(1, COLORS.orange);
  ctx.fillStyle = progressGrad;
  ctx.fillRect(0, barY, width * totalP, barH);
}
