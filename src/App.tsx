import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminDashboardPage } from './components/AdminDashboardPage';
import { AuthPage } from './components/AuthPage';
import { CourseDetailPage } from './components/CourseDetailPage';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HomePage } from './components/HomePage';
import { LightboxItem, LightboxModal } from './components/LightboxModal';
import { UserProfilePage } from './components/UserProfilePage';
import { COURSES, RoutePath } from './data/siteData';
import {
  CourseDoc,
  courseDocToCoursePageData,
  fetchPublishedCourses,
  staticCourseToCourseDoc,
} from './lib/firestoreService';
import { usePageSeo } from './utils/seo';

function normalizePath(pathname: string): RoutePath {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  return normalized as RoutePath;
}

const FALLBACK_COURSE_DOCS: CourseDoc[] = COURSES.map((course, idx) =>
  staticCourseToCourseDoc(course, idx),
);

export default function App() {
  const [currentPath, setCurrentPath] = useState<RoutePath>(() =>
    normalizePath(window.location.pathname),
  );
  const [dbCourses, setDbCourses] = useState<CourseDoc[]>([]);
  const [lightboxState, setLightboxState] = useState<{
    items: LightboxItem[];
    index: number | null;
  }>({ items: [], index: null });

  const reloadCourses = useCallback(async () => {
    try {
      const published = await fetchPublishedCourses();
      setDbCourses(published);
    } catch {
      // Keep fallback courses if Firestore is unreachable
    }
  }, []);

  useEffect(() => {
    void reloadCourses();
  }, [reloadCourses]);

  const hasDbCourses = dbCourses.length > 0;
  const activeCourseDocs = hasDbCourses ? dbCourses : FALLBACK_COURSE_DOCS;

  const activeCourses = useMemo(
    () => activeCourseDocs.map(courseDocToCoursePageData),
    [activeCourseDocs],
  );

  const isPortalRoute =
    currentPath === '/prihlaseni' || currentPath === '/profil' || currentPath === '/admin';

  const activeCourseIndex = isPortalRoute
    ? -1
    : activeCourses.findIndex((c) => c.slug === currentPath);
  const activeCourse = activeCourseIndex >= 0 ? activeCourses[activeCourseIndex] : undefined;
  const activeCourseDoc =
    activeCourseIndex >= 0 ? activeCourseDocs[activeCourseIndex] : undefined;

  usePageSeo(activeCourse);

  useEffect(() => {
    if (currentPath === '/prihlaseni') {
      document.title = 'Přihlášení a registrace | Olymp Latino';
    } else if (currentPath === '/profil') {
      document.title = 'Můj profil a přihlášky | Olymp Latino';
    } else if (currentPath === '/admin') {
      document.title = 'Administrace kurzů a plateb | Olymp Latino';
    }
  }, [currentPath]);

  const scrollToHash = useCallback((hash: string) => {
    window.requestAnimationFrame(() => {
      const target = document.getElementById(hash);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }, []);

  const handleNavigate = useCallback(
    (path: RoutePath, hash?: string) => {
      const nextUrl = hash ? `${path}#${hash}` : path;
      if (window.location.pathname + window.location.hash !== nextUrl) {
        window.history.pushState({}, '', nextUrl);
      }

      const pathChanged = path !== currentPath;
      setCurrentPath(path);

      if (hash) {
        window.setTimeout(() => scrollToHash(hash), pathChanged ? 80 : 0);
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [currentPath, scrollToHash],
  );

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(normalizePath(window.location.pathname));
      if (window.location.hash) {
        scrollToHash(window.location.hash.slice(1));
      } else {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [scrollToHash]);

  const handleOpenLightbox = useCallback((items: LightboxItem[], startIndex: number) => {
    setLightboxState({ items, index: startIndex });
  }, []);

  const handleCloseLightbox = useCallback(() => {
    setLightboxState((prev) => ({ ...prev, index: null }));
  }, []);

  const handleChangeLightboxIndex = useCallback((nextIndex: number) => {
    setLightboxState((prev) => ({ ...prev, index: nextIndex }));
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F7] text-[#141211]">
      <Header
        currentPath={currentPath}
        courses={activeCourses}
        onNavigate={handleNavigate}
      />

      <div className="flex-1">
        {currentPath === '/prihlaseni' ? (
          <AuthPage onNavigate={handleNavigate} />
        ) : currentPath === '/profil' ? (
          <UserProfilePage
            courses={activeCourseDocs}
            hasDbCourses={hasDbCourses}
            onNavigate={handleNavigate}
            onOpenLightbox={handleOpenLightbox}
          />
        ) : currentPath === '/admin' ? (
          <AdminDashboardPage
            onCoursesMutated={reloadCourses}
            onNavigate={handleNavigate}
          />
        ) : activeCourse ? (
          <CourseDetailPage
            course={activeCourse}
            allCourses={activeCourses}
            courseDoc={activeCourseDoc}
            hasDbCourses={hasDbCourses}
            onNavigate={handleNavigate}
            onOpenLightbox={handleOpenLightbox}
          />
        ) : (
          <HomePage
            courses={activeCourses}
            courseDocs={activeCourseDocs}
            onNavigate={handleNavigate}
            onOpenLightbox={handleOpenLightbox}
          />
        )}
      </div>

      <Footer courses={activeCourses} onNavigate={handleNavigate} />

      <LightboxModal
        items={lightboxState.items}
        activeIndex={lightboxState.index}
        onClose={handleCloseLightbox}
        onChangeIndex={handleChangeLightboxIndex}
      />
    </div>
  );
}
