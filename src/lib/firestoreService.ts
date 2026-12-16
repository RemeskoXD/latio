import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  query,
} from 'firebase/firestore';
import {
  AvailabilityType,
  COURSES,
  CoursePageData,
  GALLERY_PHOTOS,
  MEDIA,
  RoutePath,
} from '../data/siteData';
import { db, handleFirestoreError, OperationType } from './firebase';

export interface UserProfileDoc {
  uid: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: 'user' | 'admin';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CourseDoc {
  id: string;
  slug: string;
  city: string;
  navLabel: string;
  title: string;
  category: 'kurz' | 'special';
  seasonLabel: string;
  subtitle: string;
  venueName: string;
  venueAddress: string;
  dayOfWeek: string;
  timeRange: string;
  scheduleSummary: string;
  dayAndTime: string;
  durationNote: string;
  startDate: string;
  availability: AvailabilityType;
  availabilityLabel: string;
  capacity: number;
  priceCzk: number;
  priceLabel: string;
  priceAmount: string;
  bankAccount: string;
  bankNote: string;
  qrImage: string;
  heroImage: string;
  registrationUrl: string;
  capacityWarning: string;
  isPublished: boolean;
  sortOrder: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type EnrollmentStatus = 'active' | 'waitlist' | 'cancelled';
export type PaymentStatus = 'unpaid' | 'paid';

export interface EnrollmentDoc {
  id: string;
  userId: string;
  courseId: string;
  courseTitle: string;
  courseCity: string;
  courseSchedule: string;
  priceCzk: number;
  userFirstName: string;
  userLastName: string;
  userEmail: string;
  userPhone: string;
  status: EnrollmentStatus;
  paymentStatus: PaymentStatus;
  note: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

function clampStr(val: string, max: number, fallback = ''): string {
  const cleaned = (val ?? '').trim();
  if (!cleaned) return fallback;
  return cleaned.slice(0, max);
}

export function sanitizeId(raw: string): string {
  const ascii = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return (ascii || `kurz-${Date.now()}`).slice(0, 120);
}

export function formatCzk(amount: number): string {
  if (amount <= 0) return 'Zdarma';
  return `${new Intl.NumberFormat('cs-CZ').format(Math.round(amount))} Kč`;
}

function extractDayAndTime(course: CoursePageData): { dayOfWeek: string; timeRange: string } {
  const parts = course.scheduleSummary.split('·').map((s) => s.trim());
  const rawDay = parts[0] || course.dayAndTime;
  const rawTime = parts[1] || '19:00 – 19:50';
  if (/pondělí/i.test(rawDay)) return { dayOfWeek: 'Pondělí', timeRange: rawTime };
  if (/úterý/i.test(rawDay)) return { dayOfWeek: 'Úterý', timeRange: rawTime };
  if (/střed/i.test(rawDay)) return { dayOfWeek: 'Středa', timeRange: rawTime };
  if (/čtvrt/i.test(rawDay)) return { dayOfWeek: 'Čtvrtek', timeRange: rawTime };
  if (/pát/i.test(rawDay)) return { dayOfWeek: 'Pátek', timeRange: rawTime };
  if (/sobot/i.test(rawDay)) return { dayOfWeek: 'Sobota', timeRange: rawTime };
  if (/neděl/i.test(rawDay)) return { dayOfWeek: 'Neděle', timeRange: rawTime };
  return { dayOfWeek: clampStr(rawDay, 40, 'Úterý'), timeRange: clampStr(rawTime, 40, '19:00 – 19:50') };
}

export function staticCourseToCourseDoc(course: CoursePageData, index: number): CourseDoc {
  const id = sanitizeId(course.slug.replace(/^\//, ''));
  const priceCzk = Number(course.priceAmount.replace(/[^\d]/g, '')) || 0;
  const { dayOfWeek, timeRange } = extractDayAndTime(course);

  return {
    id,
    slug: course.slug,
    city: course.city,
    navLabel: course.navLabel,
    title: course.title,
    category: course.category,
    seasonLabel: course.seasonLabel,
    subtitle: course.subtitle,
    venueName: course.venueName,
    venueAddress: course.venueAddress,
    dayOfWeek,
    timeRange,
    scheduleSummary: course.scheduleSummary,
    dayAndTime: course.dayAndTime,
    durationNote: course.durationNote,
    startDate: course.startDate,
    availability: course.availability,
    availabilityLabel: course.availabilityLabel,
    capacity: course.slug === '/tanecniodpolednepv' ? 35 : 30,
    priceCzk,
    priceLabel: course.priceLabel,
    priceAmount: course.priceAmount,
    bankAccount: course.bankAccount || '322159911/0300',
    bankNote: course.bankNote || '',
    qrImage: course.qrImage || '',
    heroImage: course.heroImage || MEDIA.ballroomApplause,
    registrationUrl: course.registrationUrl,
    capacityWarning: course.capacityWarning,
    isPublished: true,
    sortOrder: index + 1,
  };
}

export function courseDocToCoursePageData(docItem: CourseDoc): CoursePageData {
  const baseStatic = COURSES.find(
    (c) => c.slug === docItem.slug || sanitizeId(c.slug.replace(/^\//, '')) === docItem.id,
  );

  return {
    ...(baseStatic || {
      dressCode: [
        'Volba oblečení je zcela na vás. Doporučujeme cokoli pohodlného a volného.',
        'Je důležité, abyste se cítily dobře. Speciální taneční boty nejsou podmínkou.',
      ],
      registrationLabel: `Přihlásit se — ${docItem.city}`,
      lecturerIds: ['martin'],
      galleryImages: GALLERY_PHOTOS.slice(1, 5),
      showTestimonials: true,
    }),
    slug: (docItem.slug.startsWith('/') ? docItem.slug : `/${docItem.id}`) as RoutePath,
    city: docItem.city,
    navLabel: docItem.navLabel,
    title: docItem.title,
    category: docItem.category,
    seasonLabel: docItem.seasonLabel,
    subtitle: docItem.subtitle,
    venueName: docItem.venueName,
    venueAddress: docItem.venueAddress,
    scheduleSummary: docItem.scheduleSummary,
    dayAndTime: docItem.dayAndTime,
    durationNote: docItem.durationNote,
    startDate: docItem.startDate,
    availability: docItem.availability,
    availabilityLabel: docItem.availabilityLabel,
    priceLabel: docItem.priceLabel,
    priceAmount: docItem.priceAmount,
    bankAccount: docItem.bankAccount || undefined,
    bankNote: docItem.bankNote || undefined,
    qrImage: docItem.qrImage || undefined,
    qrCaption: docItem.bankAccount
      ? `QR platba · ${docItem.priceAmount} · ${docItem.bankAccount}`
      : undefined,
    capacityWarning: docItem.capacityWarning,
    registrationUrl: docItem.registrationUrl,
    heroImage: docItem.heroImage || MEDIA.ballroomApplause,
  };
}

// --- User Profile Operations ---
export async function getUserProfile(uid: string): Promise<UserProfileDoc | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return snap.data() as UserProfileDoc;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function checkIsAdminInDb(uid: string): Promise<boolean> {
  const path = `admins/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function createUserProfile(
  uid: string,
  input: { firstName: string; lastName: string; email: string; phone: string },
): Promise<UserProfileDoc> {
  const path = `users/${uid}`;
  const payload = {
    uid: clampStr(uid, 128),
    firstName: clampStr(input.firstName, 80, 'Uživatelka'),
    lastName: clampStr(input.lastName, 80, 'Olymp'),
    email: clampStr(input.email, 160),
    phone: clampStr(input.phone, 40, '+420 000 000 000'),
    role: 'user' as const,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', uid), payload);
    return {
      uid: payload.uid,
      firstName: payload.firstName,
      lastName: payload.lastName,
      email: payload.email,
      phone: payload.phone,
      role: 'user',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateOwnUserProfile(
  uid: string,
  patch: { firstName: string; lastName: string; phone: string },
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      firstName: clampStr(patch.firstName, 80, 'Uživatelka'),
      lastName: clampStr(patch.lastName, 80, 'Olymp'),
      phone: clampStr(patch.phone, 40, '+420 000 000 000'),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Courses Operations ---
export async function fetchPublishedCourses(): Promise<CourseDoc[]> {
  const path = 'courses';
  try {
    const q = query(collection(db, 'courses'), where('isPublished', '==', true), limit(50));
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => d.data() as CourseDoc);
    return list.sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllCoursesForAdmin(): Promise<CourseDoc[]> {
  const path = 'courses';
  try {
    const q = query(collection(db, 'courses'), limit(100));
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => d.data() as CourseDoc);
    return list.sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function seedInitialCoursesToFirestore(): Promise<CourseDoc[]> {
  const created: CourseDoc[] = [];
  for (let i = 0; i < COURSES.length; i++) {
    const courseDoc = staticCourseToCourseDoc(COURSES[i], i);
    const path = `courses/${courseDoc.id}`;
    try {
      const existingSnap = await getDoc(doc(db, 'courses', courseDoc.id));
      if (!existingSnap.exists()) {
        await setDoc(doc(db, 'courses', courseDoc.id), {
          ...courseDoc,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      created.push(courseDoc);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }
  return created;
}

export async function saveCourseDoc(
  input: Omit<CourseDoc, 'createdAt' | 'updatedAt'>,
  isNew: boolean,
): Promise<void> {
  const safeId = sanitizeId(input.id || input.title);
  const path = `courses/${safeId}`;

  const cleanDoc = {
    id: safeId,
    slug: clampStr(input.slug.startsWith('/') ? input.slug : `/${safeId}`, 128, `/${safeId}`),
    city: clampStr(input.city, 80, 'Olomouc'),
    navLabel: clampStr(input.navLabel || input.city, 60, 'Kurz'),
    title: clampStr(input.title, 140, 'Nový kurz Latino Ladies'),
    category: input.category,
    seasonLabel: clampStr(input.seasonLabel, 80, 'Podzimní kurz 2026'),
    subtitle: clampStr(
      input.subtitle,
      1000,
      'Vyhraďte si čas jen pro sebe a přijďte si zatančit na tanečním kurzu pro ženy.',
    ),
    venueName: clampStr(input.venueName, 140, 'Taneční sál'),
    venueAddress: clampStr(input.venueAddress, 220, 'Olomouc'),
    dayOfWeek: clampStr(input.dayOfWeek, 40, 'Středa'),
    timeRange: clampStr(input.timeRange, 40, '19:00 – 19:50'),
    scheduleSummary: clampStr(
      input.scheduleSummary || `${input.dayOfWeek} · ${input.timeRange}`,
      120,
      'Středa · 19:00 – 19:50',
    ),
    dayAndTime: clampStr(
      input.dayAndTime || `${input.dayOfWeek} (${input.timeRange})`,
      120,
      'Středa (19:00 – 19:50)',
    ),
    durationNote: clampStr(input.durationNote, 120, '50 minut plných tance a zábavy'),
    startDate: clampStr(input.startDate, 80, 'Říjen 2026'),
    availability: input.availability,
    availabilityLabel: clampStr(input.availabilityLabel, 80, 'Volná místa'),
    capacity: Math.min(500, Math.max(1, Math.round(Number(input.capacity) || 30))),
    priceCzk: Math.min(50000, Math.max(0, Math.round(Number(input.priceCzk) || 0))),
    priceLabel: clampStr(input.priceLabel, 120, 'Cena za kurz'),
    priceAmount: clampStr(input.priceAmount || formatCzk(Number(input.priceCzk) || 0), 40, '2 250 Kč'),
    bankAccount: clampStr(input.bankAccount, 60, ''),
    bankNote: clampStr(input.bankNote, 500, ''),
    qrImage: clampStr(input.qrImage, 300, ''),
    heroImage: clampStr(input.heroImage, 300, MEDIA.ballroomApplause),
    registrationUrl: clampStr(input.registrationUrl, 400, ''),
    capacityWarning: clampStr(input.capacityWarning, 300, 'POZOR! Kapacita tanečního kurzu je omezena.'),
    isPublished: Boolean(input.isPublished),
    sortOrder: Math.min(1000, Math.max(0, Math.round(Number(input.sortOrder) || 10))),
  };

  try {
    if (isNew) {
      await setDoc(doc(db, 'courses', safeId), {
        ...cleanDoc,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'courses', safeId), {
        ...cleanDoc,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteCourseDoc(courseId: string): Promise<void> {
  const path = `courses/${courseId}`;
  try {
    await deleteDoc(doc(db, 'courses', courseId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Enrollment Operations ---
export async function fetchUserEnrollments(uid: string): Promise<EnrollmentDoc[]> {
  const path = 'enrollments';
  try {
    const q = query(collection(db, 'enrollments'), where('userId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<EnrollmentDoc, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllEnrollmentsForAdmin(): Promise<EnrollmentDoc[]> {
  const path = 'enrollments';
  try {
    const q = query(collection(db, 'enrollments'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<EnrollmentDoc, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllUsersForAdmin(): Promise<UserProfileDoc[]> {
  const path = 'users';
  try {
    const q = query(collection(db, 'users'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserProfileDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createUserEnrollment(params: {
  profile: UserProfileDoc;
  course: CourseDoc;
  note?: string;
}): Promise<EnrollmentDoc> {
  const enrollmentId = sanitizeId(`${params.profile.uid}_${params.course.id}`);
  const path = `enrollments/${enrollmentId}`;
  const status: EnrollmentStatus = params.course.availability === 'full' ? 'waitlist' : 'active';

  const payload = {
    userId: clampStr(params.profile.uid, 128),
    courseId: clampStr(params.course.id, 128),
    courseTitle: clampStr(params.course.title, 140),
    courseCity: clampStr(params.course.city, 80),
    courseSchedule: clampStr(params.course.scheduleSummary, 120),
    priceCzk: Math.min(50000, Math.max(0, Math.round(params.course.priceCzk))),
    userFirstName: clampStr(params.profile.firstName, 80),
    userLastName: clampStr(params.profile.lastName, 80),
    userEmail: clampStr(params.profile.email, 160),
    userPhone: clampStr(params.profile.phone, 40),
    status,
    paymentStatus: 'unpaid' as const,
    note: clampStr(params.note || '', 400),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'enrollments', enrollmentId), payload);
    return {
      id: enrollmentId,
      userId: payload.userId,
      courseId: payload.courseId,
      courseTitle: payload.courseTitle,
      courseCity: payload.courseCity,
      courseSchedule: payload.courseSchedule,
      priceCzk: payload.priceCzk,
      userFirstName: payload.userFirstName,
      userLastName: payload.userLastName,
      userEmail: payload.userEmail,
      userPhone: payload.userPhone,
      status: payload.status,
      paymentStatus: payload.paymentStatus,
      note: payload.note,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function cancelOwnEnrollment(enrollmentId: string): Promise<void> {
  const path = `enrollments/${enrollmentId}`;
  try {
    await updateDoc(doc(db, 'enrollments', enrollmentId), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminUpdateEnrollment(
  enrollmentId: string,
  patch: Partial<Pick<EnrollmentDoc, 'paymentStatus' | 'status' | 'note'>>,
): Promise<void> {
  const path = `enrollments/${enrollmentId}`;
  const cleanPatch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (patch.paymentStatus) cleanPatch.paymentStatus = patch.paymentStatus;
  if (patch.status) cleanPatch.status = patch.status;
  if (patch.note !== undefined) cleanPatch.note = clampStr(patch.note, 400);

  try {
    await updateDoc(doc(db, 'enrollments', enrollmentId), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminDeleteEnrollment(enrollmentId: string): Promise<void> {
  const path = `enrollments/${enrollmentId}`;
  try {
    await deleteDoc(doc(db, 'enrollments', enrollmentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
