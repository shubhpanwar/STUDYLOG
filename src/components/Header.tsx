import { useState } from 'react';
import { Menu, Video, X } from 'lucide-react';
import { CLUB_LINKS } from '../data/clubData';

const NAV_LINKS = [
  { href: '#focus', label: 'Study room' },
  { href: '#todos', label: 'To-do' },
  { href: '#schedule', label: 'Schedule' },
  { href: '#challenges', label: 'Challenges' },
  { href: '#tips', label: 'Study tips' },
];

export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#2d3a4b] bg-[#161f2a]/95 backdrop-blur-md">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        {/* Brand */}
        <a
          href="#top"
          className="flex items-center gap-2.5 text-[#f4ece2] whitespace-nowrap shrink-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e9be81] rounded-md"
        >
          <span
            aria-hidden="true"
            className="w-8 h-8 rounded-full border border-[#e9be81]/45 bg-[#e9be81]/10 flex items-center justify-center text-[#e9be81] text-sm"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3a6.5 6.5 0 1 0 9 9 9 9 0 1 1-9-9Z" />
              <path d="M17 5l.6 1.8L19.4 7l-1.8.6L17 9.4l-.6-1.8L14.6 7l1.8-.6Z" />
            </svg>
          </span>
          <span className="font-display text-[17px] tracking-tight text-[#f4ece2]">
            Shubh’s <em className="italic font-normal text-[#f4ece2]">World</em>
          </span>
        </a>

        {/* Desktop nav */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-5 xl:gap-6 text-[13.5px] text-[#c3cbd3]"
        >
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="nav-link hover:text-[#f4ece2] transition-colors whitespace-nowrap shrink-0 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e9be81] rounded"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Primary right action + mobile menu button */}
        <div className="flex items-center gap-2 shrink-0">
          <a
            href={CLUB_LINKS.youtube}
            target="_blank"
            rel="noreferrer"
            className="btn-press inline-flex items-center gap-2 px-3.5 py-1.5 rounded-[9px] border border-[#8e6d47]/70 bg-[#2a2320]/70 text-[13px] font-medium text-[#e9be81] hover:bg-[#3a2f28] hover:border-[#e9be81]/70 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e9be81]"
          >
            <Video className="w-3.5 h-3.5" aria-hidden="true" />
            <span>YouTube</span>
            <span aria-hidden="true" className="text-[11px] opacity-80">↗</span>
          </a>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-[9px] border border-[#3d4c5b] text-[#f4ece2] hover:bg-[#212d3e] transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="lg:hidden border-t border-[#2d3a4b] bg-[#161f2a] px-4 py-3 grid grid-cols-2 gap-1"
        >
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="px-3 py-2.5 rounded-lg text-sm text-[#c3cbd3] hover:text-[#f4ece2] hover:bg-[#1f2b3a] transition-colors"
            >
              {item.label}
            </a>
          ))}
        </nav>
      )}
    </header>
  );
}
