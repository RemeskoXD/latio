import { FormEvent, useEffect, useState } from 'react';
import { ArrowLeft, Check, Eye, EyeOff, KeyRound, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { FIREBASE_PROJECT_ID } from '../lib/firebase';
import { MEDIA, RoutePath } from '../data/siteData';
import { ResilientImage } from './ResilientImage';

interface AuthPageProps {
  initialMode?: 'login' | 'register';
  onNavigate: (path: RoutePath, hash?: string) => void;
}

function translateFirebaseAuthError(err: unknown): { message: string; needsProviderHint?: boolean } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('auth/operation-not-allowed')) {
    return {
      message:
        'Registrace e-mailem a heslem zatím není zapnutá v nastavení Firebase projektu. Zapněte prosím metodu „Email/Password“ ve Firebase Console (Authentication → Sign-in method), nebo se rovnou přihlaste přes Google.',
      needsProviderHint: true,
    };
  }
  if (raw.includes('auth/email-already-in-use')) {
    return { message: 'Účet s tímto e-mailem už existuje. Přepněte prosím na Přihlášení.' };
  }
  if (raw.includes('auth/invalid-email')) {
    return { message: 'Zadejte prosím platnou e-mailovou adresu.' };
  }
  if (raw.includes('auth/weak-password')) {
    return { message: 'Heslo je příliš slabé — zvolte prosím alespoň 6 znaků.' };
  }
  if (
    raw.includes('auth/invalid-credential') ||
    raw.includes('auth/wrong-password') ||
    raw.includes('auth/user-not-found')
  ) {
    return { message: 'Nesprávný e-mail nebo heslo. Zkontrolujte prosím zadané údaje.' };
  }
  if (raw.includes('auth/popup-closed-by-user')) {
    return { message: 'Přihlášení přes Google bylo zrušeno.' };
  }
  if (raw.includes('auth/too-many-requests')) {
    return { message: 'Příliš mnoho pokusů. Zkuste to prosím za chvíli znovu.' };
  }
  return { message: 'Nepodařilo se dokončit přihlášení. Zkuste to prosím znovu.' };
}

