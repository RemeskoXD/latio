import { useState } from 'react';
import { Menu, ShieldCheck, User, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { COURSES, CoursePageData, MEDIA, RoutePath } from '../data/siteData';
import { ResilientImage } from './ResilientImage';

interface HeaderProps {
  currentPath: RoutePath;
  courses?: CoursePageData[];
  onNavigate: (path: RoutePath, hash?: string) => void;
}

export function Header({ currentPath, courses = COURSES, onNavigate }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { firebaseUser, isAdmin } = useAuth();

  const handleLink = (path: RoutePath, hash?: string) => {
    setMobileOpen(false);
    onNavigate(path, hash);
  };

  const primaryCtaTarget: RoutePath = !firebaseUser
    ? '/prihlaseni'
    : isAdmin
      ? currentPath === '/admin'
        ? '/profil'
        : '/admin'
      : '/profil';

  const primaryCtaLabel = !firebaseUser
    ? 'Přihlášení'
    : isAdmin
      ? currentPath === '/admin'
        ? 'Můj profil'
        : 'Administrace'
      : 'Můj profil';

  return (
    <header className="sticky top-0 z-40 bg-[#FAF9F7]/95 backdrop-blur-sm border-b border-[#E6E2DC]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand mark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleLink('/');
          }}
          className="inline-flex items-center gap-2.5 text-[#141211] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#B81D3A] rounded-sm"
        >
          <ResilientImage
            src={MEDIA.logo}
            alt="Logo Olymp Latino"
            loading="eager"
            className="w-7 h-7 object-contain mix-blend-multiply"
          />
          <span className="font-display text-xl font-semibold tracking-tight">
            Olymp Latino
          </span>
        </a>

        {/* Zone 2: 5 concise single-line text links */}
        <nav
          aria-label="Hlavní navigace"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#57524D]"
        >
          <a
            href="/#kurzy"
            onClick={(e) => {
              e.preventDefault();
              handleLink('/', 'kurzy');
            }}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors duration-150 ${
              currentPath !== '/' &&
              currentPath !== '/prihlaseni' &&
              currentPath !== '/profil' &&
              currentPath !== '/admin'
                ? 'border-[#B81D3A] text-[#141211]'
                : 'border-transparent hover:text-[#141211] hover:border-[#141211]/30'
            }`}
          >
            Kurzy
          </a>
          <a
            href="/#jak-to-probiha"
            onClick={(e) => {
              e.preventDefault();
              handleLink('/', 'jak-to-probiha');
            }}
            className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:text-[#141211] hover:border-[#141211]/30 transition-colors duration-150"
          >
            Jak to probíhá
          </a>
          <a
            href="/#lektori"
            onClick={(e) => {
              e.preventDefault();
              handleLink('/', 'lektori');
            }}
            className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:text-[#141211] hover:border-[#141211]/30 transition-colors duration-150"
          >
            Lektoři
          </a>
          <a
            href="/#caste-dotazy"
            onClick={(e) => {
              e.preventDefault();
              handleLink('/', 'caste-dotazy');
            }}
            className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:text-[#141211] hover:border-[#141211]/30 transition-colors duration-150"
          >
            Časté dotazy
          </a>
          <a
            href="/#kontakt"
            onClick={(e) => {
              e.preventDefault();
              handleLink('/', 'kontakt');
            }}
            className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:text-[#141211] hover:border-[#141211]/30 transition-colors duration-150"
          >
            Kontakt
          </a>
        </nav>

        {/* Zone 3: 1 primary CTA (desktop) + mobile menu toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleLink(primaryCtaTarget)}
            className="hidden md:inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#B81D3A] hover:bg-[#99152E] rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B81D3A]"
          >
            {isAdmin && primaryCtaTarget === '/admin' ? (
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            ) : (
              <User className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{primaryCtaLabel}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Zavřít menu' : 'Otevřít menu'}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-md text-[#141211] hover:bg-[#F3F1ED] transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#E6E2DC] bg-[#FAF9F7] px-4 py-5 space-y-5 max-h-[82vh] overflow-y-auto">
          <div className="flex flex-col space-y-1">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                handleLink('/');
              }}
              className={`px-3 py-2.5 text-base font-medium rounded-md ${
                currentPath === '/' ? 'bg-[#F3F1ED] text-[#141211]' : 'text-[#57524D]'
              }`}
            >
              Domů
            </a>
            <a
              href="/#jak-to-probiha"
              onClick={(e) => {
                e.preventDefault();
                handleLink('/', 'jak-to-probiha');
              }}
              className="px-3 py-2.5 text-base font-medium text-[#57524D] rounded-md hover:bg-[#F3F1ED]"
            >
              Jak to probíhá
            </a>
            <a
              href="/#lektori"
              onClick={(e) => {
                e.preventDefault();
                handleLink('/', 'lektori');
              }}
              className="px-3 py-2.5 text-base font-medium text-[#57524D] rounded-md hover:bg-[#F3F1ED]"
            >
              Lektoři
            </a>
            <a
              href="/#caste-dotazy"
              onClick={(e) => {
                e.preventDefault();
                handleLink('/', 'caste-dotazy');
              }}
              className="px-3 py-2.5 text-base font-medium text-[#57524D] rounded-md hover:bg-[#F3F1ED]"
            >
              Časté dotazy
            </a>
            <a
              href="/#kontakt"
              onClick={(e) => {
                e.preventDefault();
                handleLink('/', 'kontakt');
              }}
              className="px-3 py-2.5 text-base font-medium text-[#57524D] rounded-md hover:bg-[#F3F1ED]"
            >
              Kontakt
            </a>
          </div>

          <div className="pt-4 border-t border-[#E6E2DC]">
            <p className="px-3 mb-2 text-xs font-medium text-[#7C756E]">
              Aktuální kurzy a akce
            </p>
            <div className="flex flex-col space-y-1">
              {courses.map((course) => (
                <a
                  key={course.slug}
                  href={course.slug}
                  onClick={(e) => {
                    e.preventDefault();
                    handleLink(course.slug);
                  }}
                  className={`flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-md ${
                    currentPath === course.slug
                      ? 'bg-[#F3F1ED] text-[#B81D3A]'
                      : 'text-[#141211] hover:bg-[#F3F1ED]'
                  }`}
                >
                  <span>{course.title}</span>
                  <span className="text-xs text-[#7C756E] tabular-nums">{course.priceAmount}</span>
                </a>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-[#E6E2DC] space-y-2">
            {firebaseUser ? (
              <>
                <button
                  type="button"
                  onClick={() => handleLink('/profil')}
                  className="w-full py-3 px-4 text-sm font-semibold text-white bg-[#B81D3A] hover:bg-[#99152E] rounded-md transition-colors"
                >
                  Můj profil a přihlášky
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => handleLink('/admin')}
                    className="w-full py-3 px-4 text-sm font-semibold text-[#141211] bg-white border border-[#E6E2DC] hover:bg-[#F3F1ED] rounded-md transition-colors"
                  >
                    Administrace kurzů a plateb
                  </button>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={() => handleLink('/prihlaseni')}
                className="w-full py-3 px-4 text-sm font-semibold text-white bg-[#B81D3A] hover:bg-[#99152E] rounded-md transition-colors"
              >
                Přihlášení / Registrace
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
