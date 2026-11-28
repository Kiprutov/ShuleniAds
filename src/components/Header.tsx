import type { AdEdition } from '../video/types';

export function Header({ edition }: { edition: AdEdition }) {
  const workspaceLabel =
    edition === 'teachers'
      ? 'Teacher Tools'
      : edition === 'admins'
        ? 'Admin Desk'
        : 'Study Hub';

  return (
    <header className="w-full border-b border-slate-200/80 bg-[#F8FAFC]/95 backdrop-blur-sm sticky top-0 z-40">
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-8 px-6 md:px-10">
        {/* Zone 1: Single clean Brand wordmark */}
        <a
          href="#launch-film"
          className="inline-flex items-center gap-2.5 font-display text-lg font-semibold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#4F46E5] rounded-sm"
        >
          <img
            src="/assets/aistudio/shuleni-favicon-color_a2d158df.png"
            alt="shuleni.co.ke logo"
            className="w-7 h-7 rounded-full object-contain shrink-0"
          />
          <span>shuleni.co.ke</span>
        </a>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
        >
          <a
            href="#launch-film"
            className="hover:text-[#0F172A] transition-colors duration-150 whitespace-nowrap shrink-0 hover:underline underline-offset-4 decoration-slate-300"
          >
            Ad Studio
          </a>
          <a
            href="#versions"
            className="hover:text-[#0F172A] transition-colors duration-150 whitespace-nowrap shrink-0 hover:underline underline-offset-4 decoration-slate-300"
          >
            Versions
          </a>
          <a
            href="#capabilities"
            className="hover:text-[#0F172A] transition-colors duration-150 whitespace-nowrap shrink-0 hover:underline underline-offset-4 decoration-slate-300"
          >
            {workspaceLabel}
          </a>
          <a
            href="#impact"
            className="hover:text-[#0F172A] transition-colors duration-150 whitespace-nowrap shrink-0 hover:underline underline-offset-4 decoration-slate-300"
          >
            Showcase
          </a>
          <a
            href="#share-shuleni"
            className="hover:text-[#0F172A] transition-colors duration-150 whitespace-nowrap shrink-0 hover:underline underline-offset-4 decoration-slate-300"
          >
            Share Kit
          </a>
        </nav>

        {/* Zone 3: Direct link to shuleni.co.ke */}
        <div className="flex items-center shrink-0">
          <a
            href="https://shuleni.co.ke"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-1.5 text-xs md:text-sm font-semibold text-[#4F46E5] hover:text-[#0D9488] underline underline-offset-4 decoration-[#4F46E5]/35 transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4F46E5]"
          >
            shuleni.co.ke
          </a>
        </div>
      </div>
    </header>
  );
}
