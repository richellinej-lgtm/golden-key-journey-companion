import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { meQuery } from "@/lib/session";
import { AppShell } from "@/components/gk/AppShell";
import { useLiveJourneys } from "@/hooks/use-live-journeys";
import { useWelcomeEmail } from "@/hooks/use-welcome-email";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(meQuery),
  component: Shell,
});

function Shell() {
  useLiveJourneys();
  useWelcomeEmail();
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}
