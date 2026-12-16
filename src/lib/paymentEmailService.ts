import { User } from 'firebase/auth';
import { CourseDoc, EnrollmentDoc, formatCzk } from './firestoreService';

export interface PaymentEmailResult {
  delivered: boolean;
  provider: 'resend' | 'smtp' | 'none';
  detail?: string;
  recipient: string;
  subject: string;
  textBody: string;
  variableSymbol: string;
}

/**
 * Generates a deterministic 8-digit Czech variable symbol (VS) from enrollmentId
 * so user profile, payment email, and admin roster always display the exact same VS.
 */
export function generateVariableSymbol(enrollmentId: string): string {
  let hash = 2166136261;
  for (let i = 0; i < enrollmentId.length; i++) {
    hash ^= enrollmentId.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const sixDigits = String(Math.abs(hash) % 1000000).padStart(6, '0');
  return `26${sixDigits}`;
}

export function buildPaymentMailtoUrl(params: {
  recipient: string;
  subject: string;
  textBody: string;
}): string {
  const safeEmail = params.recipient.trim();
  return `mailto:${encodeURIComponent(safeEmail)}?subject=${encodeURIComponent(
    params.subject,
  )}&body=${encodeURIComponent(params.textBody)}`;
}

export function buildLocalPaymentOrderPreview(params: {
  enrollment: EnrollmentDoc;
  course?: CourseDoc;
}): { subject: string; textBody: string; variableSymbol: string; bankAccount: string } {
  const variableSymbol = generateVariableSymbol(params.enrollment.id);
  const bankAccount = params.course?.bankAccount || '322159911/0300';
  const bankNote =
    params.course?.bankNote ||
    'Do poznámek nezapomeňte uvést své jméno a příjmení. A to i v případě platby přes QR kód.';
  const isWaitlist = params.enrollment.status === 'waitlist';
  const fullName = `${params.enrollment.userFirstName} ${params.enrollment.userLastName}`.trim();

  const subject = isWaitlist
    ? `Potvrzení zájmu (náhradnice): ${params.enrollment.courseTitle} – Olymp Latino`
    : `Platební příkaz ke kurzu: ${params.enrollment.courseTitle} – Olymp Latino`;

  const textBody = [
    `Dobrý den, ${params.enrollment.userFirstName},`,
    '',
    isWaitlist
      ? `děkujeme za váš zájem o kurz ${params.enrollment.courseTitle} (${params.enrollment.courseSchedule}). Evidujeme vás jako náhradnici.`
      : `děkujeme za vaši přihlášku na kurz ${params.enrollment.courseTitle} (${params.enrollment.courseSchedule}).`,
    '',
    params.enrollment.priceCzk > 0
      ? [
          'PLATEBNÍ ÚDAJE:',
          `• Číslo účtu: ${bankAccount}`,
          `• Částka k úhradě: ${formatCzk(params.enrollment.priceCzk)}`,
          `• Variabilní symbol: ${variableSymbol}`,
          `• Zpráva pro příjemce: ${fullName} – ${params.enrollment.courseTitle}`,
          `• Poznámka: ${bankNote}`,
        ].join('\n')
      : 'Kurz je zdarma — platba není vyžadována.',
    '',
    'Po připsání platby administrátor potvrdí vaši úhradu v systému Olymp Latino.',
    'Těšíme se na vás! Martin Matýsek & tým Olymp Latino',
  ].join('\n');

  return { subject, textBody, variableSymbol, bankAccount };
}

export async function sendPaymentEmailViaApi(params: {
  firebaseUser: User;
  enrollment: EnrollmentDoc;
  course?: CourseDoc;
  type: 'payment_request' | 'payment_confirmed';
}): Promise<PaymentEmailResult> {
  const variableSymbol = generateVariableSymbol(params.enrollment.id);
  const bankAccount = params.course?.bankAccount || '322159911/0300';
  const bankNote =
    params.course?.bankNote ||
    'Do poznámek nezapomeňte uvést své jméno a příjmení. A to i v případě platby přes QR kód.';

  try {
    const idToken = await params.firebaseUser.getIdToken();
    const res = await fetch('/api/send-payment-email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        type: params.type,
        enrollmentId: params.enrollment.id,
        userFirstName: params.enrollment.userFirstName,
        userLastName: params.enrollment.userLastName,
        userEmail: params.enrollment.userEmail,
        userPhone: params.enrollment.userPhone,
        courseTitle: params.enrollment.courseTitle,
        courseCity: params.enrollment.courseCity,
        courseSchedule: params.enrollment.courseSchedule,
        priceCzk: params.enrollment.priceCzk,
        bankAccount,
        bankNote,
        variableSymbol,
        isWaitlist: params.enrollment.status === 'waitlist',
      }),
    });

    if (!res.ok) {
      const preview = buildLocalPaymentOrderPreview({
        enrollment: params.enrollment,
        course: params.course,
      });
      return {
        delivered: false,
        provider: 'none',
        detail: 'Server pro odeslání e-mailu vrátil chybu — platební příkaz zobrazujeme přímo v profilu.',
        recipient: params.enrollment.userEmail,
        subject: preview.subject,
        textBody: preview.textBody,
        variableSymbol: preview.variableSymbol,
      };
    }

    return (await res.json()) as PaymentEmailResult;
  } catch {
    const preview = buildLocalPaymentOrderPreview({
      enrollment: params.enrollment,
      course: params.course,
    });
    return {
      delivered: false,
      provider: 'none',
      detail: 'Platební příkaz byl vygenerován do vašeho profilu.',
      recipient: params.enrollment.userEmail,
      subject: preview.subject,
      textBody: preview.textBody,
      variableSymbol: preview.variableSymbol,
    };
  }
}
