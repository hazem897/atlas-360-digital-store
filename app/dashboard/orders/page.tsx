"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, Download, Search, X } from "lucide-react";
import { useState } from "react";
import { DashboardShell } from "../dashboard-shell";

const orders = [
  { id: "ATL-1048", customer: "Maya Benali", email: "maya.benali@example.com", date: "29 nov. 2026", items: 2, amount: "189,90 €", status: "Confirmée", tone: "success" },
  { id: "ATL-1047", customer: "Yassine Haddad", email: "yassine.haddad@example.com", date: "29 nov. 2026", items: 1, amount: "74,50 €", status: "À préparer", tone: "pending" },
  { id: "ATL-1046", customer: "Inès Martin", email: "ines.martin@example.com", date: "28 nov. 2026", items: 3, amount: "329,00 €", status: "Expédiée", tone: "info" },
  { id: "ATL-1045", customer: "Adam Laurent", email: "adam.laurent@example.com", date: "28 nov. 2026", items: 1, amount: "56,90 €", status: "Confirmée", tone: "success" },
  { id: "ATL-1044", customer: "Lina Gharbi", email: "lina.gharbi@example.com", date: "27 nov. 2026", items: 2, amount: "112,00 €", status: "Annulée", tone: "cancelled" },
  { id: "ATL-1043", customer: "Noah Petit", email: "noah.petit@example.com", date: "27 nov. 2026", items: 4, amount: "245,80 €", status: "Expédiée", tone: "info" },
];

export default function OrdersPage() {
  const [query, setQuery] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<(typeof orders)[number] | null>(null);
  const filteredOrders = orders.filter((order) =>
    `${order.id} ${order.customer} ${order.email}`.toLocaleLowerCase("fr").includes(query.trim().toLocaleLowerCase("fr")),
  );

  return (
    <DashboardShell activePage="orders">
      <div className="dashboard-orders-page">
        <Link className="dashboard-back-link" href="/dashboard"><ArrowLeft size={16} /> Retour au tableau de bord</Link>
        <div className="dashboard-page-heading orders-page-heading">
          <div><span className="dashboard-section-kicker">GESTION OPÉRATIONNELLE</span><h1>Commandes</h1><p>Suivez les commandes récentes de votre boutique.</p></div>
          <button className="dashboard-export-button" type="button" onClick={() => window.print()}><Download size={16} /> Imprimer la liste</button>
        </div>
        <section className="dashboard-orders-stats" aria-label="Résumé des commandes">
          <article><span>Total des commandes</span><b>1 284</b><small>Ce mois-ci</small></article>
          <article><span>À préparer</span><b>18</b><small>En attente d’expédition</small></article>
          <article><span>Expédiées</span><b>1 192</b><small>Ce mois-ci</small></article>
          <article><span>Annulées</span><b>12</b><small>Ce mois-ci</small></article>
        </section>
        <section className="dashboard-panel dashboard-orders-panel all-orders-panel">
          <div className="dashboard-panel-heading">
            <div><span className="dashboard-section-kicker">VUE GÉNÉRALE</span><h3>Toutes les commandes</h3></div>
            <span className="dashboard-demo-pill"><span /> Exemple</span>
          </div>
          <label className="orders-search"><Search size={17} /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rechercher une commande ou un client" aria-label="Rechercher une commande ou un client" /></label>
          <div className="dashboard-table-wrap">
            <table className="dashboard-table orders-table">
              <thead><tr><th>Référence</th><th>Client</th><th>Date</th><th>Articles</th><th>Montant</th><th>Statut</th><th aria-label="Actions" /></tr></thead>
              <tbody>
                {filteredOrders.map((order) => (
                  <tr key={order.id}>
                    <td><b>{order.id}</b></td><td><span className="orders-customer"><b>{order.customer}</b><small>{order.email}</small></span></td>
                    <td>{order.date}</td><td>{order.items}</td><td><b>{order.amount}</b></td>
                    <td><span className={`dashboard-status is-${order.tone}`}><i />{order.status}</span></td><td><button className="dashboard-row-action" type="button" aria-label={`Détails de ${order.id}`} onClick={() => setSelectedOrder(order)}><ArrowRight size={16} /></button></td>
                  </tr>
                ))}
                {filteredOrders.length === 0 && <tr><td className="orders-empty" colSpan={7}>Aucune commande ne correspond à cette recherche.</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="orders-pagination"><span>Affichage de {filteredOrders.length} commande{filteredOrders.length === 1 ? "" : "s"} de démonstration</span><div><button type="button" aria-label="Page précédente" disabled><ArrowLeft size={15} /></button><b>1</b><button type="button" aria-label="Page suivante" disabled><ArrowRight size={15} /></button></div></div>
        </section>
        <footer className="dashboard-footer"><span>© {new Date().getFullYear()} Atlas Retail 360</span><span>Interface de démonstration · Les données présentées sont fictives.</span></footer>
      </div>
      {selectedOrder && (
        <div className="detail-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setSelectedOrder(null);
        }}>
          <section className="order-detail-dialog" role="dialog" aria-modal="true" aria-labelledby="order-detail-title">
            <button type="button" className="detail-close icon-button" aria-label="Fermer les détails" onClick={() => setSelectedOrder(null)}><X size={20} /></button>
            <span className="dashboard-section-kicker">DÉTAIL DE LA COMMANDE</span>
            <h2 id="order-detail-title">{selectedOrder.id}</h2>
            <dl>
              <div><dt>Client</dt><dd>{selectedOrder.customer}</dd></div>
              <div><dt>Courriel</dt><dd>{selectedOrder.email}</dd></div>
              <div><dt>Date</dt><dd>{selectedOrder.date}</dd></div>
              <div><dt>Articles</dt><dd>{selectedOrder.items}</dd></div>
              <div><dt>Montant</dt><dd>{selectedOrder.amount}</dd></div>
              <div><dt>Statut</dt><dd><span className={`dashboard-status is-${selectedOrder.tone}`}><i />{selectedOrder.status}</span></dd></div>
            </dl>
          </section>
        </div>
      )}
    </DashboardShell>
  );
}
