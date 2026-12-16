import { useMemo, useState } from 'react';
import { ArrowRight, CalendarDays, LayoutGrid, ZoomIn } from 'lucide-react';
import {
  AvailabilityType,
  CONTACT,
  COURSES,
  CoursePageData,
  DANCE_STYLES,
  GALLERY_PHOTOS,
  MEDIA,
  RoutePath,
} from '../data/siteData';
import { CourseDoc } from '../lib/firestoreService';
import { ContactSection } from './ContactSection';
import { FaqSection } from './FaqSection';
import { LecturersSection } from './LecturersSection';
import { LightboxItem } from './LightboxModal';
import { ResilientImage } from './ResilientImage';
import { TestimonialsSection } from './TestimonialsSection';
import { TrustAndExperienceSection } from './TrustAndExperienceSection';

interface HomePageProps {
  courses?: CoursePageData[];
  courseDocs?: CourseDoc[];
  onNavigate: (path: RoutePath, hash?: string) => void;
  onOpenLightbox: (items: LightboxItem[], startIndex: number) => void;
}

type FilterMode = 'all' | 'kurz' | 'special';
type ViewMode = 'cards' | 'schedule';

const DAY_SORT_ORDER: Record<string, number> = {
  Pondělí: 1,
  Úterý: 2,
  Středa: 3,
  Čtvrtek: 4,
  Pátek: 5,
  Sobota: 6,
  Neděle: 7,
};

function getAvailabilityTone(availability: AvailabilityType): string {
  switch (availability) {
    case 'few-spots':
      return 'text-[#B81D3A] font-semibold';
    case 'open':
      return 'text-emerald-800 font-semibold';
    case 'full':
      return 'text-[#7C756E] font-medium';
    case 'archive':
      return 'text-[#7C756E] font-medium';
  }
}

