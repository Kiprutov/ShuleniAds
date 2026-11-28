import { useEffect, useRef, useState, useCallback } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Download,
  X,
  Check,
  Smartphone,
  Monitor,
  Square,
  BookOpenCheck,
  Building2,
  GraduationCap,
} from 'lucide-react';
import {
  type AdEdition,
  type VideoFormat,
  getVideoFormats,
  renderShuleniAdFrame,
  loadShuleniLogo,
} from '../video/adRenderer';
import {
  AD_DURATION_SEC,
  audioBufferToWavBlob,
  renderAdAudioBuffer,
} from '../video/adAudio';
import {
  exportShuleniVideo,
  type ExportProgress,
} from '../video/mp4Exporter';

export interface ExportHistoryItem {
  id: string;
  edition: AdEdition;
  format: VideoFormat;
  url: string;
  filename: string;
  sizeMb: string;
  isMp4: boolean;
  hasAudio: boolean;
  createdAt: string;
}

interface ActDefinition {
  id: number;
  label: string;
  startSec: number;
  endSec: number;
}

const EDITION_ACTS: Record<AdEdition, ActDefinition[]> = {
  teachers: [
    { id: 0, label: '01. Less Prep', startSec: 0, endSec: 6.0 },
    { id: 1, label: '02. Exam Builder', startSec: 6.0, endSec: 12.5 },
    { id: 2, label: '03. Materials Bank', startSec: 12.5, endSec: 18.0 },
    { id: 3, label: '04. Class Insights', startSec: 18.0, endSec: 24.5 },
    { id: 4, label: '05. HOD Pacing', startSec: 24.5, endSec: 30.5 },
    { id: 5, label: '06. 500+ Teachers', startSec: 30.5, endSec: 36.5 },
    { id: 6, label: '07. Google Search', startSec: 36.5, endSec: 42.0 },
  ],
  admins: [
    { id: 0, label: '01. Calm Desk', startSec: 0, endSec: 6.0 },
    { id: 1, label: '02. Fee & M-Pesa', startSec: 6.0, endSec: 12.5 },
    { id: 2, label: '03. Timetables', startSec: 12.5, endSec: 18.0 },
    { id: 3, label: '04. Attendance', startSec: 18.0, endSec: 24.5 },
    { id: 4, label: '05. Parent Briefs', startSec: 24.5, endSec: 30.5 },
    { id: 5, label: '06. Super Admin', startSec: 30.5, endSec: 36.5 },
    { id: 6, label: '07. Google Search', startSec: 36.5, endSec: 42.0 },
  ],
  learners: [
    { id: 0, label: '01. Smart Learning', startSec: 0, endSec: 6.0 },
    { id: 1, label: '02. Skill Check', startSec: 6.0, endSec: 12.5 },
    { id: 2, label: '03. Shuleni Learning', startSec: 12.5, endSec: 18.0 },
    { id: 3, label: '04. Past Papers', startSec: 18.0, endSec: 24.5 },
    { id: 4, label: '05. Notes & Offline', startSec: 24.5, endSec: 30.5 },
    { id: 5, label: '06. Levels & Share', startSec: 30.5, endSec: 36.5 },
    { id: 6, label: '07. Google Search', startSec: 36.5, endSec: 42.0 },
  ],
};

const EDITION_META: Record<
  AdEdition,
  {
    kicker: string;
    headline: string;
    summary: string;
    exportTag: string;
    accentColor: string;
    primaryBtnClass: string;
    progressBarClass: string;
    soundActiveClass: string;
  }
