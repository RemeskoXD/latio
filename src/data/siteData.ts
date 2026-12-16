export type StaticRoutePath =
  | '/'
  | '/latino-ladies-olomouc'
  | '/latino-ladies-prostejov'
  | '/latino-ladies-vyskov'
  | '/latino-ladies-urcice'
  | '/latino-ladies-prerov'
  | '/tanecnilekcezdarma'
  | '/tanecniodpolednepv';

export type RoutePath = StaticRoutePath | '/prihlaseni' | '/profil' | '/admin' | (string & {});

export type AvailabilityType = 'few-spots' | 'open' | 'full' | 'archive';

export interface LessonItem {
  number?: string;
  title: string;
  date?: string;
  isBreak?: boolean;
  isSpecial?: boolean;
}

export interface TimelineBlock {
  time: string;
  label: string;
}

export interface Lecturer {
  id: 'martin' | 'barbora';
  name: string;
  role: string;
  image: string;
  altImage?: string;
  bio: string[];
}

export interface Testimonial {
  id: string;
  author: string;
  context: string;
  quote: string;
  screenshot: string;
  timestamp: string;
}

export interface GalleryPhoto {
  src: string;
  alt: string;
  caption: string;
}

export interface CoursePageData {
  slug: RoutePath;
  city: string;
  navLabel: string;
  title: string;
  category: 'kurz' | 'special';
  seasonLabel: string;
  subtitle: string;
  highlights?: string[];
  venueName: string;
  venueAddress: string;
  scheduleSummary: string;
  dayAndTime: string;
  durationNote: string;
  startDate: string;
  availability: AvailabilityType;
  availabilityLabel: string;
  priceLabel: string;
  priceAmount: string;
  bankAccount?: string;
  bankNote?: string;
  qrImage?: string;
  qrCaption?: string;
  lessons?: LessonItem[];
  timeline?: TimelineBlock[];
  howItWorks?: string[];
  dressCode?: string[];
  capacityWarning: string;
  registrationUrl: string;
  registrationLabel: string;
  freeGroups?: {
    day: string;
    groups: { label: string; time: string; spotsText: string; isFull: boolean }[];
  }[];
  lecturerIds: ('martin' | 'barbora')[];
  heroImage: string;
  galleryImages: GalleryPhoto[];
  showTestimonials: boolean;
  isMartinColorPortrait?: boolean;
}

export const MEDIA = {
  logo: '/src/assets/images/olymplatino/media_01_78191ab77dbf.jpeg',
  heroMain: '/src/assets/images/olymplatino/media_02_35d88a417d8f.jpg',
  martinBW: '/src/assets/images/olymplatino/media_03_f7209d4f6ff8.png',
  martinColor: '/src/assets/images/olymplatino/media_16_4b195244696f.jpg',
  barbora: '/src/assets/images/olymplatino/media_14_e3012c8dc255.jpg',
  parquetBg: '/src/assets/images/olymplatino/media_04_ac47cb9126ad.jpg',
  ballroomApplause: '/src/assets/images/olymplatino/media_05_239b5ad61de1.jpg',
  ballroomGroup: '/src/assets/images/olymplatino/media_11_19b11c6aa8f4.jpg',
  ballroomSmile: '/src/assets/images/olymplatino/media_12_b8ad6e6a5623.jpg',
  ballroomLaugh: '/src/assets/images/olymplatino/media_13_e0e03108006e.jpg',
  qr2250: '/src/assets/images/olymplatino/media_06_7b9491297fef.jpeg',
  qr1999: '/src/assets/images/olymplatino/media_17_55c6e4baba8a.jpeg',
  qr490Prerov: '/src/assets/images/olymplatino/media_15_6498b1b3b099.jpeg',
  qr490Prostejov: '/src/assets/images/olymplatino/media_19_d4a5b97e33ec.jpeg',
  waIvana: '/src/assets/images/olymplatino/media_07_c3b3b4780fb0.jpeg',
  waMarketa: '/src/assets/images/olymplatino/media_08_eb5d68853d42.jpeg',
  waShort1: '/src/assets/images/olymplatino/media_09_d3ccf7dc7da1.jpeg',
  waAlena: '/src/assets/images/olymplatino/media_10_43f85a129689.jpeg',
} as const;