export function HomePage({
  courses = COURSES,
  courseDocs,
  onNavigate,
  onOpenLightbox,
}: HomePageProps) {
  const [filter, setFilter] = useState<FilterMode>('all');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('cards');

  const regularCount = useMemo(
    () => courses.filter((c) => c.category === 'kurz').length,
    [courses],
  );
  const specialCount = useMemo(
    () => courses.filter((c) => c.category === 'special').length,
    [courses],
  );

  const visibleCourses = courses.filter((course) => {
    const matchesCategory = filter === 'all' || course.category === filter;
    const matchesAvailability =
      !onlyAvailable || course.availability === 'few-spots' || course.availability === 'open';
    return matchesCategory && matchesAvailability;
  });

  const liveSchedule = useMemo(() => {
    const source = courseDocs && courseDocs.length > 0 ? courseDocs : null;
    if (source) {
      return [...source]
        .filter((doc) => doc.availability !== 'archive')
        .sort((a, b) => {
          const dayDiff =
            (DAY_SORT_ORDER[a.dayOfWeek] ?? 99) - (DAY_SORT_ORDER[b.dayOfWeek] ?? 99);
          if (dayDiff !== 0) return dayDiff;
          return a.sortOrder - b.sortOrder;
        })
        .map((doc) => ({
          slug: doc.slug,
          day: doc.dayOfWeek,
          time: doc.timeRange,
          title: doc.title,
          venue: `${doc.venueName}, ${doc.city}`,
          note: doc.startDate,
          availabilityLabel: doc.availabilityLabel,
          isAvailable: doc.availability === 'open' || doc.availability === 'few-spots',
          priceAmount: doc.priceAmount,
        }));
    }

    return courses
      .filter((c) => c.availability !== 'archive')
      .map((c) => ({
        slug: c.slug,
        day: c.scheduleSummary.split(' ')[0] || 'Dle rozpisu',
        time: c.dayAndTime,
        title: c.title,
        venue: `${c.venueName}, ${c.city}`,
        note: c.startDate,
        availabilityLabel: c.availabilityLabel,
        isAvailable: c.availability === 'open' || c.availability === 'few-spots',
        priceAmount: c.priceAmount,
      }));
  }, [courseDocs, courses]);

  const visibleSchedule = liveSchedule.filter((slot) => !onlyAvailable || slot.isAvailable);

  const galleryLightboxItems: LightboxItem[] = GALLERY_PHOTOS.map((photo) => ({
    src: photo.src,
    alt: photo.alt,
    caption: photo.caption,
  }));

  return (
    <main>
      {/* Hero Section */}
      <section className="relative bg-[#141211] text-[#FAF9F7] overflow-hidden">
        <div className="absolute inset-0">
          <ResilientImage
            src={MEDIA.heroMain}
            alt="Martin Matýsek vede taneční lekci Latino Ladies v historickém sále"
            loading="eager"
            className="w-full h-full object-cover object-center opacity-75"
          />
          <div
            className="absolute inset-0 bg-gradient-to-r from-[#141211]/92 via-[#141211]/72 to-[#141211]/30"
            aria-hidden="true"
          />
        </div>

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-24 sm:py-32 lg:py-40">
          <div className="max-w-2xl space-y-6">
            <p className="text-sm font-medium text-[#FAF9F7]/80 tracking-wide">
              Latino Ladies · {CONTACT.tagline} · Podzim 2026
            </p>
            <h1 className="font-display text-[clamp(2.5rem,4.6vw,4.25rem)] font-semibold leading-[1.08] tracking-tight text-white">
              Vyhraďte si čas jen pro sebe
            </h1>
            <p className="text-base sm:text-lg text-[#FAF9F7]/88 leading-relaxed max-w-xl">
              Taneční kurzy latinskoamerických tanců pro ženy všech věkových kategorií v Olomouci,
              Určicích, Prostějově, Vyškově a Přerově. Nepotřebujete partnera ani zkušenosti — stačí
              přijít a užít si hodinu jen pro sebe.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-5">
              <button
                type="button"
                onClick={() => onNavigate('/', 'kurzy')}
                className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-[#B81D3A] hover:bg-[#99152E] rounded-md transition-colors duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <span>Vybrat město a kurz</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <a
                href="/prihlaseni"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/prihlaseni');
                }}
                className="text-sm font-medium text-[#FAF9F7]/90 hover:text-white underline decoration-white/35 underline-offset-4 transition-colors whitespace-nowrap py-2"
              >
                Vytvořit účet a přihlásit se
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Studio Proof Strip — Full width row below hero */}
      <section className="bg-white border-b border-[#E6E2DC]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E6E2DC]">
            <div className="py-6 sm:px-6 first:pl-0">
              <p className="font-display text-2xl font-semibold text-[#141211] tabular-nums">
                5 lokalit
              </p>
              <p className="mt-1 text-xs sm:text-sm text-[#57524D]">
                Olomouc, Určice, Prostějov, Vyškov, Přerov
              </p>
            </div>
            <div className="py-6 sm:px-6">
              <p className="font-display text-2xl font-semibold text-[#141211] tabular-nums">
                6 tanců
              </p>
              <p className="mt-1 text-xs sm:text-sm text-[#57524D]">
                Salsa, Cha Cha, Samba, Bachata, Jive, Rumba
              </p>
            </div>
            <div className="py-6 sm:px-6">
              <p className="font-display text-2xl font-semibold text-[#141211] tabular-nums">
                50 minut
              </p>
              <p className="mt-1 text-xs sm:text-sm text-[#57524D]">
                Sólový tanec pro ženy bez partnera
              </p>
            </div>
            <div className="py-6 sm:px-6 last:pr-0">
              <p className="font-display text-2xl font-semibold text-[#141211] tabular-nums">
                Mezinárodní třída
              </p>
              <p className="mt-1 text-xs sm:text-sm text-[#57524D]">
                Vedení lektora Martina Matýska (Olymp)
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Courses & Weekly Schedule Directory */}
      <section id="kurzy" className="py-20 sm:py-24 bg-[#FAF9F7]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-medium text-[#7C756E]">
                Aktuální nabídka · Všechny pobočky a speciální akce
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#141211]">
                Vyberte si kurz podle města nebo dne v týdnu
              </h2>
              <p className="text-base text-[#57524D] leading-relaxed">
                Každá lokalita má přehledný rozpis lekcí, cenu, platební QR kód i přímou online
                přihlášku s vlastním profilem. Přepněte si na týdenní rozvrh, pokud hledáte konkrétní
                volný večer.
              </p>
            </div>

            {/* View mode switcher: Cards vs Weekly Schedule */}
            <div
              role="tablist"
              aria-label="Zobrazení nabídky"
              className="inline-flex items-center p-1 bg-[#F3F1ED] border border-[#E6E2DC] rounded-lg self-start lg:self-auto"
            >
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'cards'}
                onClick={() => setViewMode('cards')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === 'cards'
                    ? 'bg-white text-[#141211] shadow-xs'
                    : 'text-[#57524D] hover:text-[#141211]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Přehled měst</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'schedule'}
                onClick={() => setViewMode('schedule')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === 'schedule'
                    ? 'bg-white text-[#141211] shadow-xs'
                    : 'text-[#57524D] hover:text-[#141211]'
                }`}
              >
                <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Týdenní rozvrh (Po–Ne)</span>
              </button>
            </div>
          </div>

          {/* Filter controls row */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-2 border-b border-[#E6E2DC]">
            {viewMode === 'cards' ? (
              <div
                role="tablist"
                aria-label="Filtrovat typ kurzu"
                className="inline-flex items-center p-1 bg-[#F3F1ED] border border-[#E6E2DC] rounded-lg"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={filter === 'all'}
                  onClick={() => setFilter('all')}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    filter === 'all'
                      ? 'bg-white text-[#141211] shadow-xs'
                      : 'text-[#57524D] hover:text-[#141211]'
                  }`}
                >
                  Vše ({courses.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={filter === 'kurz'}
                  onClick={() => setFilter('kurz')}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    filter === 'kurz'
                      ? 'bg-white text-[#141211] shadow-xs'
                      : 'text-[#57524D] hover:text-[#141211]'
                  }`}
                >
                  Podzimní kurzy ({regularCount})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={filter === 'special'}
                  onClick={() => setFilter('special')}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    filter === 'special'
                      ? 'bg-white text-[#141211] shadow-xs'
                      : 'text-[#57524D] hover:text-[#141211]'
                  }`}
                >
                  Speciální akce ({specialCount})
                </button>
              </div>
            ) : (
              <p className="text-xs text-[#57524D]">
                Aktuální přehled pravidelných lekcí a tanečních večerů podle dnů v týdnu.
              </p>
            )}

            <label className="inline-flex items-center gap-2.5 cursor-pointer select-none py-1.5">
              <input
                type="checkbox"
                checked={onlyAvailable}
                onChange={(e) => setOnlyAvailable(e.target.checked)}
                className="w-4 h-4 accent-[#B81D3A] rounded border-[#E6E2DC]"
              />
              <span className="text-xs sm:text-sm font-medium text-[#141211] whitespace-nowrap">
                Zobrazit pouze kurzy s volnými místy
              </span>
            </label>
          </div>

          {viewMode === 'cards' ? (
            <div id="specialni-akce" className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {visibleCourses.map((course) => (
                <article
                  key={course.slug}
                  className="group bg-white border border-[#E6E2DC] hover:border-[#141211]/35 rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-6 transition-colors duration-150"
                >
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#7C756E]">
                      <span>{course.seasonLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className={getAvailabilityTone(course.availability)}>
                        {course.availabilityLabel}
                      </span>
                    </div>

                    <div className="space-y-2">
                      <h3 className="font-display text-2xl font-semibold text-[#141211] group-hover:text-[#B81D3A] transition-colors">
                        <a
                          href={course.slug}
                          onClick={(e) => {
                            e.preventDefault();
                            onNavigate(course.slug);
                          }}
                          className="focus-visible:outline-2 focus-visible:outline-[#B81D3A] rounded-sm"
                        >
                          {course.title}
                        </a>
                      </h3>
                      <p className="text-sm text-[#57524D] leading-relaxed">
                        {course.venueAddress}
                      </p>
                    </div>

                    <dl className="grid grid-cols-2 gap-4 pt-3 border-t border-[#E6E2DC] text-sm">
                      <div>
                        <dt className="text-xs text-[#7C756E] mb-0.5">Kdy</dt>
                        <dd className="font-medium text-[#141211] tabular-nums">
                          {course.scheduleSummary}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#7C756E] mb-0.5">Začátek</dt>
                        <dd className="font-medium text-[#141211] tabular-nums">
                          {course.startDate}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <div className="pt-4 border-t border-[#E6E2DC] flex items-center justify-between gap-4">
                    <div>
                      <p className="text-xs text-[#7C756E]">{course.priceLabel}</p>
                      <p className="font-display text-xl font-semibold text-[#141211] tabular-nums">
                        {course.priceAmount}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate(course.slug)}
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#141211] group-hover:text-white bg-[#F3F1ED] group-hover:bg-[#B81D3A] rounded-md transition-colors duration-150 whitespace-nowrap shrink-0"
                    >
                      <span>Detail a přihláška</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="bg-white border border-[#E6E2DC] rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E6E2DC] bg-[#F3F1ED]/70 text-xs font-medium text-[#57524D]">
                      <th className="py-3.5 px-5">Den a čas</th>
                      <th className="py-3.5 px-5">Kurz a sál</th>
                      <th className="py-3.5 px-5">Stav kapacity</th>
                      <th className="py-3.5 px-5 text-right">Cena</th>
                      <th className="py-3.5 px-5 text-right">Akce</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6E2DC] text-sm">
                    {visibleSchedule.map((slot) => (
                      <tr key={slot.slug} className="hover:bg-[#FAF9F7] transition-colors">
                        <td className="py-4 px-5 whitespace-nowrap">
                          <p className="font-semibold text-[#141211]">{slot.day}</p>
                          <p className="text-xs text-[#57524D] tabular-nums">{slot.time}</p>
                        </td>
                        <td className="py-4 px-5">
                          <p className="font-semibold text-[#141211]">{slot.title}</p>
                          <p className="text-xs text-[#57524D]">
                            {slot.venue} · {slot.note}
                          </p>
                        </td>
                        <td className="py-4 px-5 whitespace-nowrap">
                          <span
                            className={
                              slot.isAvailable
                                ? 'text-xs font-semibold text-[#B81D3A]'
                                : 'text-xs font-medium text-[#7C756E]'
                            }
                          >
                            {slot.availabilityLabel}
                          </span>
                        </td>
                        <td className="py-4 px-5 text-right font-semibold text-[#141211] tabular-nums whitespace-nowrap">
                          {slot.priceAmount}
                        </td>
                        <td className="py-4 px-5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onNavigate(slot.slug)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#141211] hover:text-white bg-[#F3F1ED] hover:bg-[#B81D3A] rounded-md transition-colors whitespace-nowrap"
                          >
                            <span>Otevřít</span>
                            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* First Lesson Walkthrough & E-E-A-T Trust Section */}
      <TrustAndExperienceSection />

      {/* Dance Repertoire + Ballroom Gallery */}
      <section className="py-20 sm:py-24 bg-white border-t border-[#E6E2DC]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            {/* Editorial numbered list of dances */}
            <div className="lg:col-span-5 space-y-6">
              <div className="space-y-3">
                <p className="text-xs font-medium text-[#7C756E]">
                  Program lekcí · Pro začátečnice i mírně pokročilé
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#141211]">
                  Co si během kurzu zatančíte
                </h2>
                <p className="text-base text-[#57524D] leading-relaxed">
                  Každý týden vás čeká jiný latinskoamerický styl proložený lekcemi opakování a
                  techniky, abyste si kroky opravdu zažily a užily bez stresu.
                </p>
              </div>

              <ol className="divide-y divide-[#E6E2DC] border-y border-[#E6E2DC]">
                {DANCE_STYLES.map((dance) => (
                  <li key={dance.number} className="py-4 flex items-baseline gap-4">
                    <span className="text-xs font-semibold text-[#B81D3A] tabular-nums shrink-0">
                      {dance.number}.
                    </span>
                    <div className="space-y-1">
                      <h3 className="font-sans text-base font-semibold text-[#141211]">
                        {dance.name}
                      </h3>
                      <p className="text-sm text-[#57524D] leading-relaxed">{dance.description}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            {/* Asymmetric photo mosaic from real olymplatino.cz shoots */}
            <div className="lg:col-span-7 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {GALLERY_PHOTOS.slice(1).map((photo, idx) => (
                  <button
                    key={photo.src}
                    type="button"
                    onClick={() => onOpenLightbox(galleryLightboxItems, idx + 1)}
                    className={`group relative overflow-hidden rounded-xl bg-[#F3F1ED] border border-[#E6E2DC] text-left focus-visible:outline-2 focus-visible:outline-[#B81D3A] ${
                      idx === 0 ? 'sm:col-span-2 aspect-[16/10]' : 'aspect-[4/3]'
                    }`}
                  >
                    <ResilientImage
                      src={photo.src}
                      alt={photo.alt}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#141211]/80 via-[#141211]/30 to-transparent p-4 flex items-end justify-between gap-3">
                      <span className="text-xs sm:text-sm font-medium text-white">
                        {photo.caption}
                      </span>
                      <span className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-white/15 text-white shrink-0">
                        <ZoomIn className="w-4 h-4" aria-hidden="true" />
                      </span>
                    </div>
                  </button>
                ))}
              </div>
              <p className="text-xs text-[#7C756E]">
                Autentické fotografie z tanečních lekcí Olymp Latino. Kliknutím na libovolnou fotku
                otevřete celou galerii.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Authentic WhatsApp Testimonials */}
      <TestimonialsSection onOpenLightbox={onOpenLightbox} />

      {/* Lecturers Showcase (Martin + Barbora) */}
      <LecturersSection lecturerIds={['martin', 'barbora']} />

      {/* Frequently Asked Questions (synced 1:1 with FAQPage JSON-LD) */}
      <FaqSection onAskQuestion={() => onNavigate('/', 'kontakt')} />

      {/* Contact Form & Direct Contacts */}
      <ContactSection />
    </main>
  );
}
