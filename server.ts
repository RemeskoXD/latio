import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import nodemailer from 'nodemailer';
import { createServer as createViteServer } from 'vite';

const PORT = 3000;
const BOOTSTRAP_ADMIN_EMAIL = 'ludvikremesekwork@gmail.com';
const DIST_DIR = path.resolve(process.cwd(), 'dist');

interface FirebaseAppletConfig {
  apiKey?: string;
  projectId?: string;
}

function loadFirebaseApiKey(): string {
  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    const raw = fs.readFileSync(configPath, 'utf-8');
    const parsed = JSON.parse(raw) as FirebaseAppletConfig;
    return typeof parsed.apiKey === 'string' ? parsed.apiKey.trim() : '';
  } catch {
    return '';
  }
}

const FIREBASE_API_KEY = loadFirebaseApiKey();

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeText(value: unknown, maxLen: number, fallback = ''): string {
  if (typeof value !== 'string') return fallback;
  return value.replace(/[\r\n]+/g, ' ').trim().slice(0, maxLen) || fallback;
}

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 160;
}

function formatCzk(amount: number): string {
  if (amount <= 0) return 'Zdarma';
  return `${new Intl.NumberFormat('cs-CZ').format(Math.round(amount))} Kč`;
}

interface VerifiedCaller {
  uid: string;
  email: string;
  emailVerified: boolean;
}

async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedCaller | null> {
  if (!FIREBASE_API_KEY || !idToken || idToken.length > 8192) {
    return null;
  }

  const endpoint = `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(FIREBASE_API_KEY)}`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
  });

  if (!res.ok) {
    return null;
  }

  const data = (await res.json()) as {
    users?: Array<{
      localId?: string;
      email?: string;
      emailVerified?: boolean;
    }>;
  };

  const user = data.users?.[0];
  if (!user?.localId || !user.email) {
    return null;
  }

  return {
    uid: user.localId,
    email: user.email.toLowerCase(),
    emailVerified: Boolean(user.emailVerified),
  };
}

interface OutgoingMail {
  to: string;
  subject: string;
  text: string;
  html: string;
}

async function sendRealEmail(
  mail: OutgoingMail,
): Promise<{ delivered: boolean; provider: 'resend' | 'smtp' | 'none'; detail?: string }> {
  const mailFrom = process.env.MAIL_FROM?.trim() || 'Olymp Latino <olymplatino@gmail.com>';
  const resendKey = process.env.RESEND_API_KEY?.trim();

  if (resendKey) {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: mailFrom,
        to: [mail.to],
        subject: mail.subject,
        text: mail.text,
        html: mail.html,
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      return {
        delivered: false,
        provider: 'resend',
        detail: `Resend vrátil chybu (${res.status}): ${errText.slice(0, 180)}`,
      };
    }

    return { delivered: true, provider: 'resend' };
  }

  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  const smtpPort = Number(process.env.SMTP_PORT) || 587;

  if (smtpHost && smtpUser && smtpPass) {
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    await transporter.sendMail({
      from: mailFrom,
      to: mail.to,
      subject: mail.subject,
      text: mail.text,
      html: mail.html,
    });

    return { delivered: true, provider: 'smtp' };
  }

  return {
    delivered: false,
    provider: 'none',
    detail: 'E-mailová brána (RESEND_API_KEY nebo SMTP) zatím není nastavena v Secrets.',
  };
}

