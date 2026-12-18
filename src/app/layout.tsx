import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Time to Hand",
  description: "Finde heraus, wo du ein Produkt am schnellsten in der Hand hältst: im Laden um die Ecke oder online.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de">
      <body>
        <header className="topbar">
          <Link href="/" className="brand">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 2" />
            </svg>
            Time to Hand
          </Link>
          <span className="location">Aachen · Elisenbrunnen</span>
        </header>
        {children}
      </body>
    </html>
  );
}
