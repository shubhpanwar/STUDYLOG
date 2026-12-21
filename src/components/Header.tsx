import { useState } from 'react';
import { Menu, X } from 'lucide-react';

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
    <header className="sticky top-0 z-40 border-b border-[#22262e] bg-[#0b0c0f]/92 backdrop-blur-md">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Brand */}
        <a
          href="#top"
          className="flex items-center gap-2.5 text-[#f2f3f5] whitespace-nowrap shrink-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c81e2c] rounded-md"
        >
          <span
            aria-hidden="true"
            className="w-8 h-8 rounded-[7px] border border-[#3a404c] bg-[#14161a] flex items-center justify-center text-[#f2f3f5] group-hover:border-[#c81e2c]/70 transition-colors"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3L20 6.5V13C20 17.5 16.5 20.4 12 22C7.5 20.4 4 17.5 4 13V6.5L12 3Z" />
              <line x1="12" y1="7" x2="12" y2="17" stroke="#c81e2c" strokeWidth="1.8" />
              <line x1="7.5" y1="11.5" x2="16.5" y2="11.5" />
            </svg>
          </span>
          <span className="font-display text-[17px] font-semibold tracking-[-0.015em] text-[#f2f3f5]">
            Shubh’s <span className="font-normal text-[#c9ced6]">World</span>
          </span>
        </a>

        {/* Desktop nav */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-6 text-[13.5px] font-medium text-[#9ea5b2]"
        >
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="nav-link hover:text-[#f2f3f5] transition-colors whitespace-nowrap shrink-0 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c81e2c] rounded"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Mobile menu button */}
        <button
          type="button"
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((v) => !v)}
          className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-[7px] border border-[#363c48] text-[#f2f3f5] hover:bg-[#1a1d24] transition-colors cursor-pointer shrink-0"
        >
          {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="lg:hidden border-t border-[#22262e] bg-[#0e1014] px-4 py-3 grid grid-cols-2 gap-1"
        >
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="px-3 py-2.5 rounded-md text-sm text-[#c9ced6] hover:text-[#f2f3f5] hover:bg-[#1a1d24] transition-colors"
            >
              {item.label}
            </a>
          ))}
        </nav>
      )}
    </header>
  );
}
