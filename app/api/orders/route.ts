import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { registerOrderForAutoNotifications } from "@/lib/auto-notifier";

type OrderItemInput = {
  id: string;
  name: string;
  price: number;
  quantity: number;
};

type OrderRequestBody = {
  customer?: {
    name?: string;
    email?: string;
    phone?: string;
    address?: string;
    postalCode?: string;
    city?: string;
  };
  deliveryMethod?: "standard" | "express";
  paymentMethod?: string;
  paymentDetails?: {
    paypalEmail?: string;
    cardHolder?: string;
    cardLast4?: string;
    walletAccount?: string;
  };
  items?: OrderItemInput[];
  total?: number;
};

const VALID_PAYMENT_METHODS = new Set([
  "paypal",
  "card",
  "apple_pay",
  "google_pay",
  "cash_on_delivery",
]);

const PAYMENT_LABELS: Record<string, string> = {
  paypal: "PayPal",
  card: "Carte bancaire",
  apple_pay: "Apple Pay",
  google_pay: "Google Pay",
  cash_on_delivery: "Paiement à la livraison",
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as OrderRequestBody;
    const customerName = body.customer?.name?.trim() ?? "";
    const customerEmail = body.customer?.email?.trim() ?? "";
    const phone = body.customer?.phone?.trim() ?? "";
    const address = body.customer?.address?.trim() ?? "";
    const postalCode = body.customer?.postalCode?.trim() ?? "";
    const city = body.customer?.city?.trim() ?? "";
    const paymentMethod = body.paymentMethod ?? "";
    const deliveryMethod = body.deliveryMethod === "express" ? "express" : "standard";
    const items = Array.isArray(body.items) ? body.items : [];

    if (!customerName || !customerEmail) {
      return NextResponse.json(
        { ok: false, error: "Veuillez vous connecter avant de valider la commande." },
        { status: 401 },
      );
    }

    if (!address || !postalCode || !city || !phone) {
      return NextResponse.json(
        {
          ok: false,
          error: "Tous les champs de livraison (adresse, code postal, ville, téléphone) sont obligatoires.",
        },
        { status: 400 },
      );
    }

    if (!VALID_PAYMENT_METHODS.has(paymentMethod)) {
      return NextResponse.json(
        { ok: false, error: "Veuillez sélectionner un mode de paiement valide." },
        { status: 400 },
      );
    }

    if (paymentMethod === "paypal" && !body.paymentDetails?.paypalEmail?.trim()) {
      return NextResponse.json(
        { ok: false, error: "L’adresse e-mail PayPal est obligatoire." },
        { status: 400 },
      );
    }

    if (paymentMethod === "card" && (!body.paymentDetails?.cardHolder?.trim() || !body.paymentDetails?.cardLast4?.trim())) {
      return NextResponse.json(
        { ok: false, error: "Tous les champs de la carte bancaire sont obligatoires." },
        { status: 400 },
      );
    }

    if ((paymentMethod === "apple_pay" || paymentMethod === "google_pay") && !body.paymentDetails?.walletAccount?.trim()) {
      return NextResponse.json(
        { ok: false, error: "L’identifiant du portefeuille numérique est obligatoire." },
        { status: 400 },
      );
    }

    if (items.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Votre panier est vide." },
        { status: 400 },
      );
    }

    const orderId = `ATL-${Math.floor(100000 + Math.random() * 900000)}`;
    const createdAt = new Date().toISOString();

    registerOrderForAutoNotifications({
      id: orderId,
      email: customerEmail,
      name: customerName,
      phone,
      address: `${address}, ${postalCode}`,
      city,
    });
    const total = Number(body.total ?? 0);
    const paymentLabel = PAYMENT_LABELS[paymentMethod] ?? paymentMethod;
    const deliveryDelay = deliveryMethod === "express" ? "24h à 48h (max 72h)" : "48h à 72h maximum";

    const itemsLines = items
      .map((item) => `• ${item.quantity}x ${item.name} — ${(item.price * item.quantity).toFixed(2)} €`)
      .join("\n");

    const itemsHtml = items
      .map(
        (item) => `
          <tr>
            <td style="padding:12px 10px;border-bottom:1px solid #e7ece4;color:#142b1a;font-size:13px;font-weight:600;">${item.name}</td>
            <td style="padding:12px 10px;border-bottom:1px solid #e7ece4;color:#526170;font-size:13px;text-align:center;">×${item.quantity}</td>
            <td style="padding:12px 10px;border-bottom:1px solid #e7ece4;color:#142b1a;font-size:13px;font-weight:700;text-align:right;">${(item.price * item.quantity).toFixed(2)} €</td>
          </tr>`,
      )
      .join("");

    const orderDateFormatted = new Date(createdAt).toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });

    const emailSubject = `Confirmation de commande ${orderId} — ATLAS RETAIL 360`;
    const emailText = [
      `Bonjour ${customerName},`,
      "",
      `Votre commande ${orderId} du ${orderDateFormatted} a été validée avec succès !`,
      "",
      "DÉTAILS DE LA COMMANDE :",
      itemsLines,
      "",
      `Total payé : ${total.toFixed(2)} €`,
      `Mode de paiement : ${paymentLabel}${body.paymentDetails?.cardLast4 ? ` (•••• ${body.paymentDetails.cardLast4})` : ""}`,
      `Adresse de livraison : ${address}, ${postalCode} ${city}`,
      `Téléphone : ${phone}`,
      `Délai de livraison maximum : 72 heures (${deliveryDelay})`,
      "",
      "Merci pour votre confiance,",
      "L’équipe ATLAS RETAIL 360",
    ].join("\n");

    const emailHtml = `
      <!DOCTYPE html>
      <html lang="fr">
      <body style="margin:0;padding:24px 12px;background-color:#f3f5f0;font-family:'Segoe UI',Arial,sans-serif;color:#142b1a;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #dce3d8;">
          <tr>
            <td style="background:#142b1a;padding:28px 32px;border-bottom:4px solid #ebb341;">
              <table width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td>
                    <p style="margin:0;font-size:18px;font-weight:800;letter-spacing:1px;color:#ffffff;">ATLAS RETAIL <span style="color:#ebb341;">360</span></p>
                    <p style="margin:4px 0 0;font-size:10px;letter-spacing:2px;color:rgba(255,255,255,0.72);">SPORT. PLUS LOIN ENSEMBLE.</p>
                  </td>
                  <td align="right" style="vertical-align:middle;">
                    <span style="display:inline-block;padding:6px 12px;border-radius:999px;background:rgba(235,179,65,0.18);border:1px solid #ebb341;color:#ffd37a;font-size:10px;font-weight:700;letter-spacing:1px;">COMMANDE CONFIRMÉE</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 32px;">
              <h1 style="margin:0 0 8px;font-size:22px;font-weight:800;color:#142b1a;">Merci pour votre commande, ${customerName} !</h1>
              <p style="margin:0 0 20px;font-size:13px;line-height:1.6;color:#526170;">Votre paiement a bien été validé. Notre équipe prépare votre colis pour une expédition rapide.</p>

              <table width="100%" cellspacing="0" cellpadding="0" style="background:#f7f9f5;border:1px solid #e2e8de;border-radius:8px;margin-bottom:22px;">
                <tr>
                  <td style="padding:14px 16px;">
                    <span style="display:block;font-size:10px;font-weight:700;letter-spacing:1.2px;color:#557549;text-transform:uppercase;">Référence commande</span>
                    <b style="font-size:16px;color:#142b1a;">${orderId}</b>
                  </td>
                  <td align="right" style="padding:14px 16px;">
                    <span style="display:block;font-size:10px;font-weight:700;letter-spacing:1.2px;color:#557549;text-transform:uppercase;">Date</span>
                    <b style="font-size:13px;color:#142b1a;">${orderDateFormatted}</b>
                  </td>
                </tr>
              </table>

              <p style="margin:0 0 8px;font-size:11px;font-weight:700;letter-spacing:1.2px;color:#557549;text-transform:uppercase;">Détail de vos articles</p>
              <table width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;margin-bottom:18px;">
                <thead>
                  <tr style="background:#f2f5ef;">
                    <th align="left" style="padding:9px 10px;font-size:11px;color:#526170;text-transform:uppercase;">Article</th>
                    <th align="center" style="padding:9px 10px;font-size:11px;color:#526170;text-transform:uppercase;">Qté</th>
                    <th align="right" style="padding:9px 10px;font-size:11px;color:#526170;text-transform:uppercase;">Sous-total</th>
                  </tr>
                </thead>
                <tbody>
                  ${itemsHtml}
                </tbody>
                <tfoot>
                  <tr>
                    <td colspan="2" style="padding:14px 10px 4px;font-size:14px;font-weight:700;color:#142b1a;">Total payé</td>
                    <td align="right" style="padding:14px 10px 4px;font-size:18px;font-weight:800;color:#142b1a;">${total.toFixed(2)} €</td>
                  </tr>
                </tfoot>
              </table>

              <table width="100%" cellspacing="0" cellpadding="0" style="background:#fafbf9;border:1px solid #e4eae0;border-radius:8px;margin-bottom:18px;">
                <tr>
                  <td style="padding:14px 16px;font-size:12px;line-height:1.7;color:#142b1a;">
                    <p style="margin:0 0 4px;"><b style="color:#557549;">Mode de paiement :</b> ${paymentLabel}${body.paymentDetails?.cardLast4 ? ` (•••• ${body.paymentDetails.cardLast4})` : ""}</p>
                    <p style="margin:0 0 4px;"><b style="color:#557549;">Adresse de livraison :</b> ${address}, ${postalCode} ${city}</p>
                    <p style="margin:0;"><b style="color:#557549;">Téléphone :</b> ${phone}</p>
                  </td>
                </tr>
              </table>

              <div style="padding:14px 16px;border-radius:8px;background:#eef6ef;border-left:4px solid #557549;color:#142b1a;font-size:13px;">
                <b style="color:#1f5c35;">Délai de livraison maximum : 72 heures</b>
                <span style="display:block;margin-top:3px;font-size:12px;color:#3b5241;">Votre commande sera livrée sous ${deliveryDelay}.</span>
              </div>
            </td>
          </tr>
          <tr>
            <td style="background:#142b1a;padding:18px 32px;text-align:center;color:rgba(255,255,255,0.7);font-size:11px;">
              © ${new Date().getFullYear()} ATLAS RETAIL 360 · Tous droits réservés · <a href="mailto:support@atlasretail360.com" style="color:#ebb341;text-decoration:none;">support@atlasretail360.com</a>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;

    let emailDispatched = false;
    let emailMode: "smtp" | "resend" | "ethereal" | "not_configured" | "error" = "not_configured";
    let emailError = "";
    let emailPreviewUrl = "";

    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;
    const resendKey = process.env.RESEND_API_KEY;

    if (smtpUser && smtpPass) {
      try {
        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST ?? "smtp.gmail.com",
          port: Number(process.env.SMTP_PORT ?? 465),
          secure: Number(process.env.SMTP_PORT ?? 465) === 465,
          auth: {
            user: smtpUser,
            pass: smtpPass,
          },
        });
        await transporter.sendMail({
          from: process.env.SMTP_FROM ?? `ATLAS RETAIL 360 <${smtpUser}>`,
          to: customerEmail,
          subject: emailSubject,
          text: emailText,
          html: emailHtml,
        });
        emailDispatched = true;
        emailMode = "smtp";
      } catch (err) {
        emailDispatched = false;
        emailMode = "error";
        emailError = err instanceof Error ? err.message : "Échec de l’envoi SMTP.";
      }
    } else if (resendKey) {
      try {
        const mailRes = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: process.env.RESEND_FROM_EMAIL ?? "ATLAS 360 <onboarding@resend.dev>",
            to: [customerEmail],
            subject: emailSubject,
            text: emailText,
            html: emailHtml,
          }),
        });
        emailDispatched = mailRes.ok;
        emailMode = mailRes.ok ? "resend" : "error";
        if (!mailRes.ok) {
          emailError = "L’API Resend a refusé l’envoi (vérifiez votre domaine/clé).";
        }
      } catch {
        emailDispatched = false;
        emailMode = "error";
        emailError = "Erreur réseau lors de l’envoi via Resend.";
      }
    } else {
      try {
        const testAccount = await nodemailer.createTestAccount();
        const testTransporter = nodemailer.createTransport({
          host: testAccount.smtp.host,
          port: testAccount.smtp.port,
          secure: testAccount.smtp.secure,
          auth: {
            user: testAccount.user,
            pass: testAccount.pass,
          },
        });
        const info = await testTransporter.sendMail({
          from: "ATLAS RETAIL 360 <no-reply@atlasretail360.com>",
          to: customerEmail,
          subject: emailSubject,
          text: emailText,
          html: emailHtml,
        });
        emailPreviewUrl = nodemailer.getTestMessageUrl(info) || "";
        emailMode = "ethereal";
      } catch {
        emailMode = "not_configured";
      }
    }

    return NextResponse.json({
      ok: true,
      order: {
        id: orderId,
        createdAt,
        customerName,
        customerEmail,
        phone,
        address,
        postalCode,
        city,
        deliveryMethod,
        maxDeliveryHours: 72,
        paymentMethod,
        total,
        itemsCount: items.reduce((sum, item) => sum + (item.quantity || 0), 0),
        status: "Confirmée",
        emailConfirmation: {
          sent: emailDispatched,
          mode: emailMode,
          previewUrl: emailPreviewUrl || undefined,
          error: emailError || undefined,
          to: customerEmail,
          subject: emailSubject,
          body: emailText,
        },
      },
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Erreur lors de la validation de la commande." },
      { status: 400 },
    );
  }
}
