export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface TrustPillar {
  number: string;
  title: string;
  description: string;
  evidence: string;
}

export interface FirstLessonStep {
  number: string;
  title: string;
  description: string;
}

export interface WeeklyScheduleSlot {
  day: string;
  dayShort: string;
  time: string;
  city: string;
  title: string;
  venue: string;
  slug:
    | '/latino-ladies-vyskov'
    | '/latino-ladies-urcice'
    | '/latino-ladies-prostejov'
    | '/latino-ladies-olomouc'
    | '/latino-ladies-prerov';
  availabilityLabel: string;
  isAvailable: boolean;
  priceAmount: string;
  note: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'partner-zkusenosti',
    question: 'Musím mít tanečního partnera nebo předchozí zkušenosti?',
    answer:
      'Vůbec ne. Kurzy Latino Ladies jsou navržené výhradně pro ženy jako sólový tanec, takže partnera nepotřebujete. Choreografie jsou poskládané tak, aby je zvládla úplná začátečnice a zároveň bavily i mírně pokročilé tanečnice — navíc každou třetí lekci věnujeme opakování a technice.',
  },
  {
    id: 'vek',
    question: 'Pro jaký věk jsou kurzy Latino Ladies vhodné?',
    answer:
      'Kurz je otevřený pro všechny věkové kategorie. Na parketu se přirozeně potkávají mladé ženy, maminky, které si přišly na hodinu vyčistit hlavu, i dámy kolem šedesátky, které tanec nabíjí energií. Důležitá je chuť se hýbat, ne věk v občance.',
  },
  {
    id: 'obleceni-boty',
    question: 'Co si vzít na sebe a potřebuji speciální taneční boty?',
    answer:
      'Volba oblečení je zcela na vás — doporučujeme cokoli pohodlného a volného, v čem se cítíte dobře (například legíny, tričko nebo tílko). Speciální taneční boty nejsou podmínkou, bohatě stačí čistá sportovní obuv s nebarvící podrážkou nebo pohodlné tenisky do sálu. Nezapomeňte si láhev s vodou.',
  },
  {
    id: 'prihlaseni-platba',
    question: 'Jak probíhá přihlášení a platba za kurz?',
    answer:
      'Na detailu vybraného města vyplníte krátkou online přihlášku a uhradíte kurzovné bankovním převodem nebo přes připravený QR kód (u podzimních kurzů na účet 322159911/0300, u speciálních večerů na 115-3593000287/0100). Do poznámky pro příjemce vždy uveďte své jméno a příjmení — a to i při platbě přes QR kód.',
  },
  {
    id: 'vynechana-lekce',
    question: 'Co když některou lekci nestihnu nebo se zdržím v práci?',
    answer:
      'Nemusíte mít strach, že vám uteče celý kurz. Každý týden se tančí jiný latinský styl a každá třetí lekce je vyhrazená přímo pro opakování a upevnění techniky, takže se bez problémů chytíte i po absenci.',
  },
  {
    id: 'plna-kapacita',
    question: 'Kurz v mém městě má obsazenou kapacitu — má smysl se ozvat?',
    answer:
      'Ano. Přes přihlášku nebo kontaktní formulář se můžete zapsat mezi náhradnice pro případ uvolnění místa, případně vám rádi doporučíme nejbližší volný kurz v okolí — například z Prostějova jsou Určice jen pár minut jízdy a probíhají rovněž v úterý.',
  },
  {
    id: 'rozdil-kurz-vecer',
    question: 'Jaký je rozdíl mezi podzimním kurzem a speciální taneční akcí?',
    answer:
      'Podzimní kurz zahrnuje 9 až 10 pravidelných týdenních lekcí (50 minut), během kterých postupně projdete Salsu, Cha Chu, Sambu, Bachatu, Jive i Rumbu včetně vánočního Latino Mixu. Speciální akce (jako taneční večer v Přerově nebo Taneční odpoledne v Prostějově) jsou jednorázová setkání se dvěma lekcemi v jeden den za 490 Kč — skvělá volba na vyzkoušení atmosféry.',
  },
];

