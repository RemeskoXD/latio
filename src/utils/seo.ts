import { useEffect } from 'react';
import {
  CONTACT,
  COURSES,
  CoursePageData,
  LECTURERS,
  MEDIA,
  TESTIMONIALS,
} from '../data/siteData';
import { FAQ_ITEMS } from '../data/seoData';

function parsePriceNumber(priceAmount: string): string {
  const digits = priceAmount.replace(/[^\d]/g, '');
  return digits || '0';
}

function mapSchemaAvailability(availability: CoursePageData['availability']): string {
  switch (availability) {
    case 'open':
      return 'https://schema.org/InStock';
    case 'few-spots':
      return 'https://schema.org/LimitedAvailability';
    case 'full':
      return 'https://schema.org/SoldOut';
    case 'archive':
      return 'https://schema.org/Discontinued';
  }
}

function setMetaTag(attr: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setCanonicalLink(href: string) {
  let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function buildJsonLdGraph(origin: string, activeCourse?: CoursePageData) {
  const baseUrl = origin || 'https://www.olymplatino.cz';
  const currentUrl = activeCourse ? `${baseUrl}${activeCourse.slug}` : `${baseUrl}/`;

  const martinNode = {
    '@type': 'Person',
    '@id': `${baseUrl}/#martin-matysek`,
    name: LECTURERS.martin.name,
    jobTitle: LECTURERS.martin.role,
    description: LECTURERS.martin.bio.join(' '),
    image: `${baseUrl}${LECTURERS.martin.image}`,
    knowsAbout: [
      'Salsa',
      'Cha Cha',
      'Samba',
      'Bachata',
      'Jive',
      'Rumba',
      'Latinskoamerické tance',
      'Taneční kurzy pro ženy',
    ],
    worksFor: { '@id': `${baseUrl}/#organization` },
  };

  const barboraNode = {
    '@type': 'Person',
    '@id': `${baseUrl}/#barbora-matyskova`,
    name: LECTURERS.barbora.name,
    jobTitle: LECTURERS.barbora.role,
    description: LECTURERS.barbora.bio.join(' '),
    image: `${baseUrl}${LECTURERS.barbora.image}`,
    alumniOf: {
      '@type': 'CollegeOrUniversity',
      name: 'Fakulta tělesné kultury Univerzity Palackého v Olomouci',
    },
    knowsAbout: ['Latinskoamerické tance', 'Standardní tance', 'Latino Ladies'],
    worksFor: { '@id': `${baseUrl}/#organization` },
  };

  const organizationNode = {
    '@type': ['DanceGroup', 'LocalBusiness'],
    '@id': `${baseUrl}/#organization`,
    name: CONTACT.brand,
    alternateName: 'Olymp Latino – Latino Ladies',
    url: `${baseUrl}/`,
    logo: `${baseUrl}${MEDIA.logo}`,
    image: `${baseUrl}${MEDIA.heroMain}`,
    description:
      'Taneční kurzy latinskoamerických tanců pro ženy (Latino Ladies) bez potřeby partnera v Olomouci, Prostějově, Vyškově, Určicích a Přerově pod vedením Martina Matýska.',
    telephone: CONTACT.phoneHref,
    email: CONTACT.email,
    priceRange: '490 Kč – 2 250 Kč',
    areaServed: ['Olomouc', 'Prostějov', 'Vyškov', 'Určice', 'Přerov'].map((city) => ({
      '@type': 'City',
      name: city,
    })),
    founder: { '@id': `${baseUrl}/#martin-matysek` },
    employee: [
      { '@id': `${baseUrl}/#martin-matysek` },
      { '@id': `${baseUrl}/#barbora-matyskova` },
    ],
    sameAs: [CONTACT.sisterProjectUrl],
    review: TESTIMONIALS.map((t) => ({
      '@type': 'Review',
      author: { '@type': 'Person', name: t.author },
      reviewBody: t.quote,
      inLanguage: 'cs',
    })),
  };

  const websiteNode = {
    '@type': 'WebSite',
    '@id': `${baseUrl}/#website`,
    url: `${baseUrl}/`,
    name: 'Olymp Latino – Taneční kurzy pro ženy',
    inLanguage: 'cs-CZ',
    publisher: { '@id': `${baseUrl}/#organization` },
  };

  const faqNode = {
    '@type': 'FAQPage',
    '@id': `${baseUrl}/#faq`,
    mainEntity: FAQ_ITEMS.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };

  const toCourseNode = (course: CoursePageData) => {
    const priceNumeric = parsePriceNumber(course.priceAmount);
    const instructors = course.lecturerIds.map((id) => ({
      '@id': id === 'martin' ? `${baseUrl}/#martin-matysek` : `${baseUrl}/#barbora-matyskova`,
    }));

    return {
      '@type': 'Course',
      '@id': `${baseUrl}${course.slug}#course`,
      name: course.title,
      description: course.subtitle,
      url: `${baseUrl}${course.slug}`,
      inLanguage: 'cs',
      image: `${baseUrl}${course.heroImage}`,
      provider: { '@id': `${baseUrl}/#organization` },
      audience: {
        '@type': 'Audience',
        audienceType: 'Ženy všech věkových kategorií (začátečnice i mírně pokročilé)',
      },
      teaches: course.lessons
        ? course.lessons
            .filter((l) => !l.isBreak)
            .map((l) => l.title)
        : ['Salsa', 'Cha Cha', 'Samba', 'Bachata'],
      hasCourseInstance: {
        '@type': 'CourseInstance',
        courseMode: 'onsite',
        courseWorkload: course.durationNote,
        instructor: instructors,
        location: {
          '@type': 'Place',
          name: course.venueName,
          address: {
            '@type': 'PostalAddress',
            streetAddress: course.venueAddress,
            addressLocality: course.city.split('·')[0].trim(),
            addressCountry: 'CZ',
          },
        },
        offers: {
          '@type': 'Offer',
          url: course.registrationUrl,
          price: priceNumeric,
          priceCurrency: 'CZK',
          availability: mapSchemaAvailability(course.availability),
        },
      },
    };
  };

  const graph: Record<string, unknown>[] = [
    organizationNode,
    websiteNode,
    martinNode,
    barboraNode,
  ];

  if (activeCourse) {
    graph.push(toCourseNode(activeCourse));
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Domů',
          item: `${baseUrl}/`,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: activeCourse.title,
          item: currentUrl,
        },
      ],
    });
  } else {
    graph.push({
      '@type': 'ItemList',
      '@id': `${baseUrl}/#courses-list`,
      name: 'Aktuální kurzy a taneční akce Olymp Latino',
      itemListElement: COURSES.map((course, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        url: `${baseUrl}${course.slug}`,
        item: toCourseNode(course),
      })),
    });
    graph.push(faqNode);
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

