import { NextResponse } from "next/server";
import nodemailer from "nodemailer";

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
    const total = Number(body.total ?? 0);
    const paymentLabel = PAYMENT_LABELS[paymentMethod] ?? paymentMethod;
    const deliveryDelay = deliveryMethod === "express" ? "24h à 48h (max 72h)" : "48h à 72h maximum";

    const itemsLines = items
      .map((item) => `• ${item.quantity}x ${item.name} — ${(item.price * item.quantity).toFixed(2)} €`)
      .join("\n");

    const itemsHtml = items
      .map(
        (item) =>
          `<tr><td style="padding:6px 0;border-bottom:1px solid #eee;">${item.quantity}× ${item.name}</td><td style="padding:6px 0;border-bottom:1px solid #eee;text-align:right;font-weight:bold;">${(item.price * item.quantity).toFixed(2)} €</td></tr>`,
      )
      .join("");

    const emailSubject = `Confirmation de votre commande ${orderId} — ATLAS RETAIL 360`;
    const emailText = [
      `Bonjour ${customerName},`,
      "",
      `Votre commande ${orderId} a été validée avec succès !`,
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
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #e5eae2;border-radius:10px;color:#142b1a;">
        <p style="font-size:11px;letter-spacing:2px;color:#557549;font-weight:bold;margin:0;">ATLAS RETAIL 360</p>
        <h2 style="margin:8px 0 12px;">Commande ${orderId} confirmée</h2>
        <p>Bonjour <b>${customerName}</b>, merci pour votre achat !</p>
        <table style="width:100%;border-collapse:collapse;margin:16px 0;">${itemsHtml}</table>
        <p><b>Total payé :</b> ${total.toFixed(2)} €</p>
        <p><b>Mode de paiement :</b> ${paymentLabel}</p>
        <p><b>Livraison :</b> ${address}, ${postalCode} ${city} · Tél : ${phone}</p>
        <p style="padding:10px 12px;background:#eef6ef;border-radius:6px;color:#1f5c35;"><b>Délai de livraison maximum :</b> 72 heures (${deliveryDelay})</p>
      </div>
    `;

    let emailDispatched = false;
    let emailMode: "smtp" | "resend" | "not_configured" | "error" = "not_configured";
    let emailError = "";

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
