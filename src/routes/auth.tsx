import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { meQuery } from "@/lib/session";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/gk/Logo";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — Golden Key Privé" },
      { name: "description", content: "Sign in to your private Golden Key Privé travel portal." },
      { property: "og:title", content: "Sign in — Golden Key Privé" },
      { property: "og:description", content: "Private client sign in." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"signin" | "forgot">("signin");
  const [busy, setBusy] = useState(false);

  async function goHome() {
    const me = await qc.fetchQuery({ ...meQuery, staleTime: 0 });
    navigate({ to: me?.isAdmin ? "/admin" : "/trips", replace: true });
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    if (mode === "forgot") {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
      setBusy(false);
      if (error) { toast.error("We couldn't send the reset email. Please try again."); return; }
      toast.success("If an account exists, a reset link is on its way.");
      setMode("signin");
      return;
    }
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) { toast.error("Email or password is incorrect."); return; }
    await goHome();
  }

  async function oauth(provider: "google" | "lovable") {
    const r = await lovable.auth.signInWithOAuth(provider, { redirect_uri: `${window.location.origin}/auth` });
    if (r.error) { toast.error("Sign-in was not completed. Access is by invitation only."); return; }
    if (r.redirected) return;
    await goHome();
  }

  return (
    <div className="grid min-h-screen md:grid-cols-2">
      <div className="relative hidden md:block">
        <img src="/images/catamaran.jpg" alt="Catamaran at sunset" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-hero-fade" />
        <p className="absolute bottom-10 left-10 max-w-sm font-serif text-3xl italic text-ivory">“The art of travel is in the details we take care of for you.”</p>
      </div>
      <div className="flex flex-col bg-navy px-6 py-8 text-ivory md:px-16">
        <Logo size={52} />
        <div className="my-auto w-full max-w-sm py-12">
          <p className="eyebrow text-gold">Private access</p>
          <h1 className="mt-2 text-4xl">{mode === "signin" ? "Welcome back" : "Reset your password"}</h1>
          <p className="mt-2 text-sm text-ivory/65">Golden Key Privé is available by personal invitation from your concierge.</p>
          <form onSubmit={submit} className="mt-8 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-ivory/80">Email</Label>
              <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="border-ivory/20 bg-navy-deep text-ivory" />
            </div>
            {mode === "signin" && (
              <div className="space-y-1.5">
                <Label htmlFor="password" className="text-ivory/80">Password</Label>
                <Input id="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="border-ivory/20 bg-navy-deep text-ivory" />
              </div>
            )}
            <Button type="submit" disabled={busy} className="w-full bg-gold-gradient text-navy-deep hover:opacity-90">
              {mode === "signin" ? "Sign in" : "Send reset link"}
            </Button>
          </form>
          <button onClick={() => setMode(mode === "signin" ? "forgot" : "signin")} className="mt-4 text-xs text-gold underline-offset-4 hover:underline">
            {mode === "signin" ? "Forgot your password?" : "Back to sign in"}
          </button>
          {mode === "signin" && (
            <div className="mt-8 space-y-3 border-t border-ivory/15 pt-8">
              <Button type="button" onClick={() => oauth("google")} className="w-full gap-2.5 border border-[#747775] bg-[#FFFFFF] text-[#1F1F1F] hover:bg-[#FFFFFF]/90">
                <svg aria-hidden="true" width="18" height="18" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
                Continue with Google
              </Button>
              <Button type="button" variant="outline" onClick={() => oauth("lovable")} className="w-full border-ivory/25 bg-transparent text-ivory hover:bg-ivory/10 hover:text-ivory">
                <LovableMark /> Continue with Lovable
              </Button>
            </div>
          )}
          <p className="mt-8 text-[0.7rem] text-ivory/45">
            Protected by our{" "}
            <Link to="/privacy" className="underline underline-offset-4 hover:text-gold">
              privacy policy
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