export function usePageSeo(activeCourse?: CoursePageData) {
  useEffect(() => {
    const origin = window.location.origin;
    const canonicalUrl = origin + window.location.pathname;

    const title = activeCourse
      ? `${activeCourse.title} – ${activeCourse.seasonLabel} | Olymp Latino`
      : 'Olymp Latino – Taneční kurzy Latino Ladies pro ženy';

    const description = activeCourse
      ? `${activeCourse.title}: ${activeCourse.scheduleSummary}, ${activeCourse.venueAddress}. ${activeCourse.priceLabel} ${activeCourse.priceAmount}. Přihlaste se online bez potřeby partnera.`
      : 'Vyhraďte si čas jen pro sebe. Taneční kurzy Latino Ladies pro ženy bez partnera v Olomouci, Prostějově, Vyškově, Určicích a Přerově pod vedením Martina Matýska.';

    const imageUrl = activeCourse
      ? `${origin}${activeCourse.heroImage}`
      : `${origin}${MEDIA.heroMain}`;

    document.title = title;
    setCanonicalLink(canonicalUrl);
    setMetaTag('name', 'description', description);
    setMetaTag('property', 'og:url', canonicalUrl);
    setMetaTag('property', 'og:title', title);
    setMetaTag('property', 'og:description', description);
    setMetaTag('property', 'og:image', imageUrl);
    setMetaTag('name', 'twitter:title', title);
    setMetaTag('name', 'twitter:description', description);
    setMetaTag('name', 'twitter:image', imageUrl);

    const schemaPayload = buildJsonLdGraph(origin, activeCourse);
    let scriptEl = document.getElementById('olymp-latino-dynamic-jsonld') as HTMLScriptElement | null;
    if (!scriptEl) {
      scriptEl = document.createElement('script');
      scriptEl.id = 'olymp-latino-dynamic-jsonld';
      scriptEl.type = 'application/ld+json';
      document.head.appendChild(scriptEl);
    }
    scriptEl.textContent = JSON.stringify(schemaPayload);
  }, [activeCourse]);
}

export function downloadCourseIcs(course: CoursePageData) {
  const pad = (n: number) => String(n).padStart(2, '0');

  // Parse start date & time cleanly for the first session
  const dateMap: Record<string, { year: number; month: number; day: number; startH: number; startM: number; endH: number; endM: number }> = {
    '/latino-ladies-olomouc': { year: 2026, month: 10, day: 7, startH: 19, startM: 10, endH: 20, endM: 0 },
    '/latino-ladies-urcice': { year: 2026, month: 10, day: 6, startH: 17, startM: 50, endH: 18, endM: 40 },
    '/latino-ladies-prostejov': { year: 2026, month: 10, day: 6, startH: 19, startM: 20, endH: 20, endM: 10 },
    '/latino-ladies-vyskov': { year: 2026, month: 10, day: 5, startH: 19, startM: 20, endH: 20, endM: 10 },
    '/latino-ladies-prerov': { year: 2026, month: 6, day: 14, startH: 18, startM: 0, endH: 20, endM: 0 },
    '/tanecniodpolednepv': { year: 2026, month: 8, day: 17, startH: 18, startM: 0, endH: 21, endM: 0 },
    '/tanecnilekcezdarma': { year: 2023, month: 1, day: 24, startH: 18, startM: 15, endH: 18, endM: 55 },
  };

  const slot = dateMap[course.slug];
  if (!slot) return;

  const dtStart = `${slot.year}${pad(slot.month)}${pad(slot.day)}T${pad(slot.startH)}${pad(slot.startM)}00`;
  const dtEnd = `${slot.year}${pad(slot.month)}${pad(slot.day)}T${pad(slot.endH)}${pad(slot.endM)}00`;
  const now = new Date();
  const dtStamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}Z`;

  const descriptionText = `${course.title} (${course.seasonLabel}). ${course.durationNote}. Kontakt: ${CONTACT.email}, ${CONTACT.phoneDisplay}.`;

  const icsLines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Olymp Latino//Kurzy Latino Ladies//CS',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${course.slug.replace(/\//g, '')}-${dtStart}@olymplatino.cz`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART;TZID=Europe/Prague:${dtStart}`,
    `DTEND;TZID=Europe/Prague:${dtEnd}`,
    `SUMMARY:${course.title} – Olymp Latino`,
    `LOCATION:${course.venueAddress}`,
    `DESCRIPTION:${descriptionText}`,
    `URL:${window.location.origin}${course.slug}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  const blob = new Blob([icsLines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${course.slug.replace(/^\//, '')}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
