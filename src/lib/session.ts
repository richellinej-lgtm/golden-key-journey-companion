import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { portalSwitchedOff } from "@/lib/access";

export type Me = {
  userId: string;
  email: string;
  isAdmin: boolean;
  clientId: string | null;
  fullName: string;
  /** The administrator switched this client's access off: only the notice and the account page are shown. */
  accessOff: boolean;
};

export const meQuery = queryOptions({
  queryKey: ["me"],
  queryFn: async (): Promise<Me | null> => {
    const { data } = await supabase.auth.getUser();
    const user = data.user;
    if (!user) return null;
    const [{ data: roles }, { data: client }] = await Promise.all([
      supabase.from("user_roles").select("role").eq("user_id", user.id),
      supabase.from("clients").select("id, full_name, access_enabled").eq("user_id", user.id).maybeSingle(),
    ]);
    const meta = user.user_metadata as Record<string, unknown>;
    const metaName = typeof meta["full_name"] === "string" ? (meta["full_name"] as string) : null;
    const isAdmin = (roles ?? []).some((r) => r.role === "admin");
    return {
      userId: user.id,
      email: user.email ?? "",
      isAdmin,
      accessOff: portalSwitchedOff({ isAdmin, client: client ?? null }),
      clientId: client?.id ?? null,
      fullName: client?.full_name ?? metaName ?? user.email ?? "Guest",
    };
  },
  staleTime: 60_000,
});
