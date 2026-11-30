import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ATLAS 360 | Boutique de sport",
  description:
    "La boutique et le pilotage d’ATLAS RETAIL 360 : équipements sportifs et performance commerciale.",
  icons: {
    icon: "/atlas-retail-360-logo.png",
    shortcut: "/atlas-retail-360-logo.png",
    apple: "/atlas-retail-360-logo.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
