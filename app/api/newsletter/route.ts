import { NextResponse } from "next/server";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const subscribedEmails = new Set<string>();

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { email?: unknown };
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";

    if (!email || email.length > 254 || !EMAIL_REGEX.test(email)) {
      return NextResponse.json(
        { ok: false, error: "Veuillez saisir une adresse e-mail valide." },
        { status: 400 },
      );
    }

    const alreadySubscribed = subscribedEmails.has(email);
    subscribedEmails.add(email);

    return NextResponse.json({
      ok: true,
      email,
      alreadySubscribed,
      message: alreadySubscribed
        ? `L’adresse ${email} est déjà inscrite à la newsletter ATLAS 360.`
        : `Inscription confirmée pour ${email}. Merci de rejoindre le mouvement ATLAS 360 !`,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Impossible de traiter votre demande d’inscription." },
      { status: 400 },
    );
  }
}
