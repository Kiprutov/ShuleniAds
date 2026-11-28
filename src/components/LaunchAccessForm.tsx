import { useEffect, useState, type RefObject } from 'react';
import { Check, Copy, ArrowUpRight, Share2 } from 'lucide-react';
import type { AdEdition } from '../video/types';

interface LaunchAccessFormProps {
  edition: AdEdition;
  schoolInputRef: RefObject<HTMLInputElement | null>;
}

const SHARE_MESSAGES: Record<AdEdition, string> = {
  teachers:
    'For fellow teachers: Build KCSE & CBC CATs with marking schemes in 60s, organize schemes of work offline & spot weak topics — https://shuleni.co.ke',
  admins:
    'For principals & bursars: Reconcile M-Pesa fee ledgers live, keep timetables clash-free & send calm guardian updates from one Super Admin desk — https://shuleni.co.ke',
  learners:
    'Found this for your revision: Shuleni — Past papers, marking schemes & study guides for Junior School, Senior School, TVET & University: https://shuleni.co.ke',
};

const EDITION_COPY: Record<
  AdEdition,
  {
    kicker: string;
    heading: string;
    body: string;
    noteTitle: string;
    audienceTags: string;
    accentColor: string;
    btnClass: string;
  }
> = {
  teachers: {
    kicker: 'Equip Your Staffroom',
    heading: 'Share shuleni.co.ke with a teacher or HOD today.',
    body: 'Forward the direct link to a colleague ready to cut weekend exam prep, share moderated schemes of work, and help streams improve faster.',
    noteTitle: 'Teacher & HOD Share Note',
    audienceTags: 'A fellow teacher · An HOD · A subject lead',
    accentColor: 'text-[#0D9488]',
    btnClass: 'bg-[#0D9488] hover:bg-[#0F766E] text-white',
  },
  admins: {
    kicker: 'Calm School Leadership',
    heading: 'Share shuleni.co.ke with a principal or bursar today.',
    body: 'Send the direct portal link to school administrators ready to replace scattered spreadsheets with live M-Pesa fee clarity and calm parent briefings.',
    noteTitle: 'Principal & Admin Share Note',
    audienceTags: 'A principal · A bursar · An academic registrar',
    accentColor: 'text-[#4F46E5]',
    btnClass: 'bg-[#4F46E5] hover:bg-[#4338CA] text-white',
  },
  learners: {
    kicker: 'Learning Is Better Shared',
    heading: 'Share shuleni.co.ke with one learner or parent today.',
    body: 'Know a student preparing for exams, a cousin in TVET, or a parent looking for reliable study materials? Send them the direct link — it works on any phone, even offline.',
    noteTitle: 'WhatsApp & X Share Note',
    audienceTags: 'A student · A parent · A study group',
    accentColor: 'text-[#EA580C]',
    btnClass: 'bg-[#0D9488] hover:bg-[#0F766E] text-white',
  },
};

export function LaunchAccessForm({
  edition,
  schoolInputRef,
}: LaunchAccessFormProps) {
  const [copied, setCopied] = useState(false);
  const [recipientNote, setRecipientNote] = useState(SHARE_MESSAGES[edition]);

  useEffect(() => {
    setRecipientNote(SHARE_MESSAGES[edition]);
  }, [edition]);

  const copy = EDITION_COPY[edition];

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText('https://shuleni.co.ke');
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  };

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(recipientNote);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section
      id="share-shuleni"
      className="mx-auto max-w-[1280px] px-6 md:px-10 py-16 md:py-24 border-t border-slate-200/80"
    >
      <div className="rounded-2xl border border-slate-200 bg-white p-7 sm:p-10 md:p-14 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        {/* Left Proposition */}
        <div className="lg:col-span-6 space-y-5">
          <p className={`text-sm font-medium ${copy.accentColor}`}>
            {copy.kicker}
          </p>
          <h2 className="font-display text-3xl md:text-4xl font-semibold tracking-tight text-[#0F172A] text-balance">
            {copy.heading}
          </h2>
          <p className="text-base text-slate-600 leading-relaxed">
            {copy.body}
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <a
              href="https://shuleni.co.ke"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-base font-semibold text-[#4F46E5] hover:text-[#0D9488] underline underline-offset-4 transition-colors"
            >
              https://shuleni.co.ke
              <ArrowUpRight className="w-4 h-4" />
            </a>

            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-[#F8FAFC] hover:bg-slate-100 text-xs font-medium text-[#0F172A] transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#0D9488]" />
                  Copied link
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy URL
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right Ready-to-Share Message Box */}
        <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6 sm:p-8 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-full bg-[#0D9488]/15 text-[#0F766E] flex items-center justify-center">
                <Share2 className="w-4 h-4" />
              </span>
              <div>
                <p className="font-display text-sm font-semibold text-[#0F172A]">
                  {copy.noteTitle}
                </p>
                <p className="text-xs text-slate-500">
                  Personalize and forward alongside your exported MP4 video
                </p>
              </div>
            </div>
          </div>

          <label htmlFor="share-caption" className="sr-only">
            Share message text
          </label>
          <input
            ref={schoolInputRef}
            id="share-caption"
            type="text"
            value={recipientNote}
            onChange={(e) => setRecipientNote(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-[#0F172A] focus:border-[#4F46E5] focus:outline-none transition-colors"
          />

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-xs text-slate-500">{copy.audienceTags}</span>
            <button
              type="button"
              onClick={handleCopyMessage}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${copy.btnClass}`}
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4" />
                  Copied Note
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  Copy Share Note
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