function buildPaymentRequestEmail(payload: {
  firstName: string;
  lastName: string;
  courseTitle: string;
  courseCity: string;
  courseSchedule: string;
  priceCzk: number;
  bankAccount: string;
  bankNote: string;
  variableSymbol: string;
  isWaitlist: boolean;
}): { subject: string; text: string; html: string } {
  const fullName = `${payload.firstName} ${payload.lastName}`.trim();
  const formattedPrice = formatCzk(payload.priceCzk);
  const subject = payload.isWaitlist
    ? `Potvrzení zájmu (náhradnice): ${payload.courseTitle} – Olymp Latino`
    : `Platební příkaz ke kurzu: ${payload.courseTitle} – Olymp Latino`;

  const paymentBlockText =
    payload.priceCzk > 0 && payload.bankAccount
      ? [
          'PLATEBNÍ ÚDAJE PRO DOKONČENÍ REZERVACE:',
          `• Číslo účtu: ${payload.bankAccount}`,
          `• Částka k úhradě: ${formattedPrice}`,
          `• Variabilní symbol: ${payload.variableSymbol}`,
          `• Zpráva pro příjemce: ${fullName} – ${payload.courseTitle}`,
          payload.bankNote ? `• Poznámka: ${payload.bankNote}` : '',
        ]
          .filter(Boolean)
          .join('\n')
      : 'Kurz je zdarma — platba není vyžadována.';

  const text = [
    `Dobrý den, ${payload.firstName},`,
    '',
    payload.isWaitlist
      ? `děkujeme za váš zájem o kurz ${payload.courseTitle} (${payload.courseSchedule}). Evidujeme vás jako náhradnici a ozveme se, jakmile se uvolní místo.`
      : `děkujeme za vaši přihlášku na taneční kurz ${payload.courseTitle} (${payload.courseSchedule}).`,
    '',
    paymentBlockText,
    '',
    'Jakmile platbu zaevidujeme, administrátor potvrdí vaši úhradu a ve vašem profilu na webu Olymp Latino se zobrazí stav „Registrovaná · Zaplaceno · Přihlášená“.',
    '',
    'Těšíme se na vás na parketu!',
    'Martin Matýsek & tým Olymp Latino',
    'Tel.: +420 774 090 200 | E-mail: olymplatino@gmail.com',
  ].join('\n');

  const safeName = escapeHtml(payload.firstName);
  const safeFullName = escapeHtml(fullName);
  const safeTitle = escapeHtml(payload.courseTitle);
  const safeSchedule = escapeHtml(payload.courseSchedule);
  const safeCity = escapeHtml(payload.courseCity);
  const safeAccount = escapeHtml(payload.bankAccount || '322159911/0300');
  const safeVs = escapeHtml(payload.variableSymbol);
  const safePrice = escapeHtml(formattedPrice);
  const safeNote = escapeHtml(payload.bankNote);

  const html = `
  <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background:#FAF9F7; padding:32px 16px; color:#141211;">
    <div style="max-width:580px; margin:0 auto; background:#FFFFFF; border:1px solid #E6E2DC; border-radius:12px; overflow:hidden;">
      <div style="background:#141211; color:#FAF9F7; padding:24px 28px;">
        <p style="margin:0; font-size:12px; letter-spacing:0.04em; opacity:0.75;">OLYMP LATINO · TANEČNÍ KURZY PRO ŽENY</p>
        <h1 style="margin:8px 0 0; font-size:22px; font-weight:600; color:#FFFFFF;">${
          payload.isWaitlist ? 'Potvrzení zájmu (náhradnice)' : 'Platební příkaz ke kurzu'
        }</h1>
      </div>
      <div style="padding:28px;">
        <p style="margin:0 0 14px; font-size:15px; line-height:1.6;">Dobrý den, <strong>${safeName}</strong>,</p>
        <p style="margin:0 0 20px; font-size:15px; line-height:1.6; color:#57524D;">
          ${
            payload.isWaitlist
              ? `děkujeme za váš zájem o kurz <strong style="color:#141211;">${safeTitle}</strong> (${safeCity} · ${safeSchedule}). Evidujeme vás v pořadníku náhradnic.`
              : `děkujeme za vaši přihlášku na kurz <strong style="color:#141211;">${safeTitle}</strong> (${safeCity} · ${safeSchedule}). Níže posíláme platební příkaz pro potvrzení vašeho místa.`
          }
        </p>

        ${
          payload.priceCzk > 0 && payload.bankAccount
            ? `<div style="background:#FAF9F7; border:1px solid #E6E2DC; border-radius:10px; padding:18px 20px; margin:0 0 20px;">
                <p style="margin:0 0 12px; font-size:12px; font-weight:600; color:#B81D3A; text-transform:uppercase; letter-spacing:0.05em;">Platební příkaz</p>
                <table style="width:100%; border-collapse:collapse; font-size:14px;">
                  <tr><td style="padding:5px 0; color:#57524D;">Číslo účtu:</td><td style="padding:5px 0; text-align:right; font-weight:600;">${safeAccount}</td></tr>
                  <tr><td style="padding:5px 0; color:#57524D;">Částka k úhradě:</td><td style="padding:5px 0; text-align:right; font-weight:600;">${safePrice}</td></tr>
                  <tr><td style="padding:5px 0; color:#57524D;">Variabilní symbol:</td><td style="padding:5px 0; text-align:right; font-weight:600;">${safeVs}</td></tr>
                  <tr><td style="padding:5px 0; color:#57524D;">Zpráva pro příjemce:</td><td style="padding:5px 0; text-align:right; font-weight:600;">${safeFullName}</td></tr>
                </table>
                ${safeNote ? `<p style="margin:12px 0 0; font-size:12px; color:#57524D; line-height:1.5;">${safeNote}</p>` : ''}
              </div>`
            : ''
        }

        <p style="margin:0 0 16px; font-size:14px; line-height:1.6; color:#57524D;">
          Po spárování platby potvrdí administrátor vaši úhradu a ve vašem profilu na webu se kurz změní na stav <strong style="color:#065F46;">Zaplaceno · Registrovaná a přihlášená</strong>.
        </p>
        <p style="margin:0; font-size:14px; line-height:1.6; color:#141211;">
          Těšíme se na vás na parketu!<br/>
          <strong>Martin Matýsek &amp; tým Olymp Latino</strong><br/>
          <span style="color:#57524D; font-size:13px;">+420 774 090 200 · olymplatino@gmail.com</span>
        </p>
      </div>
    </div>
  </div>`;

  return { subject, text, html };
}

