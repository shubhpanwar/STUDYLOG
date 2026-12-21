import { Gauge, Play } from 'lucide-react';
import { HERO_IMAGE_PATH } from '../data/clubData';

export function HeroSection() {
  return (
    <section
      id="top"
      className="relative rounded-[10px] overflow-hidden border border-[#2d323d] bg-[#0b0c0f] shadow-2xl shadow-black/50"
    >
      <div className="relative min-h-[440px] sm:min-h-[490px] flex items-center">
        {/* Background studio photography */}
        <img
          src={HERO_IMAGE_PATH}
          alt="Matte graphite Porsche 911 coupe inside a minimalist dark concrete architectural studio"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-[72%_center] sm:object-center animate-hero-drift"
        />

        {/* Measured left-side scrim preserving the studio car clarity while keeping text WCAG AA */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#090a0d]/95 via-[#090a0d]/84 to-[#090a0d]/55 sm:via-[#090a0d]/62 sm:to-transparent"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#090a0d]/80 to-transparent"
        />

        {/* Foreground content */}
        <div className="relative z-10 w-full px-7 sm:px-11 lg:px-14 py-12 max-w-[600px]">
          <p className="inline-flex items-center gap-2 text-[13px] font-medium text-[#c9ced6] mb-5 animate-fade-up">
            <Gauge className="w-3.5 h-3.5 text-[#e54856]" aria-hidden="true" />
            <span>Precision focus at Shubh’s desk</span>
          </p>

          <h1
            style={{ animationDelay: '70ms' }}
            className="font-display text-[44px] sm:text-[62px] lg:text-[72px] leading-[1.02] tracking-[-0.03em] text-[#f2f3f5] font-medium mb-5 text-balance animate-fade-up"
          >
            <span className="sm:whitespace-nowrap">Built for</span>
            <br />
            focus<span className="text-[#c81e2c]">.</span>
          </h1>

          <p
            style={{ animationDelay: '130ms' }}
            className="text-[15.5px] sm:text-[16.5px] leading-[1.6] text-[#c3c8d1] mb-8 max-w-[38ch] animate-fade-up"
          >
            A calm, modern workspace inspired by timeless engineering. Clear goals, measured sessions, steady momentum.
          </p>

          <div style={{ animationDelay: '190ms' }} className="flex flex-wrap items-center gap-5 animate-fade-up">
            <a
              href="#focus"
              className="btn-press inline-flex items-center gap-2.5 px-6 py-3 rounded-[7px] bg-[#f2f3f5] text-[#0b0c0f] text-[14px] font-semibold hover:bg-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c81e2c]"
            >
              <Play className="w-4 h-4 fill-none stroke-[2.2]" aria-hidden="true" />
              <span>Start studying</span>
            </a>
          </div>
        </div>

        {/* Bottom-right quiet studio caption (unboxed text, clean visual restraint) */}
        <p className="hidden sm:inline-flex items-center gap-2 absolute bottom-5 right-6 z-10 text-[12px] font-medium tracking-[0.02em] text-[#c9ced6]/90">
          <span aria-hidden="true" className="inline-block w-4 h-[1.5px] bg-[#c81e2c]" />
          <span>Stay sharp, keep moving.</span>
        </p>
      </div>
    </section>
  );
}
