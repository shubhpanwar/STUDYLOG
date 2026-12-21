import {
  BookOpen,
  Camera,
  Clock,
  Coffee,
  ListChecks,
  Sparkles,
  Target,
} from 'lucide-react';
import { CLUB_LINKS, STUDY_TIPS } from '../data/clubData';
import type { StudyTip } from '../types/club';

function TipIcon({ iconKey }: { iconKey: StudyTip['iconKey'] }) {
  const cls = 'w-[18px] h-[18px] text-[#e54856]';
  switch (iconKey) {
    case 'clock':
      return <Clock className={cls} aria-hidden="true" />;
    case 'target':
      return <Target className={cls} aria-hidden="true" />;
    case 'book':
      return <BookOpen className={cls} aria-hidden="true" />;
    case 'sparkles':
      return <Sparkles className={cls} aria-hidden="true" />;
    case 'coffee':
      return <Coffee className={cls} aria-hidden="true" />;
    case 'list':
      return <ListChecks className={cls} aria-hidden="true" />;
  }
}

export function StudyTipsAndFooter() {
  return (
    <>
      {/* Study tips */}
      <section id="tips" className="study-card p-5 sm:p-7 scroll-mt-20">
        <div className="flex items-start gap-3.5 mb-6">
          <div className="icon-chip w-10 h-10 flex items-center justify-center shrink-0">
            <BookOpen className="w-[18px] h-[18px]" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-[22px] sm:text-[23px] font-medium text-[#f2f3f5] leading-snug tracking-[-0.015em]">
              Shubh’s study tips
            </h2>
            <p className="text-[13.5px] text-[#949ba8] mt-0.5">
              A focused collection of practical learning strategies.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {STUDY_TIPS.map((tip) => (
            <article
              key={tip.id}
              className="study-inner-card study-inner-card-lift p-5 flex flex-col gap-2.5"
            >
              <div className="mb-1">
                <TipIcon iconKey={tip.iconKey} />
              </div>
              <h3 className="font-display text-[16px] font-medium text-[#f2f3f5]">
                {tip.title}
              </h3>
              <p className="text-[13.5px] text-[#949ba8] leading-relaxed">
                {tip.description}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Wallpapers banner */}
      <section className="study-card px-5 sm:px-7 py-5 flex items-center gap-4">
        <div className="icon-chip w-10 h-10 flex items-center justify-center shrink-0">
          <Camera className="w-[18px] h-[18px]" aria-hidden="true" />
        </div>
        <div>
          <h2 className="font-display text-[20px] font-medium text-[#f2f3f5] leading-snug tracking-[-0.01em]">
            Wallpapers
          </h2>
          <p className="text-[13.5px] text-[#949ba8] mt-0.5">
            Coming soon: dark-studio Porsche-inspired wallpapers crafted for your desk setup.
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="pt-6 pb-10 border-t border-[#22262e] flex flex-col sm:flex-row items-center justify-between gap-4 text-[13px] text-[#949ba8]">
        <a
          href="#top"
          className="inline-flex items-center gap-2.5 text-[#f2f3f5] whitespace-nowrap"
        >
          <span
            aria-hidden="true"
            className="w-7 h-7 rounded-[6px] border border-[#3a404c] bg-[#14161a] flex items-center justify-center text-[#f2f3f5]"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3L20 6.5V13C20 17.5 16.5 20.4 12 22C7.5 20.4 4 17.5 4 13V6.5L12 3Z" />
              <line x1="12" y1="7" x2="12" y2="17" stroke="#c81e2c" strokeWidth="1.8" />
              <line x1="7.5" y1="11.5" x2="16.5" y2="11.5" />
            </svg>
          </span>
          <span className="font-display text-[15.5px] font-semibold tracking-[-0.01em]">
            Shubh’s <span className="font-normal text-[#c9ced6]">World</span>
          </span>
        </a>

        <p className="text-[#949ba8]">Focus with purpose. Drive your day.</p>

        <div className="flex items-center gap-5">
          <a
            href={CLUB_LINKS.youtube}
            target="_blank"
            rel="noreferrer"
            className="hover:text-[#f2f3f5] transition-colors"
          >
            YouTube
          </a>
          <a
            href="#focus"
            className="hover:text-[#f2f3f5] transition-colors"
          >
            Study room
          </a>
        </div>
      </footer>
    </>
  );
}
