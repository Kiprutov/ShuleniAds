import type { VideoFormat } from './types';
import {
  ACT_BOUNDARIES,
  LIGHT_PALETTE as C,
  clamp01,
  drawBrandHeaderAndProgress,
  drawCheckCircle,
  drawGoogleSearchBar,
  drawGoogleWordmark,
  drawLightStudioBackdrop,
  drawLogoMark,
  easeInOutCubic,
  easeOutBack,
  easeOutExpo,
  fillRoundedRect,
  getSceneCam,
  lerp,
  strokeRoundedRect,
  subProgress,
} from './canvasPrimitives';

export function renderAdminAdFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timeSec: number,
  format: VideoFormat,
  logoImg: HTMLImageElement | null
): void {
  const isPortrait = format === 'portrait';
  const isSquare = format === 'square';
  const padX = isPortrait ? 92 : isSquare ? 80 : 116;

  drawLightStudioBackdrop(
    ctx,
    width,
    height,
    timeSec,
    format,
    'rgba(79, 70, 229, 0.1)',
    'rgba(13, 148, 136, 0.08)'
  );

  let activeAct = 6;
  for (let i = 0; i < 7; i++) {
    if (timeSec >= ACT_BOUNDARIES[i] && timeSec < ACT_BOUNDARIES[i + 1]) {
      activeAct = i;
      break;
    }
  }

  for (let actIdx = 0; actIdx < 7; actIdx++) {
    const cam = getSceneCam(actIdx, timeSec, width, height, format);
    if (!cam.visible) continue;

    ctx.save();
    ctx.globalAlpha = cam.alpha;
    ctx.translate(width / 2 + cam.offsetX, height / 2 + cam.offsetY);
    ctx.scale(cam.scale, cam.scale);
    ctx.translate(-width / 2, -height / 2);

    renderAdminAct(
      ctx,
      actIdx,
      cam.localT,
      timeSec,
      width,
      height,
      padX,
      format,
      logoImg
    );
    ctx.restore();
  }

  drawBrandHeaderAndProgress(
    ctx,
    width,
    height,
    timeSec,
    activeAct,
    padX,
    format,
    logoImg,
    'ADMINS'
  );
}

