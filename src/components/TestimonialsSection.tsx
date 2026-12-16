import { ZoomIn } from 'lucide-react';
import { TESTIMONIALS } from '../data/siteData';
import { LightboxItem } from './LightboxModal';

interface TestimonialsSectionProps {
  onOpenLightbox: (items: LightboxItem[], startIndex: number) => void;
}

export function TestimonialsSection({ onOpenLightbox }: TestimonialsSectionProps) {
  const screenshotItems: LightboxItem[] = TESTIMONIALS.map((t) => ({
    src: t.screenshot,
    alt: `Originální zpráva z WhatsApp od ${t.author}`,
    caption: `${t.author} — ${t.context} (${t.timestamp})`,
  }));

  return (
    <section id="ohlasy" className="py-20 sm:py-24 bg-[#F3F1ED] border-t border-[#E6E2DC]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-12">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-medium text-[#7C756E]">
            Skutečné zprávy z kurzů · WhatsApp skupina Latino Ladies
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#141211]">
            Co o kurzech říkají samotné tanečnice
          </h2>
          <p className="text-base text-[#57524D] leading-relaxed">
            Autentické vzkazy od žen, které s námi tančí napříč ročníky i městy. U každého ohlasu si
            můžete zobrazit i originální snímek zprávy.
          </p>
        </div>

        {/* Asymmetric editorial grid: 2 long stories + 2 punchy quotes */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {TESTIMONIALS.map((item, idx) => (
            <article
              key={item.id}
              className="bg-white border border-[#E6E2DC] rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-6"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-4 text-xs text-[#7C756E]">
                  <span>{item.context}</span>
                  <span className="tabular-nums shrink-0">{item.timestamp}</span>
                </div>
                <blockquote className="text-base text-[#141211] leading-relaxed">
                  „{item.quote}“
                </blockquote>
              </div>

              <div className="pt-4 border-t border-[#E6E2DC] flex items-center justify-between gap-4">
                <span className="font-display text-lg font-semibold text-[#141211]">
                  {item.author}
                </span>
                <button
                  type="button"
                  onClick={() => onOpenLightbox(screenshotItems, idx)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#57524D] hover:text-[#B81D3A] transition-colors whitespace-nowrap shrink-0 py-1.5"
                >
                  <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Zobrazit originální zprávu</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
