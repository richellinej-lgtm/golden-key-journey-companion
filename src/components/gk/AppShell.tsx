import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { Compass, Sparkles, LayoutDashboard, Users, Map, BookOpen, Inbox, LogOut, UserRound } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { meQuery } from "@/lib/session";
import { CONCIERGE_WHATSAPP_LINK } from "@/lib/trip-utils";
import { Logo } from "./Logo";

type NavItem = { to: "/trips" | "/experiences" | "/account" | "/admin" | "/admin/clients" | "/admin/trips" | "/admin/catalog" | "/admin/requests"; label: string; icon: typeof Compass; exact?: boolean };

const CLIENT_NAV: NavItem[] = [
  { to: "/trips", label: "Journeys", icon: Compass },
  { to: "/experiences", label: "Experiences", icon: Sparkles },
  { to: "/account", label: "Account", icon: UserRound },
];
const ADMIN_NAV: NavItem[] = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { to: "/admin/clients", label: "Clients", icon: Users },
  { to: "/admin/trips", label: "Itineraries", icon: Map },
  { to: "/admin/catalog", label: "Catalog", icon: BookOpen },
  { to: "/admin/requests", label: "Requests", icon: Inbox },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { data: me } = useSuspenseQuery(meQuery);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const off = me?.accessOff ?? false;
  const nav = off ? [] : me?.isAdmin ? ADMIN_NAV : CLIENT_NAV;

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="min-h-screen bg-background pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-0">
      <header className="sticky top-0 z-40 bg-navy text-ivory shadow-elegant pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 md:px-8">
          <Logo size={40} to={off ? "/account" : me?.isAdmin ? "/admin" : "/trips"} />
          <nav className={off ? "hidden" : "hidden items-center gap-1 md:flex"}>
            {nav.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                activeOptions={{ exact: n.exact ?? false }}
                className="rounded-sm px-3 py-2 text-sm tracking-wide text-ivory/75 transition-colors hover:text-gold data-[status=active]:text-gold"
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <span className="hidden text-right text-xs leading-tight text-ivory/70 sm:block">
              <span className="eyebrow block text-[0.55rem] text-gold">{me?.isAdmin ? "Administrator" : "Private client"}</span>
              {me?.fullName}
            </span>
            <button
              onClick={signOut}
              aria-label="Sign out"
              className="rounded-full border border-ivory/20 p-2 text-ivory/80 transition-colors hover:border-gold hover:text-gold"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
      </header>
      <main>
        {off && (
          <div role="status" className="mx-auto max-w-3xl px-4 pt-10 md:px-8 md:pt-14">
            <div className="rounded-sm border border-gold/50 bg-champagne px-5 py-4 text-navy">
              <h2 className="text-2xl">Your access is currently switched off</h2>
              <p className="mt-2 text-sm leading-relaxed">
                Your journeys, documents and requests are not available at the moment. Please contact your concierge:{" "}
                <a href={CONCIERGE_WHATSAPP_LINK} target="_blank" rel="noreferrer" className="underline decoration-gold underline-offset-4">WhatsApp Golden Key Concierge</a>.
              </p>
            </div>
          </div>
        )}
        {children}
      </main>
      <nav className={off ? "hidden" : "fixed inset-x-0 bottom-0 z-40 border-t border-sidebar-border bg-navy md:hidden"}>
        <div className="mx-auto flex max-w-lg justify-around px-2 pb-[env(safe-area-inset-bottom)]">
          {nav.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              activeOptions={{ exact: n.exact ?? false }}
              className="flex flex-1 flex-col items-center gap-1 py-2.5 text-[0.65rem] tracking-wide text-ivory/60 data-[status=active]:text-gold"
            >
              <n.icon className="size-5" />
              {n.label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