function renderAdminAct(
  ctx: CanvasRenderingContext2D,
  actIdx: number,
  localT: number,
  timeSec: number,
  width: number,
  height: number,
  padX: number,
  format: VideoFormat,
  logoImg: HTMLImageElement | null
) {
  const isPortrait = format === 'portrait';
  const isSquare = format === 'square';
  const contentW = width - padX * 2;

  // ACT 1 (0–6.0s): "One calm command desk for your entire school."
  if (actIdx === 0) {
    const titleIn = easeOutExpo(subProgress(localT, 0.04, 0.34));
    const cardsIn = easeOutExpo(subProgress(localT, 0.2, 0.56));
    const mergeIn = easeInOutCubic(subProgress(localT, 0.54, 0.92));

    const heroY = isPortrait ? 265 : isSquare ? 185 : 205;
    ctx.save();
    ctx.globalAlpha *= titleIn;
    ctx.textAlign = isPortrait || isSquare ? 'center' : 'left';
    ctx.textBaseline = 'top';
    const hx = isPortrait || isSquare ? width / 2 : padX;

    ctx.font = `600 ${isPortrait ? 26 : 21}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = C.indigo;
    ctx.fillText('SCHOOL ADMINISTRATION & SUPER ADMIN', hx, heroY);

    ctx.font = `700 ${isPortrait ? 82 : isSquare ? 64 : 74}px "Outfit", sans-serif`;
    ctx.fillStyle = C.ink;
    if (isPortrait) {
      ctx.fillText('Run every term', hx, heroY + 54);
      ctx.fillText('without chaos.', hx, heroY + 148);
    } else if (isSquare) {
      ctx.fillText('Run every term', hx, heroY + 46);
      ctx.fillText('without chaos.', hx, heroY + 120);
    } else {
      ctx.fillText('Run every term', hx, heroY + 48);
      ctx.fillText('with zero chaos.', hx, heroY + 132);
    }

    ctx.font = `400 ${isPortrait ? 31 : 25}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = C.muted;
    const subY = heroY + (isPortrait ? 260 : isSquare ? 210 : 228);
    if (isPortrait || isSquare) {
      ctx.fillText('Fee reconciliation, staff schedules, enrollment,', hx, subY);
      ctx.fillText('and guardian notices inside one clear portal.', hx, subY + 40);
    } else {
      ctx.fillText('Fee reconciliation, timetables, attendance,', hx, subY);
      ctx.fillText('and guardian briefings in one admin desk.', hx, subY + 38);
    }
    ctx.restore();

    const cards = [
      {
        title: 'Scattered Fee Ledgers',
        detail: 'Replace manual receipts with auto M-Pesa sync',
        accent: C.indigo,
      },
      {
        title: 'Timetable Clashes',
        detail: 'Verify 24 streams & teacher cover instantly',
        accent: C.teal,
      },
      {
        title: 'Noisy Parent Inquiries',
        detail: 'Send verified fee receipts & term briefs in 1 tap',
        accent: C.orange,
      },
    ];

    const listTop = isPortrait ? 780 : isSquare ? 520 : 210;
    const listX = isPortrait || isSquare ? padX : 1000;
    const listW = isPortrait || isSquare ? contentW : width - listX - padX;
    const cardH = isPortrait ? 168 : isSquare ? 118 : 142;
    const cardGap = isPortrait ? 26 : 18;

    cards.forEach((item, idx) => {
      const stagger = clamp01((cardsIn - idx * 0.14) / 0.6);
      const y = listTop + idx * (cardH + cardGap) - mergeIn * (idx - 1) * 10;
      const slideX = (1 - stagger) * 44;
      ctx.save();
      ctx.globalAlpha *= stagger;
      ctx.shadowColor = 'rgba(15, 23, 42, 0.05)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 6;
      fillRoundedRect(ctx, listX + slideX, y, listW, cardH, 20, C.bg);
      ctx.restore();

      ctx.save();
      ctx.globalAlpha *= stagger;
      strokeRoundedRect(ctx, listX + slideX, y, listW, cardH, 20, C.hairline);
      fillRoundedRect(
        ctx,
        listX + slideX + 24,
        y + 24,
        6,
        cardH - 48,
        3,
        item.accent
      );

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = `600 ${isPortrait ? 31 : 23}px "Outfit", sans-serif`;
      ctx.fillStyle = C.ink;
      ctx.fillText(item.title, listX + slideX + 48, y + (isPortrait ? 36 : 26));

      ctx.font = `400 ${isPortrait ? 24 : 18}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = C.subtle;
      ctx.fillText(item.detail, listX + slideX + 48, y + (isPortrait ? 86 : 64));
      ctx.restore();
    });

    if (mergeIn > 0.05) {
      const pop = easeOutBack(subProgress(localT, 0.58, 0.88));
      const boxW = isPortrait || isSquare ? contentW : listW;
      const boxH = isPortrait ? 280 : isSquare ? 185 : 225;
      const boxX = isPortrait || isSquare ? padX : listX;
      const boxY = isPortrait ? 1420 : isSquare ? 745 : 700;

      ctx.save();
      ctx.globalAlpha *= mergeIn;
      ctx.translate(boxX + boxW / 2, boxY + boxH / 2);
      ctx.scale(lerp(0.94, 1, pop), lerp(0.94, 1, pop));
      ctx.translate(-(boxX + boxW / 2), -(boxY + boxH / 2));

      fillRoundedRect(ctx, boxX, boxY, boxW, boxH, 24, C.indigoSoft);
      strokeRoundedRect(ctx, boxX, boxY, boxW, boxH, 24, C.indigo, 2);

      const iconSz = isPortrait ? 68 : 54;
      drawLogoMark(ctx, logoImg, boxX + 34, boxY + (boxH - iconSz) / 2, iconSz, 1);

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const tx = boxX + 34 + iconSz + 24;
      ctx.font = `700 ${isPortrait ? 36 : 26}px "Outfit", sans-serif`;
      ctx.fillStyle = C.ink;
      ctx.fillText('Shuleni Super Admin Desk', tx, boxY + (isPortrait ? 76 : 52));
      ctx.font = `500 ${isPortrait ? 24 : 18}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = C.indigo;
      ctx.fillText(
        'Fees · Staff · Attendance · Parent Briefings',
        tx,
        boxY + (isPortrait ? 132 : 94)
      );
      ctx.restore();
    }
  }

  // ACT 2 (6.0–12.5s): Live Fee Collection & M-Pesa Reconciliation
  if (actIdx === 1) {
    const headIn = easeOutExpo(subProgress(localT, 0.0, 0.25));
    const countP = easeOutExpo(subProgress(localT, 0.14, 0.72));
    const barsP = easeOutExpo(subProgress(localT, 0.22, 0.8));

    const headX = isPortrait || isSquare ? width / 2 : padX;
    const headY = isPortrait ? 220 : isSquare ? 156 : 205;

    ctx.save();
    ctx.globalAlpha *= headIn;
    ctx.textAlign = isPortrait || isSquare ? 'center' : 'left';
    ctx.textBaseline = 'top';
    ctx.font = `600 ${isPortrait ? 24 : 19}px "JetBrains Mono", monospace`;
    ctx.fillStyle = C.teal;
    ctx.fillText('01 · LIVE FEE RECONCILIATION', headX, headY);

    ctx.font = `700 ${isPortrait ? 72 : isSquare ? 56 : 64}px "Outfit", sans-serif`;
    ctx.fillStyle = C.ink;
    if (isPortrait) {
      ctx.fillText('Every shilling', headX, headY + 48);
      ctx.fillText('reconciled live.', headX, headY + 132);
    } else if (isSquare) {
      ctx.fillText('Every shilling tracked.', headX, headY + 40);
    } else {
      ctx.fillText('Every term fee', headX, headY + 44);
      ctx.fillText('reconciled live.', headX, headY + 118);
    }

    ctx.font = `400 ${isPortrait ? 28 : 22}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = C.muted;
    const subY = headY + (isPortrait ? 236 : isSquare ? 120 : 210);
    if (isPortrait || isSquare) {
      ctx.fillText(
        'Automatic M-Pesa & bank sync with instant digital receipts per learner.',
        headX,
        subY
      );
    } else {
      ctx.fillText('Automatic M-Pesa & bank matching across', headX, subY);
      ctx.fillText('every form, stream, and term invoice.', headX, subY + 34);
    }
    ctx.restore();

    const panelX = isPortrait || isSquare ? padX : 820;
    const panelY = isPortrait ? 575 : isSquare ? 345 : 175;
    const panelW = isPortrait || isSquare ? contentW : width - panelX - padX;
    const panelH = isPortrait ? 1040 : isSquare ? 600 : 735;

    ctx.save();
    ctx.globalAlpha *= headIn;
    fillRoundedRect(ctx, panelX, panelY, panelW, panelH, 28, C.bg);
    strokeRoundedRect(ctx, panelX, panelY, panelW, panelH, 28, C.hairline, 1.5);

    const pPad = isPortrait ? 44 : 34;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = `600 ${isPortrait ? 26 : 19}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = C.subtle;
    ctx.fillText('Term 2 Collection Rate', panelX + pPad, panelY + pPad);

    ctx.font = `700 ${isPortrait ? 86 : isSquare ? 62 : 74}px "JetBrains Mono", monospace`;
    ctx.fillStyle = C.teal;
    ctx.fillText(
      `${(countP * 94.2).toFixed(1)}%`,
      panelX + pPad,
      panelY + pPad + (isPortrait ? 42 : 34)
    );

    ctx.font = `500 ${isPortrait ? 24 : 18}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = C.indigo;
    ctx.fillText(
      '1,206 of 1,280 learners cleared · Zero lost receipts',
      panelX + pPad,
      panelY + pPad + (isPortrait ? 148 : 122)
    );

    const weeks = ['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7', 'W8'];
    const heights = [0.38, 0.52, 0.63, 0.72, 0.79, 0.86, 0.91, 0.96];
    const chartTop = panelY + (isPortrait ? 310 : isSquare ? 225 : 265);
    const chartH = isPortrait ? 430 : isSquare ? 215 : 275;
    const bw = (panelW - pPad * 2 - (weeks.length - 1) * 14) / weeks.length;

    weeks.forEach((wk, i) => {
      const bx = panelX + pPad + i * (bw + 14);
      const h = chartH * heights[i] * barsP;
      const by = chartTop + chartH - h;
      const col = i >= 6 ? C.teal : i >= 4 ? C.indigo : '#CBD5E1';
      fillRoundedRect(ctx, bx, by, bw, Math.max(8, h), 8, col);
      ctx.textAlign = 'center';
      ctx.font = `500 ${isPortrait ? 20 : 15}px "JetBrains Mono", monospace`;
      ctx.fillStyle = C.subtle;
      ctx.fillText(wk, bx + bw / 2, chartTop + chartH + 14);
    });

    const receiptY = panelY + panelH - (isPortrait ? 175 : isSquare ? 105 : 132);
    const receiptH = isPortrait ? 118 : isSquare ? 72 : 92;
    fillRoundedRect(
      ctx,
      panelX + pPad,
      receiptY,
      panelW - pPad * 2,
      receiptH,
      18,
      C.tealSoft
    );
    strokeRoundedRect(
      ctx,
      panelX + pPad,
      receiptY,
      panelW - pPad * 2,
      receiptH,
      18,
      C.teal,
      1.5
    );
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `600 ${isPortrait ? 27 : 20}px "Outfit", sans-serif`;
    ctx.fillStyle = C.teal;
    ctx.fillText(
      'Latest M-Pesa Sync: KES 14,500 · Receipt #SH-2049 Verified ✓',
      panelX + panelW / 2,
      receiptY + receiptH / 2
    );
    ctx.restore();
  }

  // ACT 3 (12.5–18.0s): Staff & Timetable Zero-Conflict Control
  if (actIdx === 2) {
    const headIn = easeOutExpo(subProgress(localT, 0.0, 0.25));
    const listIn = easeOutExpo(subProgress(localT, 0.16, 0.68));

    const headX = isPortrait || isSquare ? width / 2 : padX;
    const headY = isPortrait ? 220 : isSquare ? 156 : 205;

    ctx.save();
    ctx.globalAlpha *= headIn;
    ctx.textAlign = isPortrait || isSquare ? 'center' : 'left';
    ctx.textBaseline = 'top';
    ctx.font = `600 ${isPortrait ? 24 : 19}px "JetBrains Mono", monospace`;
    ctx.fillStyle = C.indigo;
    ctx.fillText('02 · STAFF & TIMETABLE CONTROL', headX, headY);

    ctx.font = `700 ${isPortrait ? 72 : isSquare ? 56 : 64}px "Outfit", sans-serif`;
    ctx.fillStyle = C.ink;
    if (isPortrait) {
      ctx.fillText('Zero timetable', headX, headY + 48);
      ctx.fillText('conflicts.', headX, headY + 132);
    } else if (isSquare) {
      ctx.fillText('Zero timetable clashes.', headX, headY + 40);
    } else {
      ctx.fillText('Zero timetable', headX, headY + 44);
      ctx.fillText('conflicts.', headX, headY + 118);
    }

    ctx.font = `400 ${isPortrait ? 28 : 22}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = C.muted;
    const subY = headY + (isPortrait ? 236 : isSquare ? 120 : 210);
    if (isPortrait || isSquare) {
      ctx.fillText(
        '42 active teachers verified across 24 streams with instant cover alerts.',
        headX,
        subY
      );
    } else {
      ctx.fillText('Balance teaching loads, verify attendance,', headX, subY);
      ctx.fillText('and assign lesson cover across 24 streams.', headX, subY + 34);
    }
    ctx.restore();

    const rows = [
      { label: 'Form 1–4 Master Timetable', status: '0 Clashes · 24 Streams', color: C.teal },
      { label: 'Active Staff Check-in Today', status: '42 / 42 Present', color: C.indigo },
      { label: 'Substitute Lesson Cover', status: 'Auto-Assigned · Math 2W', color: C.orange },
      { label: 'Department Exam Sign-off', status: '6 / 6 HODs Approved', color: C.teal },
    ];

    const panelX = isPortrait || isSquare ? padX : 820;
    const panelY = isPortrait ? 570 : isSquare ? 345 : 175;
    const panelW = isPortrait || isSquare ? contentW : width - panelX - padX;
    const panelH = isPortrait ? 1020 : isSquare ? 590 : 735;

    ctx.save();
    ctx.globalAlpha *= headIn;
    fillRoundedRect(ctx, panelX, panelY, panelW, panelH, 28, C.bg);
    strokeRoundedRect(ctx, panelX, panelY, panelW, panelH, 28, C.hairline, 1.5);

    const pPad = isPortrait ? 40 : 32;
    const rowH = isPortrait ? 205 : isSquare ? 116 : 144;
    const rowGap = isPortrait ? 24 : 16;
    const startY = panelY + (isPortrait ? 56 : 44);

    rows.forEach((r, idx) => {
      const stagger = clamp01((listIn - idx * 0.14) / 0.55);
      const ry = startY + idx * (rowH + rowGap) + (1 - stagger) * 20;
      ctx.save();
      ctx.globalAlpha *= stagger;
      fillRoundedRect(ctx, panelX + pPad, ry, panelW - pPad * 2, rowH, 18, C.surface);
      strokeRoundedRect(ctx, panelX + pPad, ry, panelW - pPad * 2, rowH, 18, C.hairline, 1);

      drawCheckCircle(
        ctx,
        panelX + pPad + (isPortrait ? 44 : 36),
        ry + rowH / 2,
        isPortrait ? 22 : 17,
        r.color,
        '#FFFFFF'
      );

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = `600 ${isPortrait ? 30 : 22}px "Outfit", sans-serif`;
      ctx.fillStyle = C.ink;
      ctx.fillText(
        r.label,
        panelX + pPad + (isPortrait ? 86 : 70),
        ry + (isPortrait ? 42 : isSquare ? 24 : 32)
      );

      ctx.font = `500 ${isPortrait ? 24 : 18}px "JetBrains Mono", monospace`;
      ctx.fillStyle = r.color;
      ctx.fillText(
        r.status,
        panelX + pPad + (isPortrait ? 86 : 70),
        ry + (isPortrait ? 96 : isSquare ? 62 : 76)
      );
      ctx.restore();
    });
    ctx.restore();
  }

  // ACT 4 (18.0–24.5s): Enrollment & Attendance Pulse
  if (actIdx === 3) {
    const headIn = easeOutExpo(subProgress(localT, 0.0, 0.25));
    const countP = easeOutExpo(subProgress(localT, 0.14, 0.7));

    const headX = width / 2;
    const headY = isPortrait ? 225 : isSquare ? 156 : 168;

    ctx.save();
    ctx.globalAlpha *= headIn;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.font = `600 ${isPortrait ? 24 : 19}px "JetBrains Mono", monospace`;
    ctx.fillStyle = C.orange;
    ctx.fillText('03 · ENROLLMENT & DAILY ATTENDANCE', headX, headY);

    ctx.font = `700 ${isPortrait ? 72 : isSquare ? 56 : 64}px "Outfit", sans-serif`;
    ctx.fillStyle = C.ink;
    if (isPortrait) {
      ctx.fillText('1,280 learners.', headX, headY + 48);
      ctx.fillText('97.6% present today.', headX, headY + 132);
    } else {
      ctx.fillText('1,280 learners. Every stream accounted for.', headX, headY + 44);
    }
    ctx.restore();

    const kpis = [
      { label: 'Total Enrolled', value: `${Math.round(countP * 1280).toLocaleString()}`, sub: '24 active streams', color: C.indigo },
      { label: 'Attendance Today', value: `${(countP * 97.6).toFixed(1)}%`, sub: 'Morning roll verified', color: C.teal },
      { label: 'Boarding & Day', value: 'Synced', sub: 'Automated gate check', color: C.orange },
      { label: 'Parent Alerts', value: `${Math.round(countP * 31)} Sent`, sub: 'Instant SMS delivery', color: C.teal },
    ];

    const gx = padX;
    const gy = isPortrait ? 540 : isSquare ? 310 : 330;
    const gw = contentW;
    const gap = isPortrait ? 26 : 24;
    const cols = isPortrait ? 1 : 2;
    const cardW = cols === 1 ? gw : (gw - gap) / 2;
    const cardH = isPortrait ? 225 : isSquare ? 260 : 225;

    kpis.forEach((k, idx) => {
      const col = cols === 1 ? 0 : idx % 2;
      const row = cols === 1 ? idx : Math.floor(idx / 2);
      const rx = gx + col * (cardW + gap);
      const ry = gy + row * (cardH + gap);

      ctx.save();
      ctx.globalAlpha *= headIn;
      fillRoundedRect(ctx, rx, ry, cardW, cardH, 24, C.bg);
      strokeRoundedRect(ctx, rx, ry, cardW, cardH, 24, C.hairline, 1.5);

      const cPad = isPortrait ? 36 : 32;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = `500 ${isPortrait ? 24 : 18}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = C.subtle;
      ctx.fillText(k.label, rx + cPad, ry + cPad);

      ctx.font = `700 ${isPortrait ? 56 : 44}px "JetBrains Mono", monospace`;
      ctx.fillStyle = k.color;
      ctx.fillText(k.value, rx + cPad, ry + cPad + (isPortrait ? 44 : 34));

      ctx.font = `400 ${isPortrait ? 24 : 19}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = C.muted;
      ctx.fillText(k.sub, rx + cPad, ry + cardH - cPad - (isPortrait ? 28 : 22));
      ctx.restore();
    });
  }

  // ACT 5 (24.5–30.5s): Calm Parent & Guardian Briefings
  if (actIdx === 4) {
    const headIn = easeOutExpo(subProgress(localT, 0.0, 0.25));
    const msg1 = easeOutExpo(subProgress(localT, 0.18, 0.45));
    const msg2 = easeOutExpo(subProgress(localT, 0.4, 0.68));
    const msg3 = easeOutExpo(subProgress(localT, 0.62, 0.88));

    const headX = isPortrait || isSquare ? width / 2 : padX;
    const headY = isPortrait ? 225 : isSquare ? 156 : 205;

    ctx.save();
    ctx.globalAlpha *= headIn;
    ctx.textAlign = isPortrait || isSquare ? 'center' : 'left';
    ctx.textBaseline = 'top';
    ctx.font = `600 ${isPortrait ? 24 : 19}px "JetBrains Mono", monospace`;
    ctx.fillStyle = C.teal;
    ctx.fillText('04 · OFFICIAL GUARDIAN BRIEFINGS', headX, headY);

    ctx.font = `700 ${isPortrait ? 72 : isSquare ? 56 : 64}px "Outfit", sans-serif`;
    ctx.fillStyle = C.ink;
    if (isPortrait) {
      ctx.fillText('Cut office calls', headX, headY + 48);
      ctx.fillText('by half.', headX, headY + 132);
    } else if (isSquare) {
      ctx.fillText('Calm guardian updates.', headX, headY + 40);
    } else {
      ctx.fillText('Calm guardian', headX, headY + 44);
      ctx.fillText('briefings.', headX, headY + 118);
    }

    ctx.font = `400 ${isPortrait ? 28 : 22}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = C.muted;
    const subY = headY + (isPortrait ? 236 : isSquare ? 120 : 210);
    if (isPortrait || isSquare) {
      ctx.fillText(
        'Send verified receipts, attendance & term reports straight from the office.',
        headX,
        subY
      );
    } else {
      ctx.fillText('Send verified receipts, attendance updates,', headX, subY);
      ctx.fillText('and report cards without noisy group chats.', headX, subY + 34);
    }
    ctx.restore();

    const phoneX = isPortrait ? padX + 54 : isSquare ? 180 : 860;
    const phoneY = isPortrait ? 575 : isSquare ? 345 : 165;
    const phoneW = isPortrait ? contentW - 108 : isSquare ? width - 360 : width - phoneX - padX;
    const phoneH = isPortrait ? 1050 : isSquare ? 600 : 750;

    ctx.save();
    ctx.globalAlpha *= headIn;
    fillRoundedRect(ctx, phoneX, phoneY, phoneW, phoneH, 34, C.bg);
    strokeRoundedRect(ctx, phoneX, phoneY, phoneW, phoneH, 34, C.hairline, 2);

    const pPad = isPortrait ? 38 : 28;
    fillRoundedRect(
      ctx,
      phoneX + 16,
      phoneY + 16,
      phoneW - 32,
      isPortrait ? 106 : 80,
      24,
      C.surface
    );
    drawLogoMark(
      ctx,
      logoImg,
      phoneX + 36,
      phoneY + (isPortrait ? 42 : 34),
      isPortrait ? 54 : 44,
      1
    );
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = `600 ${isPortrait ? 28 : 21}px "Outfit", sans-serif`;
    ctx.fillStyle = C.ink;
    ctx.fillText('School Bursar & Principal', phoneX + 106, phoneY + (isPortrait ? 38 : 30));
    ctx.font = `400 ${isPortrait ? 21 : 15}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = C.teal;
    ctx.fillText('Official Parent Channel', phoneX + 106, phoneY + (isPortrait ? 74 : 58));

    const updates = [
      {
        progress: msg1,
        title: 'Fee Receipt #SH-2049 Verified',
        body: 'KES 14,500 received via M-Pesa. Term 2 balance cleared.',
        tag: 'SMS + Portal · Delivered 8:02 AM',
        accent: C.indigo,
      },
      {
        progress: msg2,
        title: 'Morning Roll Confirmed',
        body: 'Student checked in cleanly for Term 2 Week 9 classes.',
        tag: 'Automated Notice · Zero Admin Effort',
        accent: C.teal,
      },
      {
        progress: msg3,
        title: 'Term 2 Report Card Published',
        body: 'Full subject breakdown & holiday revision pack attached.',
        tag: 'Works offline · 1.4 MB',
        accent: C.orange,
      },
    ];

    const uTop = phoneY + (isPortrait ? 156 : isSquare ? 116 : 128);
    const uH = isPortrait ? 250 : isSquare ? 140 : 178;
    const uGap = isPortrait ? 28 : 16;

    updates.forEach((u, idx) => {
      const uy = uTop + idx * (uH + uGap) + (1 - u.progress) * 28;
      ctx.save();
      ctx.globalAlpha *= u.progress;
      fillRoundedRect(ctx, phoneX + pPad, uy, phoneW - pPad * 2, uH, 20, C.surface);
      strokeRoundedRect(ctx, phoneX + pPad, uy, phoneW - pPad * 2, uH, 20, C.hairline);

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = `600 ${isPortrait ? 27 : 20}px "Outfit", sans-serif`;
      ctx.fillStyle = u.accent;
      ctx.fillText(u.title, phoneX + pPad + 24, uy + (isPortrait ? 28 : 20));

      ctx.font = `400 ${isPortrait ? 23 : 17}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = C.ink;
      ctx.fillText(u.body, phoneX + pPad + 24, uy + (isPortrait ? 78 : 56));

      ctx.font = `500 ${isPortrait ? 19 : 14}px "JetBrains Mono", monospace`;
      ctx.fillStyle = C.subtle;
      ctx.fillText(u.tag, phoneX + pPad + 24, uy + uH - (isPortrait ? 48 : 34));
      ctx.restore();
    });
    ctx.restore();
  }

  // ACT 6 (30.5–36.5s): Super Admin Role Control Across Campus
  if (actIdx === 5) {
    const headIn = easeOutExpo(subProgress(localT, 0.0, 0.25));
    const gridIn = easeOutExpo(subProgress(localT, 0.16, 0.65));

    const headX = width / 2;
    const headY = isPortrait ? 225 : isSquare ? 156 : 168;

    ctx.save();
    ctx.globalAlpha *= headIn;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.font = `600 ${isPortrait ? 24 : 19}px "JetBrains Mono", monospace`;
    ctx.fillStyle = C.indigo;
    ctx.fillText('ROLE-BASED ACCESS & AUDIT CLARITY', headX, headY);

    ctx.font = `700 ${isPortrait ? 72 : isSquare ? 56 : 64}px "Outfit", sans-serif`;
    ctx.fillStyle = C.ink;
    if (isPortrait) {
      ctx.fillText('Clear roles for', headX, headY + 48);
      ctx.fillText('every office.', headX, headY + 132);
    } else {
      ctx.fillText('Clear roles for every school office.', headX, headY + 44);
    }
    ctx.restore();

    const roles = [
      { role: 'Super Admin', scope: 'Full School Setup', note: 'Campus roles, audit logs & term setup', accent: C.indigo },
      { role: 'Principal', scope: 'Executive Overview', note: 'Attendance, stream results & announcements', accent: C.teal },
      { role: 'Bursar Desk', scope: 'Finance & Fees', note: 'M-Pesa reconciliation, receipts & balances', accent: C.orange },
      { role: 'Academic Registrar', scope: 'Exams & Admissions', note: 'Learner placement, transcripts & schedules', accent: C.teal },
    ];

    const gx = padX;
    const gy = isPortrait ? 540 : isSquare ? 310 : 330;
    const gw = contentW;
    const gap = isPortrait ? 26 : 24;
    const cols = isPortrait ? 1 : 2;
    const cardW = cols === 1 ? gw : (gw - gap) / 2;
    const cardH = isPortrait ? 220 : isSquare ? 260 : 225;

    roles.forEach((r, idx) => {
      const stagger = clamp01((gridIn - idx * 0.12) / 0.55);
      const col = cols === 1 ? 0 : idx % 2;
      const row = cols === 1 ? idx : Math.floor(idx / 2);
      const rx = gx + col * (cardW + gap);
      const ry = gy + row * (cardH + gap) + (1 - stagger) * 28;

      ctx.save();
      ctx.globalAlpha *= stagger;
      fillRoundedRect(ctx, rx, ry, cardW, cardH, 24, C.bg);
      strokeRoundedRect(ctx, rx, ry, cardW, cardH, 24, C.hairline, 1.5);

      const cPad = isPortrait ? 36 : 32;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = `600 ${isPortrait ? 22 : 17}px "JetBrains Mono", monospace`;
      ctx.fillStyle = r.accent;
      ctx.fillText(r.scope, rx + cPad, ry + cPad);

      ctx.font = `700 ${isPortrait ? 40 : 32}px "Outfit", sans-serif`;
      ctx.fillStyle = C.ink;
      ctx.fillText(r.role, rx + cPad, ry + cPad + (isPortrait ? 42 : 34));

      ctx.font = `400 ${isPortrait ? 25 : 20}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = C.muted;
      ctx.fillText(r.note, rx + cPad, ry + cPad + (isPortrait ? 104 : 88));
      ctx.restore();
    });
  }

  // ACT 7 (36.5–42.0s): Crisp Vector Google Search Finale ("Shuleni")
  if (actIdx === 6) {
    renderAdminGoogleFinale(
      ctx,
      localT,
      timeSec,
      width,
      padX,
      contentW,
      isPortrait,
      isSquare,
      logoImg
    );
  }
}

function renderAdminGoogleFinale(
  ctx: CanvasRenderingContext2D,
  localT: number,
  timeSec: number,
  width: number,
  padX: number,
  contentW: number,
  isPortrait: boolean,
  isSquare: boolean,
  logoImg: HTMLImageElement | null
) {
  const query = 'Shuleni';
  const typeP = subProgress(localT, 0.05, 0.24);
  const typedCount = Math.min(query.length, Math.floor(typeP * (query.length + 0.5)));
  const typedText = query.slice(0, typedCount);
  const showCursor = localT < 0.34 && Math.floor(timeSec * 3.2) % 2 === 0;
  const serpReveal = easeOutExpo(subProgress(localT, 0.2, 0.44));
  const linkFocus = easeOutExpo(subProgress(localT, 0.48, 0.72));
  const ctaIn = easeOutExpo(subProgress(localT, 0.45, 0.78));

  const drawSerpCard = (
    sx: number,
    sy: number,
    sw: number,
    sh: number,
    compact: boolean
  ) => {
    if (serpReveal <= 0.02) return;
    ctx.save();
    ctx.globalAlpha *= serpReveal;
    ctx.shadowColor = 'rgba(15, 23, 42, 0.08)';
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 12;
    fillRoundedRect(ctx, sx, sy, sw, sh, 24, '#FFFFFF');
    ctx.restore();
    strokeRoundedRect(ctx, sx, sy, sw, sh, 24, '#E2E8F0', 1.5);

    const p = compact ? 30 : 38;
    const lx = sx + p;
    const iconS = compact ? 40 : 48;
    drawLogoMark(ctx, logoImg, lx, sy + p, iconS, 1);

    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = `600 ${compact ? 22 : 26}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = '#202124';
    ctx.fillText('Shuleni', lx + iconS + 16, sy + p - 2);

    ctx.font = `400 ${compact ? 17 : 20}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = '#4D5156';
    ctx.fillText('https://shuleni.co.ke', lx + iconS + 16, sy + p + (compact ? 25 : 29));

    const titleY = sy + p + iconS + (compact ? 22 : 28);
    ctx.font = `600 ${compact ? 30 : 38}px "Outfit", sans-serif`;
    ctx.fillStyle = '#1A0DAB';
    ctx.fillText('Shuleni — School Administration & Super Admin', lx, titleY);

    if (linkFocus > 0.05) {
      const uw = ctx.measureText('Shuleni — School Administration & Super Admin').width;
      fillRoundedRect(
        ctx,
        lx,
        titleY + (compact ? 38 : 46),
        uw * linkFocus,
        3,
        1.5,
        C.indigo
      );
    }

    ctx.font = `400 ${compact ? 19 : 23}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = '#4D5156';
    ctx.fillText(
      'Fee reconciliation, timetables, attendance & guardian notices in one desk.',
      lx,
      titleY + (compact ? 54 : 64)
    );

    const sitelinks = [
      { title: 'Super Admin Login', desc: 'Principal, Bursar & Registrar' },
      { title: 'Fee & Attendance Desk', desc: 'M-Pesa sync & term reports' },
      { title: 'Staff & Timetables', desc: 'Zero-clash scheduling' },
      { title: 'Contact Us & Donate', desc: 'Onboard your school' },
    ];

    const sgTop = titleY + (compact ? 114 : 132);
    const sgColW = (sw - p * 2 - 20) / 2;
    const sgRowH = compact ? 92 : 108;

    sitelinks.forEach((sl, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const rx = lx + col * (sgColW + 20);
      const ry = sgTop + row * (sgRowH + 14);
      fillRoundedRect(ctx, rx, ry, sgColW, sgRowH, 14, '#F8FAFC');
      strokeRoundedRect(ctx, rx, ry, sgColW, sgRowH, 14, '#E2E8F0', 1);

      ctx.font = `600 ${compact ? 21 : 24}px "Outfit", sans-serif`;
      ctx.fillStyle = '#1A0DAB';
      ctx.fillText(sl.title, rx + 18, ry + 18);

      ctx.font = `400 ${compact ? 16 : 19}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#4D5156';
      ctx.fillText(sl.desc, rx + 18, ry + (compact ? 52 : 58));
    });
    ctx.restore();
  };

  if (isPortrait) {
    drawGoogleWordmark(ctx, width / 2, 275, 96);
    drawGoogleSearchBar(ctx, padX, 355, contentW, 92, 34, typedText, showCursor);
    drawSerpCard(padX, 495, contentW, 640, false);

    ctx.save();
    ctx.globalAlpha *= ctaIn;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.font = `700 60px "Outfit", sans-serif`;
    ctx.fillStyle = C.ink;
    ctx.fillText('Lead your school', width / 2, 1215);
    ctx.fillText('with calm precision.', width / 2, 1288);

    ctx.font = `600 44px "JetBrains Mono", monospace`;
    ctx.fillStyle = C.indigo;
    const urlText = 'https://shuleni.co.ke';
    const uw = ctx.measureText(urlText).width;
    ctx.fillText(urlText, width / 2, 1405);
    fillRoundedRect(ctx, width / 2 - uw / 2, 1464, uw, 5, 2.5, C.teal);
    ctx.restore();
  } else if (isSquare) {
    drawGoogleWordmark(ctx, width / 2, 152, 68);
    drawGoogleSearchBar(ctx, padX, 208, contentW, 74, 28, typedText, showCursor);
    drawSerpCard(padX, 306, contentW, 470, true);

    ctx.save();
    ctx.globalAlpha *= ctaIn;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.font = `700 44px "Outfit", sans-serif`;
    ctx.fillStyle = C.ink;
    ctx.fillText('Lead your school with calm precision.', width / 2, 820);

    ctx.font = `600 34px "JetBrains Mono", monospace`;
    ctx.fillStyle = C.indigo;
    ctx.fillText('https://shuleni.co.ke', width / 2, 895);
    ctx.restore();
  } else {
    ctx.save();
    ctx.globalAlpha *= ctaIn;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    drawGoogleWordmark(ctx, padX + 120, 215, 70);

    ctx.font = `700 66px "Outfit", sans-serif`;
    ctx.fillStyle = C.ink;
    ctx.fillText('Lead your school', padX, 295);
    ctx.fillText('with calm', padX, 372);
    ctx.fillText('precision.', padX, 449);

    ctx.font = `400 26px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = C.muted;
    ctx.fillText('Super Admin · Fees · Timetables · Alerts', padX, 558);

    const urlText = 'https://shuleni.co.ke';
    ctx.font = `600 40px "JetBrains Mono", monospace`;
    ctx.fillStyle = C.indigo;
    const uw = ctx.measureText(urlText).width;
    ctx.fillText(urlText, padX, 646);
    fillRoundedRect(ctx, padX, 700, uw, 4, 2, C.teal);
    ctx.restore();

    const rx = 776;
    const rw = width - rx - padX;
    drawGoogleSearchBar(ctx, rx, 185, rw, 84, 32, typedText, showCursor);
    drawSerpCard(rx, 294, rw, 550, true);
  }
}
