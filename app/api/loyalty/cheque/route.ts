import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import nodemailer from "nodemailer";

type ChequeRequestBody = {
  recipientEmail?: string;
  senderName?: string;
  senderEmail?: string;
  points?: number;
};

const SIGNATURE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="72" viewBox="0 0 240 72">
  <rect width="240" height="72" fill="none"/>
  <path d="M18 48 C 32 16, 48 16, 54 46 C 58 28, 72 22, 82 44 C 92 26, 108 26, 118 42 C 132 22, 152 34, 166 38 C 184 42, 204 30, 224 34" fill="none" stroke="#142b1a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M22 56 L 218 52" fill="none" stroke="#ebb341" stroke-width="1.8" stroke-linecap="round"/>
  <text x="24" y="68" font-family="Arial, sans-serif" font-size="9" font-weight="bold" letter-spacing="1.5" fill="#557549">DIRECTION GÉNÉRALE · ATLAS RETAIL 360</text>
</svg>`;

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as ChequeRequestBody;
    const recipientEmail = body.recipientEmail?.trim() ?? "";
    const senderName = body.senderName?.trim() || "Client VIP ATLAS 360";
    const senderEmail = body.senderEmail?.trim() || "";
    const points = Number(body.points ?? 0);

    if (!recipientEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(recipientEmail)) {
      return NextResponse.json(
        { ok: false, error: "Veuillez saisir une adresse e-mail valide pour le destinataire." },
        { status: 400 },
      );
    }

    if (points < 10000) {
      return NextResponse.json(
        { ok: false, error: "Un minimum de 10 000 points de fidélité est requis pour débloquer le chèque de 100 €." },
        { status: 400 },
      );
    }

    const chequeCode = `ATL-CHQ-${Math.floor(100000 + Math.random() * 900000)}`;
    const issuedDate = new Date().toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });

    const subject = `Votre Chèque Cadeau Gratuit de 100,00 € (${chequeCode}) — ATLAS RETAIL 360`;
    const textBody = [
      "ATLAS RETAIL 360 — CHÈQUE CADEAU FIDÉLITÉ",
      "",
      `Code du chèque : ${chequeCode}`,
      "Montant : 100,00 € (OFFERT)",
      `Bénéficiaire / Offert par : ${senderName} (${senderEmail})`,
      `Date d'émission : ${issuedDate}`,
      "",
      "Valable sur l'ensemble du catalogue ATLAS RETAIL 360.",
      "Signature officielle : Direction Générale ATLAS RETAIL 360",
    ].join("\n");

    const logoPath = path.join(process.cwd(), "public", "atlas-retail-360-logo.png");
    const hasLogo = fs.existsSync(logoPath);

    const htmlBody = `
      <!DOCTYPE html>
      <html lang="fr">
      <body style="margin:0;padding:24px 12px;background:#f3f5f0;font-family:'Segoe UI',Arial,sans-serif;color:#142b1a;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden;border:2px solid #ebb341;">
          <tr>
            <td style="background:#142b1a;padding:24px 28px;border-bottom:4px solid #ebb341;">
              <table width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="vertical-align:middle;">
                    ${hasLogo ? '<img src="cid:atlas-logo" alt="ATLAS RETAIL 360" width="44" height="44" style="vertical-align:middle;border-radius:8px;margin-right:10px;" />' : ""}
                    <span style="font-size:18px;font-weight:800;letter-spacing:1px;color:#ffffff;vertical-align:middle;">ATLAS RETAIL <span style="color:#ebb341;">360</span></span>
                  </td>
                  <td align="right" style="vertical-align:middle;">
                    <span style="display:inline-block;padding:6px 12px;border-radius:999px;background:rgba(235,179,65,0.2);border:1px solid #ebb341;color:#ffd37a;font-size:10px;font-weight:800;letter-spacing:1px;">CHÈQUE CADEAU FIDÉLITÉ</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 30px;">
              <p style="margin:0 0 6px;font-size:11px;font-weight:700;letter-spacing:1.5px;color:#557549;text-transform:uppercase;">Récompense 10 000 Points</p>
              <h1 style="margin:0 0 12px;font-size:24px;font-weight:800;color:#142b1a;">Chèque Cadeau de <span style="color:#b7791f;">100,00 €</span></h1>
              <p style="margin:0 0 20px;font-size:13px;line-height:1.6;color:#526170;">
                Félicitations ! Suite à l&apos;atteinte des <b>10 000 points</b> sur la Carte de Fidélité de <b>${senderName}</b>, voici votre chèque cadeau officiel valable sur toute la boutique ATLAS RETAIL 360.
              </p>

              <table width="100%" cellspacing="0" cellpadding="0" style="background:linear-gradient(135deg,#fafbf8 0%,#f1f6ee 100%);border:2px dashed #557549;border-radius:10px;margin-bottom:22px;">
                <tr>
                  <td style="padding:20px 22px;">
                    <table width="100%" cellspacing="0" cellpadding="0">
                      <tr>
                        <td>
                          <span style="display:block;font-size:10px;font-weight:700;color:#557549;letter-spacing:1px;text-transform:uppercase;">Code Chèque Cadeau</span>
                          <b style="font-size:20px;letter-spacing:1.5px;color:#142b1a;">${chequeCode}</b>
                        </td>
                        <td align="right">
                          <span style="display:block;font-size:10px;font-weight:700;color:#557549;letter-spacing:1px;text-transform:uppercase;">Valeur</span>
                          <b style="font-size:24px;color:#b7791f;">100,00 €</b>
                        </td>
                      </tr>
                    </table>
                    <p style="margin:12px 0 0;padding-top:10px;border-top:1px solid #dce5d7;font-size:12px;color:#3b4d3e;">
                      <b>Émis le :</b> ${issuedDate} · <b>Titulaire :</b> ${senderName}
                    </p>
                  </td>
                </tr>
              </table>

              <table width="100%" cellspacing="0" cellpadding="0" style="margin-top:10px;">
                <tr>
                  <td style="vertical-align:bottom;">
                    <p style="margin:0 0 4px;font-size:10px;font-weight:700;letter-spacing:1px;color:#557549;text-transform:uppercase;">Signature officielle de l&apos;entreprise</p>
                    <img src="cid:atlas-signature" alt="Signature ATLAS RETAIL 360" width="240" height="72" style="display:block;" />
                  </td>
                  <td align="right" style="vertical-align:bottom;">
                    <span style="display:inline-block;padding:8px 12px;border:1px solid #557549;border-radius:6px;font-size:10px;font-weight:700;color:#142b1a;background:#eef6ef;">VALIDÉ &amp; CERTIFIÉ</span>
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

    const attachments: {
      filename: string;
      content?: Buffer;
      path?: string;
      cid: string;
      contentType?: string;
    }[] = [
      {
        filename: "signature-atlas-360.svg",
        content: Buffer.from(SIGNATURE_SVG, "utf8"),
        cid: "atlas-signature",
        contentType: "image/svg+xml",
      },
    ];
    if (hasLogo) {
      attachments.push({
        filename: "atlas-retail-360-logo.png",
        path: logoPath,
        cid: "atlas-logo",
      });
    }

    if (smtpUser && smtpPass) {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST ?? "smtp.gmail.com",
        port: Number(process.env.SMTP_PORT ?? 465),
        secure: Number(process.env.SMTP_PORT ?? 465) === 465,
        auth: { user: smtpUser, pass: smtpPass },
      });
      await transporter.sendMail({
        from: process.env.SMTP_FROM ?? `Atlas Retail Degital <${smtpUser}>`,
        to: recipientEmail,
        subject,
        text: textBody,
        html: htmlBody,
        attachments,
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
          to: [recipientEmail],
          subject,
          text: textBody,
          html: htmlBody,
        }),
      });
      sent = res.ok;
    }

    return NextResponse.json({
      ok: true,
      sent,
      chequeCode,
      recipientEmail,
      message: sent
        ? `Chèque Cadeau de 100,00 € (${chequeCode}) envoyé avec logo et signature à ${recipientEmail} !`
        : `Chèque Cadeau (${chequeCode}) généré pour ${recipientEmail}.`,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Impossible d’envoyer le chèque cadeau pour le moment." },
      { status: 400 },
    );
  }
}