export const CONTACT = {
  brand: 'Olymp Latino',
  tagline: 'Taneční kurzy pro ženy',
  heroQuote: 'Vyhraďte si čas pro sebe',
  email: 'olymplatino@gmail.com',
  phoneDisplay: '+420 774 090 200',
  phoneHref: '+420774090200',
  sisterProjectName: 'Olymp Dance',
  sisterProjectUrl: 'https://www.olympdance.cz/',
  sisterProjectDesc: 'Taneční kroužky pro děti na ZŠ a MŠ a letní tábory',
} as const;

export const LECTURERS: Record<'martin' | 'barbora', Lecturer> = {
  martin: {
    id: 'martin',
    name: 'Martin Matýsek',
    role: 'Hlavní lektor Olymp Latino',
    image: MEDIA.martinBW,
    altImage: MEDIA.martinColor,
    bio: [
      'Martin je hlavní lektor tanečních kurzů Olymp Latino.',
      'Je to profesionální tanečník mezinárodní třídy.',
      'Mimo kurzů je hlavním trenérem a vedoucím Olymp Dance tanečních kroužků pro děti.',
      'Je neustále pozitivně naladěný a tanec je pro něj vším.',
    ],
  },
  barbora: {
    id: 'barbora',
    name: 'Barbora Matýsková',
    role: 'Taneční lektorka · Olomouc',
    image: MEDIA.barbora,
    bio: [
      'Barča je profesionální tanečnice v latinskoamerických i standardních tancích.',
      'Tančí od dětství a tanec je pro ni součástí života.',
      'V současnosti studentka FTK UP v Olomouci.',
      'Je to usměvavá holka, která nezná nudu.',
    ],
  },
};

export const GALLERY_PHOTOS: GalleryPhoto[] = [
  {
    src: MEDIA.heroMain,
    alt: 'Martin Matýsek při vedení taneční lekce Latino Ladies',
    caption: 'Martin při vedení lekce latinskoamerických tanců',
  },
  {
    src: MEDIA.ballroomApplause,
    alt: 'Společný potlesk a skvělá atmosféra na tanečním parketu',
    caption: 'Energie a podpora v každé lekci',
  },
  {
    src: MEDIA.ballroomSmile,
    alt: 'Radost z tance na lekci Latino Ladies',
    caption: 'Úsměv, rytmus a čas jen pro sebe',
  },
  {
    src: MEDIA.ballroomLaugh,
    alt: 'Účastnice kurzu Latino Ladies v plném nasazení',
    caption: 'Uvolněná atmosféra pro všechny věkové kategorie',
  },
  {
    src: MEDIA.ballroomGroup,
    alt: 'Skupinová choreografie na parketu',
    caption: 'Jednoduché a zábavné choreografie bez potřeby partnera',
  },
];

