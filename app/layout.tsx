import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DeFi.Punks™ — Pool Radar",
  description:
    "Pools de liquidez, Hash Report, DEX Intelligence, carteira e cotações.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
