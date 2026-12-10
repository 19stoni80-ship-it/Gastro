import 'server-only';
import fs from 'node:fs/promises';
import path from 'node:path';
import nodemailer, { type Transporter } from 'nodemailer';

type Mail = { to: string; subject: string; text: string; replyTo?: string };

let transport: Transporter | null = null;

function getTransport() {
  if (!process.env.SMTP_HOST) return null;
  if (!transport) {
    const port = Number(process.env.SMTP_PORT || 587);
    transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    });
  }
  return transport;
}

/** Schickt eine E-Mail. Ohne SMTP-Einstellungen wird sie als Datei in ./mail-outbox abgelegt (nur zum Testen). */
export async function sendMail(mail: Mail) {
  const t = getTransport();
  const from = process.env.MAIL_FROM || 'Gastro-Plattform <noreply@example.com>';
  if (t) {
    await t.sendMail({ from, ...mail });
    return;
  }
  const dir = path.join(process.cwd(), 'mail-outbox');
  await fs.mkdir(dir, { recursive: true });
  const file = path.join(dir, `${Date.now()}-${mail.to.replace(/[^a-z0-9@.]/gi, '_')}.txt`);
  await fs.writeFile(file, `From: ${from}\nTo: ${mail.to}\nSubject: ${mail.subject}\n\n${mail.text}\n`);
  console.log(`[mail] ${mail.to}: ${mail.subject} (gespeichert in ${file})`);
}
