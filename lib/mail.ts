import { mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import nodemailer, { type Transporter } from "nodemailer";
import { site } from "@/lib/content";

/**
 * Email from the support@stallionmarathon.com mailbox bought on GoDaddy
 * (GoDaddy email; the domain's MX and SPF already point to GoDaddy).
 * Set in Vercel, and in .env.local for testing:
 *
 *   SMTP_PASSWORD  the support@ mailbox password, server only (required to send)
 *   SMTP_USER      defaults to support@stallionmarathon.com
 *   SMTP_HOST      defaults to smtpout.secureserver.net (GoDaddy)
 *   SMTP_PORT      defaults to 465 (SSL)
 *   MAIL_FROM      the sender shown to runners, defaults to support@stallionmarathon.com
 *   MAIL_TEAM      where booking alerts go, defaults to support@stallionmarathon.com
 *
 * Without a password nothing is sent: each email is saved as an .html file
 * in the system temp folder (stallion-mail) so it can be checked.
 */
export type Attachment = { filename: string; content: Buffer; contentType: string };
export type Mail = { to: string; subject: string; html: string; text: string; replyTo?: string; attachments?: Attachment[] };

const SUPPORT = site.email ?? "support@stallionmarathon.com";
export const teamAddress = () => process.env.MAIL_TEAM?.trim() || SUPPORT;

let transport: Transporter | null = null;

export async function sendMail(mail: Mail): Promise<{ sent: boolean; preview?: string }> {
  const pass = process.env.SMTP_PASSWORD?.trim();
  const user = process.env.SMTP_USER?.trim() || SUPPORT;
  if (!pass || !user) {
    const dir = join(tmpdir(), "stallion-mail");
    await mkdir(dir, { recursive: true });
    const file = join(dir, `${Date.now()}-${mail.to.replace(/[^a-z0-9@.]/gi, "_")}.html`);
    await writeFile(file, `<!-- To: ${mail.to} | Subject: ${mail.subject} -->\n${mail.html}`);
    for (const a of mail.attachments ?? []) await writeFile(file.replace(/\.html$/, `-${a.filename}`), a.content);
    console.log(`[mail] not configured; saved "${mail.subject}" for ${mail.to} to ${file}`);
    return { sent: false, preview: file };
  }
  const port = Number(process.env.SMTP_PORT) || 465;
  transport ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST?.trim() || "smtpout.secureserver.net",
    port,
    secure: port === 465, // 587 upgrades to TLS with STARTTLS
    requireTLS: port !== 465,
    auth: { user, pass },
  });
  await transport.sendMail({
    from: `"Stallion Marathon" <${process.env.MAIL_FROM?.trim() || SUPPORT}>`,
    to: mail.to,
    replyTo: mail.replyTo ?? SUPPORT,
    subject: mail.subject,
    html: mail.html,
    text: mail.text,
    attachments: mail.attachments,
  });
  return { sent: true };
}
