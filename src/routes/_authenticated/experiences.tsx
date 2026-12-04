import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { experiencesQuery, myTripsQuery } from "@/lib/trip-queries";
import { fmtMoney, isPastTrip, type Experience } from "@/lib/trip-utils";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/experiences")({
  head: () => ({
    meta: [
      { title: "Curated experiences — Golden Key Privé" },
      { name: "description", content: "Request additional curated experiences for your journey." },
      { property: "og:title", content: "Curated experiences — Golden Key Privé" },
      { property: "og:description", content: "Curated experiences." },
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
  return (
    <div className="mx-auto max-w-6xl px-5 py-12 md:px-8">
      <p className="eyebrow text-gold">Curated for you</p>
      <h1 className="mt-2 text-4xl md:text-5xl">Additional experiences</h1>
      <p className="mt-3 max-w-xl text-muted-foreground">Request any experience below and your concierge will confirm availability and pricing.</p>
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {exps.filter((e) => e.active).map((e) => (
          <article key={e.id} className="flex flex-col overflow-hidden rounded-sm bg-card shadow-elegant">
            {e.image_url && <img src={e.image_url} alt={e.title} loading="lazy" className="aspect-[4/3] w-full object-cover" />}
            <div className="flex flex-1 flex-col p-5">
              <p className="eyebrow text-[0.6rem] text-gold">{e.destination} · {e.category}</p>
              <h3 className="mt-1 text-2xl leading-snug">{e.title}</h3>
              <p className="mt-2 flex-1 text-sm text-muted-foreground">{e.description}</p>
              <div className="mt-4 flex items-center justify-between">
                {e.price_from != null && <span className="text-sm">From {fmtMoney(Number(e.price_from), e.currency)}</span>}
                <Button size="sm" onClick={() => setSel(e)} className="bg-navy text-ivory hover:bg-navy-deep">Request</Button>
              </div>
            </div>
          </article>
        ))}
      </div>
      <RequestDialog exp={sel} onClose={() => setSel(null)} />
    </div>
  );
}

function RequestDialog({ exp, onClose }: { exp: Experience | null; onClose: () => void }) {
  const { data: trips } = useSuspenseQuery(myTripsQuery);
  const upcoming = trips.filter((t) => !isPastTrip(t));
  const [tripId, setTripId] = useState("");
  const [date, setDate] = useState("");
  const [guests, setGuests] = useState(2);
  const [notes, setNotes] = useState("");
  const m = useMutation({
    mutationFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      const { error } = await supabase.from("experience_requests").insert({
        experience_id: exp!.id, trip_id: tripId || null, preferred_date: date || null, guests, notes, user_id: u.user!.id,
      });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Request sent. Your concierge will be in touch shortly."); onClose(); setNotes(""); },
    onError: () => toast.error("The request could not be sent. Please try again."),
  });
  return (
    <Dialog open={!!exp} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle className="font-serif text-2xl">{exp?.title}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          {upcoming.length > 0 && (
            <div className="space-y-1.5">
              <Label htmlFor="trip">For which journey?</Label>
              <select id="trip" value={tripId} onChange={(e) => setTripId(e.target.value)} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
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
          <Button onClick={() => m.mutate()} disabled={m.isPending} className="w-full bg-gold-gradient text-navy-deep">Send request</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
