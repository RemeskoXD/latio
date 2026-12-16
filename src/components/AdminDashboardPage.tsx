import { FormEvent, Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Database,
  Download,
  LogOut,
  Mail,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  adminDeleteEnrollment,
  adminUpdateEnrollment,
  CourseDoc,
  deleteCourseDoc,
  EnrollmentDoc,
  EnrollmentStatus,
  fetchAllCoursesForAdmin,
  fetchAllEnrollmentsForAdmin,
  fetchAllUsersForAdmin,
  formatCzk,
  sanitizeId,
  saveCourseDoc,
  seedInitialCoursesToFirestore,
  staticCourseToCourseDoc,
  UserProfileDoc,
} from '../lib/firestoreService';
import {
  buildLocalPaymentOrderPreview,
  buildPaymentMailtoUrl,
  generateVariableSymbol,
  sendPaymentEmailViaApi,
} from '../lib/paymentEmailService';
import { AvailabilityType, COURSES, MEDIA, RoutePath } from '../data/siteData';

const DEFAULT_MOCKUP_COURSES: CourseDoc[] = COURSES.map((course, idx) =>
  staticCourseToCourseDoc(course, idx),
);

interface AdminDashboardPageProps {
  onCoursesMutated: () => Promise<void>;
  onNavigate: (path: RoutePath, hash?: string) => void;
}

type AdminTab = 'enrollments' | 'courses' | 'users';

const DAYS_OF_WEEK = ['Pondělí', 'Úterý', 'Středa', 'Čtvrtek', 'Pátek', 'Sobota', 'Neděle'];

const AVAILABILITY_OPTIONS: { value: AvailabilityType; label: string }[] = [
  { value: 'open', label: 'Volná místa' },
  { value: 'few-spots', label: 'Pár volných míst' },
  { value: 'full', label: 'Kapacita obsazena' },
  { value: 'archive', label: 'Archivní akce' },
];

function createBlankCourseForm(nextOrder: number): Omit<CourseDoc, 'createdAt' | 'updatedAt'> {
  return {
    id: '',
    slug: '',
    city: '',
    navLabel: '',
    title: '',
    category: 'kurz',
    seasonLabel: 'Podzimní kurz 2026',
    subtitle:
      'Vyhraďte si čas jen pro sebe a přijďte si zatančit na novém tanečním kurzu pro ženy. Kurz je vhodný pro všechny věkové kategorie.',
    venueName: '',
    venueAddress: '',
    dayOfWeek: 'Středa',
    timeRange: '19:00 – 19:50',
    scheduleSummary: '',
    dayAndTime: '',
    durationNote: '50 minut plných tance a zábavy',
    startDate: 'Říjen 2026',
    availability: 'open',
    availabilityLabel: 'Volná místa',
    capacity: 30,
    priceCzk: 2250,
    priceLabel: 'Cena za 10 tanečních lekcí',
    priceAmount: '2 250 Kč',
    bankAccount: '322159911/0300',
    bankNote: 'Do poznámek nezapomeňte uvést své jméno a příjmení. A to i v případě platby přes QR kód.',
    qrImage: MEDIA.qr2250,
    heroImage: MEDIA.ballroomApplause,
    registrationUrl: '',
    capacityWarning: 'POZOR! Kapacita tanečního kurzu je omezena.',
    isPublished: true,
    sortOrder: nextOrder,
  };
}

