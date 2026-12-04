import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { meQuery } from "@/lib/session";

export const Route = createFileRoute("/_authenticated/admin")({
  beforeLoad: async ({ context }) => {
    const me = await context.queryClient.ensureQueryData(meQuery);
    if (!me?.isAdmin) throw redirect({ to: "/trips" });
  },
  component: () => (
    <div className="mx-auto max-w-7xl px-4 py-10 md:px-8">
      <Outlet />
    </div>
  ),
});
