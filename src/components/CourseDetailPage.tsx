import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarPlus,
  Check,
  CheckCircle2,
  Copy,
  Share2,
  UserPlus,
  ZoomIn,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  COURSES,
  CoursePageData,
  RoutePath,
} from '../data/siteData';
import { LAST_UPDATED_LABEL } from '../data/seoData';
import {
  CourseDoc,
  createUserEnrollment,
  EnrollmentDoc,
  fetchUserEnrollments,
  formatCzk,
} from '../lib/firestoreService';
import {
  PaymentEmailResult,
  sendPaymentEmailViaApi,
} from '../lib/paymentEmailService';
import { downloadCourseIcs } from '../utils/seo';
import { ContactSection } from './ContactSection';
import { LecturersSection } from './LecturersSection';
import { LightboxItem } from './LightboxModal';
import { ResilientImage } from './ResilientImage';
import { TestimonialsSection } from './TestimonialsSection';

interface CourseDetailPageProps {
  course: CoursePageData;
  allCourses?: CoursePageData[];
  courseDoc?: CourseDoc;
  hasDbCourses?: boolean;
  onNavigate: (path: RoutePath, hash?: string) => void;
  onOpenLightbox: (items: LightboxItem[], startIndex: number) => void;
}

export function CourseDetailPage({
  course,
  allCourses = COURSES,
  courseDoc,
  hasDbCourses = false,
  onNavigate,
  onOpenLightbox,
}: CourseDetailPageProps) {
  const { firebaseUser, profile, needsEmailVerification, needsProfileCompletion } = useAuth();
  const [copiedKey, setCopiedKey] = useState<'account' | 'address' | 'share' | null>(null);
  const [calendarSaved, setCalendarSaved] = useState(false);

  const [alreadyEnrolled, setAlreadyEnrolled] = useState(false);
  const [enrolling, setEnrolling] = useState(false);
  const [paymentOrderSummary, setPaymentOrderSummary] = useState<{
    enrollment: EnrollmentDoc;
    emailResult: PaymentEmailResult;
  } | null>(null);
  const [enrollFeedback, setEnrollFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    setAlreadyEnrolled(false);
    setEnrollFeedback(null);
    setPaymentOrderSummary(null);

    if (!profile || !courseDoc) {
      return;
    }

    fetchUserEnrollments(profile.uid)
      .then((list) => {
        if (cancelled) return;
        const activeMatch = list.some(
          (item) => item.courseId === courseDoc.id && item.status !== 'cancelled',
        );
        setAlreadyEnrolled(activeMatch);
      })
      .catch(() => {
        // Silently degrade if rules block before verification
      });

    return () => {
      cancelled = true;
    };
  }, [profile, courseDoc]);

  const handleCopy = async (text: string, key: 'account' | 'address' | 'share') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 2200);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleAddToCalendar = () => {
    downloadCourseIcs(course);
    setCalendarSaved(true);
    window.setTimeout(() => setCalendarSaved(false), 2600);
  };

  const handleDirectEnroll = async () => {
    if (!firebaseUser) {
      onNavigate('/prihlaseni');
      return;
    }
    if (needsEmailVerification || needsProfileCompletion || !profile) {
      onNavigate('/profil');
      return;
    }
    if (!courseDoc) {
      onNavigate('/profil');
      return;
    }

    setEnrolling(true);
    setEnrollFeedback(null);
    try {
      const createdEnrollment = await createUserEnrollment({ profile, course: courseDoc });
      setAlreadyEnrolled(true);

      const emailResult = await sendPaymentEmailViaApi({
        firebaseUser,
        enrollment: createdEnrollment,
        course: courseDoc,
        type: 'payment_request',
      });

      setPaymentOrderSummary({ enrollment: createdEnrollment, emailResult });
      setEnrollFeedback({
        type: 'ok',
        text: emailResult.delivered
          ? `Přihláška uložena a platební příkaz (VS ${emailResult.variableSymbol}) byl odeslán na e-mail ${profile.email}.`
          : `Přihláška byla uložena do vašeho profilu i administrace. Platební příkaz (VS ${emailResult.variableSymbol}) najdete níže a v sekci Můj profil.`,
      });
    } catch (err) {
      setEnrollFeedback({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'Přihlášku se nepodařilo odeslat. Zkuste to prosím znovu.',
      });
    } finally {
      setEnrolling(false);
    }
  };

  const suggestedAlternative =
    course.availability === 'full'
      ? allCourses.find((c) =>
          course.slug === '/latino-ladies-prostejov'
            ? c.slug === '/latino-ladies-urcice'
            : c.slug === '/latino-ladies-olomouc',
        ) || allCourses.find((c) => c.availability === 'open' || c.availability === 'few-spots')
      : undefined;

  const galleryLightboxItems: LightboxItem[] = course.galleryImages.map((g) => ({
    src: g.src,
    alt: g.alt,
    caption: g.caption,
  }));

  const isClosed = course.availability === 'archive';

  const renderPrimaryEnrollAction = (fullWidth = false) => {
    const baseClass = `${
      fullWidth ? 'w-full justify-center' : ''
    } inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold rounded-md transition-colors duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B81D3A]`;

    if (alreadyEnrolled) {
      return (
        <button
          type="button"
          onClick={() => onNavigate('/profil')}
          className={`${baseClass} bg-emerald-700 hover:bg-emerald-800 text-white`}
        >
          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
          <span>Jste přihlášena · Otevřít profil</span>
        </button>
      );
    }

    if (isClosed) {
      return (
        <button
          type="button"
          onClick={() => onNavigate('/', 'kurzy')}
          className={`${baseClass} bg-[#141211] hover:bg-[#2a2624] text-white`}
        >
          <span>Zobrazit aktuální kurzy</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      );
    }

    if (firebaseUser && profile && !needsEmailVerification && !needsProfileCompletion && courseDoc) {
      return (
        <button
          type="button"
          disabled={enrolling}
          onClick={handleDirectEnroll}
          className={`${baseClass} bg-[#B81D3A] hover:bg-[#99152E] disabled:opacity-60 text-white`}
        >
          <UserPlus className="w-4 h-4" aria-hidden="true" />
          <span>
            {enrolling
              ? 'Ukládám přihlášku a posílám platební příkaz…'
              : course.availability === 'full'
                ? 'Zapsat se jako náhradnice'
                : 'Přihlásit se do kurzu a poslat platební příkaz'}
          </span>
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={() => onNavigate(firebaseUser ? '/profil' : '/prihlaseni')}
        className={`${baseClass} bg-[#B81D3A] hover:bg-[#99152E] text-white`}
      >
        <UserPlus className="w-4 h-4" aria-hidden="true" />
        <span>
          {firebaseUser ? 'Dokončit profil a přihlásit se' : 'Přihlásit se online přes profil'}
        </span>
      </button>
    );
  };

  return (
    <main>
      {/* Quick Subpage Switcher Bar */}
      <div className="bg-[#F3F1ED] border-b border-[#E6E2DC]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center gap-3 overflow-x-auto">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#57524D] hover:text-[#141211] whitespace-nowrap shrink-0 pr-3 border-r border-[#E6E2DC]"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Domů</span>
          </button>

          <div className="flex items-center gap-1.5">
            {allCourses.map((item) => {
              const isActive = item.slug === course.slug;
              return (
                <button
                  key={item.slug}
                  type="button"
                  onClick={() => onNavigate(item.slug)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-[#141211] text-white'
                      : 'text-[#57524D] hover:text-[#141211] hover:bg-white/70'
                  }`}
                >
                  {item.navLabel}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Course Hero Split (items-stretch) */}
      <section className="py-12 sm:py-16 bg-[#FAF9F7]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#7C756E]">
                <span>{course.seasonLabel}</span>
                <span aria-hidden="true">·</span>
                <span
                  className={
                    course.availability === 'few-spots'
                      ? 'text-[#B81D3A] font-semibold'
                      : course.availability === 'open'
                        ? 'text-emerald-800 font-semibold'
                        : 'text-[#57524D] font-medium'
                  }
                >
                  {course.availabilityLabel}
                </span>
              </div>

              <h1 className="font-display text-[clamp(2.25rem,4vw,3.5rem)] font-semibold leading-[1.1] tracking-tight text-[#141211]">
                {course.title}
              </h1>

              <p className="text-base text-[#57524D] leading-relaxed">{course.subtitle}</p>

              {course.highlights && course.highlights.length > 0 && (
                <ul className="space-y-2 text-sm text-[#141211] pt-1">
                  {course.highlights.map((hl, i) => (
                    <li key={i} className="flex items-baseline gap-3">
                      <span className="text-xs font-semibold text-[#B81D3A] tabular-nums">
                        0{i + 1}.
                      </span>
                      <span>{hl}</span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="pt-2 flex flex-wrap items-center gap-3">
                {renderPrimaryEnrollAction(false)}

                <button
                  type="button"
                  onClick={handleAddToCalendar}
                  className="inline-flex items-center gap-2 px-4 py-3 text-sm font-medium text-[#141211] bg-white hover:bg-[#F3F1ED] border border-[#E6E2DC] rounded-md transition-colors whitespace-nowrap"
                >
                  {calendarSaved ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                      <span>Soubor .ics stažen</span>
                    </>
                  ) : (
                    <>
                      <CalendarPlus className="w-4 h-4" aria-hidden="true" />
                      <span>Přidat do kalendáře</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleCopy(window.location.href, 'share')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-3 text-sm font-medium text-[#57524D] hover:text-[#141211] transition-colors whitespace-nowrap"
                >
                  {copiedKey === 'share' ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                      <span>Odkaz zkopírován</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-4 h-4" aria-hidden="true" />
                      <span>Poslat kamarádce</span>
                    </>
                  )}
                </button>
              </div>

              {enrollFeedback && (
                <div
                  role="status"
                  className={`p-4 rounded-lg border text-sm space-y-3 ${
                    enrollFeedback.type === 'ok'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                      : 'bg-red-50 border-red-200 text-red-900'
                  }`}
                >
                  <p className="font-medium">{enrollFeedback.text}</p>
                  {paymentOrderSummary && paymentOrderSummary.enrollment.priceCzk > 0 && (
                    <div className="p-3 bg-white border border-emerald-200 rounded-md text-xs text-[#141211] space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#57524D]">Číslo účtu:</span>
                        <span className="font-semibold tabular-nums">
                          {course.bankAccount || '322159911/0300'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#57524D]">Částka k úhradě:</span>
                        <span className="font-semibold tabular-nums">
                          {formatCzk(paymentOrderSummary.enrollment.priceCzk)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#57524D]">Variabilní symbol:</span>
                        <span className="font-semibold tabular-nums">
                          {paymentOrderSummary.emailResult.variableSymbol}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#57524D]">Zpráva pro příjemce:</span>
                        <span className="font-semibold">
                          {paymentOrderSummary.enrollment.userFirstName}{' '}
                          {paymentOrderSummary.enrollment.userLastName}
                        </span>
                      </div>
                    </div>
                  )}
                  {enrollFeedback.type === 'ok' && (
                    <button
                      type="button"
                      onClick={() => onNavigate('/profil')}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-900 underline underline-offset-4"
                    >
                      <span>Zobrazit přihlášku a platební příkaz v Mém profilu</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              )}

              {suggestedAlternative && (
                <div className="mt-2 p-4 bg-white border border-[#E6E2DC] rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold text-[#B81D3A]">
                      Tip na nejbližší volný kurz
                    </p>
                    <p className="text-sm text-[#141211]">
                      <strong>{suggestedAlternative.title}</strong> ({suggestedAlternative.scheduleSummary}) má stále {suggestedAlternative.availabilityLabel.toLowerCase()}.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate(suggestedAlternative.slug)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#141211] bg-[#F3F1ED] hover:bg-[#141211] hover:text-white rounded-md transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
                  >
                    <span>Zobrazit {suggestedAlternative.city}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>

            <div className="lg:col-span-6">
              <div className="w-full h-full min-h-[280px] sm:min-h-[360px] rounded-xl overflow-hidden border border-[#E6E2DC] bg-[#F3F1ED]">
                <ResilientImage
                  src={course.heroImage}
                  alt={course.title}
                  loading="eager"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Full-width 3-column Logistics Strip below hero split */}
          <div className="mt-10 bg-white border border-[#E6E2DC] rounded-xl grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#E6E2DC]">
            <div className="p-6 space-y-2">
              <p className="text-xs font-medium text-[#7C756E]">Kde tančíme</p>
              <p className="text-base font-semibold text-[#141211]">{course.venueName}</p>
              <p className="text-sm text-[#57524D]">{course.venueAddress}</p>
              <button
                type="button"
                onClick={() => handleCopy(course.venueAddress, 'address')}
                className="inline-flex items-center gap-1.5 pt-1 text-xs font-medium text-[#57524D] hover:text-[#141211] transition-colors"
              >
                {copiedKey === 'address' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                    <span>Adresa zkopírována</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Kopírovat adresu</span>
                  </>
                )}
              </button>
            </div>

            <div className="p-6 space-y-2">
              <p className="text-xs font-medium text-[#7C756E]">Kdy</p>
              <p className="text-base font-semibold text-[#141211] tabular-nums">
                {course.dayAndTime}
              </p>
              <p className="text-sm text-[#57524D]">{course.durationNote}</p>
              <p className="text-xs font-medium text-[#B81D3A] tabular-nums">{course.startDate}</p>
            </div>

            <div className="p-6 space-y-2">
              <p className="text-xs font-medium text-[#7C756E]">{course.priceLabel}</p>
              <p className="font-display text-3xl font-semibold text-[#141211] tabular-nums">
                {course.priceAmount}
              </p>
              <p className="text-sm text-[#57524D]">
                Stav: <span className="font-medium text-[#141211]">{course.availabilityLabel}</span>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content: Syllabus / Schedule + Payment QR / Registration */}
      <section className="py-16 sm:py-20 bg-white border-t border-[#E6E2DC]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left 7 columns: Lessons / Timeline / Free Groups + Dress Code */}
          <div className="lg:col-span-7 space-y-12">
            {/* Standard Course Lessons */}
            {course.lessons && course.lessons.length > 0 && (
              <div className="space-y-5">
                <div className="space-y-2">
                  <p className="text-xs font-medium text-[#7C756E]">Rozpis lekcí</p>
                  <h2 className="font-display text-3xl font-semibold text-[#141211]">
                    Co si zatančíme
                  </h2>
                </div>

                <ol className="divide-y divide-[#E6E2DC] border-y border-[#E6E2DC]">
                  {course.lessons.map((lesson, idx) => (
                    <li
                      key={idx}
                      className={`py-4 flex items-center justify-between gap-4 ${
                        lesson.isBreak ? 'text-[#7C756E]' : 'text-[#141211]'
                      }`}
                    >
                      <div className="flex items-baseline gap-3 min-w-0">
                        {lesson.number ? (
                          <span className="text-xs font-semibold text-[#B81D3A] tabular-nums shrink-0 w-16">
                            {lesson.number}
                          </span>
                        ) : (
                          <span className="text-xs font-medium text-[#7C756E] shrink-0 w-16">
                            Pauza
                          </span>
                        )}
                        <span
                          className={`text-sm sm:text-base ${
                            lesson.isSpecial
                              ? 'font-semibold text-[#B81D3A]'
                              : lesson.isBreak
                                ? 'italic'
                                : 'font-medium'
                          }`}
                        >
                          {lesson.title}
                        </span>
                      </div>
                      {lesson.date && (
                        <span className="text-sm text-[#57524D] tabular-nums whitespace-nowrap shrink-0">
                          {lesson.date}
                        </span>
                      )}
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {/* Special Event Timetable (Taneční odpoledne Prostějov) */}
            {course.timeline && course.timeline.length > 0 && (
              <div className="space-y-8">
                <div className="space-y-2">
                  <p className="text-xs font-medium text-[#7C756E]">Program akce</p>
                  <h2 className="font-display text-3xl font-semibold text-[#141211]">
                    Co vás čeká a kdy
                  </h2>
                </div>

                <ol className="divide-y divide-[#E6E2DC] border-y border-[#E6E2DC]">
                  {course.timeline.map((slot, idx) => (
                    <li
                      key={idx}
                      className="py-4 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-6"
                    >
                      <span className="text-sm font-semibold text-[#B81D3A] tabular-nums shrink-0 sm:w-32">
                        {slot.time}
                      </span>
                      <span className="text-base text-[#141211] font-medium">{slot.label}</span>
                    </li>
                  ))}
                </ol>

                {course.howItWorks && course.howItWorks.length > 0 && (
                  <div className="space-y-4 pt-2">
                    <h3 className="font-display text-2xl font-semibold text-[#141211]">
                      Jak bude taneční odpoledne probíhat?
                    </h3>
                    <ul className="space-y-3 text-sm sm:text-base text-[#57524D] leading-relaxed">
                      {course.howItWorks.map((step, i) => (
                        <li key={i} className="flex items-baseline gap-3">
                          <span className="text-xs font-semibold text-[#B81D3A] tabular-nums shrink-0">
                            0{i + 1}.
                          </span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* Free Lesson Groups (/tanecnilekcezdarma) */}
            {course.freeGroups && course.freeGroups.length > 0 && (
              <div className="space-y-6">
                <div className="space-y-2">
                  <p className="text-xs font-medium text-[#7C756E]">Salsa nebo Cha Cha</p>
                  <h2 className="font-display text-3xl font-semibold text-[#141211]">
                    Skupiny a kapacita lekce zdarma
                  </h2>
                </div>

                <div className="space-y-6">
                  {course.freeGroups.map((dayBlock) => (
                    <div
                      key={dayBlock.day}
                      className="border border-[#E6E2DC] rounded-xl p-6 space-y-4 bg-[#FAF9F7]"
                    >
                      <h3 className="font-display text-xl font-semibold text-[#141211]">
                        {dayBlock.day}
                      </h3>
                      <div className="divide-y divide-[#E6E2DC]">
                        {dayBlock.groups.map((grp) => (
                          <div
                            key={grp.label + grp.time}
                            className="py-3 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-4 text-sm"
                          >
                            <div className="space-y-0.5">
                              <p className="font-semibold text-[#141211]">{grp.label}</p>
                              <p className="text-[#57524D] tabular-nums">{grp.time}</p>
                            </div>
                            <span
                              className={`text-sm tabular-nums ${
                                grp.isFull
                                  ? 'text-[#7C756E] font-medium'
                                  : 'text-emerald-800 font-semibold'
                              }`}
                            >
                              {grp.spotsText}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Dress Code + E-E-A-T Freshness Note */}
            {course.dressCode && (
              <div className="pt-8 border-t border-[#E6E2DC] space-y-3">
                <h3 className="font-display text-2xl font-semibold text-[#141211]">Co na sebe</h3>
                <div className="space-y-2 text-sm sm:text-base text-[#57524D] leading-relaxed">
                  {course.dressCode.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
                <p className="pt-3 text-xs text-[#7C756E]">
                  Termíny a rozpis kurzu ověřil hlavní lektor Martin Matýsek · Aktualizováno{' '}
                  {LAST_UPDATED_LABEL}
                </p>
              </div>
            )}
          </div>

          {/* Right 5 columns: Payment QR & Registration Box */}
          <div className="lg:col-span-5 space-y-6">
            {course.bankAccount && (
              <div className="bg-[#FAF9F7] border border-[#E6E2DC] rounded-xl p-6 sm:p-8 space-y-6">
                <div className="space-y-1">
                  <p className="text-xs font-medium text-[#7C756E]">Platba kurzu</p>
                  <h3 className="font-display text-2xl font-semibold text-[#141211]">
                    Bankovní převod nebo QR kód
                  </h3>
                </div>

                <div className="p-4 bg-white border border-[#E6E2DC] rounded-lg space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs text-[#7C756E]">Číslo účtu</p>
                      <p className="text-base font-semibold text-[#141211] tabular-nums">
                        {course.bankAccount}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(course.bankAccount!, 'account')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#57524D] hover:text-[#141211] bg-[#FAF9F7] border border-[#E6E2DC] rounded-md transition-colors whitespace-nowrap shrink-0"
                    >
                      {copiedKey === 'account' ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                          <span>Zkopírováno</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Kopírovat</span>
                        </>
                      )}
                    </button>
                  </div>
                  <div className="pt-2 border-t border-[#E6E2DC] flex items-center justify-between text-sm">
                    <span className="text-[#57524D]">Částka k úhradě</span>
                    <span className="font-semibold text-[#141211] tabular-nums">
                      {course.priceAmount}
                    </span>
                  </div>
                </div>

                {course.qrImage && (
                  <div className="space-y-2 text-center">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenLightbox(
                          [
                            {
                              src: course.qrImage!,
                              alt: `QR kód pro platbu ${course.title}`,
                              caption: course.qrCaption,
                            },
                          ],
                          0,
                        )
                      }
                      className="group inline-block bg-white p-3 border border-[#E6E2DC] hover:border-[#141211]/40 rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-[#B81D3A]"
                    >
                      <ResilientImage
                        src={course.qrImage}
                        alt={`QR platba ${course.title} (${course.priceAmount})`}
                        className="w-52 h-auto mx-auto object-contain"
                      />
                      <span className="mt-2 inline-flex items-center gap-1 text-xs text-[#57524D] group-hover:text-[#141211]">
                        <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Zvětšit QR kód</span>
                      </span>
                    </button>
                  </div>
                )}

                {course.bankNote && (
                  <p className="text-xs text-[#57524D] leading-relaxed">{course.bankNote}</p>
                )}
              </div>
            )}

            {/* Capacity & Registration Callout */}
            <div className="bg-[#141211] text-[#FAF9F7] rounded-xl p-6 sm:p-8 space-y-5">
              <div className="space-y-2">
                <p className="text-xs font-medium text-[#FAF9F7]/70">Online přihláška</p>
                <h3 className="font-display text-2xl font-semibold text-white">
                  Rezervujte si své místo
                </h3>
                <p className="text-sm text-[#FAF9F7]/80 leading-relaxed">
                  {course.capacityWarning}
                </p>
              </div>

              {renderPrimaryEnrollAction(true)}

              <p className="text-xs text-[#FAF9F7]/70 leading-relaxed">
                Po přihlášení do profilu uvidíte přehled všech svých kurzů, platební údaje i potvrzení
                úhrady od lektora.
              </p>

              {course.registrationUrl && (
                <div className="pt-3 border-t border-white/10">
                  <a
                    href={course.registrationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#FAF9F7]/75 hover:text-white underline decoration-white/30 underline-offset-4 transition-colors"
                  >
                    <span>Alternativně otevřít starší Google formulář</span>
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Authentic Gallery Strip */}
      <section className="py-16 bg-[#FAF9F7] border-t border-[#E6E2DC]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
          <div className="flex items-end justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-medium text-[#7C756E]">Atmosféra z lekcí</p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#141211]">
                Nahlédněte na taneční parket
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {course.galleryImages.map((photo, idx) => (
              <button
                key={photo.src + idx}
                type="button"
                onClick={() => onOpenLightbox(galleryLightboxItems, idx)}
                className="group relative aspect-[4/3] overflow-hidden rounded-lg bg-[#F3F1ED] border border-[#E6E2DC] focus-visible:outline-2 focus-visible:outline-[#B81D3A]"
              >
                <ResilientImage
                  src={photo.src}
                  alt={photo.alt}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                />
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials (shown on all main city pages) */}
      {course.showTestimonials && <TestimonialsSection onOpenLightbox={onOpenLightbox} />}

      {/* Lecturers (exact match per city) */}
      <LecturersSection
        lecturerIds={course.lecturerIds}
        useMartinColorPortrait={course.isMartinColorPortrait}
      />

      {/* Contact section pre-populated with current course */}
      <ContactSection defaultTopic={course.title} />
    </main>
  );
}
