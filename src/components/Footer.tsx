import { ArrowUpRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { CONTACT, COURSES, CoursePageData, MEDIA, RoutePath } from '../data/siteData';
import { ResilientImage } from './ResilientImage';

interface FooterProps {
  courses?: CoursePageData[];
  onNavigate: (path: RoutePath, hash?: string) => void;
}

export function Footer({ courses = COURSES, onNavigate }: FooterProps) {
  const { firebaseUser, isAdmin } = useAuth();
  const regularCourses = courses.filter((c) => c.category === 'kurz');
  const specialEvents = courses.filter((c) => c.category === 'special');

  return (
    <footer className="bg-[#141211] text-[#FAF9F7] border-t border-white/10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/10">
          {/* Brand column */}
          <div className="md:col-span-4 space-y-4">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/');
              }}
              className="inline-flex items-center gap-3 text-white whitespace-nowrap"
            >
              <span className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-[#FAF9F7] p-1">
                <ResilientImage
                  src={MEDIA.logo}
                  alt="Logo Olymp Latino"
                  className="w-full h-full object-contain"
                />
              </span>
              <span className="font-display text-2xl font-semibold tracking-tight">
                {CONTACT.brand}
              </span>
            </a>
            <p className="text-sm text-[#FAF9F7]/75 leading-relaxed max-w-xs">
              {CONTACT.tagline}. „{CONTACT.heroQuote}“ — latinskoamerické tance pro ženy všech
              věkových kategorií pod vedením Martina Matýska.
            </p>
            <div className="pt-2 space-y-1 text-sm text-[#FAF9F7]/85">
              <p>
                <a
                  href={`mailto:${CONTACT.email}`}
                  className="hover:text-white underline decoration-white/30 underline-offset-4 transition-colors"
                >
                  {CONTACT.email}
                </a>
              </p>
              <p>
                <a
                  href={`tel:${CONTACT.phoneHref}`}
                  className="hover:text-white tabular-nums transition-colors"
                >
                  {CONTACT.phoneDisplay}
                </a>
              </p>
            </div>
          </div>

          {/* Courses column */}
          <div className="md:col-span-3 space-y-3">
            <h3 className="font-sans text-sm font-semibold text-white">Kurzy</h3>
            <ul className="space-y-2.5 text-sm text-[#FAF9F7]/75">
              {regularCourses.map((course) => (
                <li key={course.slug}>
                  <a
                    href={course.slug}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(course.slug);
                    }}
                    className="hover:text-white transition-colors"
                  >
                    {course.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Special events column */}
          <div className="md:col-span-3 space-y-3">
            <h3 className="font-sans text-sm font-semibold text-white">Speciální akce</h3>
            <ul className="space-y-2.5 text-sm text-[#FAF9F7]/75">
              {specialEvents.map((event) => (
                <li key={event.slug}>
                  <a
                    href={event.slug}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(event.slug);
                    }}
                    className="hover:text-white transition-colors"
                  >
                    {event.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Account & Sister project column */}
          <div className="md:col-span-2 space-y-5">
            <div className="space-y-3">
              <h3 className="font-sans text-sm font-semibold text-white">Klientská zóna</h3>
              <ul className="space-y-2 text-sm text-[#FAF9F7]/75">
                {!firebaseUser ? (
                  <li>
                    <a
                      href="/prihlaseni"
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate('/prihlaseni');
                      }}
                      className="hover:text-white transition-colors"
                    >
                      Přihlášení / Registrace
                    </a>
                  </li>
                ) : (
                  <>
                    <li>
                      <a
                        href="/profil"
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate('/profil');
                        }}
                        className="hover:text-white transition-colors"
                      >
                        Můj profil
                      </a>
                    </li>
                    {isAdmin && (
                      <li>
                        <a
                          href="/admin"
                          onClick={(e) => {
                            e.preventDefault();
                            onNavigate('/admin');
                          }}
                          className="hover:text-white transition-colors"
                        >
                          Administrace
                        </a>
                      </li>
                    )}
                  </>
                )}
              </ul>
            </div>

            <div className="space-y-2 pt-3 border-t border-white/10">
              <h3 className="font-sans text-xs font-semibold text-white/90">Další projekty</h3>
              <a
                href={CONTACT.sisterProjectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#FAF9F7] hover:text-white underline decoration-white/30 underline-offset-4 transition-colors"
              >
                <span>olympdance.cz</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#FAF9F7]/55">
          <p>
            © {new Date().getFullYear()} Olymp Latino · Odborný garant a hlavní lektor: Martin
            Matýsek
          </p>
          <p>Olomouc · Prostějov · Vyškov · Určice · Přerov · Aktualizováno Říjen 2026</p>
        </div>
      </div>
    </footer>
  );
}
