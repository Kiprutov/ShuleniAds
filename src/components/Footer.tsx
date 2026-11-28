import type { AdEdition } from '../video/types';

export function Footer({ edition: _edition }: { edition: AdEdition }) {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-slate-200/80 bg-white">
      <div className="mx-auto max-w-[1280px] px-6 md:px-10 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
        <p>© {year} shuleni.co.ke</p>
        <a
          href="https://shuleni.co.ke"
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-slate-600 hover:text-[#0F172A] underline underline-offset-4 transition-colors whitespace-nowrap"
        >
          shuleni.co.ke
        </a>
      </div>
    </footer>
  );
}