export const TRUST_PILLARS: TrustPillar[] = [
  {
    number: '01',
    title: 'Profesionální vedení mezinárodní třídy',
    description:
      'Kurzy vede Martin Matýsek, profesionální tanečník mezinárodní třídy a vedoucí taneční školy Olymp Dance. V Olomouci lekce spoluvytváří Barbora Matýsková, aktivní tanečnice a studentka FTK UP.',
    evidence: 'Ověřená odbornost lektorů',
  },
  {
    number: '02',
    title: 'Choreografie bez stresu pro každou ženu',
    description:
      'Kroky vysvětlujeme lidsky, s humorem a bez složité terminologie. Každá třetí lekce slouží k opakování a technice, takže se neztratí ani úplná začátečnice.',
    evidence: 'Potvrzeno v recenzích účastnic',
  },
  {
    number: '03',
    title: 'Žádné skryté poplatky a jasná organizace',
    description:
      'Přesný rozpis termínů včetně státních svátků, konkrétní cena kurzu, číslo účtu i připravený QR kód pro okamžitou platbu vidíte přehledně ještě před přihlášením.',
    evidence: '100% transparentní podmínky',
  },
  {
    number: '04',
    title: 'Zázemí zavedené značky Olymp',
    description:
      'Olymp Latino navazuje na mnohaletou práci Tanečního klubu Olymp Olomouc a dětských kroužků Olymp Dance, díky čemuž máte jistotu stabilních sálů i profesionální atmosféry.',
    evidence: 'Dlouhodobá tradice na Moravě',
  },
];

export const FIRST_LESSON_STEPS: FirstLessonStep[] = [
  {
    number: '01',
    title: 'Přijďte 10 minut předem v pohodlném oblečení',
    description:
      'Vezměte si jen pohodlné sportovní oblečení, čisté tenisky a láhev s vodou. Žádné taneční podpatky ani partnera nepotřebujete.',
  },
  {
    number: '02',
    title: '50 minut krok za krokem v přátelském tempu',
    description:
      'Začneme krátkým zahřátím a rozhýbáním do hudby, pak postupně rozebereme základní kroky Salsy, Cha Chy či Bachaty a spojíme je do jednoduché choreografie.',
  },
  {
    number: '03',
    title: 'Odcházíte s čistou hlavou a úsměvem',
    description:
      'V sále panuje uvolněná, podporující nálada. Nikdo nikoho nehodnotí — jde čistě o radost z pohybu a hodinu, která patří jen vám.',
  },
];

export const WEEKLY_SCHEDULE: WeeklyScheduleSlot[] = [
  {
    day: 'Pondělí',
    dayShort: 'Po',
    time: '19:20 – 20:10',
    city: 'Vyškov',
    title: 'Latino Ladies Vyškov',
    venue: 'Squash-Vyškov, Havlíčkova 751/3',
    slug: '/latino-ladies-vyskov',
    availabilityLabel: 'Kapacita obsazena',
    isAvailable: false,
    priceAmount: '2 250 Kč',
    note: '10 lekcí · od 5. 10. 2026',
  },
  {
    day: 'Úterý',
    dayShort: 'Út',
    time: '17:50 – 18:40',
    city: 'Určice',
    title: 'Latino Ladies Určice',
    venue: 'Sokolovna Určice',
    slug: '/latino-ladies-urcice',
    availabilityLabel: 'Pár volných míst',
    isAvailable: true,
    priceAmount: '1 999 Kč',
    note: '9 lekcí · od 6. 10. 2026',
  },
  {
    day: 'Úterý',
    dayShort: 'Út',
    time: '19:20 – 20:10',
    city: 'Prostějov',
    title: 'Latino Ladies Prostějov',
    venue: 'DDM Sportcentrum, Olympijská 4',
    slug: '/latino-ladies-prostejov',
    availabilityLabel: 'Kapacita obsazena',
    isAvailable: false,
    priceAmount: '2 250 Kč',
    note: '10 lekcí · od 6. 10. 2026',
  },
  {
    day: 'Středa',
    dayShort: 'St',
    time: '19:10 – 20:00',
    city: 'Olomouc',
    title: 'Latino Ladies Olomouc',
    venue: 'ZŠ Holečkova 10, Olomouc',
    slug: '/latino-ladies-olomouc',
    availabilityLabel: 'Pár volných míst',
    isAvailable: true,
    priceAmount: '2 250 Kč',
    note: '10 lekcí · od 7. 10. 2026',
  },
  {
    day: 'Neděle',
    dayShort: 'Ne',
    time: '18:00 – 20:00',
    city: 'Přerov',
    title: 'Latino Ladies Přerov (taneční večer)',
    venue: 'Klub Teplo, Horní nám. 9',
    slug: '/latino-ladies-prerov',
    availabilityLabel: 'Volná místa',
    isAvailable: true,
    priceAmount: '490 Kč',
    note: 'Speciální večer 14. 6. · 2 × 50 min',
  },
];

export const LAST_UPDATED_LABEL = 'Říjen 2026';
