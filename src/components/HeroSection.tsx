import { Moon, Play, Snowflake, Video } from 'lucide-react';
import { CLUB_LINKS, HERO_IMAGE_PATH } from '../data/clubData';

export function HeroSection() {
  return (
    <section id="top" className="relative rounded-[14px] overflow-hidden border border-[#3d4c5b]/65 bg-[#111924] shadow-2xl shadow-black/25">
      <div className="relative min-h-[430px] sm:min-h-[470px] flex items-center">
        {/* Background illustration */}
        <img
          src={HERO_IMAGE_PATH}
          alt="Cozy owl desk by a snowy winter window at Shubh's desk"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center animate-hero-drift"
        />

        {/* Measured left-side scrim for crisp WCAG AA readability */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0e151f]/95 via-[#0e151f]/82 to-[#0e151f]/40 sm:via-[#0e151f]/75 sm:to-[#0e151f]/15"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#0e151f]/70 to-transparent"
        />

        {/* Foreground content */}
        <div className="relative z-10 w-full px-7 sm:px-11 lg:px-14 py-12 max-w-[620px]">
          <p className="inline-flex items-center gap-2 text-[13px] text-[#e6d5bd] mb-5 animate-fade-up">
            <Snowflake className="w-3.5 h-3.5 text-[#e9be81]" aria-hidden="true" />
            <span>A winter evening at Shubh’s desk</span>
          </p>

          <h1
            style={{ animationDelay: '70ms' }}
            className="font-display text-[44px] sm:text-[62px] lg:text-[72px] leading-[1.03] tracking-[-0.015em] text-[#fff4e6] font-normal mb-5 animate-fade-up"
          >
            <span className="sm:whitespace-nowrap">Make yourself</span>
            <br />
            at home<span className="text-[#e9be81]">.</span>
          </h1>

          <p
            style={{ animationDelay: '130ms' }}
            className="text-[15.5px] sm:text-[16.5px] leading-[1.6] text-[#d9d0c4] mb-8 max-w-[38ch] animate-fade-up"
          >
            One cozy corner of the world. Quiet focus, warm light, and steady progress every day.
          </p>

          <div style={{ animationDelay: '190ms' }} className="flex flex-wrap items-center gap-4 animate-fade-up">
            <a
              href="#focus"
              className="btn-press inline-flex items-center gap-2.5 px-5 py-3 rounded-[9px] bg-[#e9be81] text-[#252323] text-[14.5px] font-semibold border border-[#edc98c] hover:bg-[#f2cc95] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fff4e6]"
            >
              <Play className="w-4 h-4 fill-none" aria-hidden="true" />
              <span>Start studying</span>
            </a>

            <a
              href={CLUB_LINKS.youtube}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-2 py-2.5 text-[14.5px] font-medium text-[#e9dfd2] hover:text-[#fff4e6] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e9be81] rounded-md"
            >
              <Video className="w-4 h-4 text-[#c3cbd3]" aria-hidden="true" />
              <span>Find the live stream</span>
              <span aria-hidden="true" className="text-xs opacity-80">↗</span>
            </a>
          </div>
        </div>

        {/* Bottom-right cozy caption */}
        <div className="hidden sm:inline-flex items-center gap-2 absolute bottom-4 right-5 z-10 px-3.5 py-1.5 rounded-full bg-[#131b26]/75 backdrop-blur-sm border border-[#3d4c5b]/55 text-[12.5px] text-[#e8decb]">
          <Moon className="w-3.5 h-3.5 text-[#e9be81]" aria-hidden="true" />
          <span>Stay cozy, stay curious.</span>
        </div>
      </div>
    </section>
  );
}
