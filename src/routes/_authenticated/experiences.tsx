import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { experiencesQuery, myTripsQuery } from "@/lib/trip-queries";
import { acknowledgeExperienceRequest } from "@/lib/client-emails.functions";
import { MessageCircle } from "lucide-react";
import { CONCIERGE_WHATSAPP_LINK, isPastTrip, type Experience } from "@/lib/trip-utils";
import { CONFIRMATION_NOTE, priceLabel } from "@/lib/collections";
import { CatalogueView } from "@/components/gk/CatalogueView";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/experiences")({
  head: () => ({
    meta: [
      { title: "Signature Collections — Golden Key Privé" },
      { name: "description", content: "Request experiences from Golden Key Concierge's five Signature Collections." },
      { property: "og:title", content: "Signature Collections — Golden Key Privé" },
      { property: "og:description", content: "Request an experience; your concierge confirms availability and pricing." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(experiencesQuery), context.queryClient.ensureQueryData(myTripsQuery)]),
  component: Experiences,
});

function Experiences() {
  const { data: exps } = useSuspenseQuery(experiencesQuery);
  const [sel, setSel] = useState<Experience | null>(null);
  const visible = exps.filter((e) => e.active);
  return (
    <div className="mx-auto max-w-6xl px-5 py-12 md:px-8">
      <p className="eyebrow text-gold">Golden Key Concierge</p>
      <h1 className="mt-2 text-4xl md:text-5xl">Signature Collections</h1>
      <p className="mt-3 max-w-xl text-muted-foreground">Choose anything you would like arranged and send a request. Your concierge will reply personally.</p>
      {visible.length > 0 ? (
        <div className="mt-8"><CatalogueView experiences={visible} onRequest={setSel} /></div>
      ) : (
        <div className="mt-10 max-w-xl rounded-sm border border-border bg-card p-6">
          <h2 className="text-2xl">Our Signature Collections are being prepared.</h2>
          <p className="mt-2 text-sm text-muted-foreground">In the meantime, your concierge can arrange anything you have in mind.</p>
          <a href={CONCIERGE_WHATSAPP_LINK} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex items-center gap-2 rounded-sm bg-navy px-5 py-3 text-sm text-ivory hover:bg-navy-deep">
            <MessageCircle className="size-4" /> WhatsApp Golden Key Concierge
          </a>
        </div>
      )}
      <RequestDialog exp={sel} onClose={() => setSel(null)} />
    </div>
  );
}

function RequestDialog({ exp, onClose }: { exp: Experience | null; onClose: () => void }) {
  const { data: trips } = useSuspenseQuery(myTripsQuery);
  const upcoming = trips.filter((t) => !isPastTrip(t));
  const acknowledge = useServerFn(acknowledgeExperienceRequest);
  const [tripId, setTripId] = useState("");
  const [date, setDate] = useState("");
  const [guests, setGuests] = useState(2);
  const [notes, setNotes] = useState("");
  // Each experience starts with empty fields, so nothing carries over from the previous request.
  const [last, setLast] = useState(exp);
  if (exp !== last) {
    setLast(exp);
    if (exp) { setTripId(""); setDate(""); setGuests(2); setNotes(""); }
  }
  // A journey that is no longer offered in the list is never sent.
  const linkedTrip = upcoming.some((t) => t.id === tripId) ? tripId : "";
  const m = useMutation({
    mutationFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      const { data, error } = await supabase.from("experience_requests").insert({
        experience_id: exp!.id, trip_id: linkedTrip || null, preferred_date: date || null, guests, notes, user_id: u.user!.id,
      }).select("id").single();
      if (error) throw error;
      return data.id;
    },
    onSuccess: (requestId) => {
      toast.success("Request sent. Your concierge will confirm availability and pricing.");
      onClose();
      // The request is saved; the acknowledgement email is a courtesy and never blocks it.
      void acknowledge({ data: { requestId } }).catch(() => undefined);
    },
    onError: () => toast.error("The request could not be sent. Please try again."),
  });
  return (
    <Dialog open={!!exp} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle className="font-serif text-2xl">{exp?.title}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          {exp && <p className="text-sm text-navy">{exp.category} · {priceLabel(exp.price_from, exp.currency)}</p>}
          {upcoming.length > 0 && (
            <div className="space-y-1.5">
              <Label htmlFor="trip">For which journey?</Label>
              <select id="trip" value={linkedTrip} onChange={(e) => setTripId(e.target.value)} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                <option value="">Not linked to a journey</option>
                {upcoming.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
              </select>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label htmlFor="date">Preferred date</Label><Input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
            <div className="space-y-1.5"><Label htmlFor="guests">Guests</Label><Input id="guests" type="number" min={1} value={guests} onChange={(e) => setGuests(Number(e.target.value))} /></div>
          </div>
          <div className="space-y-1.5"><Label htmlFor="notes">Notes for your concierge</Label><Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} /></div>
          <p className="text-xs text-muted-foreground">{CONFIRMATION_NOTE}</p>
          <Button onClick={() => m.mutate()} disabled={m.isPending} className="w-full bg-gold-gradient text-navy-deep">Send request</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