export function AuthPage({ initialMode = 'register', onNavigate }: AuthPageProps) {
  const {
    firebaseUser,
    isAdmin,
    registerWithEmail,
    loginWithEmail,
    loginWithGoogle,
    sendPasswordReset,
  } = useAuth();

  const [mode, setMode] = useState<'register' | 'login' | 'reset'>(initialMode);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsProviderHint, setNeedsProviderHint] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (firebaseUser) {
      onNavigate(isAdmin ? '/admin' : '/profil');
    }
  }, [firebaseUser, isAdmin, onNavigate]);

  const passwordsMatch = password.length > 0 && password === passwordConfirm;
  const passwordsMismatch = passwordConfirm.length > 0 && password !== passwordConfirm;

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNeedsProviderHint(false);
    setSuccessMsg(null);

    if (firstName.trim().length < 2) {
      setError('Zadejte prosím své jméno.');
      return;
    }
    if (lastName.trim().length < 2) {
      setError('Zadejte prosím své příjmení.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Zadejte prosím platný e-mail.');
      return;
    }
    if (!/^[+\d\s()-]{9,}$/.test(phone.trim())) {
      setError('Zadejte prosím platné telefonní číslo (např. +420 774 090 200).');
      return;
    }
    if (password.length < 6) {
      setError('Heslo musí mít alespoň 6 znaků.');
      return;
    }
    if (password !== passwordConfirm) {
      setError('Hesla se neshodují — zadejte prosím obě hesla úplně stejně.');
      return;
    }

    setSubmitting(true);
    try {
      await registerWithEmail({
        firstName,
        lastName,
        email,
        phone,
        password,
      });
      onNavigate('/profil');
    } catch (err) {
      const parsed = translateFirebaseAuthError(err);
      setError(parsed.message);
      setNeedsProviderHint(Boolean(parsed.needsProviderHint));
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNeedsProviderHint(false);
    setSuccessMsg(null);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Zadejte prosím platný e-mail.');
      return;
    }
    if (!password) {
      setError('Zadejte prosím své heslo.');
      return;
    }

    setSubmitting(true);
    try {
      await loginWithEmail(email, password);
    } catch (err) {
      const parsed = translateFirebaseAuthError(err);
      setError(parsed.message);
      setNeedsProviderHint(Boolean(parsed.needsProviderHint));
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Zadejte prosím e-mail vašeho účtu.');
      return;
    }

    setSubmitting(true);
    try {
      await sendPasswordReset(email);
      setSuccessMsg(
        'Odkaz pro nastavení nového hesla jsme poslali na váš e-mail. Zkontrolujte prosím i složku Spam.',
      );
    } catch (err) {
      const parsed = translateFirebaseAuthError(err);
      setError(parsed.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setNeedsProviderHint(false);
    setSubmitting(true);
    try {
      await loginWithGoogle();
    } catch (err) {
      const parsed = translateFirebaseAuthError(err);
      setError(parsed.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="py-12 sm:py-16 bg-[#FAF9F7]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#57524D] hover:text-[#141211] mb-8 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Zpět na úvodní stránku</span>
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Left editorial intro & photo */}
          <div className="lg:col-span-5 flex flex-col justify-between bg-[#141211] text-[#FAF9F7] rounded-xl overflow-hidden">
            <div className="p-8 space-y-4">
              <p className="text-xs font-medium text-[#FAF9F7]/70">
                Členský portál · Olymp Latino
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold leading-tight text-white">
                Všechny vaše kurzy a platby na jednom místě
              </h1>
              <p className="text-sm text-[#FAF9F7]/80 leading-relaxed">
                Po registraci získáte vlastní profil, kde uvidíte své přihlášené kurzy, termíny
                lekcí, stav úhrady i připravený QR kód k platbě.
              </p>
              <ul className="pt-2 space-y-2 text-sm text-[#FAF9F7]/85">
                <li className="flex items-baseline gap-2.5">
                  <span className="text-xs font-semibold text-[#B81D3A] tabular-nums">01.</span>
                  <span>Rychlé přihlášení na vybraný kurz jedním kliknutím</span>
                </li>
                <li className="flex items-baseline gap-2.5">
                  <span className="text-xs font-semibold text-[#B81D3A] tabular-nums">02.</span>
                  <span>Přehled stavu platby a QR kód vždy po ruce</span>
                </li>
                <li className="flex items-baseline gap-2.5">
                  <span className="text-xs font-semibold text-[#B81D3A] tabular-nums">03.</span>
                  <span>Správa kontaktních údajů a přihlášek odkudkoli</span>
                </li>
              </ul>
            </div>
            <div className="h-56 sm:h-64 overflow-hidden border-t border-white/10">
              <ResilientImage
                src={MEDIA.ballroomSmile}
                alt="Účastnice na lekci Olymp Latino"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* Right Auth Form Card */}
          <div className="lg:col-span-7 bg-white border border-[#E6E2DC] rounded-xl p-6 sm:p-10 flex flex-col justify-center">
            <div className="flex items-center justify-between gap-4 pb-6 border-b border-[#E6E2DC]">
              <div
                role="tablist"
                aria-label="Typ přístupu"
                className="inline-flex items-center p-1 bg-[#F3F1ED] border border-[#E6E2DC] rounded-lg"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'register'}
                  onClick={() => {
                    setMode('register');
                    setError(null);
                    setSuccessMsg(null);
                  }}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    mode === 'register'
                      ? 'bg-white text-[#141211] shadow-xs'
                      : 'text-[#57524D] hover:text-[#141211]'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Registrace</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'login' || mode === 'reset'}
                  onClick={() => {
                    setMode('login');
                    setError(null);
                    setSuccessMsg(null);
                  }}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    mode === 'login' || mode === 'reset'
                      ? 'bg-white text-[#141211] shadow-xs'
                      : 'text-[#57524D] hover:text-[#141211]'
                  }`}
                >
                  <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Přihlášení</span>
                </button>
              </div>
            </div>

            <div className="pt-6 space-y-6">
              {error && (
                <div
                  role="alert"
                  className="p-4 text-sm text-[#99152E] bg-[#B81D3A]/8 border border-[#B81D3A]/25 rounded-lg space-y-2"
                >
                  <p className="font-medium">{error}</p>
                  {needsProviderHint && (
                    <a
                      href={`https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/authentication/providers`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block text-xs font-semibold underline underline-offset-4 hover:text-[#141211]"
                    >
                      Otevřít Firebase Console → Sign-in method
                    </a>
                  )}
                </div>
              )}

              {successMsg && (
                <div
                  role="status"
                  className="p-4 text-sm text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg"
                >
                  {successMsg}
                </div>
              )}

              {mode === 'register' && (
                <form onSubmit={handleRegister} noValidate className="space-y-4">
                  <div className="space-y-1">
                    <h2 className="font-display text-2xl font-semibold text-[#141211]">
                      Vytvořit uživatelský účet
                    </h2>
                    <p className="text-sm text-[#57524D]">
                      Vyplňte své kontaktní údaje a zvolte si heslo (zadejte 2× pro kontrolu).
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="reg-first-name"
                        className="block text-xs font-medium text-[#57524D] mb-1.5"
                      >
                        Jméno *
                      </label>
                      <input
                        id="reg-first-name"
                        type="text"
                        autoComplete="given-name"
                        required
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="Jana"
                        className="w-full px-3.5 py-2.5 text-sm text-[#141211] bg-[#FAF9F7] border border-[#E6E2DC] rounded-md focus:outline-none focus:border-[#141211]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="reg-last-name"
                        className="block text-xs font-medium text-[#57524D] mb-1.5"
                      >
                        Příjmení *
                      </label>
                      <input
                        id="reg-last-name"
                        type="text"
                        autoComplete="family-name"
                        required
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        placeholder="Nováková"
                        className="w-full px-3.5 py-2.5 text-sm text-[#141211] bg-[#FAF9F7] border border-[#E6E2DC] rounded-md focus:outline-none focus:border-[#141211]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="reg-email"
                        className="block text-xs font-medium text-[#57524D] mb-1.5"
                      >
                        E-mail *
                      </label>
                      <input
                        id="reg-email"
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="jana.novakova@email.cz"
                        className="w-full px-3.5 py-2.5 text-sm text-[#141211] bg-[#FAF9F7] border border-[#E6E2DC] rounded-md focus:outline-none focus:border-[#141211]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="reg-phone"
                        className="block text-xs font-medium text-[#57524D] mb-1.5"
                      >
                        Telefon *
                      </label>
                      <input
                        id="reg-phone"
                        type="tel"
                        autoComplete="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+420 777 123 456"
                        className="w-full px-3.5 py-2.5 text-sm text-[#141211] bg-[#FAF9F7] border border-[#E6E2DC] rounded-md focus:outline-none focus:border-[#141211] tabular-nums"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="reg-password"
                        className="block text-xs font-medium text-[#57524D] mb-1.5"
                      >
                        Heslo (min. 6 znaků) *
                      </label>
                      <div className="relative">
                        <input
                          id="reg-password"
                          type={showPasswords ? 'text' : 'password'}
                          autoComplete="new-password"
                          required
                          minLength={6}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full px-3.5 py-2.5 pr-10 text-sm text-[#141211] bg-[#FAF9F7] border border-[#E6E2DC] rounded-md focus:outline-none focus:border-[#141211]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPasswords((v) => !v)}
                          aria-label={showPasswords ? 'Skrýt hesla' : 'Zobrazit hesla'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#7C756E] hover:text-[#141211]"
                        >
                          {showPasswords ? (
                            <EyeOff className="w-4 h-4" aria-hidden="true" />
                          ) : (
                            <Eye className="w-4 h-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label
                        htmlFor="reg-password-confirm"
                        className="block text-xs font-medium text-[#57524D] mb-1.5"
                      >
                        Heslo znovu pro kontrolu *
                      </label>
                      <input
                        id="reg-password-confirm"
                        type={showPasswords ? 'text' : 'password'}
                        autoComplete="new-password"
                        required
                        value={passwordConfirm}
                        onChange={(e) => setPasswordConfirm(e.target.value)}
                        placeholder="••••••••"
                        className={`w-full px-3.5 py-2.5 text-sm text-[#141211] bg-[#FAF9F7] border rounded-md focus:outline-none ${
                          passwordsMismatch
                            ? 'border-[#B81D3A]'
                            : passwordsMatch
                              ? 'border-emerald-600'
                              : 'border-[#E6E2DC] focus:border-[#141211]'
                        }`}
                      />
                    </div>
                  </div>

                  {passwordsMatch && (
                    <p className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-800">
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Hesla se shodují</span>
                    </p>
                  )}
                  {passwordsMismatch && (
                    <p className="text-xs font-medium text-[#B81D3A]">
                      Hesla se zatím neshodují — zkontrolujte prosím oba řádky.
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3.5 px-5 text-sm font-semibold text-white bg-[#B81D3A] hover:bg-[#99152E] disabled:opacity-60 rounded-md transition-colors"
                  >
                    {submitting ? 'Vytvářím účet...' : 'Zaregistrovat se a vstoupit do profilu'}
                  </button>
                </form>
              )}

              {mode === 'login' && (
                <form onSubmit={handleLogin} noValidate className="space-y-4">
                  <div className="space-y-1">
                    <h2 className="font-display text-2xl font-semibold text-[#141211]">
                      Přihlášení do profilu
                    </h2>
                    <p className="text-sm text-[#57524D]">
                      Přihlaste se e-mailem a heslem nebo přes účet Google (platí i pro
                      administrátora).
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="login-email"
                      className="block text-xs font-medium text-[#57524D] mb-1.5"
                    >
                      E-mail
                    </label>
                    <input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="vas@email.cz"
                      className="w-full px-3.5 py-2.5 text-sm text-[#141211] bg-[#FAF9F7] border border-[#E6E2DC] rounded-md focus:outline-none focus:border-[#141211]"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label
                        htmlFor="login-password"
                        className="block text-xs font-medium text-[#57524D]"
                      >
                        Heslo
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setMode('reset');
                          setError(null);
                        }}
                        className="text-xs font-medium text-[#57524D] hover:text-[#B81D3A] transition-colors"
                      >
                        Zapomenuté heslo?
                      </button>
                    </div>
                    <input
                      id="login-password"
                      type={showPasswords ? 'text' : 'password'}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-3.5 py-2.5 text-sm text-[#141211] bg-[#FAF9F7] border border-[#E6E2DC] rounded-md focus:outline-none focus:border-[#141211]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3.5 px-5 text-sm font-semibold text-white bg-[#B81D3A] hover:bg-[#99152E] disabled:opacity-60 rounded-md transition-colors"
                  >
                    {submitting ? 'Přihlašuji...' : 'Přihlásit se'}
                  </button>
                </form>
              )}

              {mode === 'reset' && (
                <form onSubmit={handleReset} noValidate className="space-y-4">
                  <div className="space-y-1">
                    <h2 className="font-display text-2xl font-semibold text-[#141211]">
                      Obnovení hesla
                    </h2>
                    <p className="text-sm text-[#57524D]">
                      Zadejte svůj e-mail a pošleme vám odkaz pro nastavení nového hesla.
                    </p>
                  </div>
                  <div>
                    <label
                      htmlFor="reset-email"
                      className="block text-xs font-medium text-[#57524D] mb-1.5"
                    >
                      E-mail účtu
                    </label>
                    <input
                      id="reset-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="vas@email.cz"
                      className="w-full px-3.5 py-2.5 text-sm text-[#141211] bg-[#FAF9F7] border border-[#E6E2DC] rounded-md focus:outline-none focus:border-[#141211]"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-5 py-3 text-sm font-semibold text-white bg-[#B81D3A] hover:bg-[#99152E] disabled:opacity-60 rounded-md transition-colors"
                    >
                      Odeslat odkaz
                    </button>
                    <button
                      type="button"
                      onClick={() => setMode('login')}
                      className="px-4 py-3 text-sm font-medium text-[#57524D] hover:text-[#141211]"
                    >
                      Zpět na přihlášení
                    </button>
                  </div>
                </form>
              )}

              {/* Google Sign-In Divider */}
              <div className="relative py-1">
                <div className="absolute inset-0 flex items-center" aria-hidden="true">
                  <div className="w-full border-t border-[#E6E2DC]" />
                </div>
                <div className="relative flex justify-center text-xs">
                  <span className="bg-white px-3 text-[#7C756E]">nebo pokračujte jedním kliknutím</span>
                </div>
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={handleGoogle}
                className="w-full py-3 px-4 text-sm font-semibold text-[#141211] bg-[#FAF9F7] hover:bg-[#F3F1ED] border border-[#E6E2DC] rounded-md transition-colors disabled:opacity-60"
              >
                Pokračovat přes účet Google (i pro Administrátora)
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
