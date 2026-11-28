import { motion } from 'motion/react';
import type { AdEdition } from '../video/types';

const TEACHER_CARDS = [
  {
    name: 'Schemes & Guides',
    range: 'Teaching Materials',
    detail: 'CBC & KCSE lesson plans ready to download and adapt offline',
    accent: 'text-[#0D9488]',
  },
  {
    name: 'Exam Builder',
    range: '60-Second CATs',
    detail: 'Balanced question banks with official marking schemes attached',
    accent: 'text-[#4F46E5]',
  },
  {
    name: 'Class Insights',
    range: 'Mastery Spotter',
    detail: 'Spot struggling strands across streams before mocks arrive',
    accent: 'text-[#EA580C]',
  },
  {
    name: 'HOD Pacing',
    range: 'Teacher Management',
    detail: 'Department syllabus progress, exam moderation & cover rosters',
    accent: 'text-[#0F766E]',
  },
];

const ADMIN_CARDS = [
  {
    name: 'Fee Reconciliation',
    range: 'Bursar & Finance',
    detail: 'Auto-matched M-Pesa receipts, term balances & fee statements',
    accent: 'text-[#4F46E5]',
  },
  {
    name: 'Timetable Control',
    range: 'Academic Office',
    detail: 'Conflict-free stream schedules & instant teacher cover shifts',
    accent: 'text-[#0D9488]',
  },
  {
    name: 'Attendance Pulse',
    range: 'Enrollment & Roll-Call',
    detail: 'Daily morning attendance tracking across every campus stream',
    accent: 'text-[#EA580C]',
  },
  {
    name: 'Super Admin',
    range: 'Principal & Board',
    detail: 'Role-based permissions, calm parent briefings & audit trails',
    accent: 'text-[#0F766E]',
  },
];

const LEARNER_LEVELS = [
  {
    name: 'Junior School',
    range: 'Grades 7–9',
    detail: 'CBC strands, structured revision notes & term assessments',
    accent: 'text-[#0D9488]',
  },
  {
    name: 'Senior School',
    range: 'Grades 10–12 · KCSE',
    detail: 'Past papers, mock sets & verified KNEC marking schemes',
    accent: 'text-[#4F46E5]',
  },
  {
    name: 'TVET',
    range: 'Skills & Trades',
    detail: 'Technical syllabi, practical trade guides & exam prep',
    accent: 'text-[#EA580C]',
  },
  {
    name: 'University',
    range: 'Course Units',
    detail: 'Lecture summaries, reference problem sets & study notes',
    accent: 'text-[#0F766E]',
  },
];

export function ImpactSection({ edition }: { edition: AdEdition }) {
  const cards =
    edition === 'teachers'
      ? TEACHER_CARDS
      : edition === 'admins'
        ? ADMIN_CARDS
        : LEARNER_LEVELS;

  const headerCopy =
    edition === 'teachers'
      ? {
          kicker: 'Built for Staffrooms & Teaching Departments',
          title: 'Less paperwork. More confident classroom teaching.',
          aside:
            'Built for teachers across Junior School, Senior Secondary, TVET, and University departments.',
          kickerColor: 'text-[#0D9488]',
        }
      : edition === 'admins'
        ? {
            kicker: 'Built for Principals, Registrars & Bursars',
            title: 'One calm administrative hub for every school role.',
            aside:
              'Unify fee ledgers, daily attendance, timetable control, and guardian communication across every campus stream.',
            kickerColor: 'text-[#4F46E5]',
          }
        : {
            kicker: 'Academic Coverage · All Levels',
            title: 'Built for every learner on their path.',
            aside:
              'Whether revising for KCSE, mastering Junior School CBC strands, or preparing TVET and university coursework.',
            kickerColor: 'text-[#EA580C]',
          };

  const revealEase = [0.16, 1, 0.3, 1] as const;
  const revealViewport = { once: true, amount: 0.12 } as const;

  return (
    <section
      id="impact"
      className="mx-auto max-w-[1280px] px-6 md:px-10 py-16 md:py-20 border-t border-slate-200/80"
    >
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={revealViewport}
        transition={{ duration: 0.5, ease: revealEase }}
        className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10"
      >
        <div className="max-w-2xl space-y-3">
          <p className={`text-sm font-medium ${headerCopy.kickerColor}`}>
            {headerCopy.kicker}
          </p>
          <h2 className="font-display text-3xl md:text-4xl font-semibold tracking-tight text-[#0F172A] text-balance">
            {headerCopy.title}
          </h2>
        </div>
        <p className="text-sm text-slate-600 max-w-sm">{headerCopy.aside}</p>
      </motion.div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((item, idx) => (
          <motion.div
            key={item.name}
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={revealViewport}
            transition={{
              duration: 0.5,
              delay: idx * 0.06,
              ease: revealEase,
            }}
            className="rounded-2xl border border-slate-200 bg-white p-6 space-y-2"
          >
            <p className={`text-xs font-semibold ${item.accent}`}>
              {item.range}
            </p>
            <p className="font-display text-2xl font-semibold text-[#0F172A]">
              {item.name}
            </p>
            <p className="text-sm text-slate-600 leading-relaxed">
              {item.detail}
            </p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