export function AdminDashboardPage({
  onCoursesMutated,
  onNavigate,
}: AdminDashboardPageProps) {
  const { authReady, firebaseUser, isAdmin, logout } = useAuth();

  const [activeTab, setActiveTab] = useState<AdminTab>('courses');
  const [courses, setCourses] = useState<CourseDoc[]>([]);
  const [enrollments, setEnrollments] = useState<EnrollmentDoc[]>([]);
  const [users, setUsers] = useState<UserProfileDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyMessage, setBusyMessage] = useState<string | null>(null);
  const [notice, setNotice] = useState<{
    type: 'ok' | 'err';
    text: string;
    mailtoHref?: string;
    mailtoLabel?: string;
  } | null>(null);
  const [expandedCourseIds, setExpandedCourseIds] = useState<Record<string, boolean>>({});

  const isUsingDefaultCatalog = courses.length === 0;
  const displayCourses = isUsingDefaultCatalog ? DEFAULT_MOCKUP_COURSES : courses;

  // Filters for Enrollments
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCourseId, setFilterCourseId] = useState<string>('all');
  const [filterPayment, setFilterPayment] = useState<'all' | 'paid' | 'unpaid'>('all');

  // Course Editor drawer/modal state
  const [editingCourse, setEditingCourse] = useState<Omit<CourseDoc, 'createdAt' | 'updatedAt'> | null>(null);
  const [isCreatingCourse, setIsCreatingCourse] = useState(false);

  const loadAllAdminData = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [cList, eList, uList] = await Promise.all([
        fetchAllCoursesForAdmin(),
        fetchAllEnrollmentsForAdmin(),
        fetchAllUsersForAdmin(),
      ]);
      setCourses(cList);
      setEnrollments(eList);
      setUsers(uList);
      // Automatically expand courses that have registered/interested participants
      setExpandedCourseIds((prev) => {
        const next = { ...prev };
        for (const row of eList) {
          if (row.status !== 'cancelled' && next[row.courseId] === undefined) {
            next[row.courseId] = true;
          }
        }
        return next;
      });
    } catch (err) {
      console.error(err);
      setNotice({ type: 'err', text: 'Nepodařilo se načíst administrátorská data.' });
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (authReady && isAdmin) {
      void loadAllAdminData();
    } else if (authReady) {
      setLoading(false);
    }
  }, [authReady, isAdmin, loadAllAdminData]);

  const filteredEnrollments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrollments.filter((row) => {
      if (filterCourseId !== 'all' && row.courseId !== filterCourseId) return false;
      if (filterPayment !== 'all' && row.paymentStatus !== filterPayment) return false;
      if (!q) return true;
      const haystack = `${row.userFirstName} ${row.userLastName} ${row.userEmail} ${row.userPhone} ${row.courseTitle}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [enrollments, filterCourseId, filterPayment, searchQuery]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) =>
      `${u.firstName} ${u.lastName} ${u.email} ${u.phone}`.toLowerCase().includes(q),
    );
  }, [users, searchQuery]);

  const kpis = useMemo(() => {
    const active = enrollments.filter((e) => e.status !== 'cancelled');
    const paid = active.filter((e) => e.paymentStatus === 'paid');
    const unpaid = active.filter((e) => e.paymentStatus === 'unpaid');
    const paidSum = paid.reduce((s, r) => s + r.priceCzk, 0);
    const unpaidSum = unpaid.reduce((s, r) => s + r.priceCzk, 0);
    return {
      totalActive: active.length,
      paidCount: paid.length,
      unpaidCount: unpaid.length,
      paidSum,
      unpaidSum,
    };
  }, [enrollments]);

  if (!authReady) {
    return (
      <main className="py-20 bg-[#FAF9F7]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-sm text-[#57524D]">
          Ověřuji administrátorská oprávnění...
        </div>
      </main>
    );
  }

  if (!firebaseUser || !isAdmin) {
    return (
      <main className="py-20 bg-[#FAF9F7]">
        <div className="max-w-lg mx-auto px-4 sm:px-6 bg-white border border-[#E6E2DC] rounded-xl p-8 space-y-4">
          <p className="text-xs font-semibold text-[#B81D3A]">Chráněná sekce · Administrace</p>
          <h1 className="font-display text-3xl font-semibold text-[#141211]">
            Přístup pouze pro administrátora
          </h1>
          <p className="text-sm text-[#57524D] leading-relaxed">
            Do správy kurzů, přehledu přihlášených účastnic a potvrzování plateb má přístup pouze
            ověřený administrátorský účet.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('/prihlaseni')}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#B81D3A] hover:bg-[#99152E] rounded-md transition-colors"
            >
              Přihlásit se
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="px-4 py-2.5 text-sm font-medium text-[#57524D] border border-[#E6E2DC] rounded-md"
            >
              Zpět na web
            </button>
          </div>
        </div>
      </main>
    );
  }

  const handleSeedCourses = async () => {
    setBusyMessage('Nahrávám výchozí kurzy do databáze...');
    setNotice(null);
    try {
      await seedInitialCoursesToFirestore();
      await loadAllAdminData();
      await onCoursesMutated();
      setNotice({
        type: 'ok',
        text: 'Všech 7 výchozích kurzů Olymp Latino bylo úspěšně uloženo do databáze a je připraveno k úpravám i online přihlašování.',
      });
    } catch (err) {
      console.error(err);
      setNotice({ type: 'err', text: 'Nepodařilo se nahrát výchozí kurzy.' });
    } finally {
      setBusyMessage(null);
    }
  };

  const handleTogglePayment = async (row: EnrollmentDoc) => {
    const nextPayment = row.paymentStatus === 'paid' ? 'unpaid' : 'paid';
    setBusyMessage('Ukládám stav platby...');
    try {
      await adminUpdateEnrollment(row.id, { paymentStatus: nextPayment });
      const updatedRow: EnrollmentDoc = { ...row, paymentStatus: nextPayment };
      setEnrollments((prev) => prev.map((e) => (e.id === row.id ? updatedRow : e)));

      if (nextPayment === 'paid' && firebaseUser) {
        const matchedCourse = displayCourses.find((c) => c.id === row.courseId);
        const mailRes = await sendPaymentEmailViaApi({
          firebaseUser,
          enrollment: updatedRow,
          course: matchedCourse,
          type: 'payment_confirmed',
        });
        setNotice({
          type: 'ok',
          text: mailRes.delivered
            ? `${row.userFirstName} ${row.userLastName} (${row.courseTitle}) — označeno jako ZAPLACENO a potvrzení bylo odesláno na ${row.userEmail}.`
            : `${row.userFirstName} ${row.userLastName} (${row.courseTitle}) — označeno jako ZAPLACENO · Registrovaná a přihlášená.`,
        });
      } else {
        setNotice({
          type: 'ok',
          text: `${row.userFirstName} ${row.userLastName} (${row.courseTitle}) — označeno jako NEZAPLACENO.`,
        });
      }
    } catch (err) {
      console.error(err);
      setNotice({ type: 'err', text: 'Nepodařilo se změnit stav platby.' });
    } finally {
      setBusyMessage(null);
    }
  };

  const handleSendPaymentOrder = async (row: EnrollmentDoc) => {
    if (!firebaseUser) return;
    const matchedCourse = displayCourses.find((c) => c.id === row.courseId);
    setBusyMessage('Odesílám platební příkaz...');
    try {
      const res = await sendPaymentEmailViaApi({
        firebaseUser,
        enrollment: row,
        course: matchedCourse,
        type: 'payment_request',
      });
      if (res.delivered) {
        setNotice({
          type: 'ok',
          text: `Platební příkaz (VS ${res.variableSymbol}) byl odeslán na e-mail ${res.recipient}.`,
        });
      } else {
        const preview = buildLocalPaymentOrderPreview({ enrollment: row, course: matchedCourse });
        const mailtoHref = buildPaymentMailtoUrl({
          recipient: row.userEmail,
          subject: preview.subject,
          textBody: preview.textBody,
        });
        setNotice({
          type: 'ok',
          text: `Platební příkaz pro ${row.userFirstName} ${row.userLastName} (VS ${preview.variableSymbol}) je připraven. Pro automatické odesílání ze serveru nastavte RESEND_API_KEY nebo SMTP v Secrets — zatím ho můžete poslat jedním klikem ze svého e-mailu.`,
          mailtoHref,
          mailtoLabel: `Otevřít e-mail pro ${row.userEmail}`,
        });
      }
    } finally {
      setBusyMessage(null);
    }
  };

  const handleStatusChange = async (row: EnrollmentDoc, status: EnrollmentStatus) => {
    setBusyMessage('Aktualizuji stav přihlášky...');
    try {
      await adminUpdateEnrollment(row.id, { status });
      setEnrollments((prev) => prev.map((e) => (e.id === row.id ? { ...e, status } : e)));
    } catch (err) {
      console.error(err);
      setNotice({ type: 'err', text: 'Nepodařilo se upravit stav přihlášky.' });
    } finally {
      setBusyMessage(null);
    }
  };

  const handleDeleteEnrollment = async (row: EnrollmentDoc) => {
    setBusyMessage('Mažu přihlášku...');
    try {
      await adminDeleteEnrollment(row.id);
      setEnrollments((prev) => prev.filter((e) => e.id !== row.id));
      setNotice({ type: 'ok', text: `Přihláška účastnice ${row.userFirstName} ${row.userLastName} byla smazána.` });
    } catch (err) {
      console.error(err);
      setNotice({ type: 'err', text: 'Nepodařilo se smazat přihlášku.' });
    } finally {
      setBusyMessage(null);
    }
  };

  const handleSaveCourse = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingCourse) return;
    if (!editingCourse.title.trim() || !editingCourse.city.trim()) {
      setNotice({ type: 'err', text: 'Vyplňte prosím název kurzu a město.' });
      return;
    }

    const derivedId = isCreatingCourse
      ? sanitizeId(editingCourse.id || editingCourse.title)
      : editingCourse.id;
    const derivedSlug = editingCourse.slug.trim()
      ? editingCourse.slug.trim().startsWith('/')
        ? editingCourse.slug.trim()
        : `/${editingCourse.slug.trim()}`
      : `/${derivedId}`;
    const priceCzk = Math.max(0, Math.round(Number(editingCourse.priceCzk) || 0));
    const scheduleSummary = `${editingCourse.dayOfWeek} · ${editingCourse.timeRange}`;
    const dayAndTime = `${editingCourse.dayOfWeek.toLowerCase()} (${editingCourse.timeRange})`;
    const availOpt = AVAILABILITY_OPTIONS.find((o) => o.value === editingCourse.availability);

    setBusyMessage('Ukládám kurz...');
    try {
      if (isUsingDefaultCatalog) {
        await seedInitialCoursesToFirestore();
      }
      await saveCourseDoc(
        {
          ...editingCourse,
          id: derivedId,
          slug: derivedSlug,
          navLabel: editingCourse.navLabel.trim() || editingCourse.city.trim(),
          priceCzk,
          priceAmount: formatCzk(priceCzk),
          scheduleSummary,
          dayAndTime,
          availabilityLabel:
            editingCourse.availabilityLabel.trim() || availOpt?.label || 'Volná místa',
        },
        isCreatingCourse,
      );
      setEditingCourse(null);
      await loadAllAdminData();
      await onCoursesMutated();
      setNotice({
        type: 'ok',
        text: isCreatingCourse
          ? `Nový kurz „${editingCourse.title}“ byl vytvořen a ihned zveřejněn na webu.`
          : `Změny kurzu „${editingCourse.title}“ byly uloženy a okamžitě se projevily na webu.`,
      });
    } catch (err) {
      console.error(err);
      setNotice({ type: 'err', text: 'Nepodařilo se uložit kurz.' });
    } finally {
      setBusyMessage(null);
    }
  };

  const handleQuickAvailability = async (course: CourseDoc, nextAvail: AvailabilityType) => {
    const label = AVAILABILITY_OPTIONS.find((o) => o.value === nextAvail)?.label || course.availabilityLabel;
    setBusyMessage('Ukládám stav kurzu...');
    try {
      if (isUsingDefaultCatalog) {
        await seedInitialCoursesToFirestore();
      }
      await saveCourseDoc(
        {
          ...course,
          availability: nextAvail,
          availabilityLabel: label,
        },
        false,
      );
      await loadAllAdminData();
      await onCoursesMutated();
      setNotice({
        type: 'ok',
        text: `Stav kurzu „${course.title}“ byl změněn na „${label}“.`,
      });
    } catch (err) {
      console.error(err);
      setNotice({ type: 'err', text: 'Nepodařilo se změnit stav kurzu.' });
    } finally {
      setBusyMessage(null);
    }
  };

  const handleDeleteCourse = async (course: CourseDoc) => {
    setBusyMessage('Mažu kurz...');
    try {
      if (isUsingDefaultCatalog) {
        await seedInitialCoursesToFirestore();
      }
      await deleteCourseDoc(course.id);
      await loadAllAdminData();
      await onCoursesMutated();
      setNotice({ type: 'ok', text: `Kurz „${course.title}“ byl smazán.` });
    } catch (err) {
      console.error(err);
      setNotice({ type: 'err', text: 'Nepodařilo se smazat kurz.' });
    } finally {
      setBusyMessage(null);
    }
  };

  const handleExportCsv = () => {
    const header = ['Jméno', 'Příjmení', 'E-mail', 'Telefon', 'Kurz', 'Město', 'Stav', 'Platba', 'Částka (Kč)', 'Poznámka'];
    const rows = filteredEnrollments.map((r) => [
      r.userFirstName,
      r.userLastName,
      r.userEmail,
      r.userPhone,
      r.courseTitle,
      r.courseCity,
      r.status,
      r.paymentStatus === 'paid' ? 'Zaplaceno' : 'Nezaplaceno',
      String(r.priceCzk),
      r.note.replace(/"/g, '""'),
    ]);
    const csv = [header, ...rows]
      .map((cols) => cols.map((c) => `"${c}"`).join(';'))
      .join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `olymp-latino-prihlasky-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <main className="py-10 sm:py-14 bg-[#FAF9F7] min-h-[75vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        {/* Top Admin Workspace Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 pb-6 border-b border-[#E6E2DC]">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[#7C756E]">
              Administrace · Olymp Latino ({firebaseUser.email})
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#141211]">
              Správa kurzů, přihlášek a plateb
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setActiveTab('courses');
                setIsCreatingCourse(true);
                setEditingCourse(createBlankCourseForm(displayCourses.length + 1));
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#B81D3A] hover:bg-[#99152E] rounded-md transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Přidat nový kurz</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/profil')}
              className="px-4 py-2.5 text-sm font-medium text-[#141211] bg-white border border-[#E6E2DC] hover:bg-[#F3F1ED] rounded-md transition-colors whitespace-nowrap"
            >
              Můj profil
            </button>
            <button
              type="button"
              onClick={async () => {
                await logout();
                onNavigate('/');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium text-[#57524D] hover:text-[#141211] bg-white border border-[#E6E2DC] rounded-md transition-colors whitespace-nowrap"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Odhlásit</span>
            </button>
          </div>
        </div>

        {/* Subtle one-click persistence bar while showing the 7 default mockup courses */}
        {!loading && isUsingDefaultCatalog && (
          <div className="bg-white border border-[#E6E2DC] rounded-xl px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-0.5 max-w-3xl">
              <p className="text-sm font-semibold text-[#141211]">
                Předvyplněný katalog {DEFAULT_MOCKUP_COURSES.length} kurzů Olymp Latino je připraven k úpravám
              </p>
              <p className="text-xs sm:text-sm text-[#57524D] leading-relaxed">
                Klikněte na „Upravit“ u libovolného kurzu níže — první úprava kurzy automaticky
                uloží do živé databáze, nebo je můžete publikovat všechny najednou už teď.
              </p>
            </div>
            <button
              type="button"
              disabled={busyMessage !== null}
              onClick={() => void handleSeedCourses()}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#141211] hover:bg-[#2a2624] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0 self-start md:self-center"
            >
              <Database className="w-4 h-4" aria-hidden="true" />
              <span>Uložit vše do databáze ({DEFAULT_MOCKUP_COURSES.length})</span>
            </button>
          </div>
        )}

        {/* KPI Bar */}
        <div className="bg-white border border-[#E6E2DC] rounded-xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E6E2DC]">
          <div className="p-5 sm:p-6">
            <p className="text-xs text-[#7C756E]">Aktivní přihlášky</p>
            <p className="mt-1 font-display text-3xl font-semibold text-[#141211] tabular-nums">
              {kpis.totalActive}
            </p>
            <p className="mt-0.5 text-xs text-[#57524D] tabular-nums">
              {displayCourses.length} kurzů {isUsingDefaultCatalog ? '(výchozí katalog)' : 'v databázi'}
            </p>
          </div>
          <div className="p-5 sm:p-6">
            <p className="text-xs text-[#7C756E]">Zaplaceno</p>
            <p className="mt-1 font-display text-3xl font-semibold text-emerald-700 tabular-nums">
              {kpis.paidCount}
            </p>
            <p className="mt-0.5 text-xs text-[#57524D] tabular-nums">
              Vybráno {formatCzk(kpis.paidSum)}
            </p>
          </div>
          <div className="p-5 sm:p-6">
            <p className="text-xs text-[#7C756E]">Čeká na úhradu</p>
            <p className="mt-1 font-display text-3xl font-semibold text-amber-700 tabular-nums">
              {kpis.unpaidCount}
            </p>
            <p className="mt-0.5 text-xs text-[#57524D] tabular-nums">
              Zbývá {formatCzk(kpis.unpaidSum)}
            </p>
          </div>
          <div className="p-5 sm:p-6">
            <p className="text-xs text-[#7C756E]">Registrovaní uživatelé</p>
            <p className="mt-1 font-display text-3xl font-semibold text-[#141211] tabular-nums">
              {users.length}
            </p>
            <p className="mt-0.5 text-xs text-[#57524D]">Ověřené účty v portálu</p>
          </div>
        </div>

        {notice && (
          <div
            role="status"
            className={`p-4 text-sm font-medium rounded-lg border flex flex-wrap items-center justify-between gap-4 ${
              notice.type === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-[#B81D3A]/8 border-[#B81D3A]/25 text-[#99152E]'
            }`}
          >
            <div className="flex flex-wrap items-center gap-3">
              <span>{notice.text}</span>
              {notice.mailtoHref && (
                <a
                  href={notice.mailtoHref}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#141211] hover:bg-[#2a2624] rounded-md whitespace-nowrap"
                >
                  <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{notice.mailtoLabel || 'Otevřít e-mail'}</span>
                </a>
              )}
            </div>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="Zavřít zprávu"
              className="p-1 opacity-70 hover:opacity-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Section Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label="Sekce administrace"
            className="inline-flex items-center p-1 bg-[#F3F1ED] border border-[#E6E2DC] rounded-lg"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'enrollments'}
              onClick={() => setActiveTab('enrollments')}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap ${
                activeTab === 'enrollments'
                  ? 'bg-white text-[#141211] shadow-xs'
                  : 'text-[#57524D] hover:text-[#141211]'
              }`}
            >
              <Check className="w-4 h-4" aria-hidden="true" />
              <span>Přihlášky a platby ({enrollments.length})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'courses'}
              onClick={() => setActiveTab('courses')}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap ${
                activeTab === 'courses'
                  ? 'bg-white text-[#141211] shadow-xs'
                  : 'text-[#57524D] hover:text-[#141211]'
              }`}
            >
              <Calendar className="w-4 h-4" aria-hidden="true" />
              <span>Správa kurzů ({displayCourses.length})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'users'}
              onClick={() => setActiveTab('users')}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap ${
                activeTab === 'users'
                  ? 'bg-white text-[#141211] shadow-xs'
                  : 'text-[#57524D] hover:text-[#141211]'
              }`}
            >
              <Users className="w-4 h-4" aria-hidden="true" />
              <span>Uživatelé ({users.length})</span>
            </button>
          </div>

          {busyMessage && <span className="text-xs font-medium text-[#57524D]">{busyMessage}</span>}
        </div>

        {/* TAB 1: ENROLLMENTS & PAYMENTS */}
        {activeTab === 'enrollments' && (
          <section className="space-y-4">
            <div className="bg-white border border-[#E6E2DC] rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3 flex-1">
                <div className="relative flex-1 min-w-[220px] max-w-sm">
                  <Search
                    className="w-4 h-4 text-[#7C756E] absolute left-3 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Hledat jméno, e-mail, telefon..."
                    className="w-full pl-9 pr-3 py-2 text-sm bg-[#FAF9F7] border border-[#E6E2DC] rounded-md focus:outline-none focus:border-[#141211]"
                  />
                </div>

                <select
                  aria-label="Filtrovat podle kurzu"
                  value={filterCourseId}
                  onChange={(e) => setFilterCourseId(e.target.value)}
                  className="px-3 py-2 text-sm bg-[#FAF9F7] border border-[#E6E2DC] rounded-md"
                >
                  <option value="all">Všechny kurzy</option>
                  {displayCourses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filtrovat podle platby"
                  value={filterPayment}
                  onChange={(e) =>
                    setFilterPayment(e.target.value as 'all' | 'paid' | 'unpaid')
                  }
                  className="px-3 py-2 text-sm bg-[#FAF9F7] border border-[#E6E2DC] rounded-md"
                >
                  <option value="all">Všechny platby</option>
                  <option value="paid">Jen zaplaceno</option>
                  <option value="unpaid">Jen nezaplaceno</option>
                </select>
              </div>

              <button
                type="button"
                disabled={filteredEnrollments.length === 0}
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#141211] bg-[#F3F1ED] hover:bg-[#E6E2DC] disabled:opacity-50 rounded-md transition-colors whitespace-nowrap self-start lg:self-auto"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Exportovat CSV</span>
              </button>
            </div>

            <div className="bg-white border border-[#E6E2DC] rounded-xl overflow-hidden">
              {loading ? (
                <div className="p-8 text-sm text-[#57524D]">Načítám seznam přihlášek...</div>
              ) : filteredEnrollments.length === 0 ? (
                <div className="p-10 text-center space-y-2">
                  <p className="font-display text-xl font-semibold text-[#141211]">
                    Zatím tu nejsou žádné odpovídající přihlášky
                  </p>
                  <p className="text-sm text-[#57524D]">
                    Jakmile se účastnice zaregistrují a přihlásí na kurz, okamžitě je uvidíte v
                    této tabulce včetně kontaktu a stavu platby.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#E6E2DC] bg-[#F3F1ED]/70 text-xs font-medium text-[#57524D]">
                        <th className="py-3.5 px-4">Účastnice a kontakt</th>
                        <th className="py-3.5 px-4">Kurz a termín</th>
                        <th className="py-3.5 px-4">Stav účasti</th>
                        <th className="py-3.5 px-4">Platba</th>
                        <th className="py-3.5 px-4 text-right">Částka</th>
                        <th className="py-3.5 px-4 text-right">Akce</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6E2DC] text-sm">
                      {filteredEnrollments.map((row) => (
                        <tr key={row.id} className="hover:bg-[#FAF9F7] transition-colors">
                          <td className="py-3.5 px-4">
                            <p className="font-semibold text-[#141211]">
                              {row.userFirstName} {row.userLastName}
                            </p>
                            <p className="text-xs text-[#57524D]">
                              {row.userEmail} · <span className="tabular-nums">{row.userPhone}</span>
                            </p>
                            {row.note && (
                              <p className="mt-1 text-xs text-[#7C756E] italic">
                                Poznámka: {row.note}
                              </p>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <p className="font-medium text-[#141211]">{row.courseTitle}</p>
                            <p className="text-xs text-[#57524D] tabular-nums">
                              {row.courseSchedule}
                            </p>
                          </td>
                          <td className="py-3.5 px-4">
                            <select
                              aria-label={`Stav účasti ${row.userFirstName} ${row.userLastName}`}
                              value={row.status}
                              onChange={(e) =>
                                void handleStatusChange(row, e.target.value as EnrollmentStatus)
                              }
                              className="px-2.5 py-1.5 text-xs font-medium bg-[#FAF9F7] border border-[#E6E2DC] rounded-md"
                            >
                              <option value="active">Aktivní</option>
                              <option value="waitlist">Náhradnice</option>
                              <option value="cancelled">Zrušeno</option>
                            </select>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => void handleTogglePayment(row)}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap ${
                                row.paymentStatus === 'paid'
                                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100'
                                  : 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100'
                              }`}
                            >
                              {row.paymentStatus === 'paid' ? (
                                <>
                                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>Zaplaceno · Přihlášená</span>
                                </>
                              ) : (
                                <span>Zájemce — potvrdit platbu</span>
                              )}
                            </button>
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <p className="font-semibold text-[#141211] tabular-nums">
                              {formatCzk(row.priceCzk)}
                            </p>
                            <p className="text-[11px] text-[#7C756E] tabular-nums">
                              VS {generateVariableSymbol(row.id)}
                            </p>
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => void handleSendPaymentOrder(row)}
                                title="Poslat platební příkaz na e-mail"
                                aria-label={`Poslat platební příkaz ${row.userFirstName} ${row.userLastName}`}
                                className="inline-flex items-center justify-center w-8 h-8 text-[#57524D] hover:text-[#141211] rounded-md hover:bg-[#F3F1ED] transition-colors"
                              >
                                <Mail className="w-4 h-4" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteEnrollment(row)}
                                aria-label="Smazat přihlášku"
                                className="inline-flex items-center justify-center w-8 h-8 text-[#7C756E] hover:text-[#B81D3A] rounded-md hover:bg-[#B81D3A]/8 transition-colors"
                              >
                                <Trash2 className="w-4 h-4" aria-hidden="true" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        )}

        {/* TAB 2: COURSES MANAGEMENT */}
        {activeTab === 'courses' && (
          <section className="space-y-6">
            {editingCourse && (
              <div className="bg-white border border-[#141211]/30 rounded-xl p-6 sm:p-8 space-y-6">
                <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E6E2DC]">
                  <div>
                    <p className="text-xs font-medium text-[#B81D3A]">
                      {isCreatingCourse ? 'Nový kurz' : `Úprava kurzu · ${editingCourse.id}`}
                    </p>
                    <h2 className="font-display text-2xl font-semibold text-[#141211]">
                      {isCreatingCourse ? 'Přidat nový kurz nebo akci' : editingCourse.title}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditingCourse(null)}
                    aria-label="Zavřít editor kurzu"
                    className="p-2 text-[#57524D] hover:text-[#141211]"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <form onSubmit={handleSaveCourse} className="space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="md:col-span-2">
                      <label className="block text-xs font-medium text-[#57524D] mb-1">
                        Název kurzu *
                      </label>
                      <input
                        type="text"
                        required
                        value={editingCourse.title}
                        onChange={(e) =>
                          setEditingCourse({ ...editingCourse, title: e.target.value })
                        }
                        placeholder="Např. Latino Ladies Olomouc – Zima 2027"
                        className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#E6E2DC] rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#57524D] mb-1">
                        Město / Lokalita *
                      </label>
                      <input
                        type="text"
                        required
                        value={editingCourse.city}
                        onChange={(e) =>
                          setEditingCourse({ ...editingCourse, city: e.target.value })
                        }
                        placeholder="Olomouc"
                        className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#E6E2DC] rounded-md"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#57524D] mb-1">
                        Den v týdnu
                      </label>
                      <select
                        value={editingCourse.dayOfWeek}
                        onChange={(e) =>
                          setEditingCourse({ ...editingCourse, dayOfWeek: e.target.value })
                        }
                        className="w-full px-3 py-2.5 text-sm bg-[#FAF9F7] border border-[#E6E2DC] rounded-md"
                      >
                        {DAYS_OF_WEEK.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#57524D] mb-1">
                        Čas lekce
                      </label>
                      <input
                        type="text"
                        value={editingCourse.timeRange}
                        onChange={(e) =>
                          setEditingCourse({ ...editingCourse, timeRange: e.target.value })
                        }
                        placeholder="19:10 – 20:00"
                        className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#E6E2DC] rounded-md tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#57524D] mb-1">
                        Začátek kurzu
                      </label>
                      <input
                        type="text"
                        value={editingCourse.startDate}
                        onChange={(e) =>
                          setEditingCourse({ ...editingCourse, startDate: e.target.value })
                        }
                        placeholder="Začínáme už 7. 10. 2026"
                        className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#E6E2DC] rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#57524D] mb-1">
                        Sezóna / štítek
                      </label>
                      <input
                        type="text"
                        value={editingCourse.seasonLabel}
                        onChange={(e) =>
                          setEditingCourse({ ...editingCourse, seasonLabel: e.target.value })
                        }
                        placeholder="Podzimní kurz 2026"
                        className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#E6E2DC] rounded-md"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#57524D] mb-1">
                        Název sálu / místa
                      </label>
                      <input
                        type="text"
                        value={editingCourse.venueName}
                        onChange={(e) =>
                          setEditingCourse({ ...editingCourse, venueName: e.target.value })
                        }
                        placeholder="ZŠ Holečkova 10"
                        className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#E6E2DC] rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#57524D] mb-1">
                        Celá adresa
                      </label>
                      <input
                        type="text"
                        value={editingCourse.venueAddress}
                        onChange={(e) =>
                          setEditingCourse({ ...editingCourse, venueAddress: e.target.value })
                        }
                        placeholder="ZŠ Holečkova 10, 779 00 Olomouc"
                        className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#E6E2DC] rounded-md"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#57524D] mb-1">
                        Typ akce
                      </label>
                      <select
                        value={editingCourse.category}
                        onChange={(e) =>
                          setEditingCourse({
                            ...editingCourse,
                            category: e.target.value as 'kurz' | 'special',
                          })
                        }
                        className="w-full px-3 py-2.5 text-sm bg-[#FAF9F7] border border-[#E6E2DC] rounded-md"
                      >
                        <option value="kurz">Pravidelný kurz</option>
                        <option value="special">Speciální akce</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#57524D] mb-1">
                        Stav kapacity
                      </label>
                      <select
                        value={editingCourse.availability}
                        onChange={(e) => {
                          const val = e.target.value as AvailabilityType;
                          const lbl =
                            AVAILABILITY_OPTIONS.find((o) => o.value === val)?.label || '';
                          setEditingCourse({
                            ...editingCourse,
                            availability: val,
                            availabilityLabel: lbl,
                          });
                        }}
                        className="w-full px-3 py-2.5 text-sm bg-[#FAF9F7] border border-[#E6E2DC] rounded-md"
                      >
                        {AVAILABILITY_OPTIONS.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#57524D] mb-1">
                        Cena (Kč)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={50000}
                        value={editingCourse.priceCzk}
                        onChange={(e) =>
                          setEditingCourse({
                            ...editingCourse,
                            priceCzk: Number(e.target.value),
                            priceAmount: formatCzk(Number(e.target.value)),
                          })
                        }
                        className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#E6E2DC] rounded-md tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#57524D] mb-1">
                        Kapacita míst
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={500}
                        value={editingCourse.capacity}
                        onChange={(e) =>
                          setEditingCourse({
                            ...editingCourse,
                            capacity: Number(e.target.value),
                          })
                        }
                        className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#E6E2DC] rounded-md tabular-nums"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#57524D] mb-1">
                        Popisek ceny
                      </label>
                      <input
                        type="text"
                        value={editingCourse.priceLabel}
                        onChange={(e) =>
                          setEditingCourse({ ...editingCourse, priceLabel: e.target.value })
                        }
                        placeholder="Cena za 10 tanečních lekcí"
                        className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#E6E2DC] rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#57524D] mb-1">
                        Číslo účtu pro platby
                      </label>
                      <input
                        type="text"
                        value={editingCourse.bankAccount}
                        onChange={(e) =>
                          setEditingCourse({ ...editingCourse, bankAccount: e.target.value })
                        }
                        placeholder="322159911/0300"
                        className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#E6E2DC] rounded-md tabular-nums"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#57524D] mb-1">
                      Popis kurzu (zobrazuje se v hlavičce podstránky)
                    </label>
                    <textarea
                      rows={3}
                      value={editingCourse.subtitle}
                      onChange={(e) =>
                        setEditingCourse({ ...editingCourse, subtitle: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#E6E2DC] rounded-md"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#E6E2DC]">
                    <label className="inline-flex items-center gap-2 text-sm font-medium text-[#141211] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editingCourse.isPublished}
                        onChange={(e) =>
                          setEditingCourse({ ...editingCourse, isPublished: e.target.checked })
                        }
                        className="w-4 h-4 accent-[#B81D3A]"
                      />
                      <span>Zveřejnit kurz na veřejném webu</span>
                    </label>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setEditingCourse(null)}
                        className="px-4 py-2.5 text-sm font-medium text-[#57524D] hover:text-[#141211]"
                      >
                        Zrušit
                      </button>
                      <button
                        type="submit"
                        disabled={busyMessage !== null}
                        className="px-6 py-2.5 text-sm font-semibold text-white bg-[#B81D3A] hover:bg-[#99152E] disabled:opacity-60 rounded-md transition-colors"
                      >
                        {isCreatingCourse ? 'Vytvořit kurz' : 'Uložit změny kurzu'}
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            )}

            <div className="bg-white border border-[#E6E2DC] rounded-xl overflow-hidden">
              {displayCourses.length === 0 ? (
                <div className="p-8 text-sm text-[#57524D]">
                  Zatím tu nejsou žádné kurzy. Použijte tlačítko „Přidat nový kurz“ nahoře.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#E6E2DC] bg-[#F3F1ED]/70 text-xs font-medium text-[#57524D]">
                        <th className="py-3.5 px-4">Kurz a město</th>
                        <th className="py-3.5 px-4">Den a čas</th>
                        <th className="py-3.5 px-4">Stav kapacity</th>
                        <th className="py-3.5 px-4 text-right">Přihlášeno</th>
                        <th className="py-3.5 px-4 text-right">Cena</th>
                        <th className="py-3.5 px-4 text-right">Správa</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6E2DC] text-sm">
                      {displayCourses.map((course) => {
                        const courseAllEnrolls = enrollments.filter(
                          (e) => e.courseId === course.id,
                        );
                        const courseActiveEnrolls = courseAllEnrolls.filter(
                          (e) => e.status !== 'cancelled',
                        );
                        const coursePaid = courseActiveEnrolls.filter(
                          (e) => e.paymentStatus === 'paid',
                        ).length;
                        const courseUnpaid = courseActiveEnrolls.length - coursePaid;
                        const isExpanded = Boolean(expandedCourseIds[course.id]);

                        return (
                          <Fragment key={course.id}>
                            <tr className="hover:bg-[#FAF9F7] transition-colors">
                              <td className="py-3.5 px-4">
                                <p className="font-semibold text-[#141211]">
                                  {course.title}
                                  {!course.isPublished && (
                                    <span className="ml-2 text-xs font-normal text-[#7C756E]">
                                      (skryto)
                                    </span>
                                  )}
                                </p>
                                <p className="text-xs text-[#57524D]">{course.venueAddress}</p>
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <p className="font-medium text-[#141211]">{course.dayOfWeek}</p>
                                <p className="text-xs text-[#57524D] tabular-nums">
                                  {course.timeRange}
                                </p>
                              </td>
                              <td className="py-3.5 px-4">
                                <select
                                  aria-label={`Stav kapacity ${course.title}`}
                                  value={course.availability}
                                  onChange={(e) =>
                                    void handleQuickAvailability(
                                      course,
                                      e.target.value as AvailabilityType,
                                    )
                                  }
                                  className="px-2.5 py-1.5 text-xs font-medium bg-[#FAF9F7] border border-[#E6E2DC] rounded-md"
                                >
                                  {AVAILABILITY_OPTIONS.map((o) => (
                                    <option key={o.value} value={o.value}>
                                      {o.label}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="py-3.5 px-4 text-right tabular-nums whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedCourseIds((prev) => ({
                                      ...prev,
                                      [course.id]: !prev[course.id],
                                    }))
                                  }
                                  className="inline-flex flex-col items-end text-right group"
                                >
                                  <span className="inline-flex items-center gap-1 font-semibold text-[#141211] group-hover:text-[#B81D3A]">
                                    <span>
                                      {courseActiveEnrolls.length} / {course.capacity}
                                    </span>
                                    {isExpanded ? (
                                      <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                                    ) : (
                                      <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                                    )}
                                  </span>
                                  <span className="text-xs">
                                    <span className="text-emerald-700 font-medium">
                                      {coursePaid} zaplaceno
                                    </span>
                                    {courseUnpaid > 0 && (
                                      <span className="text-amber-700 font-medium">
                                        {' '}
                                        · {courseUnpaid} čeká
                                      </span>
                                    )}
                                  </span>
                                </button>
                              </td>
                              <td className="py-3.5 px-4 text-right font-semibold text-[#141211] tabular-nums whitespace-nowrap">
                                {course.priceAmount}
                              </td>
                              <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedCourseIds((prev) => ({
                                        ...prev,
                                        [course.id]: !prev[course.id],
                                      }))
                                    }
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#57524D] hover:text-[#141211] bg-white border border-[#E6E2DC] rounded-md transition-colors"
                                  >
                                    <Users className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>Účastnice ({courseActiveEnrolls.length})</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setIsCreatingCourse(false);
                                      setEditingCourse({ ...course });
                                      window.scrollTo({ top: 0, behavior: 'smooth' });
                                    }}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#141211] bg-[#F3F1ED] hover:bg-[#141211] hover:text-white rounded-md transition-colors"
                                  >
                                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>Upravit</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void handleDeleteCourse(course)}
                                    aria-label={`Smazat kurz ${course.title}`}
                                    className="inline-flex items-center justify-center w-8 h-8 text-[#7C756E] hover:text-[#B81D3A] rounded-md hover:bg-[#B81D3A]/8 transition-colors"
                                  >
                                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                                  </button>
                                </div>
                              </td>
                            </tr>

                            {isExpanded && (
                              <tr className="bg-[#FAF9F7]">
                                <td colSpan={6} className="px-4 sm:px-6 py-4">
                                  <div className="bg-white border border-[#E6E2DC] rounded-lg overflow-hidden">
                                    <div className="px-4 py-2.5 bg-[#F3F1ED]/70 border-b border-[#E6E2DC] flex flex-wrap items-center justify-between gap-2 text-xs">
                                      <span className="font-semibold text-[#141211]">
                                        Přihlášené účastnice a zájemci — {course.title}
                                      </span>
                                      <span className="text-[#57524D] tabular-nums">
                                        Zaplaceno a potvrzeno: <strong className="text-emerald-800">{coursePaid}</strong> · Čeká na platbu:{' '}
                                        <strong className="text-amber-800">{courseUnpaid}</strong>
                                      </span>
                                    </div>

                                    {courseAllEnrolls.length === 0 ? (
                                      <div className="px-4 py-4 text-xs text-[#57524D]">
                                        Na tento kurz se zatím nikdo nepřihlásil. Jakmile přihlášená
                                        uživatelka klikne na „Přihlásit se“, okamžitě se zobrazí
                                        tady pod kurzem.
                                      </div>
                                    ) : (
                                      <ul className="divide-y divide-[#E6E2DC]">
                                        {courseAllEnrolls.map((person) => {
                                          const isPaid = person.paymentStatus === 'paid';
                                          const isCancelled = person.status === 'cancelled';
                                          const vs = generateVariableSymbol(person.id);

                                          return (
                                            <li
                                              key={person.id}
                                              className="px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs"
                                            >
                                              <div className="space-y-0.5">
                                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                                  <span className="text-sm font-semibold text-[#141211]">
                                                    {person.userFirstName} {person.userLastName}
                                                  </span>
                                                  <span
                                                    className={
                                                      isCancelled
                                                        ? 'font-medium text-[#7C756E]'
                                                        : isPaid
                                                          ? 'font-semibold text-emerald-800'
                                                          : 'font-semibold text-amber-800'
                                                    }
                                                  >
                                                    {isCancelled
                                                      ? 'Zrušeno'
                                                      : isPaid
                                                        ? 'Registrovaná · Zaplaceno · Přihlášená'
                                                        : person.status === 'waitlist'
                                                          ? 'Náhradnice · Čeká na platbu'
                                                          : 'Zájemce · Čeká na platbu'}
                                                  </span>
                                                </div>
                                                <p className="text-[#57524D] tabular-nums">
                                                  {person.userEmail} · {person.userPhone} · VS{' '}
                                                  <strong className="text-[#141211]">{vs}</strong> ·{' '}
                                                  {formatCzk(person.priceCzk)}
                                                </p>
                                                {person.note && (
                                                  <p className="text-[#7C756E] italic">
                                                    Poznámka: {person.note}
                                                  </p>
                                                )}
                                              </div>

                                              <div className="flex flex-wrap items-center gap-2 shrink-0">
                                                {!isCancelled && (
                                                  <>
                                                    <button
                                                      type="button"
                                                      onClick={() => void handleTogglePayment(person)}
                                                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap ${
                                                        isPaid
                                                          ? 'bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100'
                                                          : 'bg-[#B81D3A] border-[#B81D3A] text-white hover:bg-[#99152E]'
                                                      }`}
                                                    >
                                                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                                      <span>
                                                        {isPaid
                                                          ? 'Zaplaceno (zrušit)'
                                                          : 'Potvrdit platbu (Zaplaceno)'}
                                                      </span>
                                                    </button>
                                                    <button
                                                      type="button"
                                                      onClick={() => void handleSendPaymentOrder(person)}
                                                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#141211] bg-white border border-[#E6E2DC] hover:bg-[#F3F1ED] rounded-md transition-colors whitespace-nowrap"
                                                    >
                                                      <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                                                      <span>Poslat platební příkaz</span>
                                                    </button>
                                                  </>
                                                )}
                                              </div>
                                            </li>
                                          );
                                        })}
                                      </ul>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            )}
                          </Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        )}

        {/* TAB 3: REGISTERED USERS */}
        {activeTab === 'users' && (
          <section className="space-y-4">
            <div className="bg-white border border-[#E6E2DC] rounded-xl p-4">
              <div className="relative max-w-sm">
                <Search
                  className="w-4 h-4 text-[#7C756E] absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Hledat uživatele podle jména, e-mailu, telefonu..."
                  className="w-full pl-9 pr-3 py-2 text-sm bg-[#FAF9F7] border border-[#E6E2DC] rounded-md focus:outline-none focus:border-[#141211]"
                />
              </div>
            </div>

            <div className="bg-white border border-[#E6E2DC] rounded-xl overflow-hidden">
              {filteredUsers.length === 0 ? (
                <div className="p-8 text-sm text-[#57524D]">
                  Zatím nejsou evidováni žádní registrovaní uživatelé.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#E6E2DC] bg-[#F3F1ED]/70 text-xs font-medium text-[#57524D]">
                        <th className="py-3.5 px-4">Jméno a příjmení</th>
                        <th className="py-3.5 px-4">E-mail</th>
                        <th className="py-3.5 px-4">Telefon</th>
                        <th className="py-3.5 px-4 text-right">Aktivní kurzy</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6E2DC] text-sm">
                      {filteredUsers.map((u) => {
                        const count = enrollments.filter(
                          (e) => e.userId === u.uid && e.status !== 'cancelled',
                        ).length;
                        return (
                          <tr key={u.uid} className="hover:bg-[#FAF9F7]">
                            <td className="py-3.5 px-4 font-semibold text-[#141211]">
                              {u.firstName} {u.lastName}
                            </td>
                            <td className="py-3.5 px-4 text-[#57524D]">{u.email}</td>
                            <td className="py-3.5 px-4 text-[#57524D] tabular-nums">{u.phone}</td>
                            <td className="py-3.5 px-4 text-right font-semibold text-[#141211] tabular-nums">
                              {count}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
