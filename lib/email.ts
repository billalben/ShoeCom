import "server-only";
import { Resend } from "resend";
import { env } from "@/lib/env";

type Email = {
  to: string;
  subject: string;
  text: string;
  html: string;
};

const resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;

/**
 * Send a transactional email. Without RESEND_API_KEY/EMAIL_FROM, development
 * logs the message to the server console (so links can be clicked from the
 * terminal); production refuses, because the body holds single-use tokens.
 */
export async function sendEmail({ to, subject, text, html }: Email) {
  if (!resend || !env.EMAIL_FROM) {
    if (env.NODE_ENV === "production") {
      console.error(
        `[email] not sent ("${subject}"): set RESEND_API_KEY and EMAIL_FROM`,
      );
      return;
    }
    console.info(`\n[email] to=${to} subject="${subject}"\n${text}\n`);
    return;
  }

  const { error } = await resend.emails.send({
    from: env.EMAIL_FROM,
    to,
    subject,
    text,
    html,
  });

  if (error) {
    // Never log the message body: it contains single-use tokens.
    console.error(`[email] failed to send "${subject}": ${error.message}`);
  }
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function actionEmail(heading: string, body: string, cta: string, url: string) {
  const safeUrl = escapeHtml(url);
  return `<div style="font-family:system-ui,sans-serif;max-width:480px;margin:auto">
  <h1 style="font-size:20px">${escapeHtml(heading)}</h1>
  <p>${escapeHtml(body)}</p>
  <p><a href="${safeUrl}" style="display:inline-block;padding:10px 16px;background:#2563eb;color:#fff;border-radius:6px;text-decoration:none">${escapeHtml(cta)}</a></p>
  <p style="color:#666;font-size:12px">If you didn't request this, you can ignore this email.</p>
</div>`;
}

export function verificationEmail(to: string, name: string, url: string) {
  return sendEmail({
    to,
    subject: "Verify your ShoeCom email",
    text: `Hi ${name},\n\nConfirm your email address: ${url}\n\nIf you didn't create an account, ignore this email.`,
    html: actionEmail(
      `Welcome, ${name}`,
      "Confirm your email address to finish creating your ShoeCom account.",
      "Verify email",
      url,
    ),
  });
}

export function resetPasswordEmail(to: string, name: string, url: string) {
  return sendEmail({
    to,
    subject: "Reset your ShoeCom password",
    text: `Hi ${name},\n\nReset your password: ${url}\n\nThis link expires in 1 hour. If you didn't ask for it, ignore this email.`,
    html: actionEmail(
      "Reset your password",
      "Use the button below to choose a new password. The link expires in 1 hour.",
      "Reset password",
      url,
    ),
  });
}
