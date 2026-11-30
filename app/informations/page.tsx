import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Contact & informations | ATLAS 360",
};

export default function InformationPage() {
  return (
    <main className="info-page">
      <header className="info-page-header">
        <Link className="brand-logo" href="/" aria-label="ATLAS RETAIL 360, accueil">
          <Image
            className="brand-logo-image"
            src="/atlas-retail-360-logo.png"
            alt=""
            width={44}
            height={44}
          />
          <span className="brand-copy">
            <span className="brand-name">ATLAS RETAIL <b>360</b></span>
            <span className="brand-tagline">SPORT. PLUS LOIN ENSEMBLE.</span>
          </span>
        </Link>
        <Link href="/">Retour à la boutique</Link>
      </header>

      <div className="info-page-content">
        <div className="eyebrow"><span /> CONTACT & INFORMATIONS</div>
        <h1>Comment pouvons-nous vous aider ?</h1>
        <p className="info-page-intro">
          Contactez l’équipe à{" "}
          <a href="mailto:support@atlasretail360.com">support@atlasretail360.com</a>.
          Les informations de service ci-dessous reflètent l’état communiqué pour la boutique.
        </p>

        <section className="info-page-section" id="faq">
          <h2>FAQ</h2>
          <p>Page FAQ en cours de préparation.</p>
        </section>
        <section className="info-page-section" id="livraison">
          <h2>Livraison</h2>
          <p>Non définie pour le moment.</p>
        </section>
        <section className="info-page-section" id="retours">
          <h2>Retours et remboursements</h2>
          <p>Politique en cours de définition.</p>
        </section>
      </div>
    </main>
  );
}
