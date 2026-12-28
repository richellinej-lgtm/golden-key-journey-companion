import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { passwordErrorMessage } from "@/lib/password-errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/gk/Logo";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Set your password — Golden Key Privé" },
      { name: "description", content: "Choose a password for your Golden Key Privé account." },
      { property: "og:title", content: "Set your password — Golden Key Privé" },
      { property: "og:description", content: "Choose a password for your account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (pw.length < 8) { toast.error("Please use at least 8 characters."); return; }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) { toast.error(passwordErrorMessage(error)); return; }
    toast.success("Your password is set. Welcome to Golden Key Privé.");
    navigate({ to: "/trips", replace: true });
  }
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-navy px-6 text-ivory">
      <Logo size={64} withText={false} />
      <h1 className="mt-6 text-4xl">Set your password</h1>
      <p className="mt-2 text-sm text-ivory/65">Your private portal awaits.</p>
      <form onSubmit={submit} className="mt-8 w-full max-w-sm space-y-4">
        <Label htmlFor="pw" className="text-ivory/80">New password</Label>
        <Input id="pw" type="password" value={pw} onChange={(e) => setPw(e.target.value)} className="border-ivory/20 bg-navy-deep text-ivory" />
        <Button disabled={busy} className="w-full bg-gold-gradient text-navy-deep">Save password</Button>
      </form>
    </div>
  );
}
