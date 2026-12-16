import { ArrowUpRight } from 'lucide-react';
import { CONTACT, LECTURERS, Lecturer } from '../data/siteData';
import { ResilientImage } from './ResilientImage';

interface LecturersSectionProps {
  lecturerIds: ('martin' | 'barbora')[];
  useMartinColorPortrait?: boolean;
}

export function LecturersSection({
  lecturerIds,
  useMartinColorPortrait = false,
}: LecturersSectionProps) {
  const list: Lecturer[] = lecturerIds.map((id) => LECTURERS[id]);
  const isSingle = list.length === 1;

  const getPortraitClass = (lecturerId: 'martin' | 'barbora', isColor: boolean) => {
    if (lecturerId === 'martin') {
      return isColor
        ? 'w-full h-full object-cover object-[40%_18%]'
        : 'w-full h-full object-cover object-[32%_36%] scale-[1.12] origin-[34%_36%]';
    }
    return 'w-full h-full object-cover object-[50%_20%]';
  };

  return (
    <section id="lektori" className="py-20 sm:py-24 bg-[#FAF9F7] border-t border-[#E6E2DC]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-12">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-medium text-[#7C756E]">
            {isSingle ? 'Taneční lektor' : 'Taneční lektoři'} · Olymp Latino
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#141211]">
            {isSingle ? 'Kdo vás provede každou lekcí' : 'Kdo vás provede tanečním kurzem'}
          </h2>
        </div>

        <div
          className={
            isSingle
              ? 'grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch'
              : 'grid grid-cols-1 lg:grid-cols-2 gap-8'
          }
        >
          {list.map((lecturer) => {
            const isColorMartin =
              lecturer.id === 'martin' && useMartinColorPortrait && Boolean(lecturer.altImage);
            const portraitSrc = isColorMartin && lecturer.altImage ? lecturer.altImage : lecturer.image;
            const portraitClass = getPortraitClass(lecturer.id, isColorMartin);

            if (isSingle) {
              return (
                <div
                  key={lecturer.id}
                  className="lg:col-span-12 grid grid-cols-1 md:grid-cols-12 gap-8 bg-white border border-[#E6E2DC] rounded-xl overflow-hidden items-stretch"
                >
                  <div className="md:col-span-5 bg-[#F3F1ED] aspect-[4/5] md:aspect-auto md:min-h-[420px] overflow-hidden">
                    <ResilientImage
                      src={portraitSrc}
                      alt={`${lecturer.name} — ${lecturer.role}`}
                      className={portraitClass}
                    />
                  </div>
                  <div className="md:col-span-7 p-6 sm:p-10 flex flex-col justify-center space-y-5">
                    <div className="space-y-1.5">
                      <p className="text-xs font-medium text-[#B81D3A]">{lecturer.role}</p>
                      <h3 className="font-display text-3xl font-semibold text-[#141211]">
                        {lecturer.name}
                      </h3>
                    </div>
                    <div className="space-y-3 text-base text-[#57524D] leading-relaxed">
                      {lecturer.bio.map((line, i) => (
                        <p key={i}>{line}</p>
                      ))}
                    </div>
                    {lecturer.id === 'martin' && (
                      <div className="pt-4 border-t border-[#E6E2DC]">
                        <a
                          href={CONTACT.sisterProjectUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#141211] hover:text-[#B81D3A] transition-colors"
                        >
                          <span>Poznat také dětské kroužky Olymp Dance</span>
                          <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              );
            }

            return (
              <article
                key={lecturer.id}
                className="bg-white border border-[#E6E2DC] rounded-xl overflow-hidden flex flex-col"
              >
                <div className="aspect-[4/4] sm:aspect-[5/4] bg-[#F3F1ED] overflow-hidden">
                  <ResilientImage
                    src={portraitSrc}
                    alt={`${lecturer.name} — ${lecturer.role}`}
                    className={portraitClass}
                  />
                </div>
                <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between space-y-5">
                  <div className="space-y-4">
                    <div className="space-y-1">
                      <p className="text-xs font-medium text-[#B81D3A]">{lecturer.role}</p>
                      <h3 className="font-display text-2xl font-semibold text-[#141211]">
                        {lecturer.name}
                      </h3>
                    </div>
                    <div className="space-y-2.5 text-sm sm:text-base text-[#57524D] leading-relaxed">
                      {lecturer.bio.map((line, i) => (
                        <p key={i}>{line}</p>
                      ))}
                    </div>
                  </div>
                  {lecturer.id === 'martin' && (
                    <div className="pt-4 border-t border-[#E6E2DC]">
                      <a
                        href={CONTACT.sisterProjectUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#141211] hover:text-[#B81D3A] transition-colors"
                      >
                        <span>Olymp Dance — taneční kroužky pro děti</span>
                        <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                      </a>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
