import nodemailer, { type Transporter } from 'nodemailer';
import type { FastifyBaseLogger } from 'fastify';
import { config } from '../config';

let cached: Transporter | null = null;

function logCode(to: string, code: string, log?: FastifyBaseLogger): void {
  const line = `OTP for ${to}: ${code} (expires in ${config.otpTtlMinutes} min)`;
  if (log) log.info({ to, code }, `[dev-mail] ${line}`);
  else console.log(`[dev-mail] ${line}`);
}

async function getTransporter(): Promise<Transporter> {
  if (cached) return cached;

  // Tests / explicit json: no network, message is serialized only.
  if (config.isTest || config.mail.transport === 'json') {
    cached = nodemailer.createTransport({ jsonTransport: true });
    return cached;
  }

  // Explicit SMTP (e.g. Mailpit from docker-compose, or a real server).
  if (config.mail.transport === 'smtp' || config.mail.host) {
    cached = nodemailer.createTransport({
      host: config.mail.host || 'localhost',
      port: config.mail.port,
      secure: false,
      auth: config.mail.user ? { user: config.mail.user, pass: config.mail.pass } : undefined
    });
    return cached;
  }

  // Ethereal: auto-provision a test inbox; each send logs a viewable preview URL (needs internet).
  const account = await nodemailer.createTestAccount();
  cached = nodemailer.createTransport({
    host: 'smtp.ethereal.email',
    port: 587,
    secure: false,
    auth: { user: account.user, pass: account.pass }
  });
  return cached;
}

/**
 * Sends the OTP. The default `console` transport just prints the code to the
 * server console (zero setup, no network) so the flow can be tested anywhere.
 * Set MAIL_TRANSPORT=ethereal or =smtp (with Mailpit) to send a viewable email.
 * Mail delivery is best-effort in dev: if a transport fails, the code is logged
 * as a fallback rather than failing the request.
 */
export async function sendOtpEmail(to: string, code: string, log?: FastifyBaseLogger): Promise<void> {
  if (config.mail.transport === 'console') {
    logCode(to, code, log);
    return;
  }

  try {
    const transporter = await getTransporter();
    const info = await transporter.sendMail({
      from: config.mail.from,
      to,
      subject: 'Your PadosiPro verification code',
      text: `Your PadosiPro verification code is ${code}. It expires in ${config.otpTtlMinutes} minutes.`,
      html: `<p>Your PadosiPro verification code is <strong>${code}</strong>.</p>
<p>It expires in ${config.otpTtlMinutes} minutes.</p>`
    });

    const preview = nodemailer.getTestMessageUrl(info);
    if (preview) {
      if (log) log.info({ previewUrl: preview }, 'OTP email preview URL (Ethereal)');
      else console.log(`OTP email preview URL: ${preview}`);
    }
  } catch (err) {
    // Dev fallback: never block verification on a mail transport problem.
    if (log) log.warn({ err }, 'OTP email send failed; falling back to console');
    logCode(to, code, log);
  }
}