export const TESTIMONIALS: Testimonial[] = [
  {
    id: 'marketa',
    author: 'Markéta',
    context: 'Účastnice 6 kurzů · přes rok s Olymp Latino',
    quote:
      'Hodiny s Vámi jsou jedním slovem BOŽÍ – je tam vše, co k tanci člověk potřebuje: skvělý lektor, pěkné choreografie, které se dají zvládnout i úplným začátečníkem, dobrý kolektiv, ale hlavně Vaše energie, způsob vedení lekcí, vysvětlení kroků a humor, který do toho vnášíte. To vše dohromady je úžasný koktejl, který nám dává prostor užívat si čas samy pro sebe, rozhýbat tělo, uvolnit myšlenky a zapomenout na starosti.',
    screenshot: MEDIA.waMarketa,
    timestamp: 'WhatsApp · 9:16',
  },
  {
    id: 'ivana',
    author: 'Ivana',
    context: 'Účastnice celoročních kurzů',
    quote:
      'Martine, jako téměř 60letý taneční veterán Vám chci poděkovat za rok strávený v rytmu latiny. Moc děkuji za to, jak lekce vedete, jak dokážete strhnout dav tančících víl, které si našly čas pro sebe. Díky za jednoduchost choreografií — já si vždy odpočinula, vypla hlavu a nechala se hudbou provázet. Byl to skvělý rok. Na podzim opět... na tančenou!',
    screenshot: MEDIA.waIvana,
    timestamp: 'WhatsApp · 8:47',
  },
  {
    id: 'alena',
    author: 'Alena',
    context: 'Účastnice kurzu Latino Ladies',
    quote: 'Souhlas, bylo to fakt boží. Brala bych to aspoň 2× týdně!',
    screenshot: MEDIA.waAlena,
    timestamp: 'WhatsApp · 21:34',
  },
  {
    id: 'ucastnice',
    author: 'Účastnice kurzu',
    context: 'Po první lekci Latino Ladies',
    quote: 'Luxusní, moc děkuji, byla to paráda, už se těším na další lekci!',
    screenshot: MEDIA.waShort1,
    timestamp: 'WhatsApp · 21:28',
  },
];

export const DRESS_CODE_DEFAULT = [
  'Volba oblečení je zcela na vás. Doporučujeme cokoli pohodlného a volného.',
  'Je důležité, abyste se cítily dobře. Speciální taneční boty nejsou podmínkou.',
];

