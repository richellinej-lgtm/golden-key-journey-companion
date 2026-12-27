import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Logo } from "./Logo";
import { LEGAL_NAME } from "@/lib/account-deletion";

/** Shell for public legal pages: navy header, ivory body, footer links. */
export function PublicPage({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-navy">
      <header className="border-b border-sidebar-border bg-navy pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-5 py-4">
          <Logo size={40} to="/" />
          <Link to="/auth" className="shrink-0 rounded-sm border border-gold/70 px-4 py-2 text-xs uppercase tracking-[0.2em] text-gold hover:bg-gold hover:text-navy-deep">
            Sign in
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-5 py-14 md:py-20">{children}</main>
      <footer className="border-t border-sidebar-border px-5 py-8 text-center text-xs tracking-widest text-navy/55">
        © {LEGAL_NAME} · Sint Maarten ·{" "}
        <Link to="/privacy" className="underline underline-offset-4">Privacy</Link>
        {" · "}
        <Link to="/delete-account" className="underline underline-offset-4">Delete account</Link>
      </footer>
    </div>
  );
}
