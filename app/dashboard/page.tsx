"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CreditCard,
  PackageCheck,
  ShoppingBag,
  Store,
  TrendingUp,
  UsersRound,
} from "lucide-react";
import { DashboardShell } from "./dashboard-shell";

const recentOrders = [
  { id: "ATL-1048", customer: "Maya Benali", date: "29 nov. 2026", amount: "189,90 €", status: "Confirmée", tone: "success" },
  { id: "ATL-1047", customer: "Yassine Haddad", date: "29 nov. 2026", amount: "74,50 €", status: "À préparer", tone: "pending" },
  { id: "ATL-1046", customer: "Inès Martin", date: "28 nov. 2026", amount: "329,00 €", status: "Expédiée", tone: "info" },
  { id: "ATL-1045", customer: "Adam Laurent", date: "28 nov. 2026", amount: "56,90 €", status: "Confirmée", tone: "success" },
];

const bars = [40, 54, 46, 68, 58, 76, 62, 82, 70, 91, 77, 100];

export default function DashboardPage() {
  const [channelDetailsOpen, setChannelDetailsOpen] = useState(false);

  return (
    <DashboardShell activePage="overview">
      <section className="dashboard-welcome">
        <div className="dashboard-welcome-copy">
          <span className="dashboard-eyebrow"><span /> ATLAS RETAIL 360 · PLATEFORME DÉCISIONNELLE</span>
          <h1>Bienvenue chez<br /><strong>ATLAS RETAIL 360</strong></h1>
          <p className="dashboard-welcome-tagline">Transformez vos données en décisions stratégiques.</p>
          <p className="dashboard-welcome-description">
            Une vue claire de vos ventes, commandes et de votre activité commerciale.
          </p>
          <div className="dashboard-welcome-actions">
            <a className="dashboard-primary-button" href="#sales">Découvrir les indicateurs <ArrowRight size={17} /></a>
            <Link className="dashboard-secondary-button" href="/">Visiter la boutique <Store size={17} /></Link>
          </div>
        </div>
        <div className="dashboard-welcome-logo">
          <ImageBrand />
          <b>Atlas Retail 360</b>
          <span>SPORT. PLUS LOIN ENSEMBLE.</span>
        </div>
        <span className="dashboard-welcome-watermark" aria-hidden="true">360</span>
      </section>

      <div className="dashboard-page-heading">
        <div>
          <span className="dashboard-section-kicker">VUE D’ENSEMBLE</span>
          <h2>La performance en un coup d’œil</h2>
        </div>
        <span className="dashboard-demo-pill"><span /> Chiffres de démonstration</span>
      </div>

      <section className="dashboard-metrics" aria-label="Indicateurs clés">
        <article className="dashboard-metric-card" id="finance">
          <div className="dashboard-metric-top"><span>Chiffre d’affaires</span><span className="dashboard-metric-icon"><TrendingUp size={19} /></span></div>
          <strong>48 290 €</strong>
          <div className="dashboard-metric-foot"><span className="dashboard-trend-up"><ArrowUpRight size={15} /> 12,8 %</span><span>vs. mois dernier</span></div>
        </article>
        <article className="dashboard-metric-card">
          <div className="dashboard-metric-top"><span>Commandes</span><span className="dashboard-metric-icon"><ShoppingBag size={19} /></span></div>
          <strong>1 284</strong>
          <div className="dashboard-metric-foot"><span className="dashboard-trend-up"><ArrowUpRight size={15} /> 8,2 %</span><span>vs. mois dernier</span></div>
        </article>
        <article className="dashboard-metric-card">
          <div className="dashboard-metric-top"><span>Panier moyen</span><span className="dashboard-metric-icon"><CreditCard size={19} /></span></div>
          <strong>37,61 €</strong>
          <div className="dashboard-metric-foot"><span className="dashboard-trend-up"><ArrowUpRight size={15} /> 3,4 %</span><span>vs. mois dernier</span></div>
        </article>
        <article className="dashboard-metric-card" id="customers">
          <div className="dashboard-metric-top"><span>Clients actifs</span><span className="dashboard-metric-icon"><UsersRound size={19} /></span></div>
          <strong>3 692</strong>
          <div className="dashboard-metric-foot"><span className="dashboard-trend-down"><ArrowDownRight size={15} /> 1,1 %</span><span>vs. mois dernier</span></div>
        </article>
      </section>

      <section className="dashboard-insights">
        <article className="dashboard-panel dashboard-sales-panel" id="sales">
          <div className="dashboard-panel-heading">
            <div><span className="dashboard-section-kicker">TENDANCE</span><h3>Évolution des ventes</h3></div>
            <label className="dashboard-period">12 derniers mois <span aria-hidden="true">⌄</span></label>
          </div>
          <div className="dashboard-chart-summary"><strong>48 290 €</strong><span className="dashboard-trend-up"><ArrowUpRight size={15} /> 12,8 %</span><small>sur la période</small></div>
          <div className="dashboard-bar-chart" role="img" aria-label="Graphique des ventes mensuelles en hausse sur les douze derniers mois">
            <div className="dashboard-chart-grid">
              {[0, 1, 2, 3].map((line) => <span key={line} />)}
            </div>
            <div className="dashboard-bars">
              {bars.map((height, index) => (
                <div className="dashboard-bar-column" key={index}>
                  <span className={`dashboard-bar${index === bars.length - 1 ? " is-current" : ""}`} style={{ height: `${height}%` }} />
                  <small>{["D", "J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N"][index]}</small>
                </div>
              ))}
            </div>
          </div>
        </article>

        <article className="dashboard-panel dashboard-channel-panel" id="stores">
          <div className="dashboard-panel-heading">
            <div><span className="dashboard-section-kicker">RÉPARTITION</span><h3>Ventes par canal</h3></div>
            <button
              className="dashboard-more-button"
              type="button"
              aria-label={channelDetailsOpen ? "Masquer les informations" : "Plus d’informations"}
              aria-expanded={channelDetailsOpen}
              aria-controls="channel-details"
              onClick={() => setChannelDetailsOpen((open) => !open)}
            >···</button>
          </div>
          <div className="dashboard-channel-content">
            <div className="dashboard-donut" role="img" aria-label="Boutique en ligne 62 %, magasins 28 %, autres canaux 10 %"><span><b>62%</b><small>en ligne</small></span></div>
            <div className="dashboard-channel-legend">
              <div><i className="legend-online" /><span>Boutique en ligne</span><b>62%</b></div>
              <div><i className="legend-store" /><span>Magasins</span><b>28%</b></div>
              <div><i className="legend-other" /><span>Autres canaux</span><b>10%</b></div>
            </div>
          </div>
          <div className="dashboard-channel-note"><PackageCheck size={16} /><span>La boutique en ligne est votre premier canal de vente.</span></div>
          {channelDetailsOpen && (
            <p className="dashboard-channel-details" id="channel-details">
              Répartition indicative de démonstration : 62 % en ligne, 28 % en magasin et 10 % sur les autres canaux.
            </p>
          )}
        </article>
      </section>

      <section className="dashboard-panel dashboard-orders-panel" id="catalogue">
        <div className="dashboard-panel-heading">
          <div><span className="dashboard-section-kicker">ACTIVITÉ RÉCENTE</span><h3>Dernières commandes</h3></div>
          <Link className="dashboard-text-link" href="/dashboard/orders">Toutes les commandes <ArrowRight size={15} /></Link>
        </div>
        <div className="dashboard-table-wrap">
          <table className="dashboard-table">
            <thead><tr><th>Référence</th><th>Client</th><th>Date</th><th>Montant</th><th>Statut</th></tr></thead>
            <tbody>
              {recentOrders.map((order) => (
                <tr key={order.id}>
                  <td><b>{order.id}</b></td><td>{order.customer}</td><td>{order.date}</td><td><b>{order.amount}</b></td>
                  <td><span className={`dashboard-status is-${order.tone}`}><i />{order.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Link className="dashboard-mobile-orders-link" href="/dashboard/orders">Consulter toutes les commandes <ArrowRight size={15} /></Link>
      </section>

      <footer className="dashboard-footer"><span>© {new Date().getFullYear()} Atlas Retail 360</span><span>Interface de démonstration · Les indicateurs ne sont pas connectés à une base de données.</span></footer>
    </DashboardShell>
  );
}

function ImageBrand() {
  return (
    <span className="dashboard-brand-mark">
      <Image src="/atlas-retail-360-logo.png" alt="" width={112} height={112} />
    </span>
  );
}
