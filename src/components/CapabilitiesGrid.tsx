import { useState } from 'react';
import { Check, ArrowUpRight, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import type { AdEdition } from '../video/types';

type LevelMode = 'secondary' | 'junior' | 'tvet';
type HubRoleMode = 'primary' | 'secondaryRole';

interface ChecklistItem {
  id: string;
  title: string;
  meta: string;
  size: string;
  accent: string;
}

const TEACHER_ITEMS: ChecklistItem[] = [
  {
    id: 'quad-cat',
    title: 'Quadratic Equations · Form 3',
    meta: 'Verified KCSE item · Marking scheme attached',
    size: '18 pts',
    accent: 'bg-[#0D9488]',
  },
  {
    id: 'matrices-cbc',
    title: 'Matrices & Transformations',
    meta: 'CBC Rubric aligned · Step breakdown',
    size: '16 pts',
    accent: 'bg-[#4F46E5]',
  },
  {
    id: 'vectors-structured',
    title: 'Vectors & Rates of Change',
    meta: 'Structured paper · Printable & offline PDF',
    size: '16 pts',
    accent: 'bg-[#F97316]',
  },
];

const ADMIN_ITEMS: ChecklistItem[] = [
  {
    id: 'admin-mpesa-sync',
    title: 'Term 2 Fee & M-Pesa Ledger Sync',
    meta: '94.2% cleared · 418/444 verified receipts',
    size: 'Synced',
    accent: 'bg-[#4F46E5]',
  },
  {
    id: 'admin-timetable',
    title: '24-Stream Master Timetable Check',
    meta: 'Zero clashes · Lab & cover teachers assigned',
    size: 'Verified',
    accent: 'bg-[#0D9488]',
  },
  {
    id: 'admin-briefings',
    title: 'Calm Parent Fee & Attendance Briefs',
    meta: 'Scheduled 4:00 PM digest · No noisy groups',
    size: 'Ready',
    accent: 'bg-[#F97316]',
  },
];

const LEARNER_PAPERS: ChecklistItem[] = [
  {
    id: 'kcse-math-2023',
    title: 'KCSE 2023 · Mathematics',
    meta: 'Paper 1 & 2 · With marking scheme',
    size: '1.4 MB PDF',
    accent: 'bg-[#0D9488]',
  },
  {
    id: 'form3-chem',
    title: 'Form 3 · Chemistry',
    meta: 'End Term · Theory & Practical scheme',
    size: '980 KB PDF',
    accent: 'bg-[#4F46E5]',
  },
  {
    id: 'mock2-eng',
    title: 'Mock 2 · English Paper 1',
    meta: 'Functional Skills & Essays · Marked',
    size: '740 KB PDF',
    accent: 'bg-[#F97316]',
  },
];

const SUBJECT_TRACKS: Record<
  LevelMode,
  {
    title: string;
    subtitle: string;
    rows: { label: string; before: number; after: number; color: string }[];
  }
> = {
  secondary: {
    title: 'Senior School · Subject Mastery',
    subtitle: 'After 3 weeks of targeted revision & remedial packs',
    rows: [
      { label: 'Mathematics', before: 37, after: 75, color: 'bg-[#0D9488]' },
      { label: 'English', before: 56, after: 84, color: 'bg-[#4F46E5]' },
      { label: 'Biology', before: 49, after: 81, color: 'bg-[#0D9488]' },
      { label: 'Kiswahili', before: 62, after: 88, color: 'bg-[#F97316]' },
    ],
  },
  junior: {
    title: 'Junior School · Grades 7–9',
    subtitle: 'CBC Integrated Science & Mathematics Strands',
    rows: [
      { label: 'Mathematics', before: 44, after: 79, color: 'bg-[#0D9488]' },
      { label: 'Integrated Science', before: 51, after: 83, color: 'bg-[#4F46E5]' },
      { label: 'English Literacy', before: 60, after: 87, color: 'bg-[#0D9488]' },
      { label: 'Social Studies', before: 58, after: 85, color: 'bg-[#F97316]' },
    ],
  },
  tvet: {
    title: 'TVET & University Units',
    subtitle: 'Applied Engineering, ICT & Business Modules',
    rows: [
      { label: 'Applied Mathematics', before: 42, after: 78, color: 'bg-[#0D9488]' },
      { label: 'Systems & Computing', before: 55, after: 86, color: 'bg-[#4F46E5]' },
      { label: 'Trade Theory', before: 48, after: 82, color: 'bg-[#0D9488]' },
      { label: 'Technical Drawing', before: 59, after: 89, color: 'bg-[#F97316]' },
    ],
  },
};

const ADMIN_TRACKS: Record<
  LevelMode,
  {
    title: string;
    subtitle: string;
    rows: { label: string; before: number; after: number; color: string }[];
  }
> = {
  secondary: {
    title: 'Senior School · Term 2 Operations',
    subtitle: 'After enabling auto M-Pesa sync & live attendance alerts',
    rows: [
      { label: 'Fee Clearance', before: 64, after: 94, color: 'bg-[#4F46E5]' },
      { label: 'Daily Attendance', before: 89, after: 98, color: 'bg-[#0D9488]' },
      { label: 'Timetable Coverage', before: 78, after: 100, color: 'bg-[#0D9488]' },
      { label: 'Report Delivery', before: 52, after: 96, color: 'bg-[#F97316]' },
    ],
  },
  junior: {
    title: 'Junior School · Campus Control',
    subtitle: 'Grades 7–9 term fee clarity & CBC assessment sign-off',
    rows: [
      { label: 'Fee Clearance', before: 68, after: 95, color: 'bg-[#4F46E5]' },
      { label: 'Daily Attendance', before: 91, after: 98, color: 'bg-[#0D9488]' },
      { label: 'Lesson Coverage', before: 81, after: 97, color: 'bg-[#0D9488]' },
      { label: 'Parent Briefs Read', before: 48, after: 93, color: 'bg-[#F97316]' },
    ],
  },
  tvet: {
    title: 'TVET & Registrar Desk',
    subtitle: 'Department billing, workshop schedules & enrollment verification',
    rows: [
      { label: 'Tuition Synced', before: 61, after: 92, color: 'bg-[#4F46E5]' },
      { label: 'Workshop Roster', before: 74, after: 99, color: 'bg-[#0D9488]' },
      { label: 'Exam Registration', before: 70, after: 100, color: 'bg-[#0D9488]' },
      { label: 'Clearance Slips', before: 55, after: 95, color: 'bg-[#F97316]' },
    ],
  },
};

export function CapabilitiesGrid({ edition }: { edition: AdEdition }) {
  const [level, setLevel] = useState<LevelMode>('secondary');
  const [practised, setPractised] = useState(true);
  const [hubRole, setHubRole] = useState<HubRoleMode>('primary');
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({
    'kcse-math-2023': true,
    'form3-chem': true,
    'quad-cat': true,
    'matrices-cbc': true,
    'vectors-structured': true,
    'admin-mpesa-sync': true,
    'admin-timetable': true,
    'admin-briefings': true,
  });

  const toggleSaveItem = (id: string) => {
    setSavedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const checklistItems =
    edition === 'teachers'
      ? TEACHER_ITEMS
      : edition === 'admins'
        ? ADMIN_ITEMS
        : LEARNER_PAPERS;

  const activeTrack =
    edition === 'admins' ? ADMIN_TRACKS[level] : SUBJECT_TRACKS[level];

  const selectedMarks = TEACHER_ITEMS.reduce((sum, item) => {
    const pts = parseInt(item.size, 10) || 0;
    return savedIds[item.id] ? sum + pts : sum;
  }, 0);

  const sectionHeader =
    edition === 'teachers'
      ? {
          kicker: 'Teaching Materials & Teacher Management · shuleni.co.ke',
          title: 'Less Sunday-night paperwork. Clearer classroom teaching.',
          subtitle:
            'Build verified CATs in 60 seconds, access schemes of work offline, spot weak class strands early, and coordinate HOD syllabus pacing.',
          kickerColor: 'text-[#0D9488]',
        }
      : edition === 'admins'
        ? {
            kicker: 'School Administration & Super Admin · shuleni.co.ke',
            title: 'Every stream, fee ledger, and schedule in one calm view.',
            subtitle:
              'Reconcile M-Pesa fee payments live, eliminate timetable clashes, track morning attendance, and brief parents cleanly without messy group chats.',
            kickerColor: 'text-[#4F46E5]',
          }
        : {
            kicker: 'Consumers: Students & Parents · shuleni.co.ke',
            title: 'Everything students need to turn weak spots into strengths.',
            subtitle:
              'From real past papers with marking schemes to lightweight offline revision notes and daily study tips for students and parents.',
            kickerColor: 'text-[#EA580C]',
          };

  const revealEase = [0.16, 1, 0.3, 1] as const;
  const revealViewport = { once: true, amount: 0.12 } as const;

  return (
    <section
      id="capabilities"
      className="mx-auto max-w-[1280px] px-6 md:px-10 py-16 md:py-24 border-t border-slate-200/80"
    >
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={revealViewport}
        transition={{ duration: 0.5, ease: revealEase }}
        className="max-w-2xl mb-12 space-y-3"
      >
        <p className={`text-sm font-medium ${sectionHeader.kickerColor}`}>
          {sectionHeader.kicker}
        </p>
        <h2 className="font-display text-3xl md:text-4xl font-semibold tracking-tight text-[#0F172A] text-balance">
          {sectionHeader.title}
        </h2>
        <p className="text-base text-slate-600 leading-relaxed">
          {sectionHeader.subtitle}
        </p>
      </motion.div>

      {/* Asymmetric Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Card 01: Wide Span (7 cols) */}
        <motion.article
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={revealViewport}
          transition={{ duration: 0.55, delay: 0.04, ease: revealEase }}
          className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-7 md:p-8 flex flex-col justify-between gap-8"
        >
          <div className="space-y-3">
            <h3 className="font-display text-xl md:text-2xl font-semibold text-[#0F172A]">
              {edition === 'teachers'
                ? '01. Teaching Materials Vault — Even Offline'
                : edition === 'admins'
                  ? '01. Live Fee Reconciliation & M-Pesa Sync'
                  : '01. Works on Any Phone — Even Offline'}
            </h3>
            <p className="text-sm md:text-base text-slate-600 leading-relaxed max-w-xl">
              {edition === 'teachers'
                ? 'Access CBC lesson plans, structured schemes of work, and KCSE question banks on any phone or staffroom laptop. Save class packs once and teach uninterrupted offline.'
                : edition === 'admins'
                  ? 'Give principals, bursars, and registrars one synchronized ledger: automatic M-Pesa & bank receipt matching across every stream without manual spreadsheets.'
                  : 'Search past papers by level or subject, save marking schemes once, and resume reading without bundles. Share any paper directly to WhatsApp study circles in one tap.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100">
            {edition === 'teachers' ? (
              <>
                <div className="rounded-xl bg-[#F8FAFC] p-4 border border-slate-200/70">
                  <p className="text-xs text-slate-500">Exam Assembly</p>
                  <p className="font-display text-2xl font-semibold text-[#0D9488] mt-1 tabular-nums">
                    60 Seconds
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    With official marking schemes
                  </p>
                </div>
                <div className="rounded-xl bg-[#F8FAFC] p-4 border border-slate-200/70">
                  <p className="text-xs text-slate-500">Trusted Reach</p>
                  <p className="font-display text-2xl font-semibold text-[#4F46E5] mt-1 tabular-nums">
                    500+ Teachers
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    CBC, KCSE &amp; TVET staffrooms
                  </p>
                </div>
                <div className="rounded-xl bg-[#F8FAFC] p-4 border border-slate-200/70">
                  <p className="text-xs text-slate-500">Remedial Lift</p>
                  <p className="font-display text-2xl font-semibold text-[#EA580C] mt-1 tabular-nums">
                    +32% Avg
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    After targeted topic packs
                  </p>
                </div>
              </>
            ) : edition === 'admins' ? (
              <>
                <div className="rounded-xl bg-[#F8FAFC] p-4 border border-slate-200/70">
                  <p className="text-xs text-slate-500">Term Fee Clearance</p>
                  <p className="font-display text-2xl font-semibold text-[#4F46E5] mt-1 tabular-nums">
                    94.2%
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Auto M-Pesa &amp; bank sync
                  </p>
                </div>
                <div className="rounded-xl bg-[#F8FAFC] p-4 border border-slate-200/70">
                  <p className="text-xs text-slate-500">Daily Attendance</p>
                  <p className="font-display text-2xl font-semibold text-[#0D9488] mt-1 tabular-nums">
                    97.6%
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Morning roll-call verified
                  </p>
                </div>
                <div className="rounded-xl bg-[#F8FAFC] p-4 border border-slate-200/70">
                  <p className="text-xs text-slate-500">Timetable Clashes</p>
                  <p className="font-display text-2xl font-semibold text-[#EA580C] mt-1 tabular-nums">
                    Zero
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    24 streams &amp; cover locked
                  </p>
                </div>
              </>
            ) : (
              <>
                <div className="rounded-xl bg-[#F8FAFC] p-4 border border-slate-200/70">
                  <p className="text-xs text-slate-500">Offline Access</p>
                  <p className="font-display text-2xl font-semibold text-[#0D9488] mt-1">
                    Zero Data
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Read saved papers anywhere
                  </p>
                </div>
                <div className="rounded-xl bg-[#F8FAFC] p-4 border border-slate-200/70">
                  <p className="text-xs text-slate-500">Study Smart Tip</p>
                  <p className="font-display text-2xl font-semibold text-[#4F46E5] mt-1 tabular-nums">
                    20 min/day
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Short daily sessions beat cramming
                  </p>
                </div>
                <div className="rounded-xl bg-[#F8FAFC] p-4 border border-slate-200/70">
                  <p className="text-xs text-slate-500">Peer Sharing</p>
                  <p className="font-display text-2xl font-semibold text-[#EA580C] mt-1">
                    WhatsApp
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Send papers to classmates
                  </p>
                </div>
              </>
            )}
          </div>
        </motion.article>

        {/* Card 02: Narrow Span (5 cols) */}
        <motion.article
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={revealViewport}
          transition={{ duration: 0.55, delay: 0.12, ease: revealEase }}
          className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-7 md:p-8 flex flex-col justify-between gap-6"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-display text-xl md:text-2xl font-semibold text-[#0F172A]">
                {edition === 'teachers'
                  ? '02. 60-Second Exam Builder'
                  : edition === 'admins'
                    ? '02. Operations Sign-Off'
                    : '02. Past Papers & Schemes'}
              </h3>
              {edition === 'teachers' && (
                <span className="font-mono text-xs font-semibold text-[#0D9488] tabular-nums whitespace-nowrap">
                  {selectedMarks} / 50 Marks
                </span>
              )}
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              {edition === 'teachers'
                ? 'Toggle curriculum strands to assemble a CAT with its official KNEC marking scheme attached.'
                : edition === 'admins'
                  ? 'Review daily term controls across fee reconciliation, timetable locks, and calm guardian notices.'
                  : 'Verified exam papers paired with step-by-step marking schemes. Click any row to toggle offline saving.'}
            </p>
          </div>

          <div className="space-y-2.5">
            {checklistItems.map((item, idx) => {
              const isSaved = !!savedIds[item.id];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleSaveItem(item.id)}
                  className="w-full text-left flex items-center justify-between gap-3 rounded-xl bg-[#F8FAFC] hover:bg-slate-100/80 border border-slate-200/70 px-3.5 py-3 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono text-xs font-semibold text-slate-400 tabular-nums shrink-0">
                      0{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#0F172A] truncate">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {item.meta} · {item.size}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium shrink-0 ${
                      isSaved
                        ? 'bg-[#0D9488]/12 text-[#0F766E]'
                        : 'bg-white border border-slate-200 text-slate-600'
                    }`}
                  >
                    {isSaved ? (
                      <>
                        <Check className="w-3 h-3" />
                        {edition === 'teachers'
                          ? 'Added'
                          : edition === 'admins'
                            ? 'Approved'
                            : 'Saved'}
                      </>
                    ) : edition === 'teachers' ? (
                      'Add'
                    ) : edition === 'admins' ? (
                      'Verify'
                    ) : (
                      'Save'
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </motion.article>

        {/* Card 03: Narrow Span (5 cols) — Interactive Progress Tracker */}
        <motion.article
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={revealViewport}
          transition={{ duration: 0.55, delay: 0.08, ease: revealEase }}
          className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-7 md:p-8 flex flex-col justify-between gap-6"
        >
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-display text-xl md:text-2xl font-semibold text-[#0F172A]">
                {edition === 'teachers'
                  ? '03. Class Mastery & Remedial'
                  : edition === 'admins'
                    ? '03. Campus Term Readiness'
                    : '03. Spot & Fix Weak Areas'}
              </h3>

              <button
                type="button"
                onClick={() => setPractised((p) => !p)}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  practised
                    ? 'bg-[#0D9488]/12 text-[#0F766E]'
                    : 'bg-[#F97316]/12 text-[#C2410C]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                {practised
                  ? edition === 'teachers'
                    ? 'After Remedial (+32%)'
                    : edition === 'admins'
                      ? 'With Shuleni Sync'
                      : 'After Practice (+38%)'
                  : edition === 'teachers'
                    ? 'Baseline Class Avg'
                    : edition === 'admins'
                      ? 'Manual Spreadsheets'
                      : 'Before Practice (37%)'}
              </button>
            </div>

            <div
              role="tablist"
              aria-label="Academic level progress"
              className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#F1F5F9]"
            >
              {(['secondary', 'junior', 'tvet'] as const).map((key) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={level === key}
                  onClick={() => setLevel(key)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    level === key
                      ? 'bg-white text-[#0F172A] shadow-xs'
                      : 'text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  {key === 'secondary'
                    ? 'Senior'
                    : key === 'junior'
                      ? 'Junior'
                      : 'TVET & Uni'}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-[#F8FAFC] border border-slate-200/70 p-4 space-y-3">
            <div>
              <p className="text-xs font-semibold text-[#0F172A]">
                {activeTrack.title}
              </p>
              <p className="text-[11px] text-slate-500">
                {activeTrack.subtitle}
              </p>
            </div>
            <div className="space-y-2.5">
              {activeTrack.rows.map((item) => {
                const value = practised ? item.after : item.before;
                const barClass =
                  !practised && item.before < 55 ? 'bg-[#F97316]' : item.color;
                return (
                  <div key={item.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-700">{item.label}</span>
                      <span className="font-mono font-medium text-[#0F172A] tabular-nums">
                        {value}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-200/80 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${barClass} transition-all duration-300`}
                        style={{ width: `${value}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </motion.article>

        {/* Card 04: Wide Span (7 cols) — Role Perspectives */}
        <motion.article
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={revealViewport}
          transition={{ duration: 0.55, delay: 0.16, ease: revealEase }}
          className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-7 md:p-8 flex flex-col justify-between gap-6"
        >
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-display text-xl md:text-2xl font-semibold text-[#0F172A]">
                {edition === 'teachers'
                  ? '04. Teacher & Department Management'
                  : edition === 'admins'
                    ? '04. Super Admin & Principal Desk'
                    : '04. Built for Students & Parents'}
              </h3>

              <div
                role="tablist"
                aria-label="Perspective switcher"
                className="flex items-center gap-1 p-1 rounded-lg bg-[#F1F5F9]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={hubRole === 'primary'}
                  onClick={() => setHubRole('primary')}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                    hubRole === 'primary'
                      ? 'bg-white text-[#0F172A] shadow-xs'
                      : 'text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  {edition === 'teachers'
                    ? 'Class Teacher'
                    : edition === 'admins'
                      ? 'Principal & Bursar'
                      : 'For Students'}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={hubRole === 'secondaryRole'}
                  onClick={() => setHubRole('secondaryRole')}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                    hubRole === 'secondaryRole'
                      ? 'bg-white text-[#0F172A] shadow-xs'
                      : 'text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  {edition === 'teachers'
                    ? 'Head of Dept'
                    : edition === 'admins'
                      ? 'Super Admin'
                      : 'For Parents'}
                </button>
              </div>
            </div>

            <p className="text-sm md:text-base text-slate-600 leading-relaxed max-w-2xl">
              {edition === 'teachers'
                ? hubRole === 'primary'
                  ? 'Draft CATs, inspect topic gaps across streams, and push offline-ready remedial revision packs to learners without rewriting notes from scratch.'
                  : 'Monitor syllabus pacing across every stream, review department exam moderation, and share verified lesson packs with fellow teachers.'
                : edition === 'admins'
                  ? hubRole === 'primary'
                    ? 'Track live term fee clearance, issue verified digital receipts, and send calm attendance and academic updates straight to guardians.'
                    : 'Assign granular role permissions across campuses, lock master timetables, and audit every term ledger from one Super Admin dashboard.'
                  : hubRole === 'primary'
                    ? 'Learners revise smarter with structured notes, exam checklists, and worked past-paper solutions — lightweight enough for any phone.'
                    : 'Parents can finally point their children, nieces, nephews, and neighbours to clean, reliable revision materials without hunting through broken links.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {(edition === 'teachers'
              ? hubRole === 'primary'
                ? [
                    {
                      title: 'Rubric & CAT Bank',
                      detail: 'Pull KCSE & CBC items with schemes attached',
                      accent: 'text-[#0D9488]',
                    },
                    {
                      title: 'Stream Analytics',
                      detail: 'Spot weak topics across every class early',
                      accent: 'text-[#4F46E5]',
                    },
                    {
                      title: '1-Tap Remedial',
                      detail: 'Forward offline study sets straight to learners',
                      accent: 'text-[#EA580C]',
                    },
                  ]
                : [
                    {
                      title: 'Syllabus Pacing',
                      detail: 'Compare strand completion across all forms',
                      accent: 'text-[#0D9488]',
                    },
                    {
                      title: 'Exam Moderation',
                      detail: 'Approve departmental mocks & shared schemes',
                      accent: 'text-[#4F46E5]',
                    },
                    {
                      title: 'Staff Workload',
                      detail: 'Balance lessons and cover rosters fairly',
                      accent: 'text-[#EA580C]',
                    },
                  ]
              : edition === 'admins'
                ? hubRole === 'primary'
                  ? [
                      {
                        title: 'Fee Reconciliation',
                        detail: 'Live term balances synced with M-Pesa',
                        accent: 'text-[#4F46E5]',
                      },
                      {
                        title: 'Parent Briefings',
                        detail: 'Verified receipts & term reports without noise',
                        accent: 'text-[#0D9488]',
                      },
                      {
                        title: 'Attendance Pulse',
                        detail: 'Spot chronic absences across streams fast',
                        accent: 'text-[#EA580C]',
                      },
                    ]
                  : [
                      {
                        title: 'Super Admin Roles',
                        detail: 'Granular access for Bursars, HODs & Deans',
                        accent: 'text-[#4F46E5]',
                      },
                      {
                        title: 'Master Timetable',
                        detail: 'Conflict-free scheduling across 24+ streams',
                        accent: 'text-[#0D9488]',
                      },
                      {
                        title: 'Audit Trail',
                        detail: 'Clean digital records with zero paper loss',
                        accent: 'text-[#EA580C]',
                      },
                    ]
                : hubRole === 'primary'
                  ? [
                      {
                        title: 'Revision Notes',
                        detail: 'Concise topic guides built for fast recall',
                        accent: 'text-[#0D9488]',
                      },
                      {
                        title: 'Marking Schemes',
                        detail: 'Check exact steps examiners award marks for',
                        accent: 'text-[#4F46E5]',
                      },
                      {
                        title: 'Study Smart Guides',
                        detail: 'Short daily routines that stick before exams',
                        accent: 'text-[#EA580C]',
                      },
                    ]
                  : [
                      {
                        title: 'Trusted Resources',
                        detail: 'Curated CBC, KCSE, TVET & University materials',
                        accent: 'text-[#0D9488]',
                      },
                      {
                        title: 'Zero Data Waste',
                        detail: 'Save study packs once for offline homework',
                        accent: 'text-[#4F46E5]',
                      },
                      {
                        title: 'One-Tap Share',
                        detail: 'Forward directly to family on WhatsApp',
                        accent: 'text-[#EA580C]',
                      },
                    ]
            ).map((item) => (
              <div
                key={item.title}
                className="rounded-xl bg-[#F8FAFC] border border-slate-200/70 p-4 space-y-1"
              >
                <p className={`text-xs font-semibold ${item.accent}`}>
                  {item.title}
                </p>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-slate-100">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-500">
              <span>
                {edition === 'teachers'
                  ? 'Trusted by 500+ Teachers'
                  : edition === 'admins'
                    ? 'Built for Calm School Leadership'
                    : 'Learn · Practise · Excel'}
              </span>
              <span aria-hidden="true">·</span>
              <span>Junior School to University</span>
            </div>
            <a
              href="https://shuleni.co.ke"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#4F46E5] hover:text-[#0D9488] underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              {edition === 'teachers'
                ? 'Open Teacher Workspace at shuleni.co.ke'
                : edition === 'admins'
                  ? 'Open Admin Desk at shuleni.co.ke'
                  : 'Explore resources at shuleni.co.ke'}
              <ArrowUpRight className="w-4 h-4" />
            </a>
          </div>
        </motion.article>
      </div>
    </section>
  );
}