> = {
  teachers: {
    kicker: 'Shuleni Marketing Studio · Teachers Campaign (v2.0)',
    headline: 'Less Sunday prep. More great teaching.',
    summary:
      'Preview, scrub, and export the 42-second Teachers film tailored for teaching materials, 60-second exam creation, and department pacing.',
    exportTag: 'Teachers Edition · 96 BPM D Major · 30fps HD',
    accentColor: 'text-[#0D9488]',
    primaryBtnClass: 'bg-[#0D9488] hover:bg-[#0F766E] text-white',
    progressBarClass: 'bg-[#0D9488]',
    soundActiveClass: 'bg-[#0D9488]/10 border-[#0D9488]/30 text-[#0F766E]',
  },
  admins: {
    kicker: 'Shuleni Marketing Studio · School Admins Campaign (v2.0)',
    headline: 'Run every term with zero chaos.',
    summary:
      'Preview and export the 42-second School Administration film built around live M-Pesa fee sync, conflict-free timetables, and calm guardian briefings.',
    exportTag: 'School Admins Edition · 98 BPM F Major · 30fps HD',
    accentColor: 'text-[#4F46E5]',
    primaryBtnClass: 'bg-[#4F46E5] hover:bg-[#4338CA] text-white',
    progressBarClass: 'bg-[#4F46E5]',
    soundActiveClass: 'bg-[#4F46E5]/10 border-[#4F46E5]/30 text-[#4F46E5]',
  },
  learners: {
    kicker: 'Shuleni Marketing Studio · Students & Parents Campaign (v2.0)',
    headline: 'Learn, practise, and excel — together.',
    summary:
      'Preview and export the 42-second Students & Parents film showcasing offline past papers, marking schemes, and daily study habits.',
    exportTag: 'Students & Parents Edition · 90 BPM C Major · 30fps HD',
    accentColor: 'text-[#EA580C]',
    primaryBtnClass: 'bg-[#4F46E5] hover:bg-[#4338CA] text-white',
    progressBarClass: 'bg-[#4F46E5]',
    soundActiveClass: 'bg-[#4F46E5]/10 border-[#4F46E5]/30 text-[#4F46E5]',
  },
};

interface LaunchAdStageProps {
  edition: AdEdition;
  onEditionChange: (edition: AdEdition) => void;
  format: VideoFormat;
  onFormatChange: (format: VideoFormat) => void;
  onExportComplete: (item: ExportHistoryItem) => void;
  externalExportTrigger: { edition: AdEdition; format: VideoFormat; seq: number } | null;
}

