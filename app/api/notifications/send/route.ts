import { NextResponse } from "next/server";
import { dispatchDeliveryEmail, type ReminderStage } from "@/lib/delivery-email";

type NotificationEmailBody = {
  email?: string;
  name?: string;
  phone?: string;
  orderId?: string;
  address?: string;
  city?: string;
  stage?: ReminderStage;
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as NotificationEmailBody;
    const email = body.email?.trim() ?? "";
    const name = body.name?.trim() || "Client ATLAS 360";
    const phone = body.phone?.trim() || "Non renseigné";
    const orderId = body.orderId?.trim() || "ATLAS-360";
    const address = body.address?.trim() || "";
    const city = body.city?.trim() || "";
    const validStages = new Set<ReminderStage>(["72h", "48h", "24h", "delivered", "not_delivered"]);
    const stage: ReminderStage = body.stage && validStages.has(body.stage) ? body.stage : "72h";

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      return NextResponse.json(
        { ok: false, error: "Adresse e-mail du destinataire invalide." },
        { status: 400 },
      );
    }

    const result = await dispatchDeliveryEmail({
      email,
      name,
      phone,
      orderId,
      address,
      city,
      stage,
    });

    return NextResponse.json({
      ok: true,
      sent: result.sent,
      email,
      phone,
      stage,
      smsText: result.smsText,
      message: result.sent
        ? `Notification automatique (${stage}) envoyée à ${email}.`
        : `Notification (${stage}) enregistrée pour ${email}.`,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Impossible d’envoyer la notification pour le moment." },
      { status: 400 },
    );
  }
}
