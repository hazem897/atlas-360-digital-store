import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Informations légales | ATLAS 360",
};

export default function LegalPage() {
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
        <div className="eyebrow"><span /> INFORMATIONS À COMPLÉTER</div>
        <h1>Informations légales</h1>
        <p className="info-page-intro">
          Ces rubriques sont des avis de préparation, pas des documents juridiques définitifs.
          Les informations officielles de l’entreprise et ses politiques doivent être ajoutées
          avant toute mise en vente réelle.
        </p>

        <section className="info-page-section" id="mentions">
          <h2>Mentions légales</h2>
          <p>Nom commercial affiché : ATLAS RETAIL 360.</p>
          <p>
            Dénomination sociale, pays et juridiction, adresse du siège, matricule fiscal,
            identifiant RNE et autres identifiants officiels : non communiqués.
          </p>
        </section>
        <section className="info-page-section" id="confidentialite">
          <h2>Confidentialité</h2>
          <p>
            Le panier et les favoris de démonstration sont conservés dans le stockage local du
            navigateur. La demande newsletter ouvre un brouillon d’e-mail et n’inscrit pas
            automatiquement l’adresse dans une liste.
          </p>
          <p>
            La politique de confidentialité complète et les modalités de conservation des
            données restent à définir. Contact :{" "}
            <a href="mailto:support@atlasretail360.com">support@atlasretail360.com</a>.
          </p>
        </section>
        <section className="info-page-section" id="conditions">
          <h2>Conditions générales</h2>
          <p>
            Le catalogue et le parcours de commande sont actuellement présentés à titre de
            démonstration. Aucun paiement réel n’est intégré et aucune commande réelle n’est
            passée par cette interface.
          </p>
          <p>Les conditions générales de vente ne sont pas encore publiées.</p>
        </section>
      </div>
    </main>
  );
}
