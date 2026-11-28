import { useEffect, useState } from 'react';
import {
  Download,
  Play,
  X,
  Film,
  Music,
  ArrowUpRight,
  Clock,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { AdEdition, VideoFormat } from '../video/types';
import type { ExportHistoryItem } from './LaunchAdStage';

interface ArchivedAsset {
  id: string;
  version: string;
  title: string;
  description: string;
  specs: string;
  fileUrl: string;
  downloadName: string;
  kind: 'video' | 'audio';
}

const ARCHIVED_RELEASES: ArchivedAsset[] = [
  {
    id: 'v1-vertical',
    version: 'v1.0',
    title: 'Original Shuleni Share Ad',
    description:
      'First vertical launch reel introducing Shuleni past papers and student sharing for WhatsApp Status.',
    specs: '9:16 Vertical · MP4 Video',
    fileUrl: '/assets/aistudio/shuleni_share_ad_vertical_59d23fe6.mp4',
    downloadName: 'shuleni-v1.0-original-vertical.mp4',
    kind: 'video',
  },
  {
    id: 'v1-5-agency',
    version: 'v1.5',
    title: 'Modern Agency Pacing Reel',
    description:
      'High-tempo motion reference reel with rhythmic transitions and upbeat soundtrack pacing.',
    specs: '9:16 Vertical · MP4 Video',
    fileUrl:
      '/assets/aistudio/Modern_Digital_Marketing_Agency_Instagram_Reel__1__2bcdebe1.mp4',
    downloadName: 'shuleni-v1.5-agency-reel-reference.mp4',
    kind: 'video',
  },
  {
    id: 'v1-5-audio',
    version: 'v1.5',
    title: 'Reference Soundtrack Stem',
    description:
      'Extracted music bed used as pacing inspiration for the 42-second Shuleni studio scores.',
    specs: 'Stereo Audio · MP3 Stem',
    fileUrl: '/assets/aistudio/reel-audio.mp3',
    downloadName: 'shuleni-v1.5-reference-audio.mp3',
    kind: 'audio',
  },
];

const CURRENT_SUITE: {
  edition: AdEdition;
  version: string;
  title: string;
  audience: string;
  specs: string;
  accent: string;
}[] = [
  {
    edition: 'teachers',
    version: 'v2.0',
    title: 'Teachers — Materials & Management',
    audience: 'Schemes of work, 60s exam builder & HOD pacing',
    specs: '42s · 96 BPM D Major · 30fps HD',
    accent: 'text-[#0D9488]',
  },
  {
    edition: 'admins',
    version: 'v2.0',
    title: 'School Admins — Operations & Finance',
    audience: 'M-Pesa fee sync, timetables, attendance & briefs',
    specs: '42s · 98 BPM F Major · 30fps HD',
    accent: 'text-[#4F46E5]',
  },
  {
    edition: 'learners',
    version: 'v2.0',
    title: 'Students & Parents — Revision & Sharing',
    audience: 'Past papers, marking schemes & offline phone study',
    specs: '42s · 90 BPM C Major · 30fps HD',
    accent: 'text-[#EA580C]',
  },
];

interface VersionArchiveProps {
  activeEdition: AdEdition;
  onLoadInStudio: (edition: AdEdition, format?: VideoFormat) => void;
  onQuickExport: (edition: AdEdition, format: VideoFormat) => void;
  exportHistory: ExportHistoryItem[];
}

export function VersionArchive({
  activeEdition,
  onLoadInStudio,
  onQuickExport,
  exportHistory,
}: VersionArchiveProps) {
  const [previewAsset, setPreviewAsset] = useState<ArchivedAsset | null>(null);

  useEffect(() => {
    if (!previewAsset) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewAsset(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewAsset]);

  const triggerSessionDownload = (url: string, filename: string) => {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const revealEase = [0.16, 1, 0.3, 1] as const;
  const revealViewport = { once: true, amount: 0.1 } as const;

  return (
    <section
      id="versions"
      className="mx-auto max-w-[1280px] px-6 md:px-10 py-16 md:py-20 border-t border-slate-200/80"
    >
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={revealViewport}
        transition={{ duration: 0.45, ease: revealEase }}
        className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10"
      >
        <div className="max-w-2xl space-y-2.5">
          <p className="text-sm font-medium text-[#4F46E5]">
            Campaign Archive &amp; Downloads
          </p>
          <h2 className="font-display text-3xl md:text-4xl font-semibold tracking-tight text-[#0F172A] text-balance">
            Every marketing iteration in one organized library.
          </h2>
        </div>
        <p className="text-sm text-slate-600 max-w-sm">
          Preview and download earlier campaign videos, load any v2.0 edition into the studio, or re-save recent exports as we iterate.
        </p>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 cols: Current v2.0 Campaign Suite + Session Exports */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={revealViewport}
          transition={{ duration: 0.5, delay: 0.04, ease: revealEase }}
          className="lg:col-span-7 space-y-6"
        >
          {/* Current Suite */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 md:p-7 space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#0F172A]">
                  Current Studio Editions
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  v2.0 Light-Mode Suite · Select to preview or export directly
                </p>
              </div>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                3 Editions
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {CURRENT_SUITE.map((item) => {
                const isActive = item.edition === activeEdition;
                return (
                  <div
                    key={item.edition}
                    className="py-4 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className={`font-semibold ${item.accent}`}>
                          {item.version}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{item.specs}</span>
                        {isActive && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-[#0F172A]">
                              Active in Studio
                            </span>
                          </>
                        )}
                      </div>
                      <p className="font-display text-base font-semibold text-[#0F172A]">
                        {item.title}
                      </p>
                      <p className="text-xs text-slate-600">{item.audience}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onLoadInStudio(item.edition);
                          document
                            .getElementById('launch-film')
                            ?.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                          isActive
                            ? 'bg-[#0F172A] text-white'
                            : 'bg-[#F8FAFC] border border-slate-200 text-[#0F172A] hover:bg-slate-100'
                        }`}
                      >
                        {isActive ? 'Viewing' : 'Load Studio'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onQuickExport(item.edition, 'portrait')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" />
                        9:16 MP4
                      </button>
                      <button
                        type="button"
                        onClick={() => onQuickExport(item.edition, 'landscape')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" />
                        16:9 MP4
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Session Exports Log */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 md:p-7 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-slate-400" />
                <h3 className="font-display text-base font-semibold text-[#0F172A]">
                  Session Render Downloads
                </h3>
              </div>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {exportHistory.length} saved
              </span>
            </div>

            {exportHistory.length === 0 ? (
              <p className="text-xs text-slate-500 leading-relaxed py-2">
                Any MP4 you export from the Studio above is kept here during your session so you can compare file sizes or save another copy cleanly.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {exportHistory.map((exp) => (
                  <div
                    key={exp.id}
                    className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#0F172A] truncate">
                        {exp.filename}
                      </p>
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        {exp.sizeMb} MB · {exp.hasAudio ? 'With audio' : 'Video only'} · Rendered at {exp.createdAt}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        triggerSessionDownload(exp.url, exp.filename)
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-[#F8FAFC] hover:bg-slate-100 text-xs font-medium text-[#0F172A] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </motion.div>

        {/* Right 5 cols: Previous Versions Vault (v1.0 & v1.5) */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={revealViewport}
          transition={{ duration: 0.5, delay: 0.1, ease: revealEase }}
          className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 md:p-7 space-y-5"
        >
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-lg font-semibold text-[#0F172A]">
                Previous Versions Archive
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Earlier builds &amp; reference files ready for preview or download
              </p>
            </div>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              v1.0 – v1.5
            </span>
          </div>

          <div className="space-y-3">
            {ARCHIVED_RELEASES.map((asset) => (
              <div
                key={asset.id}
                className="rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-[#0F172A]">
                        {asset.version}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{asset.specs}</span>
                    </div>
                    <p className="font-display text-sm font-semibold text-[#0F172A]">
                      {asset.title}
                    </p>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {asset.description}
                    </p>
                  </div>
                  <span className="w-8 h-8 rounded-lg bg-white border border-slate-200/80 text-slate-500 flex items-center justify-center shrink-0">
                    {asset.kind === 'video' ? (
                      <Film className="w-4 h-4" />
                    ) : (
                      <Music className="w-4 h-4" />
                    )}
                  </span>
                </div>

                {asset.kind === 'audio' ? (
                  <div className="space-y-2.5 pt-1">
                    <audio
                      controls
                      preload="metadata"
                      src={asset.fileUrl}
                      className="w-full h-9"
                    />
                    <a
                      href={asset.fileUrl}
                      download={asset.downloadName}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-[#0F172A] transition-colors whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download MP3
                    </a>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setPreviewAsset(asset)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Play className="w-3.5 h-3.5" />
                      Watch Preview
                    </button>
                    <a
                      href={asset.fileUrl}
                      download={asset.downloadName}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-[#0F172A] transition-colors whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download MP4
                    </a>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Ready to iterate on v2.1 anytime</span>
            <a
              href="https://shuleni.co.ke"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[#4F46E5] hover:text-[#0D9488] underline underline-offset-4 whitespace-nowrap"
            >
              shuleni.co.ke
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </motion.div>
      </div>

      {/* Clean Preview Modal for Previous Video Versions */}
      {previewAsset && previewAsset.kind === 'video' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Preview ${previewAsset.title}`}
          className="fixed inset-0 z-50 bg-[#0F172A]/85 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
          onClick={() => setPreviewAsset(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-200">
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-500">
                  {previewAsset.version} · {previewAsset.specs}
                </p>
                <p className="font-display text-sm font-semibold text-[#0F172A] truncate">
                  {previewAsset.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewAsset(null)}
                aria-label="Close video preview"
                className="p-1.5 rounded-lg text-slate-500 hover:text-[#0F172A] hover:bg-slate-100 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-[#0F172A] flex items-center justify-center p-4">
              <video
                src={previewAsset.fileUrl}
                controls
                autoPlay
                playsInline
                className="max-h-[68vh] w-auto rounded-lg"
              />
            </div>

            <div className="px-5 py-3.5 bg-[#F8FAFC] border-t border-slate-200 flex items-center justify-between gap-3">
              <span className="text-xs text-slate-500">
                Archived release file
              </span>
              <a
                href={previewAsset.fileUrl}
                download={previewAsset.downloadName}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-medium transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Download MP4
              </a>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
