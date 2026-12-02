import Link from "next/link";
import { DarkMode } from "@/components/dark-mode";

export function PhotosetShell({ children }: { children: React.ReactNode }) {
  return (
    <div id="journal-detail-wrapper" className="journal-fade-in">
      <div id="journal-detail-centered">
        <header>
          <nav className="journal-detail-nav" aria-label="Photoset">
            <div className="nav-back">
              <Link href="/journal" className="nav-link">
                ← Back to Journal
              </Link>
            </div>
            <div className="nav-logo">
              <Link href="/" className="logo-link">
                <img src="/images/logo-icon.svg" alt="Brad Siefert Logo" className="logo-icon" />
                <span className="logo-text">Brad Siefert / Photography</span>
              </Link>
            </div>
            <div className="nav-darkmode">
              <DarkMode />
            </div>
          </nav>
        </header>
        <main className="journal-detail-page">
          <div className="nav-divider">
            <div className="divider-line" />
            <span className="divider-label">Photoset</span>
            <div className="divider-line" />
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
