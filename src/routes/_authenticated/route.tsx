import { useEffect } from "react";
import { createFileRoute, Outlet, redirect, useLocation, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { meQuery } from "@/lib/session";
import { AppShell } from "@/components/gk/AppShell";
import { useLiveJourneys } from "@/hooks/use-live-journeys";
import { useWelcomeEmail } from "@/hooks/use-welcome-email";

/** The only page a client with switched-off access may open; it holds the account deletion route. */
const SWITCHED_OFF_PAGE = "/account";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ context, location }) => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    const me = await context.queryClient.ensureQueryData(meQuery);
    if (me?.accessOff && location.pathname !== SWITCHED_OFF_PAGE) throw redirect({ to: SWITCHED_OFF_PAGE, replace: true });
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(meQuery),
  component: Shell,
});

function Shell() {
  useLiveJourneys();
  useWelcomeEmail();
  const { data: me } = useSuspenseQuery(meQuery);
  const pathname = useLocation({ select: (l) => l.pathname });
  const navigate = useNavigate();
  const mustLeave = !!me?.accessOff && pathname !== SWITCHED_OFF_PAGE;
  // Access switched off while the portal is open: leave the page at once.
  useEffect(() => {
    if (mustLeave) void navigate({ to: SWITCHED_OFF_PAGE, replace: true });
  }, [mustLeave, navigate]);
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}
