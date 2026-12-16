import { FIRST_LESSON_STEPS, TRUST_PILLARS } from '../data/seoData';

export function TrustAndExperienceSection() {
  return (
    <section
      id="jak-to-probiha"
      className="py-20 sm:py-24 bg-[#F3F1ED] border-t border-[#E6E2DC]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-16">
        {/* Part 1: First Lesson Experience (reassures first-time attendees) */}
        <div className="space-y-10">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-medium text-[#7C756E]">
              První zkušenost · Pro úplné začátečnice i pokročilé
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#141211]">
              Jak probíhá vaše první lekce Latino Ladies
            </h2>
            <p className="text-base text-[#57524D] leading-relaxed">
              Mnoho žen přichází poprvé s obavou, že „neumí tancovat“ nebo že nikoho neznají. Už po
              prvních deseti minutách ale nervozita zmizí — lekce jsou stavěné na radost, ne na
              výkon.
            </p>
          </div>

          <ol className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {FIRST_LESSON_STEPS.map((step) => (
              <li
                key={step.number}
                className="bg-white border border-[#E6E2DC] rounded-xl p-6 sm:p-8 space-y-3"
              >
                <span className="block font-display text-2xl font-semibold text-[#B81D3A] tabular-nums">
                  {step.number}.
                </span>
                <h3 className="font-sans text-lg font-semibold text-[#141211] leading-snug">
                  {step.title}
                </h3>
                <p className="text-sm text-[#57524D] leading-relaxed">{step.description}</p>
              </li>
            ))}
          </ol>
        </div>

        {/* Part 2: E-E-A-T Trust & Authority Pillars */}
        <div className="pt-12 border-t border-[#E6E2DC] space-y-10">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-medium text-[#7C756E]">
              Odbornost, zkušenost a důvěryhodnost · Olymp Latino
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#141211]">
              Proč se ženy na naše kurzy pravidelně vracejí
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {TRUST_PILLARS.map((pillar) => (
              <article
                key={pillar.number}
                className="bg-white border border-[#E6E2DC] rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-5"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-4 text-xs text-[#7C756E]">
                    <span className="font-semibold text-[#B81D3A] tabular-nums">
                      {pillar.number}.
                    </span>
                    <span>{pillar.evidence}</span>
                  </div>
                  <h3 className="font-display text-2xl font-semibold text-[#141211]">
                    {pillar.title}
                  </h3>
                  <p className="text-sm sm:text-base text-[#57524D] leading-relaxed">
                    {pillar.description}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
