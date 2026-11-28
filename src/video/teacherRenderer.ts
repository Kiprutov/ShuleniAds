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

export function renderTeacherAdFrame(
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
    'rgba(13, 148, 136, 0.11)',
    'rgba(249, 115, 22, 0.08)'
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

    renderTeacherAct(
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
    'TEACHERS'
  );
}

function renderTeacherAct(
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

  // ACT 1 (0–6.0s): "Less Sunday prep. More great teaching."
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
    ctx.fillStyle = C.teal;
    ctx.fillText('TEACHING MATERIALS & TEACHER MANAGEMENT', hx, heroY);

    ctx.font = `700 ${isPortrait ? 82 : isSquare ? 64 : 74}px "Outfit", sans-serif`;
    ctx.fillStyle = C.ink;
    if (isPortrait) {
      ctx.fillText('Less Sunday prep.', hx, heroY + 54);
      ctx.fillText('More teaching.', hx, heroY + 148);
    } else if (isSquare) {
      ctx.fillText('Less Sunday prep.', hx, heroY + 46);
      ctx.fillText('More teaching.', hx, heroY + 120);
    } else {
      ctx.fillText('Less Sunday prep.', hx, heroY + 48);
      ctx.fillText('More great teaching.', hx, heroY + 132);
    }

    ctx.font = `400 ${isPortrait ? 31 : 25}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = C.muted;
    const subY = heroY + (isPortrait ? 260 : isSquare ? 210 : 228);
    if (isPortrait || isSquare) {
      ctx.fillText('Schemes of work, exam banks, marking schemes,', hx, subY);
      ctx.fillText('and class pacing — organized in one workspace.', hx, subY + 40);
    } else {
      ctx.fillText('Schemes of work, verified exams, marking schemes,', hx, subY);
      ctx.fillText('and class pacing organized in one calm desk.', hx, subY + 38);
    }
    ctx.restore();

    const cards = [
      {
        title: 'Schemes of Work & Lesson Guides',
        detail: 'Aligned to CBC strands & KCSE syllabi',
        accent: C.teal,
      },
      {
        title: '60-Second Exam & Rubric Builder',
        detail: 'Official marking schemes attached automatically',
        accent: C.indigo,
      },
      {
        title: 'Teacher Workload & Class Insights',
        detail: 'Track syllabus pace & weak topics effortlessly',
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

      fillRoundedRect(ctx, boxX, boxY, boxW, boxH, 24, C.tealSoft);
      strokeRoundedRect(ctx, boxX, boxY, boxW, boxH, 24, C.teal, 2);

      const iconSz = isPortrait ? 68 : 54;
      drawLogoMark(ctx, logoImg, boxX + 34, boxY + (boxH - iconSz) / 2, iconSz, 1);

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const tx = boxX + 34 + iconSz + 24;
      ctx.font = `700 ${isPortrait ? 36 : 26}px "Outfit", sans-serif`;
      ctx.fillStyle = C.ink;
      ctx.fillText('Shuleni Teacher Portal', tx, boxY + (isPortrait ? 76 : 52));
      ctx.font = `500 ${isPortrait ? 24 : 18}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = C.teal;
      ctx.fillText(
        'Lessons · Exams · Marking Schemes · Mastery',
        tx,
        boxY + (isPortrait ? 132 : 94)
      );
      ctx.restore();
    }
  }

  // ACT 2 (6.0–12.5s): 60-Second Exam & CBC Rubric Builder
  if (actIdx === 1) {
    const headIn = easeOutExpo(subProgress(localT, 0.0, 0.25));
    const rowsIn = easeOutExpo(subProgress(localT, 0.14, 0.52));
    const c1 = easeOutBack(subProgress(localT, 0.26, 0.38));
    const c2 = easeOutBack(subProgress(localT, 0.42, 0.54));
    const c3 = easeOutBack(subProgress(localT, 0.58, 0.7));
    const schemeIn = easeOutExpo(subProgress(localT, 0.74, 0.94));

    const checks = [c1, c2, c3];
    const items = [
      { strand: 'Quadratic Equations · Form 3', marks: 18, type: 'KCSE Past Item' },
      { strand: 'Matrices & Transformations', marks: 16, type: 'CBC Rubric Item' },
      { strand: 'Vectors & Rates of Change', marks: 16, type: 'Structured Paper' },
    ];
    const currentMarks = Math.round(
      (c1 > 0.4 ? 18 : 0) + (c2 > 0.4 ? 16 : 0) + (c3 > 0.4 ? 16 : 0)
    );

    const headX = isPortrait || isSquare ? width / 2 : padX;
    const headY = isPortrait ? 220 : isSquare ? 156 : 205;

    ctx.save();
    ctx.globalAlpha *= headIn;
    ctx.textAlign = isPortrait || isSquare ? 'center' : 'left';
    ctx.textBaseline = 'top';
    ctx.font = `600 ${isPortrait ? 24 : 19}px "JetBrains Mono", monospace`;
    ctx.fillStyle = C.teal;
    ctx.fillText('01 · EXAM & CBC RUBRIC BUILDER', headX, headY);

    ctx.font = `700 ${isPortrait ? 72 : isSquare ? 56 : 64}px "Outfit", sans-serif`;
    ctx.fillStyle = C.ink;
    if (isPortrait) {
      ctx.fillText('Build full CATs', headX, headY + 48);
      ctx.fillText('in 60 seconds.', headX, headY + 132);
    } else if (isSquare) {
      ctx.fillText('Build full CATs in 60s.', headX, headY + 40);
    } else {
      ctx.fillText('Build full CATs', headX, headY + 44);
      ctx.fillText('in 60 seconds.', headX, headY + 118);
    }

    ctx.font = `400 ${isPortrait ? 28 : 22}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = C.muted;
    const descY = headY + (isPortrait ? 236 : isSquare ? 120 : 210);
    if (isPortrait || isSquare) {
      ctx.fillText(
        'Select curriculum strands and attach official marking schemes automatically.',
        headX,
        descY
      );
    } else {
      ctx.fillText('Pick verified curriculum items and attach', headX, descY);
      ctx.fillText('official marking schemes in one click.', headX, descY + 34);
    }
    ctx.restore();

    const panelX = isPortrait || isSquare ? padX : 820;
    const panelY = isPortrait ? 575 : isSquare ? 350 : 175;
    const panelW = isPortrait || isSquare ? contentW : width - panelX - padX;
    const panelH = isPortrait ? 1050 : isSquare ? 600 : 735;

    ctx.save();
    ctx.globalAlpha *= rowsIn;
    ctx.shadowColor = 'rgba(15, 23, 42, 0.06)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
    fillRoundedRect(ctx, panelX, panelY, panelW, panelH, 28, C.bg);
    ctx.restore();

    ctx.save();
    ctx.globalAlpha *= rowsIn;
    strokeRoundedRect(ctx, panelX, panelY, panelW, panelH, 28, C.hairline, 1.5);

    const innerPad = isPortrait ? 42 : 34;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = `600 ${isPortrait ? 31 : 24}px "Outfit", sans-serif`;
    ctx.fillStyle = C.ink;
    ctx.fillText('Form 3 Mathematics · Term 2 CAT', panelX + innerPad, panelY + innerPad);

    ctx.textAlign = 'right';
    ctx.font = `700 ${isPortrait ? 30 : 22}px "JetBrains Mono", monospace`;
    ctx.fillStyle = currentMarks === 50 ? C.teal : C.orange;
    ctx.fillText(
      `${currentMarks} / 50 Marks`,
      panelX + panelW - innerPad,
      panelY + innerPad + 2
    );

    const rowStart = panelY + (isPortrait ? 132 : isSquare ? 102 : 114);
    const rowH = isPortrait ? 196 : isSquare ? 112 : 138;
    const rowGap = isPortrait ? 24 : isSquare ? 16 : 20;

    items.forEach((it, idx) => {
      const ry = rowStart + idx * (rowH + rowGap);
      const checked = checks[idx] > 0.35;
      fillRoundedRect(
        ctx,
        panelX + innerPad,
        ry,
        panelW - innerPad * 2,
        rowH,
        18,
        checked ? C.surface : '#FFFFFF'
      );
      strokeRoundedRect(
        ctx,
        panelX + innerPad,
        ry,
        panelW - innerPad * 2,
        rowH,
        18,
        checked ? C.teal : C.hairline,
        checked ? 2 : 1.5
      );

      const cx = panelX + innerPad + (isPortrait ? 44 : 36);
      const cy = ry + rowH / 2;
      const cr = isPortrait ? 22 : 17;
      if (checked) {
        drawCheckCircle(ctx, cx, cy, cr, C.teal, '#FFFFFF');
      } else {
        ctx.beginPath();
        ctx.arc(cx, cy, cr, 0, Math.PI * 2);
        ctx.strokeStyle = C.hairline;
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = `600 ${isPortrait ? 30 : 22}px "Outfit", sans-serif`;
      ctx.fillStyle = C.ink;
      ctx.fillText(
        it.strand,
        panelX + innerPad + (isPortrait ? 88 : 72),
        ry + (isPortrait ? 42 : isSquare ? 24 : 30)
      );

      ctx.font = `400 ${isPortrait ? 23 : 17}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = C.subtle;
      ctx.fillText(
        it.type,
        panelX + innerPad + (isPortrait ? 88 : 72),
        ry + (isPortrait ? 96 : isSquare ? 62 : 74)
      );

      ctx.textAlign = 'right';
      ctx.font = `600 ${isPortrait ? 26 : 19}px "JetBrains Mono", monospace`;
      ctx.fillStyle = checked ? C.teal : C.subtle;
      ctx.fillText(
        `+${it.marks} pts`,
        panelX + panelW - innerPad - 24,
        ry + rowH / 2 - 12
      );
    });

    const footY = panelY + panelH - (isPortrait ? 176 : isSquare ? 104 : 132);
    const footH = isPortrait ? 124 : isSquare ? 74 : 94;
    ctx.globalAlpha *= 0.35 + schemeIn * 0.65;
    fillRoundedRect(
      ctx,
      panelX + innerPad,
      footY,
      panelW - innerPad * 2,
      footH,
      18,
      C.tealSoft
    );
    strokeRoundedRect(
      ctx,
      panelX + innerPad,
      footY,
      panelW - innerPad * 2,
      footH,
      18,
      C.teal,
      1.5
    );
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `600 ${isPortrait ? 28 : 20}px "Outfit", sans-serif`;
    ctx.fillStyle = C.teal;
    ctx.fillText(
      'Official Marking Scheme & Printable PDF Ready ✓',
      panelX + panelW / 2,
      footY + footH / 2
    );
    ctx.restore();
  }

  // ACT 3 (12.5–18.0s): Offline-Ready Teaching Materials Library
  if (actIdx === 2) {
    const headIn = easeOutExpo(subProgress(localT, 0.0, 0.25));
    const gridIn = easeOutExpo(subProgress(localT, 0.14, 0.72));

    const headX = width / 2;
    const headY = isPortrait ? 225 : isSquare ? 156 : 170;

    ctx.save();
    ctx.globalAlpha *= headIn;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.font = `600 ${isPortrait ? 24 : 19}px "JetBrains Mono", monospace`;
    ctx.fillStyle = C.indigo;
    ctx.fillText('02 · CURATED TEACHING MATERIALS', headX, headY);

    ctx.font = `700 ${isPortrait ? 72 : isSquare ? 56 : 64}px "Outfit", sans-serif`;
    ctx.fillStyle = C.ink;
    if (isPortrait) {
      ctx.fillText('Every lesson pack,', headX, headY + 48);
      ctx.fillText('ready offline.', headX, headY + 132);
    } else {
      ctx.fillText('Every lesson pack, ready offline.', headX, headY + 44);
    }
    ctx.restore();

    const packs = [
      {
        title: 'Schemes of Work',
        meta: 'Term 1, 2 & 3 · Editable PDF & Print',
        badge: 'CBC & 8-4-4',
        accent: C.teal,
      },
      {
        title: 'Lesson Note Decks',
        meta: 'Worked examples & blackboard summaries',
        badge: '420+ Topics',
        accent: C.indigo,
      },
      {
        title: 'Past Paper Vault',
        meta: 'KNEC mocks, term papers & marking guides',
        badge: 'Verified',
        accent: C.orange,
      },
      {
        title: 'Practical Lab Guides',
        meta: 'Chemistry, Physics & Biology apparatus lists',
        badge: 'Zero Prep',
        accent: C.teal,
      },
    ];

    const gx = padX;
    const gy = isPortrait ? 540 : isSquare ? 310 : 325;
    const gw = contentW;
    const gap = isPortrait ? 26 : 24;
    const cols = isPortrait ? 1 : 2;
    const cardW = cols === 1 ? gw : (gw - gap) / 2;
    const cardH = isPortrait ? 230 : isSquare ? 265 : 230;

    packs.forEach((pk, idx) => {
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
      ctx.fillStyle = pk.accent;
      ctx.fillText(pk.badge, rx + cPad, ry + cPad);

      ctx.font = `700 ${isPortrait ? 40 : 31}px "Outfit", sans-serif`;
      ctx.fillStyle = C.ink;
      ctx.fillText(pk.title, rx + cPad, ry + cPad + (isPortrait ? 44 : 34));

      ctx.font = `400 ${isPortrait ? 25 : 20}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = C.muted;
      ctx.fillText(pk.meta, rx + cPad, ry + cPad + (isPortrait ? 104 : 88));
      ctx.restore();
    });
  }

  // ACT 4 (18.0–24.5s): Spot Weak Class Topics Before Exams
  if (actIdx === 3) {
    const headIn = easeOutExpo(subProgress(localT, 0.0, 0.25));
    const liftT = easeInOutCubic(subProgress(localT, 0.42, 0.78));

    const headX = isPortrait || isSquare ? width / 2 : padX;
    const headY = isPortrait ? 220 : isSquare ? 156 : 205;

    ctx.save();
    ctx.globalAlpha *= headIn;
    ctx.textAlign = isPortrait || isSquare ? 'center' : 'left';
    ctx.textBaseline = 'top';
    ctx.font = `600 ${isPortrait ? 24 : 19}px "JetBrains Mono", monospace`;
    ctx.fillStyle = C.orange;
    ctx.fillText('03 · CLASS MASTERY & REMEDIAL PACKS', headX, headY);

    ctx.font = `700 ${isPortrait ? 72 : isSquare ? 56 : 64}px "Outfit", sans-serif`;
    ctx.fillStyle = C.ink;
    if (isPortrait) {
      ctx.fillText('Spot weak topics', headX, headY + 48);
      ctx.fillText('before mocks.', headX, headY + 132);
    } else if (isSquare) {
      ctx.fillText('Spot gaps before mocks.', headX, headY + 40);
    } else {
      ctx.fillText('Spot weak topics', headX, headY + 44);
      ctx.fillText('before exams.', headX, headY + 118);
    }

    ctx.font = `400 ${isPortrait ? 28 : 22}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = C.muted;
    const subY = headY + (isPortrait ? 236 : isSquare ? 120 : 210);
    if (isPortrait || isSquare) {
      ctx.fillText(
        'Push targeted remedial exercises to an entire stream in one tap.',
        headX,
        subY
      );
    } else {
      ctx.fillText('Send targeted remedial revision sets to', headX, subY);
      ctx.fillText('every struggling learner in one tap.', headX, subY + 34);
    }
    ctx.restore();

    const subjects = [
      { name: 'Algebraic Proofs · 3 East', from: 41, to: 78, color: C.teal },
      { name: 'Organic Chemistry · 3 North', from: 53, to: 84, color: C.indigo },
      { name: 'Geometry & Trigonometry', from: 46, to: 82, color: C.teal },
      { name: 'English Functional Essays', from: 62, to: 89, color: C.orange },
    ];

    const panelX = isPortrait || isSquare ? padX : 820;
    const panelY = isPortrait ? 570 : isSquare ? 345 : 175;
    const panelW = isPortrait || isSquare ? contentW : width - panelX - padX;
    const panelH = isPortrait ? 1040 : isSquare ? 600 : 735;

    ctx.save();
    ctx.globalAlpha *= headIn;
    fillRoundedRect(ctx, panelX, panelY, panelW, panelH, 28, C.bg);
    strokeRoundedRect(ctx, panelX, panelY, panelW, panelH, 28, C.hairline, 1.5);

    const innerPad = isPortrait ? 44 : 34;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = `600 ${isPortrait ? 31 : 24}px "Outfit", sans-serif`;
    ctx.fillStyle = C.ink;
    ctx.fillText('Stream 3 East · 44 Learners', panelX + innerPad, panelY + innerPad);

    const avgPct = Math.round(lerp(51, 83, liftT));
    ctx.textAlign = 'right';
    ctx.font = `700 ${isPortrait ? 31 : 24}px "JetBrains Mono", monospace`;
    ctx.fillStyle = liftT > 0.5 ? C.teal : C.orange;
    ctx.fillText(
      `Class Avg: ${avgPct}%`,
      panelX + panelW - innerPad,
      panelY + innerPad
    );

    const barsTop = panelY + (isPortrait ? 140 : isSquare ? 105 : 120);
    const barRowH = isPortrait ? 168 : isSquare ? 96 : 114;
    const barW = panelW - innerPad * 2;

    subjects.forEach((s, idx) => {
      const sy = barsTop + idx * barRowH;
      const val = Math.round(lerp(s.from, s.to, liftT));
      const fillColor = liftT < 0.25 && s.from < 50 ? C.orange : s.color;

      ctx.textAlign = 'left';
      ctx.font = `500 ${isPortrait ? 28 : 20}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = C.ink;
      ctx.fillText(s.name, panelX + innerPad, sy);

      ctx.textAlign = 'right';
      ctx.font = `700 ${isPortrait ? 28 : 20}px "JetBrains Mono", monospace`;
      ctx.fillStyle = fillColor;
      ctx.fillText(`${val}%`, panelX + panelW - innerPad, sy);

      const trackY = sy + (isPortrait ? 52 : 36);
      const trackH = isPortrait ? 22 : 16;
      fillRoundedRect(
        ctx,
        panelX + innerPad,
        trackY,
        barW,
        trackH,
        trackH / 2,
        C.surfaceWarm
      );
      fillRoundedRect(
        ctx,
        panelX + innerPad,
        trackY,
        (barW * val) / 100,
        trackH,
        trackH / 2,
        fillColor
      );
    });

    const ctaY = panelY + panelH - (isPortrait ? 165 : isSquare ? 98 : 124);
    const ctaH = isPortrait ? 108 : isSquare ? 68 : 82;
    const sent = liftT > 0.35;
    fillRoundedRect(
      ctx,
      panelX + innerPad,
      ctaY,
      barW,
      ctaH,
      18,
      sent ? C.tealSoft : C.indigo
    );
    if (sent) {
      strokeRoundedRect(ctx, panelX + innerPad, ctaY, barW, ctaH, 18, C.teal, 1.5);
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `600 ${isPortrait ? 28 : 21}px "Outfit", sans-serif`;
    ctx.fillStyle = sent ? C.teal : '#FFFFFF';
    ctx.fillText(
      sent
        ? 'Remedial Pack Sent · Class Mastery +32% ✓'
        : 'Send Targeted Remedial Pack →',
      panelX + panelW / 2,
      ctaY + ctaH / 2
    );
    ctx.restore();
  }

  // ACT 5 (24.5–30.5s): Teacher Management & Syllabus Pacing
  if (actIdx === 4) {
    const headIn = easeOutExpo(subProgress(localT, 0.0, 0.25));
    const barsIn = easeOutExpo(subProgress(localT, 0.2, 0.72));

    const headX = isPortrait || isSquare ? width / 2 : padX;
    const headY = isPortrait ? 225 : isSquare ? 156 : 205;

    ctx.save();
    ctx.globalAlpha *= headIn;
    ctx.textAlign = isPortrait || isSquare ? 'center' : 'left';
    ctx.textBaseline = 'top';
    ctx.font = `600 ${isPortrait ? 24 : 19}px "JetBrains Mono", monospace`;
    ctx.fillStyle = C.teal;
    ctx.fillText('04 · TEACHER MANAGEMENT & HOD PACING', headX, headY);

    ctx.font = `700 ${isPortrait ? 72 : isSquare ? 56 : 64}px "Outfit", sans-serif`;
    ctx.fillStyle = C.ink;
    if (isPortrait) {
      ctx.fillText('Keep every stream', headX, headY + 48);
      ctx.fillText('on syllabus pace.', headX, headY + 132);
    } else if (isSquare) {
      ctx.fillText('Every stream on pace.', headX, headY + 40);
    } else {
      ctx.fillText('Keep every stream', headX, headY + 44);
      ctx.fillText('on syllabus pace.', headX, headY + 118);
    }

    ctx.font = `400 ${isPortrait ? 28 : 22}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = C.muted;
    const subY = headY + (isPortrait ? 236 : isSquare ? 120 : 210);
    if (isPortrait || isSquare) {
      ctx.fillText(
        'Track department syllabus progress, shared exam banks & lesson cover.',
        headX,
        subY
      );
    } else {
      ctx.fillText('HODs and teachers share scheme updates,', headX, subY);
      ctx.fillText('lesson coverage, and peer-reviewed banks.', headX, subY + 34);
    }
    ctx.restore();

    const depts = [
      { dept: 'Mathematics Department · 9 Teachers', pct: 88, status: 'Week 9 On Track', color: C.teal },
      { dept: 'Sciences · Biology, Chem & Physics', pct: 84, status: 'Practicals Ready', color: C.indigo },
      { dept: 'Languages · English & Kiswahili', pct: 91, status: 'Mocks Reviewed', color: C.teal },
      { dept: 'Humanities & Technicals', pct: 82, status: 'Notes Shared', color: C.orange },
    ];

    const panelX = isPortrait || isSquare ? padX : 820;
    const panelY = isPortrait ? 570 : isSquare ? 345 : 175;
    const panelW = isPortrait || isSquare ? contentW : width - panelX - padX;
    const panelH = isPortrait ? 1010 : isSquare ? 590 : 735;

    ctx.save();
    ctx.globalAlpha *= headIn;
    fillRoundedRect(ctx, panelX, panelY, panelW, panelH, 28, C.bg);
    strokeRoundedRect(ctx, panelX, panelY, panelW, panelH, 28, C.hairline, 1.5);

    const pPad = isPortrait ? 40 : 32;
    const rowH = isPortrait ? 200 : isSquare ? 114 : 140;
    const rowGap = isPortrait ? 24 : 18;
    const startY = panelY + (isPortrait ? 60 : 48);

    depts.forEach((d, idx) => {
      const ry = startY + idx * (rowH + rowGap);
      const fillP = clamp01((barsIn - idx * 0.1) / 0.65);
      fillRoundedRect(ctx, panelX + pPad, ry, panelW - pPad * 2, rowH, 18, C.surface);
      strokeRoundedRect(ctx, panelX + pPad, ry, panelW - pPad * 2, rowH, 18, C.hairline, 1);

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = `600 ${isPortrait ? 28 : 21}px "Outfit", sans-serif`;
      ctx.fillStyle = C.ink;
      ctx.fillText(d.dept, panelX + pPad + 24, ry + (isPortrait ? 26 : 18));

      ctx.font = `500 ${isPortrait ? 22 : 16}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = d.color;
      ctx.fillText(d.status, panelX + pPad + 24, ry + (isPortrait ? 72 : 52));

      ctx.textAlign = 'right';
      ctx.font = `700 ${isPortrait ? 28 : 20}px "JetBrains Mono", monospace`;
      ctx.fillStyle = C.ink;
      ctx.fillText(
        `${Math.round(d.pct * fillP)}%`,
        panelX + panelW - pPad - 24,
        ry + (isPortrait ? 28 : 20)
      );

      const barW = panelW - pPad * 2 - 48;
      const barY = ry + rowH - (isPortrait ? 44 : 32);
      fillRoundedRect(ctx, panelX + pPad + 24, barY, barW, 14, 7, C.hairline);
      fillRoundedRect(
        ctx,
        panelX + pPad + 24,
        barY,
        (barW * d.pct * fillP) / 100,
        14,
        7,
        d.color
      );
    });
    ctx.restore();
  }

  // ACT 6 (30.5–36.5s): Trusted by 500+ Teachers Across Every Level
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
    ctx.fillStyle = C.orange;
    ctx.fillText('TRUSTED BY 500+ TEACHERS NATIONWIDE', headX, headY);

    ctx.font = `700 ${isPortrait ? 72 : isSquare ? 56 : 64}px "Outfit", sans-serif`;
    ctx.fillStyle = C.ink;
    if (isPortrait) {
      ctx.fillText('Every curriculum.', headX, headY + 48);
      ctx.fillText('One staffroom.', headX, headY + 132);
    } else {
      ctx.fillText('Every curriculum. One staffroom.', headX, headY + 44);
    }
    ctx.restore();

    const levels = [
      { level: 'Junior School', range: 'Grades 7–9', note: 'CBC strands & teacher rubrics', accent: C.teal },
      { level: 'Senior School', range: 'Grades 10–12 · KCSE', note: 'Past papers & KNEC marking schemes', accent: C.indigo },
      { level: 'TVET Institutes', range: 'Skills & Trades', note: 'Practical guides & trade modules', accent: C.orange },
      { level: 'Universities', range: 'Course Units', note: 'Tutorial sets & lecture briefs', accent: C.teal },
    ];

    const gx = padX;
    const gy = isPortrait ? 540 : isSquare ? 310 : 330;
    const gw = contentW;
    const gap = isPortrait ? 26 : 24;
    const cols = isPortrait ? 1 : 2;
    const cardW = cols === 1 ? gw : (gw - gap) / 2;
    const cardH = isPortrait ? 220 : isSquare ? 260 : 225;

    levels.forEach((lv, idx) => {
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
      ctx.fillStyle = lv.accent;
      ctx.fillText(lv.range, rx + cPad, ry + cPad);

      ctx.font = `700 ${isPortrait ? 40 : 32}px "Outfit", sans-serif`;
      ctx.fillStyle = C.ink;
      ctx.fillText(lv.level, rx + cPad, ry + cPad + (isPortrait ? 42 : 34));

      ctx.font = `400 ${isPortrait ? 25 : 20}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = C.muted;
      ctx.fillText(lv.note, rx + cPad, ry + cPad + (isPortrait ? 104 : 88));
      ctx.restore();
    });
  }

  // ACT 7 (36.5–42.0s): Crisp Vector Google Search Finale ("Shuleni")
  if (actIdx === 6) {
    renderTeacherGoogleFinale(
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

function renderTeacherGoogleFinale(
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
    ctx.fillText('Shuleni — Teaching Materials & Teacher Portal', lx, titleY);

    if (linkFocus > 0.05) {
      const uw = ctx.measureText('Shuleni — Teaching Materials & Teacher Portal').width;
      fillRoundedRect(
        ctx,
        lx,
        titleY + (compact ? 38 : 46),
        uw * linkFocus,
        3,
        1.5,
        C.teal
      );
    }

    ctx.font = `400 ${compact ? 19 : 23}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = '#4D5156';
    ctx.fillText(
      'Exam & rubric builder, schemes of work, marking guides & class mastery.',
      lx,
      titleY + (compact ? 54 : 64)
    );

    const sitelinks = [
      { title: 'Teacher Login', desc: 'Exam builder & class gaps' },
      { title: 'Trusted by 500+ Teachers', desc: 'CBC, KCSE & TVET ready' },
      { title: 'Past Papers & Schemes', desc: 'Verified offline packs' },
      { title: 'Contact Us & Donate', desc: 'Partner with Shuleni' },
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
    ctx.fillText('Teach smarter.', width / 2, 1215);
    ctx.fillText('Lead every class.', width / 2, 1288);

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
    ctx.fillText('Teach smarter. Lead every class.', width / 2, 820);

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
    ctx.fillText('Teach smarter.', padX, 295);
    ctx.fillText('Lead every', padX, 372);
    ctx.fillText('classroom.', padX, 449);

    ctx.font = `400 26px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = C.muted;
    ctx.fillText('Schemes · CAT Builder · Class Insights', padX, 558);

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
