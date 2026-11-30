"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowUpRight,
  ChartNoAxesCombined,
  CircleDollarSign,
  ClipboardList,
  LayoutDashboard,
  Menu,
  Package,
  Store,
  UsersRound,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

type DashboardShellProps = {
  activePage: "overview" | "orders";
  children: React.ReactNode;
};

const navigationGroups: {
  title: string;
  items: { label: string; href: string; icon: LucideIcon; page?: "overview" | "orders" }[];
}[] = [
  {
    title: "Vue d’ensemble & BI",
    items: [
      { label: "Accueil plateforme", href: "/dashboard", icon: LayoutDashboard, page: "overview" },
      { label: "Ventes & performance", href: "/dashboard#sales", icon: ChartNoAxesCombined },
      { label: "Finance & devises", href: "/dashboard#finance", icon: CircleDollarSign },
    ],
  },
  {
    title: "Gestion opérationnelle",
    items: [
      { label: "Réseau magasins", href: "/dashboard#stores", icon: Store },
      { label: "Catalogue produits", href: "/#catalogue", icon: Package },
      { label: "Clients & segments", href: "/dashboard#customers", icon: UsersRound },
      { label: "Commandes", href: "/dashboard/orders", icon: ClipboardList, page: "orders" },
    ],
  },
];

export function DashboardShell({ activePage, children }: DashboardShellProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="dashboard-app">
      {menuOpen && (
        <button
          className="dashboard-backdrop"
          type="button"
          aria-label="Fermer le menu"
          onClick={() => setMenuOpen(false)}
        />
      )}
      <aside className={`dashboard-sidebar${menuOpen ? " is-open" : ""}`}>
        <Link className="dashboard-brand" href="/dashboard" onClick={() => setMenuOpen(false)}>
          <Image src="/atlas-retail-360-logo.png" alt="" width={48} height={48} />
          <span>
            <b>Atlas Retail 360</b>
            <small>SPORT. PLUS LOIN ENSEMBLE.</small>
          </span>
        </Link>
        <button
          className="dashboard-close-menu"
          type="button"
          aria-label="Fermer le menu"
          onClick={() => setMenuOpen(false)}
        >
          <X size={20} />
        </button>
        <nav className="dashboard-navigation" aria-label="Navigation du tableau de bord">
          {navigationGroups.map((group) => (
            <div className="dashboard-nav-group" key={group.title}>
              <p>{group.title}</p>
              {group.items.map(({ label, href, icon: Icon, page }) => (
                <Link
                  className={`dashboard-nav-link${page === activePage ? " is-active" : ""}`}
                  href={href}
                  key={label}
                  aria-current={page === activePage ? "page" : undefined}
                  onClick={() => setMenuOpen(false)}
                >
                  <Icon size={18} strokeWidth={1.8} />
                  <span>{label}</span>
                  {page === "orders" && <span className="dashboard-nav-badge">5</span>}
                </Link>
              ))}
            </div>
          ))}
          <Link className="dashboard-nav-link dashboard-store-link" href="/" onClick={() => setMenuOpen(false)}>
            <Store size={18} strokeWidth={1.8} />
            <span>Boutique en ligne</span>
            <ArrowUpRight size={15} />
          </Link>
        </nav>
        <div className="dashboard-sidebar-footer">
          <span className="dashboard-secure-dot" />
          <span><b>Espace sécurisé</b><small>Données de démonstration</small></span>
        </div>
      </aside>

      <div className="dashboard-workspace">
        <header className="dashboard-topbar">
          <button
            className="dashboard-menu-button"
            type="button"
            aria-label="Ouvrir le menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(true)}
          >
            <Menu size={21} />
          </button>
          <div className="dashboard-breadcrumb">
            <span>Atlas Retail 360</span>
            <span aria-hidden="true">/</span>
            <b>{activePage === "orders" ? "Commandes" : "Accueil"}</b>
          </div>
          <div className="dashboard-topbar-actions">
            <span className="dashboard-language"><span>FR</span><span aria-hidden="true">⌄</span></span>
            <div className="dashboard-user">
              <span className="dashboard-avatar">HK</span>
              <span><b>Hazem KHALED</b><small>SUPER ADMIN</small></span>
            </div>
          </div>
        </header>
        <main className="dashboard-main">{children}</main>
      </div>
    </div>
  );
}
