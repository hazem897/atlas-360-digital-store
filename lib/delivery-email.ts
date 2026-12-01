import nodemailer from "nodemailer";

export type ReminderStage = "72h" | "48h" | "24h" | "delivered" | "not_delivered";

export const STAGE_CONTENT: Record<
  ReminderStage,
  {
    badge: string;
    title: string;
    headline: string;
    detail: string;
    accentColor: string;
    bgColor: string;
  }
> = {
  "72h": {
    badge: "SUIVI LIVRAISON · 72H",
    title: "Votre livraison est programmée (délai max 72h)",
    headline: "Votre colis est en cours de préparation.",
    detail: "La livraison est garantie sous un délai maximum de 72 heures à votre adresse.",
    accentColor: "#557549",
    bgColor: "#eef6ef",
  },
  "48h": {
    badge: "RAPPEL AUTO · 48H RESTANTES",
    title: "Il reste seulement 48h pour votre livraison",
    headline: "Votre commande approche ! Plus que 48 heures.",
    detail: "Votre colis est en transit. Il reste seulement 48h avant la réception à votre domicile.",
    accentColor: "#b7791f",
    bgColor: "#fff8e6",
  },
  "24h": {
    badge: "URGENT · 24H RESTANTES",
    title: "Il reste seulement 24h avant votre livraison !",
    headline: "Livraison imminente dans les prochaines 24 heures.",
    detail: "Merci de rester joignable sur votre téléphone : le livreur vous contactera avant son passage.",
    accentColor: "#b42318",
    bgColor: "#fef2f2",
  },
  delivered: {
    badge: "COMMANDE BIEN LIVRÉE",
    title: "Votre commande a bien été livrée !",
    headline: "Colis livré avec succès.",
    detail: "Votre commande a été remise à votre adresse. Merci pour votre confiance et à très bientôt sur ATLAS RETAIL 360 !",
    accentColor: "#1f5c35",
    bgColor: "#eef6ef",
  },
  not_delivered: {
    badge: "INCIDENT · NON LIVRÉE",
    title: "Votre commande n’a pas encore été livrée",
    headline: "Livraison non effectuée — Intervention en cours.",
    detail: "Votre colis n’a pas pu être livré dans le créneau prévu. Notre service client vous contacte en priorité pour reprogrammer la livraison.",
    accentColor: "#b42318",
    bgColor: "#fef2f2",
  },
};

export async function dispatchDeliveryEmail(params: {
  email: string;
  name: string;
  phone: string;
  orderId: string;
  address: string;
  city: string;
  stage: ReminderStage;
}) {
  const { email, name, phone, orderId, address, city, stage } = params;
  const content = STAGE_CONTENT[stage];
  const subject = `${content.title} (${orderId}) — ATLAS RETAIL 360`;
  const smsText = `ATLAS 360 : Bonjour ${name}, ${content.title} (${orderId}). Adresse : ${address} ${city}.`;
  const textBody = [
    `Bonjour ${name},`,
    "",
    `${content.headline}`,
    `Commande : ${orderId}`,
    `${content.detail}`,
    "",
    `Adresse de livraison : ${address} ${city}`,
    `Téléphone de contact : ${phone}`,
    "",
    "L’équipe ATLAS RETAIL 360",
  ].join("\n");

  const htmlBody = `
    <!DOCTYPE html>
    <html lang="fr">
    <body style="margin:0;padding:24px 12px;background:#f3f5f0;font-family:'Segoe UI',Arial,sans-serif;color:#142b1a;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #dce3d8;">
        <tr>
          <td style="background:#142b1a;padding:24px 28px;border-bottom:4px solid #ebb341;">
            <table width="100%" cellspacing="0" cellpadding="0">
              <tr>
                <td>
                  <p style="margin:0;font-size:17px;font-weight:800;letter-spacing:1px;color:#ffffff;">ATLAS RETAIL <span style="color:#ebb341;">360</span></p>
                  <p style="margin:3px 0 0;font-size:10px;letter-spacing:2px;color:rgba(255,255,255,0.72);">SUIVI AUTOMATIQUE DE LIVRAISON</p>
                </td>
                <td align="right">
                  <span style="display:inline-block;padding:5px 11px;border-radius:999px;background:rgba(235,179,65,0.18);border:1px solid #ebb341;color:#ffd37a;font-size:10px;font-weight:700;">${content.badge}</span>
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td style="padding:26px 28px;">
            <h1 style="margin:0 0 8px;font-size:20px;font-weight:800;color:#142b1a;">${content.headline}</h1>
            <p style="margin:0 0 18px;font-size:13px;line-height:1.6;color:#526170;">Bonjour <b>${name}</b>, voici la mise à jour automatique de votre commande <b>${orderId}</b>.</p>
            <div style="padding:14px 16px;border-radius:8px;background:${content.bgColor};border-left:4px solid ${content.accentColor};margin-bottom:18px;font-size:13px;color:#142b1a;">
              <b>${content.title}</b>
              <p style="margin:6px 0 0;font-size:12px;color:#3f4d43;">${content.detail}</p>
            </div>
            <table width="100%" cellspacing="0" cellpadding="0" style="background:#f8faf6;border:1px solid #e2e8de;border-radius:8px;">
              <tr>
                <td style="padding:13px 16px;font-size:12px;line-height:1.7;">
                  <p style="margin:0 0 4px;"><b style="color:#557549;">Commande :</b> ${orderId}</p>
                  <p style="margin:0 0 4px;"><b style="color:#557549;">Livraison :</b> ${address}${city ? `, ${city}` : ""}</p>
                  <p style="margin:0;"><b style="color:#557549;">Téléphone :</b> ${phone}</p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td style="background:#142b1a;padding:16px 28px;text-align:center;color:rgba(255,255,255,0.7);font-size:11px;">
            © ${new Date().getFullYear()} ATLAS RETAIL 360 · <a href="mailto:support@atlasretail360.com" style="color:#ebb341;text-decoration:none;">support@atlasretail360.com</a>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;

  let sent = false;
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const resendKey = process.env.RESEND_API_KEY;

  if (smtpUser && smtpPass) {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST ?? "smtp.gmail.com",
      port: Number(process.env.SMTP_PORT ?? 465),
      secure: Number(process.env.SMTP_PORT ?? 465) === 465,
      auth: { user: smtpUser, pass: smtpPass },
    });
    await transporter.sendMail({
      from: process.env.SMTP_FROM ?? `Atlas Retail Degital <${smtpUser}>`,
      to: email,
      subject,
      text: textBody,
      html: htmlBody,
    });
    sent = true;
  } else if (resendKey) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.RESEND_FROM_EMAIL ?? "ATLAS 360 <onboarding@resend.dev>",
        to: [email],
        subject,
        text: textBody,
        html: htmlBody,
      }),
    });
    sent = res.ok;
  }

  return { sent, smsText, title: content.title };
}