export function LaunchAdStage({
  edition,
  onEditionChange,
  format,
  onFormatChange,
  onExportComplete,
  externalExportTrigger,
}: LaunchAdStageProps) {
  const [elapsed, setElapsed] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState<1 | 1.5>(1);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [audioNotice, setAudioNotice] = useState('');
  const [includeExportAudio, setIncludeExportAudio] = useState(true);
  const [isTheater, setIsTheater] = useState(false);

  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState<ExportProgress | null>(
    null
  );
  const [exportError, setExportError] = useState('');
  const [lastExport, setLastExport] = useState<ExportHistoryItem | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressTrackRef = useRef<HTMLDivElement | null>(null);
  const lastTickRef = useRef<number | null>(null);
  const elapsedRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);
  const lastExternalSeqRef = useRef<number>(0);

  // Live synced Web Audio + per-edition WAV <audio> fallback refs
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioBuffersRef = useRef<Partial<Record<AdEdition, AudioBuffer>>>({});
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const htmlAudioRef = useRef<HTMLAudioElement | null>(null);
  const wavUrlsRef = useRef<Partial<Record<AdEdition, string>>>({});
  const audioStartSeqRef = useRef(0);

  const acts = EDITION_ACTS[edition];
  const meta = EDITION_META[edition];
  const formatSpecs = getVideoFormats(edition);
  const activeFormatSpec = formatSpecs[format];
  const activeAct =
    acts.find((a) => elapsed >= a.startSec && elapsed < a.endSec)?.id ??
    acts.length - 1;
  const isSideBySideLayout = !isTheater && format !== 'landscape';

  useEffect(() => {
    elapsedRef.current = elapsed;
  }, [elapsed]);

  const drawFrame = useCallback(
    (timeSec: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d', { alpha: false });
      if (!ctx) return;

      const { width, height } = getVideoFormats(edition)[format];
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      renderShuleniAdFrame(ctx, width, height, timeSec, format, edition);
    },
    [format, edition]
  );

  useEffect(() => {
    drawFrame(elapsedRef.current);
    loadShuleniLogo().then(() => drawFrame(elapsedRef.current));
    renderAdAudioBuffer(edition)
      .then((buf) => {
        audioBuffersRef.current[edition] = buf;
        if (!wavUrlsRef.current[edition]) {
          wavUrlsRef.current[edition] = URL.createObjectURL(
            audioBufferToWavBlob(buf)
          );
        }
        if (htmlAudioRef.current && wavUrlsRef.current[edition]) {
          htmlAudioRef.current.src = wavUrlsRef.current[edition]!;
        }
      })
      .catch((err) => {
        setAudioNotice(
          err instanceof Error
            ? `Audio synthesis failed: ${err.message}`
            : 'Audio synthesis failed in this browser.'
        );
      });
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => drawFrame(elapsedRef.current));
    }
  }, [drawFrame, edition]);

  useEffect(() => {
    const urls = wavUrlsRef.current;
    return () => {
      Object.values(urls).forEach((u) => {
        if (u) URL.revokeObjectURL(u);
      });
      audioCtxRef.current?.close().catch(() => {});
    };
  }, []);

  const unlockAudioOnGesture = useCallback(() => {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (Ctx) {
      if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
        audioCtxRef.current = new Ctx({ latencyHint: 'interactive' });
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      try {
        const silent = ctx.createBuffer(1, 1, ctx.sampleRate);
        const blip = ctx.createBufferSource();
        blip.buffer = silent;
        blip.connect(ctx.destination);
        blip.start(0);
      } catch {
        // Ignore unlock errors
      }
    }
    setAudioNotice('');
  }, []);

  const stopLiveAudio = useCallback(() => {
    audioStartSeqRef.current += 1;
    if (audioSourceRef.current) {
      try {
        audioSourceRef.current.stop();
        audioSourceRef.current.disconnect();
      } catch {
        // ignore
      }
      audioSourceRef.current = null;
    }
    if (htmlAudioRef.current && !htmlAudioRef.current.paused) {
      htmlAudioRef.current.pause();
    }
  }, []);

  const startLiveAudioFrom = useCallback(
    async (offsetSec: number) => {
      stopLiveAudio();
      if (!soundEnabled || !isPlaying) return;

      const seqId = ++audioStartSeqRef.current;

      try {
        if (!audioBuffersRef.current[edition]) {
          audioBuffersRef.current[edition] = await renderAdAudioBuffer(edition);
        }
        if (seqId !== audioStartSeqRef.current || !soundEnabled || !isPlaying) {
          return;
        }

        const buf = audioBuffersRef.current[edition]!;
        if (!wavUrlsRef.current[edition]) {
          wavUrlsRef.current[edition] = URL.createObjectURL(
            audioBufferToWavBlob(buf)
          );
        }
        const wavUrl = wavUrlsRef.current[edition]!;

        const safeOffset = Math.max(
          0,
          Math.min(AD_DURATION_SEC - 0.05, offsetSec)
        );

        const ctx = audioCtxRef.current;
        if (ctx && ctx.state === 'suspended') {
          await ctx.resume().catch(() => {});
        }
        if (seqId !== audioStartSeqRef.current || !soundEnabled || !isPlaying) {
          return;
        }

        if (ctx && ctx.state === 'running') {
          const src = ctx.createBufferSource();
          src.buffer = buf;
          src.playbackRate.value = speed;
          src.loop = true;
          src.connect(ctx.destination);
          src.start(0, safeOffset);
          audioSourceRef.current = src;
          setAudioNotice('');
          return;
        }

        const el = htmlAudioRef.current;
        if (el && wavUrl) {
          if (el.src !== wavUrl) {
            el.src = wavUrl;
          }
          el.playbackRate = speed;
          el.loop = true;
          el.volume = 1;
          el.currentTime = safeOffset;
          await el.play();
          setAudioNotice('');
          return;
        }

        setAudioNotice(
          'Browser paused audio — click "Sound On" again or unmute this tab.'
        );
      } catch {
        if (seqId === audioStartSeqRef.current) {
          setAudioNotice(
            'Audio playback was blocked by the browser — click "Sound On" again.'
          );
        }
      }
    },
    [edition, soundEnabled, isPlaying, speed, stopLiveAudio]
  );

  useEffect(() => {
    if (soundEnabled && isPlaying) {
      startLiveAudioFrom(elapsedRef.current);
    } else {
      stopLiveAudio();
    }
    return () => stopLiveAudio();
  }, [edition, soundEnabled, isPlaying, speed, startLiveAudioFrom, stopLiveAudio]);

  useEffect(() => {
    if (!isPlaying) {
      lastTickRef.current = null;
      drawFrame(elapsedRef.current);
      return;
    }

    let rafId = 0;
    const step = (now: number) => {
      if (lastTickRef.current !== null) {
        const dt = ((now - lastTickRef.current) / 1000) * speed;
        setElapsed((prev) => {
          const next = prev + dt;
          const wrapped = next >= AD_DURATION_SEC ? 0 : next;
          drawFrame(wrapped);
          return wrapped;
        });
      } else {
        drawFrame(elapsedRef.current);
      }
      lastTickRef.current = now;
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, speed, drawFrame]);

  useEffect(() => {
    if (!isTheater) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsTheater(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isTheater]);

  const seekTo = useCallback(
    (sec: number) => {
      const clamped = Math.max(0, Math.min(AD_DURATION_SEC - 0.05, sec));
      setElapsed(clamped);
      elapsedRef.current = clamped;
      drawFrame(clamped);
      if (soundEnabled && isPlaying) {
        unlockAudioOnGesture();
        startLiveAudioFrom(clamped);
      }
    },
    [drawFrame, soundEnabled, isPlaying, unlockAudioOnGesture, startLiveAudioFrom]
  );

  const jumpToAct = useCallback(
    (actId: number) => {
      const targetAct = acts[actId];
      if (!targetAct) return;
      seekTo(targetAct.startSec + 0.04);
    },
    [acts, seekTo]
  );

  const handleRestart = useCallback(() => {
    if (soundEnabled) unlockAudioOnGesture();
    setIsPlaying(true);
    seekTo(0);
  }, [seekTo, soundEnabled, unlockAudioOnGesture]);

  const handleSelectEdition = useCallback(
    (nextEdition: AdEdition) => {
      if (nextEdition === edition) return;
      if (soundEnabled) unlockAudioOnGesture();
      setElapsed(0);
      elapsedRef.current = 0;
      setIsPlaying(true);
      onEditionChange(nextEdition);
    },
    [edition, onEditionChange, soundEnabled, unlockAudioOnGesture]
  );

  const handleToggleSound = useCallback(() => {
    unlockAudioOnGesture();
    const next = !soundEnabled;
    setSoundEnabled(next);
    if (next) {
      setIsPlaying(true);
      const wavUrl = wavUrlsRef.current[edition];
      if (
        wavUrl &&
        htmlAudioRef.current &&
        audioCtxRef.current?.state !== 'running'
      ) {
        const el = htmlAudioRef.current;
        el.src = wavUrl;
        el.playbackRate = speed;
        el.loop = true;
        el.currentTime = elapsedRef.current;
        el.play().catch(() => {});
      }
    }
  }, [edition, soundEnabled, speed, unlockAudioOnGesture]);

  const handleTogglePlay = useCallback(() => {
    if (soundEnabled) unlockAudioOnGesture();
    setIsPlaying((p) => !p);
  }, [soundEnabled, unlockAudioOnGesture]);

  const handleScrub = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const track = progressTrackRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      seekTo(ratio * AD_DURATION_SEC);
    },
    [seekTo]
  );

  const triggerDownload = (url: string, filename: string) => {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleExportVideo = useCallback(
    async (targetFormat: VideoFormat, targetEdition: AdEdition = edition) => {
      if (isExporting) return;
      onFormatChange(targetFormat);
      if (targetEdition !== edition) {
        onEditionChange(targetEdition);
      }
      setExportError('');
      setIsExporting(true);
      setExportProgress({ phase: 'preparing', percent: 1 });

      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const result = await exportShuleniVideo({
          format: targetFormat,
          edition: targetEdition,
          includeAudio: includeExportAudio,
          onProgress: (p) => setExportProgress(p),
          signal: controller.signal,
        });

        const url = URL.createObjectURL(result.blob);
        const sizeMb = (result.blob.size / (1024 * 1024)).toFixed(1);
        const item: ExportHistoryItem = {
          id: `${targetEdition}-${targetFormat}-${Date.now()}`,
          edition: targetEdition,
          format: targetFormat,
          url,
          filename: result.filename,
          sizeMb,
          isMp4: result.isMp4,
          hasAudio: result.hasAudio,
          createdAt: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
        };

        setLastExport(item);
        onExportComplete(item);
        triggerDownload(url, result.filename);
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setExportError(
            err instanceof Error
              ? err.message
              : 'Video export failed. Please try again in Chrome, Edge, or Safari.'
          );
        }
      } finally {
        setIsExporting(false);
        setExportProgress(null);
        abortControllerRef.current = null;
      }
    },
    [
      edition,
      includeExportAudio,
      isExporting,
      onEditionChange,
      onExportComplete,
      onFormatChange,
    ]
  );

  useEffect(() => {
    if (
      externalExportTrigger &&
      externalExportTrigger.seq > lastExternalSeqRef.current
    ) {
      lastExternalSeqRef.current = externalExportTrigger.seq;
      handleExportVideo(
        externalExportTrigger.format,
        externalExportTrigger.edition
      );
    }
  }, [externalExportTrigger, handleExportVideo]);

  const handleCancelExport = () => {
    abortControllerRef.current?.abort();
  };

  const progressPercent = (elapsed / AD_DURATION_SEC) * 100;

  return (
    <section
      id="launch-film"
      aria-label="shuleni.co.ke marketing and ad studio"
      className="mx-auto max-w-[1280px] px-6 md:px-10 pt-8 md:pt-12 pb-16"
    >
      {/* Hero Title + Audience & Aspect Controls */}
      <div className="mb-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="max-w-2xl space-y-2.5">
          <p className={`text-sm font-medium ${meta.accentColor}`}>
            {meta.kicker}
          </p>
          <h1 className="font-display text-[clamp(2.2rem,4vw,3.5rem)] font-semibold tracking-tight leading-[1.06] text-[#0F172A] text-balance">
            {meta.headline}
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
            {meta.summary}
          </p>
        </div>

        {/* Audience Switcher + Aspect Ratio Switcher */}
        <div className="flex flex-col sm:items-end gap-3 shrink-0">
          <div className="flex flex-col sm:items-end gap-1.5">
            <span className="text-xs font-medium text-slate-500">
              Active Ad Campaign
            </span>
            <div
              role="tablist"
              aria-label="Campaign edition"
              className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-200/70 max-w-full"
            >
              <button
                type="button"
                role="tab"
                aria-selected={edition === 'teachers'}
                onClick={() => handleSelectEdition('teachers')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                  edition === 'teachers'
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                <BookOpenCheck className="w-3.5 h-3.5 text-[#0D9488]" />
                Teachers
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={edition === 'admins'}
                onClick={() => handleSelectEdition('admins')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                  edition === 'admins'
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                <Building2 className="w-3.5 h-3.5 text-[#4F46E5]" />
                Admins
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={edition === 'learners'}
                onClick={() => handleSelectEdition('learners')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                  edition === 'learners'
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5 text-[#EA580C]" />
                Students &amp; Parents
              </button>
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Video aspect ratio"
            className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-200/70 max-w-full"
          >
            <button
              type="button"
              role="tab"
              aria-selected={format === 'portrait'}
              onClick={() => onFormatChange('portrait')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                format === 'portrait'
                  ? 'bg-white text-[#0F172A] shadow-xs'
                  : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              9:16 WhatsApp
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={format === 'landscape'}
              onClick={() => onFormatChange('landscape')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                format === 'landscape'
                  ? 'bg-white text-[#0F172A] shadow-xs'
                  : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              16:9 X / Feed
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={format === 'square'}
              onClick={() => onFormatChange('square')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                format === 'square'
                  ? 'bg-white text-[#0F172A] shadow-xs'
                  : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              <Square className="w-3.5 h-3.5" />
              1:1 Square
            </button>
          </div>
        </div>
      </div>

      {/* Main Studio Stage (Side-by-side balanced workspace for Portrait/Square; Cinema Stack for Landscape) */}
      <div
        className={
          isTheater
            ? 'fixed inset-0 z-50 bg-[#0F172A]/95 backdrop-blur-md flex flex-col items-center justify-center p-4 md:p-6 overflow-y-auto'
            : 'relative'
        }
      >
        <div
          className={`w-full ${
            isTheater ? 'max-w-[1200px] max-h-[94vh] overflow-y-auto' : ''
          } rounded-2xl border border-slate-200 bg-white overflow-hidden`}
        >
          <div
            className={
              isSideBySideLayout
                ? 'grid grid-cols-1 lg:grid-cols-12 items-stretch'
                : 'flex flex-col'
            }
          >
            {/* Preview Canvas Viewport */}
            <div
              className={`${
                isSideBySideLayout ? 'lg:col-span-6' : 'w-full'
              } bg-[#F1F5F9] px-5 sm:px-8 pt-4 pb-6 flex flex-col items-center justify-center gap-3`}
            >
              <div className="w-full flex items-center justify-between text-xs text-slate-500">
                <span className="tabular-nums">
                  {activeFormatSpec.label} · {activeFormatSpec.width} ×{' '}
                  {activeFormatSpec.height}
                </span>
                <span>{activeFormatSpec.platformHint}</span>
              </div>

              <div
                className={`relative overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-sm ${
                  format === 'portrait'
                    ? 'w-full max-w-[310px] aspect-[9/16]'
                    : format === 'square'
                      ? 'w-full max-w-[440px] aspect-square'
                      : 'w-full max-w-[960px] aspect-[16/9]'
                }`}
              >
                <canvas
                  ref={canvasRef}
                  className="w-full h-full block"
                  aria-label={`Animated marketing ad preview for shuleni.co.ke in ${activeFormatSpec.label}`}
                />
                <audio
                  ref={htmlAudioRef}
                  className="hidden"
                  preload="auto"
                  playsInline
                />
                {!soundEnabled && (
                  <button
                    type="button"
                    onClick={handleToggleSound}
                    className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F172A]/85 hover:bg-[#0F172A] text-white text-xs font-medium shadow-md backdrop-blur-xs transition-colors duration-150 cursor-pointer whitespace-nowrap"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-[#2DD4BF]" />
                    Tap for Sound
                  </button>
                )}
              </div>

              {audioNotice && (
                <p
                  role="status"
                  className="text-xs font-medium text-[#C5221F] text-center"
                >
                  {audioNotice}
                </p>
              )}
            </div>

            {/* Studio Control Deck & MP4 Export Panel */}
            <div
              className={`${
                isSideBySideLayout
                  ? 'lg:col-span-6 border-t lg:border-t-0 lg:border-l border-slate-200 flex flex-col justify-between p-6 sm:p-8 gap-6'
                  : 'border-t border-slate-200 p-5 sm:p-6 space-y-5'
              } bg-white`}
            >
              {/* Timeline & Playback Controls */}
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-base sm:text-lg font-semibold text-[#0F172A]">
                      Timeline &amp; Chapter Control
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {meta.exportTag}
                    </p>
                  </div>
                  <span className="font-mono text-xs font-medium text-slate-600 tabular-nums whitespace-nowrap">
                    {elapsed.toFixed(1)}s / {AD_DURATION_SEC.toFixed(0)}s
                  </span>
                </div>

                {/* Scrubbable Progress Track */}
                <div
                  ref={progressTrackRef}
                  onClick={handleScrub}
                  role="slider"
                  aria-label="Launch film timeline"
                  aria-valuemin={0}
                  aria-valuemax={AD_DURATION_SEC}
                  aria-valuenow={Math.round(elapsed)}
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowRight') {
                      seekTo(elapsed + 2);
                    } else if (e.key === 'ArrowLeft') {
                      seekTo(elapsed - 2);
                    } else if (e.key === ' ') {
                      e.preventDefault();
                      handleTogglePlay();
                    }
                  }}
                  className="relative h-2.5 w-full rounded-full bg-slate-100 border border-slate-200/70 cursor-pointer overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4F46E5]"
                >
                  <div
                    className={`h-full ${meta.progressBarClass} transition-[width] duration-75 ease-linear rounded-full`}
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>

                {/* Transport Buttons */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleTogglePlay}
                      aria-label={isPlaying ? 'Pause launch film' : 'Play launch film'}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F8FAFC] border border-slate-200 text-xs font-medium text-[#0F172A] hover:bg-slate-100 transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {isPlaying ? (
                        <>
                          <Pause className="w-3.5 h-3.5" />
                          Pause
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" />
                          Play
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleRestart}
                      aria-label="Restart launch film"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F8FAFC] border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Restart
                    </button>

                    <button
                      type="button"
                      onClick={() => setSpeed((s) => (s === 1 ? 1.5 : 1))}
                      aria-label={`Playback speed ${speed}x`}
                      className="px-3 py-2 rounded-lg bg-[#F8FAFC] border border-slate-200 font-mono text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 tabular-nums"
                    >
                      {speed}x
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleToggleSound}
                      aria-label={
                        soundEnabled ? 'Mute soundtrack' : 'Play soundtrack'
                      }
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                        soundEnabled
                          ? meta.soundActiveClass
                          : 'bg-[#F8FAFC] border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {soundEnabled ? (
                        <>
                          <Volume2 className="w-3.5 h-3.5" />
                          Sound On
                        </>
                      ) : (
                        <>
                          <VolumeX className="w-3.5 h-3.5" />
                          Sound Off
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsTheater((t) => !t)}
                      aria-label={
                        isTheater ? 'Exit theater view' : 'Expand to theater view'
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F8FAFC] border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {isTheater ? (
                        <>
                          <Minimize2 className="w-3.5 h-3.5" />
                          Exit
                        </>
                      ) : (
                        <>
                          <Maximize2 className="w-3.5 h-3.5" />
                          Theater
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* 7-Act Storyboard Chapters */}
                <div className="pt-2">
                  <p className="text-xs font-medium text-slate-500 mb-2">
                    Jump to Storyboard Act
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-1.5">
                    {acts.map((act) => {
                      const isCurrent = activeAct === act.id;
                      return (
                        <button
                          key={act.id}
                          type="button"
                          onClick={() => jumpToAct(act.id)}
                          className={`px-3 py-2 rounded-lg text-left text-xs font-medium transition-colors duration-150 cursor-pointer truncate ${
                            isCurrent
                              ? 'bg-[#0F172A] text-white'
                              : 'bg-[#F8FAFC] text-slate-600 hover:text-[#0F172A] hover:bg-slate-100 border border-slate-200/70'
                          }`}
                        >
                          {act.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Export Section */}
              {!isTheater && (
                <div className="pt-5 border-t border-slate-200 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <p className="font-display text-sm sm:text-base font-semibold text-[#0F172A]">
                        Export Campaign MP4
                      </p>
                      <p className="text-xs text-slate-500">
                        Hardware-accelerated H.264 video ready for WhatsApp Status &amp; X
                      </p>
                    </div>
                    <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700 whitespace-nowrap">
                      <input
                        type="checkbox"
                        checked={includeExportAudio}
                        onChange={(e) => setIncludeExportAudio(e.target.checked)}
                        className="rounded border-slate-300 text-[#4F46E5] focus:ring-[#4F46E5]"
                      />
                      Include 42s audio &amp; SFX
                    </label>
                  </div>

                  {isExporting && exportProgress ? (
                    <div className="flex items-center gap-3">
                      <div className="flex-1 space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-[#0F172A]">
                            {exportProgress.phase === 'rendering-video'
                              ? 'Rendering frames...'
                              : exportProgress.phase === 'encoding-audio'
                                ? 'Encoding soundtrack...'
                                : exportProgress.phase === 'finalizing'
                                  ? 'Finalizing MP4...'
                                  : 'Preparing encoder...'}
                          </span>
                          <span className="font-mono text-slate-600 tabular-nums">
                            {exportProgress.percent}%
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full ${meta.progressBarClass} transition-all duration-150 rounded-full`}
                            style={{ width: `${exportProgress.percent}%` }}
                          />
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleCancelExport}
                        aria-label="Cancel video export"
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleExportVideo('portrait')}
                        className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap ${meta.primaryBtnClass}`}
                      >
                        <Download className="w-4 h-4 shrink-0" />
                        9:16 WhatsApp MP4
                      </button>

                      <button
                        type="button"
                        onClick={() => handleExportVideo('landscape')}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 bg-[#F8FAFC] hover:bg-slate-100 text-[#0F172A] text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap"
                      >
                        <Download className="w-4 h-4 shrink-0" />
                        16:9 X / YouTube
                      </button>

                      <button
                        type="button"
                        onClick={() => handleExportVideo('square')}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap"
                      >
                        <Download className="w-4 h-4 shrink-0" />
                        1:1 Square Feed
                      </button>
                    </div>
                  )}

                  {exportError && (
                    <p
                      role="alert"
                      className="text-xs font-medium text-[#C5221F]"
                    >
                      {exportError}
                    </p>
                  )}

                  {lastExport && !isExporting && (
                    <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-7 h-7 rounded-lg bg-[#0D9488]/12 text-[#0D9488] flex items-center justify-center shrink-0">
                          <Check className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#0F172A] truncate">
                            Ready: {lastExport.filename} ({lastExport.sizeMb} MB)
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {lastExport.isMp4
                              ? lastExport.hasAudio
                                ? 'H.264 MP4 with 42s soundtrack saved'
                                : 'H.264 MP4 saved (video only in this browser)'
                              : 'WebM video saved'}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          triggerDownload(lastExport.url, lastExport.filename)
                        }
                        className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-[#0F172A] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Save Again
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
