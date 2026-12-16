import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  LogOut,
  Mail,
  MailCheck,
  RefreshCw,
  ShieldCheck,
  ZoomIn,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  cancelOwnEnrollment,
  CourseDoc,
  createUserEnrollment,
  EnrollmentDoc,
  fetchUserEnrollments,
  formatCzk,
} from '../lib/firestoreService';
import {
  generateVariableSymbol,
  sendPaymentEmailViaApi,
} from '../lib/paymentEmailService';
import { RoutePath } from '../data/siteData';
import { LightboxItem } from './LightboxModal';

interface UserProfilePageProps {
  courses: CourseDoc[];
  hasDbCourses: boolean;
  onNavigate: (path: RoutePath, hash?: string) => void;
  onOpenLightbox: (items: LightboxItem[], startIndex: number) => void;
}

export function UserProfilePage({
  courses,
  hasDbCourses,
  onNavigate,
  onOpenLightbox,
}: UserProfilePageProps) {
  const {
    authReady,
    firebaseUser,
    profile,
    isAdmin,
    needsEmailVerification,
    needsProfileCompletion,
    completeProfile,
    saveProfileEdits,
    resendVerificationEmail,
    refreshVerificationStatus,
    logout,
  } = useAuth();

  const [enrollments, setEnrollments] = useState<EnrollmentDoc[]>([]);
  const [loadingEnrollments, setLoadingEnrollments] = useState(false);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Onboarding / Edit profile fields
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // Quick enroll note
  const [selectedCourseId, setSelectedCourseId] = useState<string>('');
  const [enrollNote, setEnrollNote] = useState('');

  useEffect(() => {
    if (profile) {
      setFirstName(profile.firstName);
      setLastName(profile.lastName);
      setPhone(profile.phone);
    } else if (firebaseUser?.displayName) {
      const parts = firebaseUser.displayName.trim().split(/\s+/);
      setFirstName((prev) => prev || parts[0] || '');
      setLastName((prev) => prev || parts.slice(1).join(' ') || '');
    }
  }, [profile, firebaseUser]);

  const loadEnrollments = useCallback(async () => {
    if (!firebaseUser || !firebaseUser.emailVerified) return;
    setLoadingEnrollments(true);
    try {
      const rows = await fetchUserEnrollments(firebaseUser.uid);
      setEnrollments(rows);
    } catch (err) {
      console.error(err);
      setFeedback({ type: 'err', text: 'Nepodařilo se načíst vaše přihlášky.' });
    } finally {
      setLoadingEnrollments(false);
    }
  }, [firebaseUser]);

  useEffect(() => {
    if (authReady && firebaseUser && firebaseUser.emailVerified && profile) {
      void loadEnrollments();
    }
  }, [authReady, firebaseUser, profile, loadEnrollments]);

  useEffect(() => {
    if (!selectedCourseId && courses.length > 0) {
      const firstOpen =
        courses.find((c) => c.availability === 'few-spots' || c.availability === 'open') ||
        courses[0];
      setSelectedCourseId(firstOpen.id);
    }
  }, [courses, selectedCourseId]);

  if (!authReady) {
    return (
      <main className="py-20 bg-[#FAF9F7]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-sm text-[#57524D]">
          Načítám váš uživatelský profil...
        </div>
      </main>
    );
  }

  if (!firebaseUser) {
    return (
      <main className="py-20 bg-[#FAF9F7]">
        <div className="max-w-lg mx-auto px-4 sm:px-6 bg-white border border-[#E6E2DC] rounded-xl p-8 space-y-4">
          <p className="text-xs font-medium text-[#7C756E]">Členský profil · Olymp Latino</p>
          <h1 className="font-display text-3xl font-semibold text-[#141211]">
            Nejprve se prosím přihlaste
          </h1>
          <p className="text-sm text-[#57524D] leading-relaxed">
            V uživatelském profilu uvidíte přehled svých přihlášených kurzů, termíny lekcí i stav
            platby.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/prihlaseni')}
            className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#B81D3A] hover:bg-[#99152E] rounded-md transition-colors"
          >
            <span>Přejít na přihlášení / registraci</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </main>
    );
  }

  // State 1: Email registered via password, waiting for verification click
  if (needsEmailVerification) {
    return (
      <main className="py-16 bg-[#FAF9F7]">
        <div className="max-w-xl mx-auto px-4 sm:px-6 bg-white border border-[#E6E2DC] rounded-xl p-8 space-y-5">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#B81D3A]">
            <MailCheck className="w-4 h-4" aria-hidden="true" />
            <span>Ověření e-mailové adresy</span>
          </div>
          <h1 className="font-display text-3xl font-semibold text-[#141211]">
            Potvrďte prosím svůj e-mail
          </h1>
          <p className="text-sm text-[#57524D] leading-relaxed">
            Na adresu <strong className="text-[#141211]">{firebaseUser.email}</strong> jsme
            poslali ověřovací odkaz. Klikněte na něj v e-mailu (zkontrolujte i složku Spam) a poté
            potvrďte tlačítkem níže — tím se bezpečně odemkne váš profil a přihlašování na kurzy.
          </p>

          {feedback && (
            <p
              className={`text-sm font-medium ${
                feedback.type === 'ok' ? 'text-emerald-800' : 'text-[#B81D3A]'
              }`}
            >
              {feedback.text}
            </p>
          )}

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={async () => {
                setFeedback(null);
                const verified = await refreshVerificationStatus();
                if (!verified) {
                  setFeedback({
                    type: 'err',
                    text: 'E-mail ještě není potvrzený. Klikněte prosím nejprve na odkaz ve své schránce.',
                  });
                }
              }}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#B81D3A] hover:bg-[#99152E] rounded-md transition-colors"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              <span>Ověřil(a) jsem e-mail — vstoupit</span>
            </button>
            <button
              type="button"
              onClick={async () => {
                await resendVerificationEmail();
                setFeedback({ type: 'ok', text: 'Ověřovací e-mail byl znovu odeslán.' });
              }}
              className="px-4 py-3 text-sm font-medium text-[#141211] bg-[#FAF9F7] border border-[#E6E2DC] hover:bg-[#F3F1ED] rounded-md transition-colors"
            >
              Znovu odeslat e-mail
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              className="px-3 py-3 text-sm font-medium text-[#57524D] hover:text-[#141211]"
            >
              Odhlásit se
            </button>
          </div>
        </div>
      </main>
    );
  }

  // State 2: Signed in via Google, needs firstName / lastName / phone
  if (needsProfileCompletion) {
    const handleComplete = async (e: FormEvent) => {
      e.preventDefault();
      setFeedback(null);
      if (firstName.trim().length < 2 || lastName.trim().length < 2) {
        setFeedback({ type: 'err', text: 'Vyplňte prosím jméno i příjmení.' });
        return;
      }
      if (!/^[+\d\s()-]{9,}$/.test(phone.trim())) {
        setFeedback({ type: 'err', text: 'Zadejte prosím platný telefon (např. +420 777 123 456).' });
        return;
      }
      setSavingProfile(true);
      try {
        await completeProfile({ firstName, lastName, phone });
      } catch (err) {
        console.error(err);
        setFeedback({ type: 'err', text: 'Nepodařilo se uložit profil. Zkuste to prosím znovu.' });
      } finally {
        setSavingProfile(false);
      }
    };

    return (
      <main className="py-16 bg-[#FAF9F7]">
        <div className="max-w-xl mx-auto px-4 sm:px-6 bg-white border border-[#E6E2DC] rounded-xl p-8 space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#7C756E]">Dokončení profilu · {firebaseUser.email}</p>
            <h1 className="font-display text-3xl font-semibold text-[#141211]">
              Doplňte prosím své kontaktní údaje
            </h1>
            <p className="text-sm text-[#57524D]">
              Abychom vás mohli spárovat s platbou a informovat o případných změnách lekcí, doplňte
              prosím jméno, příjmení a telefon.
            </p>
          </div>

          {feedback && (
            <p className="text-sm font-medium text-[#B81D3A]">{feedback.text}</p>
          )}

          <form onSubmit={handleComplete} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="comp-first" className="block text-xs font-medium text-[#57524D] mb-1.5">
                  Jméno *
                </label>
                <input
                  id="comp-first"
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#E6E2DC] rounded-md focus:outline-none focus:border-[#141211]"
                />
              </div>
              <div>
                <label htmlFor="comp-last" className="block text-xs font-medium text-[#57524D] mb-1.5">
                  Příjmení *
                </label>
                <input
                  id="comp-last"
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#E6E2DC] rounded-md focus:outline-none focus:border-[#141211]"
                />
              </div>
            </div>
            <div>
              <label htmlFor="comp-phone" className="block text-xs font-medium text-[#57524D] mb-1.5">
                Telefon *
              </label>
              <input
                id="comp-phone"
                type="tel"
                required
                placeholder="+420 777 123 456"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#E6E2DC] rounded-md focus:outline-none focus:border-[#141211] tabular-nums"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={savingProfile}
                className="px-6 py-3 text-sm font-semibold text-white bg-[#B81D3A] hover:bg-[#99152E] disabled:opacity-60 rounded-md transition-colors"
              >
                {savingProfile ? 'Ukládám...' : 'Uložit a vstoupit do profilu'}
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => onNavigate('/admin')}
                  className="px-4 py-3 text-sm font-semibold text-[#141211] bg-[#F3F1ED] hover:bg-[#E6E2DC] rounded-md transition-colors"
                >
                  Přejít rovnou do Administrace
                </button>
              )}
            </div>
          </form>
        </div>
      </main>
    );
  }

  // State 3: Full authenticated Member Profile
  const enrolledCourseIds = new Set(
    enrollments.filter((e) => e.status !== 'cancelled').map((e) => e.courseId),
  );
  const availableCoursesToJoin = courses.filter((c) => !enrolledCourseIds.has(c.id));

  const handleEnroll = async (e: FormEvent) => {
    e.preventDefault();
    if (!profile || !firebaseUser) return;
    const course = courses.find((c) => c.id === selectedCourseId);
    if (!course) return;

    setActionBusyId(course.id);
    setFeedback(null);
    try {
      const created = await createUserEnrollment({
        profile,
        course,
        note: enrollNote,
      });
      setEnrollNote('');

      const emailRes = await sendPaymentEmailViaApi({
        firebaseUser,
        enrollment: created,
        course,
        type: 'payment_request',
      });

      setFeedback({
        type: 'ok',
        text: emailRes.delivered
          ? `Přihláška do kurzu ${course.title} byla uložena a platební příkaz (VS ${emailRes.variableSymbol}) byl odeslán na ${profile.email}.`
          : `Přihláška do kurzu ${course.title} byla uložena (VS ${emailRes.variableSymbol}). Platební údaje a QR kód máte níže u přihlášky.`,
      });
      await loadEnrollments();
    } catch (err) {
      console.error(err);
      setFeedback({
        type: 'err',
        text: 'Nepodařilo se uložit přihlášku. Zkuste to prosím znovu.',
      });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleResendPaymentOrder = async (item: EnrollmentDoc, matchedCourse?: CourseDoc) => {
    if (!firebaseUser) return;
    setActionBusyId(`mail-${item.id}`);
    setFeedback(null);
    try {
      const res = await sendPaymentEmailViaApi({
        firebaseUser,
        enrollment: item,
        course: matchedCourse,
        type: 'payment_request',
      });
      setFeedback({
        type: 'ok',
        text: res.delivered
          ? `Platební příkaz (VS ${res.variableSymbol}) byl znovu odeslán na ${res.recipient}.`
          : `Platební příkaz (VS ${res.variableSymbol}, účet ${matchedCourse?.bankAccount || '322159911/0300'}) je připraven přímo u kurzu níže.`,
      });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleCancel = async (enrollmentId: string) => {
    setActionBusyId(enrollmentId);
    setFeedback(null);
    try {
      await cancelOwnEnrollment(enrollmentId);
      setFeedback({ type: 'ok', text: 'Přihláška byla označena jako zrušená.' });
      await loadEnrollments();
    } catch (err) {
      console.error(err);
      setFeedback({ type: 'err', text: 'Nepodařilo se zrušit přihlášku.' });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleProfileSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSavingProfile(true);
    setFeedback(null);
    try {
      await saveProfileEdits({ firstName, lastName, phone });
      setFeedback({ type: 'ok', text: 'Osobní údaje byly aktualizovány.' });
    } catch (err) {
      console.error(err);
      setFeedback({ type: 'err', text: 'Nepodařilo se uložit změny profilu.' });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleCopyAccount = async (account: string, key: string) => {
    try {
      await navigator.clipboard.writeText(account);
      setCopiedId(key);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore
    }
  };

  const activeCount = enrollments.filter((e) => e.status === 'active').length;
  const paidCount = enrollments.filter((e) => e.paymentStatus === 'paid').length;
  const unpaidAmount = enrollments
    .filter((e) => e.status !== 'cancelled' && e.paymentStatus === 'unpaid')
    .reduce((sum, item) => sum + item.priceCzk, 0);

  return (
    <main className="py-12 sm:py-16 bg-[#FAF9F7]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
        {/* Top Member Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#E6E2DC]">
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#7C756E]">
              Uživatelský profil · {profile?.email}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#141211]">
              Vítejte, {profile?.firstName} {profile?.lastName}
            </h1>
            <p className="text-sm text-[#57524D] tabular-nums">
              Telefon: {profile?.phone} · Přehled vašich kurzů a plateb v Olymp Latino
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {isAdmin && (
              <button
                type="button"
                onClick={() => onNavigate('/admin')}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#141211] hover:bg-[#141211]/85 rounded-md transition-colors whitespace-nowrap"
              >
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>Administrace (Admin)</span>
              </button>
            )}
            <button
              type="button"
              onClick={async () => {
                await logout();
                onNavigate('/');
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#57524D] hover:text-[#141211] bg-white border border-[#E6E2DC] rounded-md transition-colors whitespace-nowrap"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Odhlásit se</span>
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="bg-white border border-[#E6E2DC] rounded-xl grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#E6E2DC]">
          <div className="p-6">
            <p className="text-xs text-[#7C756E]">Aktivní přihlášky</p>
            <p className="mt-1 font-display text-3xl font-semibold text-[#141211] tabular-nums">
              {activeCount}
            </p>
          </div>
          <div className="p-6">
            <p className="text-xs text-[#7C756E]">Uhrazené kurzy</p>
            <p className="mt-1 font-display text-3xl font-semibold text-emerald-800 tabular-nums">
              {paidCount}
            </p>
          </div>
          <div className="p-6">
            <p className="text-xs text-[#7C756E]">Zbývá uhradit</p>
            <p className="mt-1 font-display text-3xl font-semibold text-[#141211] tabular-nums">
              {formatCzk(unpaidAmount)}
            </p>
          </div>
        </div>

        {feedback && (
          <div
            role="status"
            className={`p-4 text-sm font-medium rounded-lg border ${
              feedback.type === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-[#B81D3A]/8 border-[#B81D3A]/25 text-[#99152E]'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left 7 cols: My Enrollments */}
          <div className="lg:col-span-7 space-y-6">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-2xl font-semibold text-[#141211]">
                Moje přihlášené kurzy
              </h2>
              <button
                type="button"
                onClick={() => void loadEnrollments()}
                className="text-xs font-medium text-[#57524D] hover:text-[#141211]"
              >
                Obnovit stav
              </button>
            </div>

            {loadingEnrollments ? (
              <div className="bg-white border border-[#E6E2DC] rounded-xl p-8 text-sm text-[#57524D]">
                Načítám přihlášky...
              </div>
            ) : enrollments.length === 0 ? (
              <div className="bg-white border border-[#E6E2DC] rounded-xl p-8 space-y-3">
                <p className="font-display text-xl font-semibold text-[#141211]">
                  Zatím nejste přihlášena na žádný kurz
                </p>
                <p className="text-sm text-[#57524D] leading-relaxed">
                  Vyberte si svůj první kurz Latino Ladies v panelu vpravo nebo si projděte kompletní
                  nabídku měst na hlavní stránce.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {enrollments.map((item) => {
                  const matchedCourse = courses.find((c) => c.id === item.courseId);
                  const statusLabel =
                    item.status === 'active'
                      ? item.paymentStatus === 'paid'
                        ? 'Registrovaná a přihlášená'
                        : 'Zájem evidován'
                      : item.status === 'waitlist'
                        ? 'Náhradnice'
                        : 'Zrušeno';
                  const vs = generateVariableSymbol(item.id);
                  const accountNumber = matchedCourse?.bankAccount || '322159911/0300';

                  return (
                    <article
                      key={item.id}
                      className="bg-white border border-[#E6E2DC] rounded-xl p-6 space-y-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#7C756E]">
                            <span>{item.courseCity}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-[#141211]">{statusLabel}</span>
                            <span aria-hidden="true">·</span>
                            <span
                              className={
                                item.paymentStatus === 'paid'
                                  ? 'font-semibold text-emerald-800'
                                  : 'font-semibold text-amber-800'
                              }
                            >
                              {item.paymentStatus === 'paid'
                                ? 'Zaplaceno (potvrzeno administrátorem)'
                                : 'Čeká na platbu'}
                            </span>
                          </div>
                          <h3 className="font-display text-xl font-semibold text-[#141211]">
                            {item.courseTitle}
                          </h3>
                          <p className="text-sm text-[#57524D] tabular-nums">
                            {item.courseSchedule}
                          </p>
                        </div>

                        <div className="text-right">
                          <p className="text-xs text-[#7C756E]">Kurzovné</p>
                          <p className="font-display text-xl font-semibold text-[#141211] tabular-nums">
                            {formatCzk(item.priceCzk)}
                          </p>
                        </div>
                      </div>

                      {item.status !== 'cancelled' &&
                        item.paymentStatus === 'unpaid' &&
                        item.priceCzk > 0 && (
                          <div className="p-4 bg-[#FAF9F7] border border-[#E6E2DC] rounded-lg space-y-3 text-xs">
                            <div className="flex flex-wrap items-start justify-between gap-4">
                              <div className="space-y-1">
                                <p className="font-semibold text-[#141211]">
                                  Platební příkaz — účet:{' '}
                                  <span className="tabular-nums">{accountNumber}</span>
                                </p>
                                <p className="text-[#57524D] tabular-nums">
                                  Variabilní symbol: <strong className="text-[#141211]">{vs}</strong> ·
                                  Částka: <strong className="text-[#141211]">{formatCzk(item.priceCzk)}</strong>
                                </p>
                                <p className="text-[#57524D]">
                                  Zpráva pro příjemce:{' '}
                                  <strong className="text-[#141211]">
                                    {item.userFirstName} {item.userLastName}
                                  </strong>
                                </p>
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleCopyAccount(accountNumber, item.id)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 font-medium text-[#141211] bg-white border border-[#E6E2DC] rounded-md"
                                >
                                  {copiedId === item.id ? (
                                    <>
                                      <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                                      <span>Zkopírováno</span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                      <span>Kopírovat účet</span>
                                    </>
                                  )}
                                </button>
                                <button
                                  type="button"
                                  disabled={actionBusyId === `mail-${item.id}`}
                                  onClick={() => void handleResendPaymentOrder(item, matchedCourse)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 font-medium text-[#141211] bg-white border border-[#E6E2DC] hover:bg-[#F3F1ED] disabled:opacity-50 rounded-md"
                                >
                                  <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>
                                    {actionBusyId === `mail-${item.id}`
                                      ? 'Odesílám...'
                                      : 'Poslat příkaz na e-mail'}
                                  </span>
                                </button>
                                {matchedCourse?.qrImage && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onOpenLightbox(
                                        [
                                          {
                                            src: matchedCourse.qrImage,
                                            alt: `QR platba ${matchedCourse.title}`,
                                            caption: `${matchedCourse.title} · ${matchedCourse.priceAmount} · ${accountNumber} · VS ${vs}`,
                                          },
                                        ],
                                        0,
                                      )
                                    }
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold text-white bg-[#141211] hover:bg-[#141211]/85 rounded-md"
                                  >
                                    <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>QR kód</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        )}

                      <div className="pt-3 border-t border-[#E6E2DC] flex flex-wrap items-center justify-between gap-3 text-xs">
                        {matchedCourse ? (
                          <button
                            type="button"
                            onClick={() => onNavigate(matchedCourse.slug as RoutePath)}
                            className="font-medium text-[#141211] hover:text-[#B81D3A] underline underline-offset-4"
                          >
                            Zobrazit rozpis lekcí a detail kurzu
                          </button>
                        ) : (
                          <span className="text-[#7C756E]">Kurz v archivu</span>
                        )}

                        {item.status !== 'cancelled' && (
                          <button
                            type="button"
                            disabled={actionBusyId === item.id}
                            onClick={() => void handleCancel(item.id)}
                            className="font-medium text-[#7C756E] hover:text-[#B81D3A] disabled:opacity-50"
                          >
                            {actionBusyId === item.id ? 'Ruším...' : 'Zrušit přihlášku'}
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right 5 cols: Quick Course Enrollment + Edit Profile */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white border border-[#E6E2DC] rounded-xl p-6 space-y-5">
              <div className="space-y-1">
                <p className="text-xs font-medium text-[#7C756E]">Online rezervace</p>
                <h2 className="font-display text-2xl font-semibold text-[#141211]">
                  Přihlásit se na kurz
                </h2>
              </div>

              {availableCoursesToJoin.length === 0 ? (
                <p className="text-sm text-[#57524D]">
                  Jste již přihlášena na všechny aktuálně vypsané kurzy.
                </p>
              ) : (
                <form onSubmit={handleEnroll} className="space-y-4">
                  <div>
                    <label
                      htmlFor="enroll-course-select"
                      className="block text-xs font-medium text-[#57524D] mb-1.5"
                    >
                      Vyberte kurz
                    </label>
                    <select
                      id="enroll-course-select"
                      value={selectedCourseId}
                      onChange={(e) => setSelectedCourseId(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm text-[#141211] bg-[#FAF9F7] border border-[#E6E2DC] rounded-md focus:outline-none focus:border-[#141211]"
                    >
                      {availableCoursesToJoin.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title} ({c.scheduleSummary} · {c.priceAmount} · {c.availabilityLabel})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="enroll-note"
                      className="block text-xs font-medium text-[#57524D] mb-1.5"
                    >
                      Poznámka pro lektora (nepovinné)
                    </label>
                    <input
                      id="enroll-note"
                      type="text"
                      maxLength={350}
                      value={enrollNote}
                      onChange={(e) => setEnrollNote(e.target.value)}
                      placeholder="Např. jdu poprvé, přijdu s kamarádkou..."
                      className="w-full px-3.5 py-2.5 text-sm text-[#141211] bg-[#FAF9F7] border border-[#E6E2DC] rounded-md focus:outline-none focus:border-[#141211]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={actionBusyId !== null}
                    className="w-full py-3 px-4 text-sm font-semibold text-white bg-[#B81D3A] hover:bg-[#99152E] disabled:opacity-60 rounded-md transition-colors"
                  >
                    {actionBusyId ? 'Odesílám přihlášku...' : 'Potvrdit přihlášku na kurz'}
                  </button>
                </form>
              )}
            </div>

            {/* Edit Own Profile */}
            <div className="bg-white border border-[#E6E2DC] rounded-xl p-6 space-y-4">
              <h2 className="font-display text-xl font-semibold text-[#141211]">
                Moje osobní údaje
              </h2>
              <form onSubmit={handleProfileSave} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="prof-first" className="block text-xs text-[#57524D] mb-1">
                      Jméno
                    </label>
                    <input
                      id="prof-first"
                      type="text"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-[#FAF9F7] border border-[#E6E2DC] rounded-md focus:outline-none focus:border-[#141211]"
                    />
                  </div>
                  <div>
                    <label htmlFor="prof-last" className="block text-xs text-[#57524D] mb-1">
                      Příjmení
                    </label>
                    <input
                      id="prof-last"
                      type="text"
                      required
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-[#FAF9F7] border border-[#E6E2DC] rounded-md focus:outline-none focus:border-[#141211]"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="prof-phone" className="block text-xs text-[#57524D] mb-1">
                    Telefon
                  </label>
                  <input
                    id="prof-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#FAF9F7] border border-[#E6E2DC] rounded-md focus:outline-none focus:border-[#141211] tabular-nums"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-4 py-2.5 text-xs font-semibold text-[#141211] bg-[#F3F1ED] hover:bg-[#E6E2DC] rounded-md transition-colors"
                >
                  {savingProfile ? 'Ukládám...' : 'Uložit změny údajů'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
