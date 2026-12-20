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
  const cls = 'w-[18px] h-[18px] text-[#e9be81]';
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
            <h2 className="font-display text-[22px] sm:text-[23px] text-[#f4ece2] leading-snug">
              Shubh’s study tips
            </h2>
            <p className="text-[13.5px] text-[#9aa8b8] mt-0.5">
              A growing collection of focus and learning strategies.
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
              <h3 className="text-[15.5px] font-semibold text-[#f4ece2]">
                {tip.title}
              </h3>
              <p className="text-[13.5px] text-[#9aa8b8] leading-relaxed">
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
          <h2 className="font-display text-[21px] text-[#f4ece2] leading-snug">
            Wallpapers
          </h2>
          <p className="text-[13.5px] text-[#9aa8b8] mt-0.5">
            Coming soon: cozy owl-desk wallpapers made for your study setup. ♡
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="pt-5 pb-10 border-t border-[#2d3a4b]/70 flex flex-col sm:flex-row items-center justify-between gap-4 text-[13px] text-[#9aa8b8]">
        <a
          href="#top"
          className="inline-flex items-center gap-2.5 text-[#f4ece2] whitespace-nowrap"
        >
          <span
            aria-hidden="true"
            className="w-7 h-7 rounded-full border border-[#e9be81]/45 bg-[#e9be81]/10 flex items-center justify-center text-[#e9be81]"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3a6.5 6.5 0 1 0 9 9 9 9 0 1 1-9-9Z" />
              <path d="M17 5l.6 1.8L19.4 7l-1.8.6L17 9.4l-.6-1.8L14.6 7l1.8-.6Z" />
            </svg>
          </span>
          <span className="font-display text-[16px]">
            Shubh’s <em className="italic font-normal">World</em>
          </span>
        </a>

        <p className="text-[#9aa8b8]">Study together. Grow together. ♡</p>

        <div className="flex items-center gap-5">
          <a
            href={CLUB_LINKS.youtube}
            target="_blank"
            rel="noreferrer"
            className="hover:text-[#f4ece2] transition-colors"
          >
            YouTube
          </a>
          <a
            href="#focus"
            className="hover:text-[#f4ece2] transition-colors"
          >
            Study room
          </a>
        </div>
      </footer>
    </>
  );
}
