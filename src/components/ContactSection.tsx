import { FormEvent, useEffect, useState } from 'react';
import { Check, Copy, Send } from 'lucide-react';
import { CONTACT, COURSES } from '../data/siteData';

interface ContactSectionProps {
  defaultTopic?: string;
}

export function ContactSection({ defaultTopic = '' }: ContactSectionProps) {
  const [name, setName] = useState('');
  const [emailOrPhone, setEmailOrPhone] = useState('');
  const [topic, setTopic] = useState(defaultTopic || 'Obecný dotaz');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [copiedField, setCopiedField] = useState<'email' | 'phone' | null>(null);

  useEffect(() => {
    if (defaultTopic) {
      setTopic(defaultTopic);
    }
  }, [defaultTopic]);

  const handleCopy = async (value: string, field: 'email' | 'phone') => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 2000);
    } catch {
      // Clipboard fallback not needed; direct mailto/tel links remain active
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedContact = emailOrPhone.trim();
    const trimmedMessage = message.trim();

    if (trimmedName.length < 2) {
      setError('Zadejte prosím své jméno.');
      return;
    }

    const looksLikeEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedContact);
    const looksLikePhone = /^[+\d\s()-]{9,}$/.test(trimmedContact);
    if (!looksLikeEmail && !looksLikePhone) {
      setError('Zadejte prosím platný e-mail nebo telefonní číslo, abychom vám mohli odpovědět.');
      return;
    }

    if (trimmedMessage.length < 5) {
      setError('Napište prosím krátkou zprávu nebo dotaz.');
      return;
    }

    setError(null);
    setSubmitted(true);
  };

  return (
    <section id="kontakt" className="py-20 sm:py-24 border-t border-[#E6E2DC] bg-[#FAF9F7]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Left info column */}
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-3">
              <p className="text-xs font-medium text-[#7C756E]">Kontakt · Olymp Latino</p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#141211]">
                Nevíte si rady?
              </h2>
              <p className="text-base text-[#57524D] leading-relaxed">
                Napište nám nebo zavolejte, rádi vám poradíme s výběrem kurzu, úrovní obtížnosti
                nebo platbou.
              </p>
            </div>

            <div className="divide-y divide-[#E6E2DC] border-y border-[#E6E2DC]">
              <div className="py-5 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xs text-[#7C756E] mb-1">E-mail</p>
                  <a
                    href={`mailto:${CONTACT.email}`}
                    className="text-base font-semibold text-[#141211] hover:text-[#B81D3A] transition-colors break-all"
                  >
                    {CONTACT.email}
                  </a>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(CONTACT.email, 'email')}
                  aria-label="Zkopírovat e-mail"
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#57524D] hover:text-[#141211] bg-white border border-[#E6E2DC] rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  {copiedField === 'email' ? (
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

              <div className="py-5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-[#7C756E] mb-1">Telefon</p>
                  <a
                    href={`tel:${CONTACT.phoneHref}`}
                    className="text-base font-semibold text-[#141211] hover:text-[#B81D3A] tabular-nums transition-colors"
                  >
                    {CONTACT.phoneDisplay}
                  </a>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(CONTACT.phoneDisplay, 'phone')}
                  aria-label="Zkopírovat telefon"
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#57524D] hover:text-[#141211] bg-white border border-[#E6E2DC] rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  {copiedField === 'phone' ? (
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
            </div>

            <p className="text-xs text-[#7C756E] leading-relaxed">
              Přihlášky do jednotlivých kurzů probíhají přímo přes oficiální registrační formulář na
              detailu konkrétního města.
            </p>
          </div>

          {/* Right inquiry form */}
          <div className="lg:col-span-7 bg-white border border-[#E6E2DC] rounded-xl p-6 sm:p-8">
            {submitted ? (
              <div className="py-8 space-y-4">
                <p className="text-xs font-semibold text-emerald-800">
                  Zpráva připravena k odeslání
                </p>
                <h3 className="font-display text-2xl font-semibold text-[#141211]">
                  Děkujeme za váš dotaz, {name.trim()}
                </h3>
                <p className="text-sm text-[#57524D] leading-relaxed">
                  Váš dotaz k tématu <strong className="text-[#141211]">{topic}</strong> byl
                  zaznamenán. Pokud chcete zprávu ihned otevřít také ve své e-mailové aplikaci pro
                  přímé doručení na {CONTACT.email}, klikněte na tlačítko níže.
                </p>
                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <a
                    href={`mailto:${CONTACT.email}?subject=${encodeURIComponent(
                      `Dotaz Olymp Latino: ${topic}`,
                    )}&body=${encodeURIComponent(
                      `Jméno: ${name.trim()}\nKontakt: ${emailOrPhone.trim()}\nKurz / Téma: ${topic}\n\n${message.trim()}`,
                    )}`}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#B81D3A] hover:bg-[#99152E] rounded-md transition-colors whitespace-nowrap"
                  >
                    <Send className="w-4 h-4" aria-hidden="true" />
                    <span>Odeslat e-mailem</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitted(false);
                      setMessage('');
                    }}
                    className="px-4 py-2.5 text-sm font-medium text-[#57524D] hover:text-[#141211] border border-[#E6E2DC] rounded-md transition-colors whitespace-nowrap"
                  >
                    Napsat další dotaz
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <div className="space-y-1">
                  <h3 className="font-display text-2xl font-semibold text-[#141211]">
                    Rychlý dotaz k kurzům
                  </h3>
                  <p className="text-sm text-[#57524D]">
                    Zeptejte se na volná místa, náhradnickou listinu nebo vhodnost kurzu pro
                    začátečnice.
                  </p>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="px-4 py-3 text-sm font-medium text-[#99152E] bg-[#B81D3A]/8 border border-[#B81D3A]/25 rounded-md"
                  >
                    Chyba: {error}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-xs font-medium text-[#57524D] mb-1.5"
                    >
                      Vaše jméno
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Např. Jana Nováková"
                      required
                      className="w-full px-3.5 py-2.5 text-sm text-[#141211] bg-[#FAF9F7] border border-[#E6E2DC] rounded-md focus:outline-none focus:border-[#141211] transition-colors"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="contact-info"
                      className="block text-xs font-medium text-[#57524D] mb-1.5"
                    >
                      E-mail nebo telefon
                    </label>
                    <input
                      id="contact-info"
                      type="text"
                      value={emailOrPhone}
                      onChange={(e) => setEmailOrPhone(e.target.value)}
                      placeholder="jana@email.cz nebo +420 ..."
                      required
                      className="w-full px-3.5 py-2.5 text-sm text-[#141211] bg-[#FAF9F7] border border-[#E6E2DC] rounded-md focus:outline-none focus:border-[#141211] transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-topic"
                    className="block text-xs font-medium text-[#57524D] mb-1.5"
                  >
                    Kterého kurzu se dotaz týká
                  </label>
                  <select
                    id="contact-topic"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm text-[#141211] bg-[#FAF9F7] border border-[#E6E2DC] rounded-md focus:outline-none focus:border-[#141211] transition-colors"
                  >
                    <option value="Obecný dotaz">Obecný dotaz</option>
                    {COURSES.map((course) => (
                      <option key={course.slug} value={course.title}>
                        {course.title} ({course.availabilityLabel})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-medium text-[#57524D] mb-1.5"
                  >
                    Vaše zpráva
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Dobrý den, zajímala by mě volná místa nebo podrobnosti ke kurzu..."
                    required
                    className="w-full px-3.5 py-2.5 text-sm text-[#141211] bg-[#FAF9F7] border border-[#E6E2DC] rounded-md focus:outline-none focus:border-[#141211] transition-colors resize-y"
                  />
                </div>

                <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <span className="text-xs text-[#7C756E]">
                    Odpovídáme zpravidla do 24 hodin.
                  </span>
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#B81D3A] hover:bg-[#99152E] rounded-md transition-colors duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B81D3A]"
                  >
                    <span>Odeslat dotaz</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
