/**
 * Envoi des emails transactionnels (vérification d'adresse, mot de passe oublié) via l'API Resend.
 * Tant que RESEND_API_KEY ou EMAIL_FROM ne sont pas réglés (pas encore de nom de domaine vérifié),
 * l'email n'est pas envoyé : son contenu et son lien s'affichent dans les logs du Worker / du terminal.
 */

interface EmailMessage {
  to: string;
  subject: string;
  /** Titre affiché en haut de l'email. */
  heading: string;
  /** Paragraphe d'explication, en texte simple. */
  body: string;
  /** Bouton principal. */
  actionLabel: string;
  actionUrl: string;
  /** Petite ligne grise en bas (ex. durée de validité du lien). */
  footnote?: string;
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderHtml(message: EmailMessage) {
  return `<!doctype html>
<html lang="fr">
  <body style="margin:0;background:#f5f5f5;font-family:Arial,Helvetica,sans-serif;color:#0a0a0a;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:16px;padding:32px;">
            <tr><td style="font-size:20px;font-weight:700;letter-spacing:-0.02em;">STD<span style="background:#2563eb;color:#fff;border-radius:6px;padding:0 6px;margin-left:2px;">35</span></td></tr>
            <tr><td style="padding-top:24px;font-size:20px;font-weight:600;">${escapeHtml(message.heading)}</td></tr>
            <tr><td style="padding-top:12px;font-size:15px;line-height:1.6;color:#404040;">${escapeHtml(message.body)}</td></tr>
            <tr>
              <td style="padding-top:24px;">
                <a href="${escapeHtml(message.actionUrl)}" style="display:inline-block;background:#0a0a0a;color:#ffffff;text-decoration:none;font-size:15px;font-weight:600;padding:12px 20px;border-radius:12px;">${escapeHtml(message.actionLabel)}</a>
              </td>
            </tr>
            ${
              message.footnote
                ? `<tr><td style="padding-top:24px;font-size:12px;line-height:1.5;color:#a3a3a3;">${escapeHtml(message.footnote)}</td></tr>`
                : ""
            }
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function renderText(message: EmailMessage) {
  return [message.heading, "", message.body, "", `${message.actionLabel} : ${message.actionUrl}`, "", message.footnote ?? ""]
    .join("\n")
    .trim();
}

export async function sendEmail(env: CloudflareEnv, message: EmailMessage) {
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) {
    console.log(
      `[email non envoyé : RESEND_API_KEY / EMAIL_FROM manquants]\nÀ : ${message.to}\nObjet : ${message.subject}\nLien : ${message.actionUrl}`
    );
    return;
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: env.EMAIL_FROM,
      to: [message.to],
      subject: message.subject,
      html: renderHtml(message),
      text: renderText(message),
    }),
  });

  if (!response.ok) {
    console.error(`Échec d'envoi d'email via Resend (${response.status}) : ${await response.text()}`);
  }
}