export const COURSES: CoursePageData[] = [
  {
    slug: '/latino-ladies-olomouc',
    city: 'Olomouc',
    navLabel: 'Olomouc',
    title: 'Latino Ladies Olomouc',
    category: 'kurz',
    seasonLabel: 'Podzimní kurz 2026',
    subtitle:
      'Vyhraďte si čas jen pro sebe a přijďte si zatančit na novém podzimním tanečním kurzu pro ženy. Kurz je vhodný pro všechny věkové kategorie, a ať už jste úplná začátečnice nebo mírně pokročilá, určitě si skvěle zatančíte.',
    venueName: 'ZŠ Holečkova 10',
    venueAddress: 'ZŠ Holečkova 10, 779 00 Olomouc',
    scheduleSummary: 'Každou středu · 19:10 – 20:00',
    dayAndTime: 'každou středu (19:10 – 20:00)',
    durationNote: '50 minut plných tance a zábavy',
    startDate: 'Začínáme už 7. 10. 2026',
    availability: 'few-spots',
    availabilityLabel: 'Pár volných míst',
    priceLabel: 'Cena za 10 tanečních lekcí',
    priceAmount: '2 250 Kč',
    bankAccount: '322159911/0300',
    bankNote:
      'Do poznámek nezapomeňte uvést své jméno a příjmení. A to i v případě platby přes QR kód. (Pokud neplatíte přes QR, je potřeba uvést celé číslo účtu včetně případného předčíslí.)',
    qrImage: MEDIA.qr2250,
    qrCaption: 'QR platba ČSOB · 2 250 Kč · 322159911/0300',
    lessons: [
      { number: '1. lekce', title: 'Salsa', date: '7. 10.' },
      { number: '2. lekce', title: 'Cha Cha', date: '14. 10.' },
      { number: '3. lekce', title: 'Opakování + technika', date: '21. 10.' },
      { title: 'Volno (státní svátek)', date: '28. 10.', isBreak: true },
      { number: '4. lekce', title: 'Samba', date: '4. 11.' },
      { number: '5. lekce', title: 'Bachata', date: '11. 11.' },
      { number: '6. lekce', title: 'Opakování + technika', date: '18. 11.' },
      { number: '7. lekce', title: 'Jive', date: '25. 11.' },
      { number: '8. lekce', title: 'Rumba', date: '2. 12.' },
      { number: '9. lekce', title: 'Opakování + technika', date: '9. 12.' },
      { number: '10. lekce', title: 'Vánoční lekce – Latino Mix', date: '16. 12.', isSpecial: true },
    ],
    dressCode: DRESS_CODE_DEFAULT,
    capacityWarning: 'POZOR! Kapacita tanečního kurzu je omezena.',
    registrationUrl:
      'https://docs.google.com/forms/d/e/1FAIpQLSdeE8yu8ytWIgn28PRGRQ6r0eczECJPUgTFvTTPYJUYXyClyQ/viewform?usp=preview',
    registrationLabel: 'Přihlásit se do Olomouce',
    lecturerIds: ['martin', 'barbora'],
    heroImage: MEDIA.ballroomApplause,
    galleryImages: [
      GALLERY_PHOTOS[4],
      GALLERY_PHOTOS[2],
      GALLERY_PHOTOS[3],
      GALLERY_PHOTOS[1],
    ],
    showTestimonials: true,
  },
  {
    slug: '/latino-ladies-urcice',
    city: 'Určice',
    navLabel: 'Určice',
    title: 'Latino Ladies Určice',
    category: 'kurz',
    seasonLabel: 'Podzimní kurz 2026',
    subtitle:
      'Vyhraďte si čas jen pro sebe a přijďte si zatančit na novém podzimním tanečním kurzu pro ženy. Kurz je vhodný pro všechny věkové kategorie, a ať už jste úplná začátečnice nebo mírně pokročilá, určitě si skvěle zatančíte.',
    venueName: 'Sokolovna Určice',
    venueAddress: 'Sokolovna Určice',
    scheduleSummary: 'Každé úterý · 17:50 – 18:40',
    dayAndTime: 'každé úterý (17:50 – 18:40)',
    durationNote: '50 minut plných tance a zábavy',
    startDate: 'Začínáme už 6. 10. 2026',
    availability: 'few-spots',
    availabilityLabel: 'Pár volných míst',
    priceLabel: 'Cena za 9 tanečních lekcí',
    priceAmount: '1 999 Kč',
    bankAccount: '322159911/0300',
    bankNote:
      'Do poznámek nezapomeňte uvést své jméno a příjmení. A to i v případě platby přes QR kód.',
    qrImage: MEDIA.qr1999,
    qrCaption: 'QR platba ČSOB · 1 999 Kč · 322159911/0300',
    lessons: [
      { number: '1. lekce', title: 'Salsa', date: '6. 10.' },
      { number: '2. lekce', title: 'Cha Cha', date: '13. 10.' },
      { number: '3. lekce', title: 'Opakování + technika', date: '20. 10.' },
      { number: '4. lekce', title: 'Samba', date: '27. 10.' },
      { number: '5. lekce', title: 'Bachata', date: '3. 11.' },
      { number: '6. lekce', title: 'Opakování + technika', date: '10. 11.' },
      { title: 'Volno (státní svátek)', date: '17. 11.', isBreak: true },
      { number: '7. lekce', title: 'Jive', date: '24. 11.' },
      { number: '8. lekce', title: 'Rumba', date: '1. 12.' },
      { number: '9. lekce', title: 'Opakování + technika', date: '8. 12.' },
    ],
    dressCode: DRESS_CODE_DEFAULT,
    capacityWarning: 'POZOR! Kapacita tanečního kurzu je omezena.',
    registrationUrl:
      'https://docs.google.com/forms/d/e/1FAIpQLSeS5HoDGb7e6ZoCTTDG6SI0zxOTpqoINkofRyfNUhnyrLF8hg/viewform?usp=preview',
    registrationLabel: 'Přihlásit se do Určic',
    lecturerIds: ['martin'],
    heroImage: MEDIA.ballroomSmile,
    galleryImages: [
      GALLERY_PHOTOS[4],
      GALLERY_PHOTOS[2],
      GALLERY_PHOTOS[3],
      GALLERY_PHOTOS[1],
    ],
    showTestimonials: true,
  },
  {
    slug: '/latino-ladies-prostejov',
    city: 'Prostějov',
    navLabel: 'Prostějov',
    title: 'Latino Ladies Prostějov',
    category: 'kurz',
    seasonLabel: 'Podzimní kurz 2026',
    subtitle:
      'Vyhraďte si čas jen pro sebe a přijďte si zatančit na novém podzimním tanečním kurzu pro ženy. Kurz je vhodný pro všechny věkové kategorie, a ať už jste úplná začátečnice nebo mírně pokročilá, určitě si skvěle zatančíte.',
    venueName: 'DDM Sportcentrum Prostějov',
    venueAddress: 'DDM Sportcentrum, Olympijská 4, Prostějov',
    scheduleSummary: 'Každé úterý · 19:20 – 20:10',
    dayAndTime: 'každé úterý (19:20 – 20:10)',
    durationNote: '50 minut plných tance a zábavy',
    startDate: 'Začínáme už 6. 10. 2026',
    availability: 'full',
    availabilityLabel: 'Kapacita obsazena',
    priceLabel: 'Cena za 10 tanečních lekcí',
    priceAmount: '2 250 Kč',
    bankAccount: '322159911/0300',
    bankNote:
      'Do poznámek nezapomeňte uvést své jméno a příjmení. A to i v případě platby přes QR kód.',
    qrImage: MEDIA.qr2250,
    qrCaption: 'QR platba ČSOB · 2 250 Kč · 322159911/0300',
    lessons: [
      { number: '1. lekce', title: 'Salsa', date: '6. 10.' },
      { number: '2. lekce', title: 'Cha Cha', date: '13. 10.' },
      { number: '3. lekce', title: 'Opakování + technika', date: '20. 10.' },
      { number: '4. lekce', title: 'Samba', date: '27. 10.' },
      { number: '5. lekce', title: 'Bachata', date: '3. 11.' },
      { number: '6. lekce', title: 'Opakování + technika', date: '10. 11.' },
      { title: 'Volno (státní svátek)', date: '17. 11.', isBreak: true },
      { number: '7. lekce', title: 'Jive', date: '24. 11.' },
      { number: '8. lekce', title: 'Rumba', date: '1. 12.' },
      { number: '9. lekce', title: 'Opakování + technika', date: '8. 12.' },
      { number: '10. lekce', title: 'Vánoční lekce – Latino Mix', date: '15. 12.', isSpecial: true },
    ],
    dressCode: DRESS_CODE_DEFAULT,
    capacityWarning: 'POZOR! Kapacita tohoto kurzu je aktuálně obsazena — můžete se přihlásit jako náhradnice nebo zkusit blízké Určice.',
    registrationUrl:
      'https://docs.google.com/forms/d/e/1FAIpQLSdC6LELG1221j3BluJEchjqy7MX9eOx20giojBynfjAWNxkAA/viewform?usp=preview',
    registrationLabel: 'Přihlásit se (náhradnice)',
    lecturerIds: ['martin'],
    heroImage: MEDIA.ballroomLaugh,
    galleryImages: [
      GALLERY_PHOTOS[4],
      GALLERY_PHOTOS[2],
      GALLERY_PHOTOS[3],
      GALLERY_PHOTOS[1],
    ],
    showTestimonials: true,
  },
  {
    slug: '/latino-ladies-vyskov',
    city: 'Vyškov',
    navLabel: 'Vyškov',
    title: 'Latino Ladies Vyškov',
    category: 'kurz',
    seasonLabel: 'Podzimní kurz 2026',
    subtitle:
      'Vyhraďte si čas jen pro sebe a přijďte si zatančit na novém podzimním tanečním kurzu pro ženy. Kurz je vhodný pro všechny věkové kategorie, a ať už jste úplná začátečnice nebo mírně pokročilá, určitě si skvěle zatančíte.',
    venueName: 'Squash-Vyškov',
    venueAddress: 'Squash-Vyškov, Havlíčkova 751/3, Vyškov, 682 01',
    scheduleSummary: 'Každé pondělí · 19:20 – 20:10',
    dayAndTime: 'každé pondělí (19:20 – 20:10)',
    durationNote: '50 minut plných tance a zábavy',
    startDate: 'Začínáme už 5. 10. 2026',
    availability: 'full',
    availabilityLabel: 'Kapacita obsazena',
    priceLabel: 'Cena za 10 tanečních lekcí',
    priceAmount: '2 250 Kč',
    bankAccount: '322159911/0300',
    bankNote:
      'Do poznámek nezapomeňte uvést své jméno a příjmení. A to i v případě platby přes QR kód.',
    qrImage: MEDIA.qr2250,
    qrCaption: 'QR platba ČSOB · 2 250 Kč · 322159911/0300',
    lessons: [
      { number: '1. lekce', title: 'Salsa', date: '5. 10.' },
      { number: '2. lekce', title: 'Cha Cha', date: '12. 10.' },
      { number: '3. lekce', title: 'Opakování + technika', date: '19. 10.' },
      { number: '4. lekce', title: 'Samba', date: '26. 10.' },
      { number: '5. lekce', title: 'Bachata', date: '2. 11.' },
      { number: '6. lekce', title: 'Opakování + technika', date: '9. 11.' },
      { title: 'Volno (před státním svátkem)', date: '16. 11.', isBreak: true },
      { number: '7. lekce', title: 'Jive', date: '23. 11.' },
      { number: '8. lekce', title: 'Rumba', date: '30. 11.' },
      { number: '9. lekce', title: 'Opakování + technika', date: '7. 12.' },
      { number: '10. lekce', title: 'Vánoční lekce – Latino Mix', date: '14. 12.', isSpecial: true },
    ],
    dressCode: DRESS_CODE_DEFAULT,
    capacityWarning: 'POZOR! Kapacita tohoto kurzu je aktuálně obsazena — můžete se zapsat přes přihlášku mezi náhradnice.',
    registrationUrl:
      'https://docs.google.com/forms/d/e/1FAIpQLScXz00HBZQIPAayXO4ypqfdoGsx0KiSyrC-K3rMvCx1y5hBXA/viewform?usp=preview',
    registrationLabel: 'Přihlásit se (náhradnice)',
    lecturerIds: ['martin'],
    heroImage: MEDIA.ballroomGroup,
    galleryImages: [
      GALLERY_PHOTOS[4],
      GALLERY_PHOTOS[2],
      GALLERY_PHOTOS[3],
      GALLERY_PHOTOS[1],
    ],
    showTestimonials: true,
  },
  {
    slug: '/latino-ladies-prerov',
    city: 'Přerov',
    navLabel: 'Přerov',
    title: 'Latino Ladies Přerov',
    category: 'special',
    seasonLabel: 'Taneční večer',
    subtitle:
      'Vyhraďte si čas jen pro sebe a přijďte si zatančit jeden taneční večer. Zasloužíte si to!',
    highlights: [
      'Jeden večer jen pro Vás',
      'Dvě protančené hodiny',
      'Spousta energie a latinských rytmů',
      'Nepotřebujete partnera',
    ],
    venueName: 'Klub Teplo Přerov',
    venueAddress: 'Klub Teplo, Horní nám. 9, Přerov',
    scheduleSummary: 'Neděle 14. 6. · 18:00 – 20:00',
    dayAndTime: 'neděle 14. 6. od 18:00 do 20:00',
    durationNote: '2 × 50 minut plných tance a zábavy',
    startDate: 'Neděle 14. 6.',
    availability: 'open',
    availabilityLabel: 'Volná místa',
    priceLabel: 'Cena za taneční večer',
    priceAmount: '490 Kč',
    bankAccount: '115-3593000287/0100',
    bankNote:
      'Do poznámek nezapomeňte uvést své jméno a příjmení. A to i v případě platby přes QR kód. Pokud neplatíte přes QR, je potřeba uvést celé číslo účtu včetně předčíslí!',
    qrImage: MEDIA.qr490Prerov,
    qrCaption: 'QR platba KB · 490 Kč · 115-3593000287/0100',
    lessons: [
      { number: '1. lekce', title: 'Samba', date: '50 min' },
      { number: '2. lekce', title: 'Bachata', date: '50 min' },
    ],
    dressCode: DRESS_CODE_DEFAULT,
    capacityWarning: 'POZOR! Kapacita tanečního večera je omezena.',
    registrationUrl:
      'https://docs.google.com/forms/d/e/1FAIpQLScbkRmwgE0zgXRP6quefl4uEZojaYvudK47Z1Go0TnLsXz3vg/viewform?usp=preview',
    registrationLabel: 'Přihlásit se do Přerova',
    lecturerIds: ['martin'],
    heroImage: MEDIA.ballroomApplause,
    galleryImages: [
      GALLERY_PHOTOS[4],
      GALLERY_PHOTOS[2],
      GALLERY_PHOTOS[3],
      GALLERY_PHOTOS[1],
    ],
    showTestimonials: true,
    isMartinColorPortrait: true,
  },
  {
    slug: '/tanecniodpolednepv',
    city: 'Prostějov · Speciál',
    navLabel: 'Taneční odpoledne PV',
    title: 'Taneční odpoledne SPECIÁL — Prostějov',
    category: 'special',
    seasonLabel: 'Speciální akce · 17. 8.',
    subtitle:
      'Letní taneční odpoledne pro jednotlivce v Prostějově — dvě energické lekce Samby a Bachaty pro mírně pokročilé zakončené společným posezením na terase.',
    venueName: 'Taneční sál DDM Sportcentrum',
    venueAddress: 'Taneční sál DDM Sportcentrum, Olympijská 4, Prostějov',
    scheduleSummary: '17. 8. · 18:00 – 21:00',
    dayAndTime: '17. 8. (18:00 – 21:00)',
    durationNote: '2 × 45 min lekce + občerstvení a terasa',
    startDate: 'Termín: 17. 8.',
    availability: 'open',
    availabilityLabel: 'Kapacita 35 míst',
    priceLabel: 'Cena za kompletní taneční odpoledne',
    priceAmount: '490 Kč',
    bankAccount: '115-3593000287/0100',
    bankNote:
      'Platbu tanečního odpoledne posílejte na číslo účtu 115-3593000287/0100, nebo můžete využít QR kód. Ke každé platbě nezapomeňte uvést své jméno + příjmení.',
    qrImage: MEDIA.qr490Prostejov,
    qrCaption: 'QR platba KB · 490 Kč · 115-3593000287/0100',
    timeline: [
      { time: '18:00 – 18:30', label: 'Prezence, voda a mini ovocné občerstvení' },
      { time: '18:30 – 19:15', label: '1. taneční lekce — Samba (mírně pokročilí)' },
      { time: '19:15 – 19:30', label: 'Krátká přestávka na vydechnutí' },
      { time: '19:30 – 20:15', label: '2. taneční lekce — Bachata (mírně pokročilí)' },
      { time: '20:15 – 21:00', label: 'Dobrovolné společné posezení na terase DDM Sportcentra' },
    ],
    howItWorks: [
      'Taneční odpoledne je pro jednotlivce, takže nepotřebujete partnera ani partnerku.',
      'Nejprve se společně přivítáme, pro každého tanečníka bude připravena voda + malé ovocné občerstvení.',
      'Poté následuje první lekce Samby (lekce bude pro mírně pokročilé).',
      'Po Sambě si dáme krátkou přestávku na vydechnutí.',
      'Následuje druhá taneční lekce Bachata (lekce bude taktéž pro mírně pokročilé).',
      'Po druhé lekci bude dobrovolné společné posezení na terase DDM Sportcentra.',
    ],
    dressCode: DRESS_CODE_DEFAULT,
    capacityWarning: 'POZOR! Kapacita je omezena pouze na 35 míst.',
    registrationUrl:
      'https://docs.google.com/forms/d/e/1FAIpQLSdWAZ6hdfoXwuj7C88zt-xvo-lpvTgitcvXZrmYL8vyu5kHBg/viewform?usp=dialog',
    registrationLabel: 'Přihlásit se na Taneční odpoledne',
    lecturerIds: ['martin'],
    heroImage: MEDIA.ballroomSmile,
    galleryImages: [
      GALLERY_PHOTOS[2],
      GALLERY_PHOTOS[0],
      GALLERY_PHOTOS[3],
      GALLERY_PHOTOS[1],
    ],
    showTestimonials: false,
  },
  {
    slug: '/tanecnilekcezdarma',
    city: 'Olomouc · Ukázková lekce',
    navLabel: 'Lekce ZDARMA',
    title: 'Taneční lekce ZDARMA',
    category: 'special',
    seasonLabel: 'Ukázková akce · Olomouc',
    subtitle:
      'Ano, přesně tak! 1. Stačí se jen přihlásit. 2. Přijít si zatancovat Salsu nebo Cha Chu bez jakýchkoli závazků.',
    venueName: 'Taneční sál TK Olymp',
    venueAddress: 'Taneční sál TK Olymp – ZŠ Holečkova 10, Olomouc',
    scheduleSummary: 'Úterý 24. 1. a středa 25. 1. 2023',
    dayAndTime: 'úterý 24. 1. 2023 a středa 25. 1. 2023',
    durationNote: '40 minut · Salsa nebo Cha Cha',
    startDate: '24. a 25. 1. 2023',
    availability: 'archive',
    availabilityLabel: 'Ukázkový termín (archivní podstránka)',
    priceLabel: 'Vstupné na ukázkovou lekci',
    priceAmount: 'Zdarma',
    freeGroups: [
      {
        day: 'Úterý 24. 1.',
        groups: [
          { label: 'Úterní skupina', time: '18:15 – 18:55', spotsText: 'volných 1 z 30', isFull: false },
        ],
      },
      {
        day: 'Středa 25. 1.',
        groups: [
          { label: '1. skupina', time: '17:50 – 18:30', spotsText: 'volných 0 z 30', isFull: true },
          { label: '2. skupina', time: '18:30 – 19:10', spotsText: 'volných 2 z 30', isFull: false },
        ],
      },
    ],
    dressCode: DRESS_CODE_DEFAULT,
    capacityWarning:
      'POZOR! Kapacita je omezena! Každý účastník se může přihlásit pouze na jednu skupinu lekce ZDARMA.',
    registrationUrl:
      'https://docs.google.com/forms/d/e/1FAIpQLSfDTdbs6OI3RBkhGINb8-_ezfBAKaDiRKLfNfm4KwGB23XrXQ/viewform',
    registrationLabel: 'Přihlásit se na lekci ZDARMA',
    lecturerIds: ['martin'],
    heroImage: MEDIA.heroMain,
    galleryImages: [
      GALLERY_PHOTOS[0],
      GALLERY_PHOTOS[1],
      GALLERY_PHOTOS[2],
      GALLERY_PHOTOS[3],
    ],
    showTestimonials: false,
  },
];

