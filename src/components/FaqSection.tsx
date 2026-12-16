import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { FAQ_ITEMS, LAST_UPDATED_LABEL } from '../data/seoData';

interface FaqSectionProps {
  onAskQuestion: () => void;
}

export function FaqSection({ onAskQuestion }: FaqSectionProps) {
  const [openId, setOpenId] = useState<string | null>(FAQ_ITEMS[0].id);

  return (
    <section id="caste-dotazy" className="py-20 sm:py-24 bg-white border-t border-[#E6E2DC]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Left editorial intro */}
          <div className="lg:col-span-4 space-y-4">
            <p className="text-xs font-medium text-[#7C756E]">
              Časté dotazy · Aktualizováno {LAST_UPDATED_LABEL}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#141211]">
              Vše, co potřebujete vědět před první lekcí
            </h2>
            <p className="text-base text-[#57524D] leading-relaxed">
              Odpovědi na nejčastější otázky od žen, které se k nám chystají úplně poprvé i od
              stálých účastnic.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={onAskQuestion}
                className="text-sm font-semibold text-[#B81D3A] hover:text-[#99152E] underline decoration-[#B81D3A]/35 underline-offset-4 transition-colors"
              >
                Nenašla jste odpověď? Napište nám
              </button>
            </div>
          </div>

          {/* Right accordion list */}
          <div className="lg:col-span-8 divide-y divide-[#E6E2DC] border-y border-[#E6E2DC]">
            {FAQ_ITEMS.map((item) => {
              const isOpen = openId === item.id;
              return (
                <div key={item.id} className="py-5">
                  <h3>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={`faq-panel-${item.id}`}
                      onClick={() => setOpenId(isOpen ? null : item.id)}
                      className="w-full flex items-center justify-between gap-6 text-left group focus-visible:outline-2 focus-visible:outline-[#B81D3A] rounded-sm"
                    >
                      <span className="font-sans text-base sm:text-lg font-semibold text-[#141211] group-hover:text-[#B81D3A] transition-colors">
                        {item.question}
                      </span>
                      <ChevronDown
                        className={`w-5 h-5 text-[#7C756E] shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-[#B81D3A]' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </h3>
                  {isOpen && (
                    <div
                      id={`faq-panel-${item.id}`}
                      className="pt-3 pr-8 text-sm sm:text-base text-[#57524D] leading-relaxed"
                    >
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
