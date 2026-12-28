import { useEffect } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { sendWelcomeEmail } from "@/lib/client-emails.functions";
import { meQuery } from "@/lib/session";

const asked = new Set<string>();

/** Asks the server for the welcome email once, for a client whose record shows none was handled yet. The server decides. */
export function useWelcomeEmail() {
  const { data: me } = useSuspenseQuery(meQuery);
  const send = useServerFn(sendWelcomeEmail);
  const clientId = me && !me.isAdmin ? me.clientId : null;
  useEffect(() => {
    if (!clientId || asked.has(clientId)) return;
    asked.add(clientId);
    void supabase.from("clients").select("welcome_email_at").eq("id", clientId).maybeSingle().then(({ data }) => {
      if (data && data.welcome_email_at === null) void send().catch(() => undefined);
    });
  }, [clientId, send]);
}
