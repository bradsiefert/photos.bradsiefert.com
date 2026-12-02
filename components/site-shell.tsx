"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { ArrowKeyHint } from "@/components/arrow-key-hint";
import { DarkMode } from "@/components/dark-mode";
import { useNavState } from "@/components/nav-state";

type SiteShellProps = {
  children: React.ReactNode;
  sticky?: boolean;
  showArrowHint?: boolean;
};

const links = [
  { href: "/", label: "People" },
  { href: "/places", label: "Places" },
  { href: "/instantfilm", label: "Instant Film" },
  { href: "/about", label: "About" },
] as const;

function NavLink({ href, label }: { href: string; label: string }) {
  const pathname = usePathname();
  const current = pathname === href;
  return (
    <Link href={href} aria-current={current ? "page" : undefined}>
      {label}
    </Link>
  );
}

function NavMenu({ open, children }: { open: boolean; children: React.ReactNode }) {
  const menuRef = useRef<HTMLDivElement>(null);
  const startedOpen = useRef(open);

  useEffect(() => {
    const menu = menuRef.current;
    if (!menu) {
      return;
    }

    const desktop = window.matchMedia("(min-width: 1024px)").matches;
    const instant = startedOpen.current;
    startedOpen.current = false;
    if (desktop) {
      menu.style.height = "";
      return;
    }

    if (open && instant) {
      menu.style.height = "auto";
      return;
    }

    if (open) {
      menu.style.height = `${menu.scrollHeight}px`;
      const settle = () => {
        menu.style.height = "auto";
        menu.removeEventListener("transitionend", settle);
      };
      menu.addEventListener("transitionend", settle);
      return () => menu.removeEventListener("transitionend", settle);
    }

    if (instant) {
      menu.style.height = "0px";
      return;
    }

    menu.style.height = `${menu.scrollHeight}px`;
    const frame = requestAnimationFrame(() => {
      menu.style.height = "0px";
    });
    return () => cancelAnimationFrame(frame);
  }, [open]);

  return (
    <div id="nav-menu" ref={menuRef} className={open ? "nav-menu is-open" : "nav-menu"}>
      {children}
    </div>
  );
}

export function SiteShell({ children, sticky = false, showArrowHint = false }: SiteShellProps) {
  const { open, toggle } = useNavState();

  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <div id="app-wrapper" className={sticky ? "sticky-nav-wrapper" : undefined}>
        <div id="centered">
          <header className="sidebar-nav">
            <nav className="site-nav" aria-label="Primary">
              <div className="nav-header">
                <button
                  type="button"
                  className="nav-toggle"
                  aria-expanded={open}
                  aria-controls="nav-menu"
                  aria-label={open ? "Close navigation menu" : "Open navigation menu"}
                  onClick={toggle}
                >
                  <span className="nav-toggle-bar" />
                  <span className="nav-toggle-bar" />
                  <span className="nav-toggle-bar" />
                </button>
                <div className="nav-brand">
                  <Link href="/">
                    <img src="/images/logo-icon.svg" alt="Brad Siefert Logo" />
                    Brad Siefert / Photo<span className="nav-brand-rest">graphy</span>
                  </Link>
                </div>
              </div>
              <NavMenu open={open}>
                <ul className="nav-list">
                  <li>
                    <a href="https://10years.photos.bradsiefert.com" target="_blank" rel="noopener noreferrer">
                      10 Years
                    </a>
                  </li>
                  {links.map((link) => (
                    <li key={link.href}>
                      <NavLink href={link.href} label={link.label} />
                    </li>
                  ))}
                  <li>
                    <DarkMode />
                  </li>
                </ul>
              </NavMenu>
              {showArrowHint ? <ArrowKeyHint /> : null}
            </nav>
          </header>
          <main id="main-content">{children}</main>
        </div>
      </div>
    </>
  );
}