export function getCourseByPath(path: string): CoursePageData | undefined {
  const normalized = path.replace(/\/+$/, '') || '/';
  return COURSES.find((c) => c.slug === normalized);
}

export const DANCE_STYLES = [
  {
    number: '01',
    name: 'Salsa',
    description: 'Temperamentní kubánský rytmus, který vás okamžitě nabije energií a uvolní celé tělo.',
  },
  {
    number: '02',
    name: 'Cha Cha',
    description: 'Hravý a přesný latinskoamerický tanec s jasným rytmem, ideální i pro úplné začátečnice.',
  },
  {
    number: '03',
    name: 'Samba',
    description: 'Brazilský karnevalový náboj, plynulý pohyb boků a radostná choreografie, která vykouzlí úsměv.',
  },
  {
    number: '04',
    name: 'Bachata',
    description: 'Smyslný a melodický dominikánský tanec s jednoduchým základním krokem a nádhernou hudbou.',
  },
  {
    number: '05',
    name: 'Jive',
    description: 'Svižný a veselý swingový rytmus, u kterého zapomenete na všechny starosti pracovního dne.',
  },
  {
    number: '06',
    name: 'Rumba',
    description: 'Tanec elegance, ladných pohybů paží a vědomé práce s tělem v pomalejším tempu.',
  },
];