function buildPaymentConfirmedEmail(payload: {
  firstName: string;
  courseTitle: string;
  courseCity: string;
  courseSchedule: string;
  priceCzk: number;
}): { subject: string; text: string; html: string } {
  const formattedPrice = formatCzk(payload.priceCzk);
  const subject = `Platba potvrzena – jste přihlášena: ${payload.courseTitle} | Olymp Latino`;
  const text = [
    `Dobrý den, ${payload.firstName},`,
    '',
    `potvrzujeme přijetí vaší platby (${formattedPrice}) za kurz ${payload.courseTitle} (${payload.courseCity} · ${payload.courseSchedule}).`,
    'Vaše místo je nyní závazně rezervováno a v profilu máte stav „Registrovaná · Zaplaceno · Přihlášená“.',
    '',
    'Těšíme se na vás na první lekci!',
    'Martin Matýsek & tým Olymp Latino',
  ].join('\n');

  const html = `
  <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background:#FAF9F7; padding:32px 16px; color:#141211;">
    <div style="max-width:580px; margin:0 auto; background:#FFFFFF; border:1px solid #E6E2DC; border-radius:12px; overflow:hidden;">
      <div style="background:#065F46; color:#FFFFFF; padding:24px 28px;">
        <p style="margin:0; font-size:12px; letter-spacing:0.04em; opacity:0.85;">OLYMP LATINO · POTVRZENÍ PLATBY</p>
        <h1 style="margin:8px 0 0; font-size:22px; font-weight:600;">Platba přijata — máte své místo</h1>
      </div>
      <div style="padding:28px;">
        <p style="margin:0 0 14px; font-size:15px;">Dobrý den, <strong>${escapeHtml(payload.firstName)}</strong>,</p>
        <p style="margin:0 0 16px; font-size:15px; line-height:1.6; color:#57524D;">
          potvrzujeme přijetí platby <strong style="color:#141211;">${escapeHtml(formattedPrice)}</strong> za kurz
          <strong style="color:#141211;">${escapeHtml(payload.courseTitle)}</strong> (${escapeHtml(payload.courseCity)} · ${escapeHtml(payload.courseSchedule)}).
        </p>
        <p style="margin:0 0 16px; font-size:14px; line-height:1.6; color:#065F46; font-weight:600;">
          Stav ve vašem profilu: Registrovaná · Zaplaceno · Přihlášená
        </p>
        <p style="margin:0; font-size:14px; color:#141211;">
          Těšíme se na vás na parketu!<br/>
          <strong>Martin Matýsek &amp; tým Olymp Latino</strong>
        </p>
      </div>
    </div>
  </div>`;

  return { subject, text, html };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', true);
  app.use((_req, res, next) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive, nosnippet');
    next();
  });
  app.use(express.json({ limit: '64kb' }));

  app.post('/api/send-payment-email', async (req, res) => {
    try {
      const authHeader = req.headers.authorization || '';
      const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      const caller = await verifyFirebaseIdToken(token);

      if (!caller || !caller.emailVerified) {
        res.status(401).json({ error: 'Pro odeslání e-mailu je vyžadováno ověřené přihlášení.' });
        return;
      }

      const body = (req.body ?? {}) as Record<string, unknown>;
      const type = body.type === 'payment_confirmed' ? 'payment_confirmed' : 'payment_request';
      const userEmail = sanitizeText(body.userEmail, 160).toLowerCase();

      if (!isValidEmail(userEmail)) {
        res.status(400).json({ error: 'Neplatná e-mailová adresa příjemce.' });
        return;
      }

      const isAdminCaller = caller.email === BOOTSTRAP_ADMIN_EMAIL;
      if (type === 'payment_confirmed' && !isAdminCaller) {
        res.status(403).json({ error: 'Potvrzení platby smí odeslat pouze administrátor.' });
        return;
      }
      if (type === 'payment_request' && !isAdminCaller && userEmail !== caller.email) {
        res.status(403).json({ error: 'Platební příkaz lze odeslat pouze na vlastní ověřený e-mail.' });
        return;
      }

      const firstName = sanitizeText(body.userFirstName, 80, 'Tanečnice');
      const lastName = sanitizeText(body.userLastName, 80, '');
      const userPhone = sanitizeText(body.userPhone, 40, '');
      const courseTitle = sanitizeText(body.courseTitle, 140, 'Latino Ladies');
      const courseCity = sanitizeText(body.courseCity, 80, '');
      const courseSchedule = sanitizeText(body.courseSchedule, 120, '');
      const bankAccount = sanitizeText(body.bankAccount, 60, '322159911/0300');
      const bankNote = sanitizeText(body.bankNote, 400, '');
      const variableSymbol = sanitizeText(body.variableSymbol, 20, '20260001').replace(/[^\d]/g, '') || '20260001';
      const priceCzk = Math.min(50000, Math.max(0, Math.round(Number(body.priceCzk) || 0)));
      const isWaitlist = Boolean(body.isWaitlist);

      const composed =
        type === 'payment_confirmed'
          ? buildPaymentConfirmedEmail({
              firstName,
              courseTitle,
              courseCity,
              courseSchedule,
              priceCzk,
            })
          : buildPaymentRequestEmail({
              firstName,
              lastName,
              courseTitle,
              courseCity,
              courseSchedule,
              priceCzk,
              bankAccount,
              bankNote,
              variableSymbol,
              isWaitlist,
            });

      const sendResult = await sendRealEmail({
        to: userEmail,
        subject: composed.subject,
        text: composed.text,
        html: composed.html,
      });

      // If email provider is active and this is a new enrollment, also notify admin
      const adminNotify = process.env.ADMIN_NOTIFY_EMAIL?.trim();
      if (sendResult.delivered && type === 'payment_request' && adminNotify && isValidEmail(adminNotify)) {
        await sendRealEmail({
          to: adminNotify,
          subject: `Nový zájemce o kurz: ${courseTitle} (${firstName} ${lastName})`,
          text: [
            `Nová přihláška na webu Olymp Latino:`,
            `Kurz: ${courseTitle} (${courseSchedule})`,
            `Účastnice: ${firstName} ${lastName}`,
            `E-mail: ${userEmail}`,
            userPhone ? `Telefon: ${userPhone}` : '',
            `Částka: ${formatCzk(priceCzk)} | VS: ${variableSymbol}`,
            `Platební příkaz byl automaticky odeslán na e-mail účastnice.`,
          ]
            .filter(Boolean)
            .join('\n'),
          html: `<p><strong>Nová přihláška na kurz ${escapeHtml(courseTitle)}</strong></p>
            <p>Účastnice: ${escapeHtml(firstName)} ${escapeHtml(lastName)}<br/>
            E-mail: ${escapeHtml(userEmail)}<br/>
            Telefon: ${escapeHtml(userPhone)}<br/>
            Částka: ${escapeHtml(formatCzk(priceCzk))} · VS: ${escapeHtml(variableSymbol)}</p>
            <p>Platební příkaz byl automaticky odeslán. Úhradu potvrdíte v administraci (/admin).</p>`,
        }).catch(() => {
          // Non-fatal admin copy error
        });
      }

      res.json({
        delivered: sendResult.delivered,
        provider: sendResult.provider,
        detail: sendResult.detail,
        recipient: userEmail,
        subject: composed.subject,
        textBody: composed.text,
        variableSymbol,
      });
    } catch (err) {
      console.error('Error in /api/send-payment-email:', err);
      res.status(500).json({ error: 'Nepodařilo se zpracovat odeslání platebního příkazu.' });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(DIST_DIR));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Olymp Latino server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
