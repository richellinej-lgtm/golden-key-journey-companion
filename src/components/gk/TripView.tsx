import { useState } from "react";
import { toast } from "sonner";
import {
  Plane, Hotel, Car, Utensils, Ship, FileText, CreditCard, MapPin, Clock, Hash, MessageCircle, CalendarDays, Sparkles, Download, ExternalLink,
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  CATEGORY_LABEL, daysUntil, fmtDate, fmtMoney, fmtRange, fmtTime, groupByDay, outstanding, whatsappLink,
  type Category, type Doc, type Item, type Payment, type Trip,
} from "@/lib/trip-utils";
import { openDocument } from "@/lib/trip-queries";
import { PrivateImage } from "./PrivateImage";

const ICON: Record<Category, typeof Plane> = {
  flight: Plane, accommodation: Hotel, excursion: Ship, transfer: Car, car_rental: Car, chauffeur: Car, dining: Utensils, other: Sparkles,
};

export function TripView({
  trip, items, payments: allPayments, docs, clientName, preview = false,
}: { trip: Trip; items: Item[]; payments: Payment[]; docs: Doc[]; clientName?: string | undefined; preview?: boolean }) {
  const d = daysUntil(trip.start_date);
  const wa = whatsappLink(trip.concierge_whatsapp, `Hello ${trip.concierge_name ?? ""}, regarding my journey "${trip.title}"…`);
  const by = (cats: Category[]) => items.filter((i) => cats.includes(i.category));
  // Clients never receive cancelled invoices; the administrator preview does, so leave them out here too.
  const payments = allPayments.filter((p) => !p.cancelled_at);
  const due = payments.reduce((s, p) => s + outstanding(p), 0);
  const currency = payments[0]?.currency ?? "USD";

  return (
    <div>
      <section className="relative isolate overflow-hidden bg-navy text-ivory">
        {trip.cover_image_url && (
          <PrivateImage src={trip.cover_image_url} alt={trip.destination} fetchPriority="high" className="absolute inset-0 -z-10 h-full w-full object-cover" />
        )}
        <div className="absolute inset-0 -z-10 bg-hero-fade" />
        <div className="mx-auto max-w-6xl px-5 pb-10 pt-24 md:px-8 md:pb-16 md:pt-40">
          {preview && (
            <span className="eyebrow mb-4 inline-block rounded-sm bg-gold px-3 py-1 text-navy-deep">Preview · as the client sees it</span>
          )}
          {clientName && <p className="eyebrow text-gold">Welcome, {clientName}</p>}
          <h1 className="mt-3 max-w-3xl text-4xl leading-[1.05] md:text-6xl">{trip.title}</h1>
          <p className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-ivory/85">
            <span className="flex items-center gap-1.5"><MapPin className="size-4 text-gold" />{trip.destination}{trip.country ? `, ${trip.country}` : ""}</span>
            <span className="flex items-center gap-1.5"><CalendarDays className="size-4 text-gold" />{fmtRange(trip.start_date, trip.end_date)}</span>
          </p>
          <div className="mt-8 flex flex-wrap items-end gap-6">
            {d !== null && d > 0 && (
              <div>
                <div className="font-serif text-6xl leading-none text-gold md:text-7xl">{d}</div>
                <div className="eyebrow mt-1 text-ivory/70">{d === 1 ? "day to go" : "days to go"}</div>
              </div>
            )}
            {d !== null && d <= 0 && <div className="eyebrow rounded-sm border border-gold/60 px-3 py-1.5 text-gold">{isOver(trip) ? "Journey complete" : "Your journey is underway"}</div>}
            {wa && (
              <a href={wa} target="_blank" rel="noopener noreferrer" className="ml-auto inline-flex items-center gap-2 rounded-sm bg-gold-gradient px-5 py-3 text-sm font-medium text-navy-deep shadow-elegant">
                <MessageCircle className="size-4" /> WhatsApp {trip.concierge_name?.split(" ")[0] ?? "your concierge"}
              </a>
            )}
          </div>
        </div>
      </section>

      {trip.summary && (
        <p className="mx-auto max-w-3xl px-5 py-10 text-center font-serif text-xl italic leading-relaxed text-navy/85 md:text-2xl">{trip.summary}</p>
      )}

      <div className="mx-auto max-w-6xl px-4 pb-16 md:px-8">
        <Tabs defaultValue="itinerary">
          <TabsList className="h-auto w-full justify-start gap-1 overflow-x-auto rounded-none border-b border-border bg-transparent p-0">
            {[
              ["itinerary", "Itinerary"], ["travel", "Flights & transport"], ["stay", "Stay"], ["experiences", "Excursions"],
              ["dining", "Dining"], ["documents", "Documents"], ["payments", "Payments"],
            ].map(([v, l]) => (
              <TabsTrigger key={v} value={v!} className="shrink-0 rounded-none border-b-2 border-transparent px-3 py-3 text-xs tracking-[0.15em] uppercase data-[state=active]:border-gold data-[state=active]:bg-transparent data-[state=active]:shadow-none">
                {l}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="itinerary" className="pt-8"><Itinerary items={items} /></TabsContent>
          <TabsContent value="travel" className="pt-8"><ItemGrid items={by(["flight", "transfer", "car_rental", "chauffeur"])} empty="No flights or transport yet." /></TabsContent>
          <TabsContent value="stay" className="pt-8"><ItemGrid items={by(["accommodation"])} empty="Accommodation details will appear here." large /></TabsContent>
          <TabsContent value="experiences" className="pt-8"><ItemGrid items={by(["excursion", "other"])} empty="No excursions booked yet." /></TabsContent>
          <TabsContent value="dining" className="pt-8"><ItemGrid items={by(["dining"])} empty="No restaurant reservations yet." /></TabsContent>
          <TabsContent value="documents" className="pt-8"><Documents docs={docs} /></TabsContent>
          <TabsContent value="payments" className="pt-8">
            <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-4">
              <span className="eyebrow text-muted-foreground">Outstanding balance</span>
              <span className="font-serif text-4xl">{fmtMoney(due, currency)}</span>
            </div>
            <Payments payments={payments} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

function isOver(t: Trip) {
  const end = daysUntil(t.end_date ?? t.start_date);
  return end !== null && end < 0;
}

function Itinerary({ items }: { items: Item[] }) {
  const days = groupByDay(items);
  const [open, setOpen] = useState<string | null>(null);
  if (!days.length) return <Empty text="Your concierge is curating the itinerary." />;
  return (
    <ol className="relative space-y-10 border-l border-gold/40 pl-6 md:pl-10">
      {days.map(([day, list], i) => (
        <li key={day}>
          <span className="absolute -left-[7px] mt-2 size-3.5 rounded-full border-2 border-gold bg-background" />
          <p className="eyebrow text-gold">Day {i + 1}</p>
          <h3 className="text-2xl">{day === "unscheduled" ? "To be scheduled" : fmtDate(day, "EEEE, d MMMM")}</h3>
          <div className="mt-4 space-y-3">
            {list.map((it) => {
              const Icon = ICON[it.category];
              const expanded = open === it.id;
              return (
                <button key={it.id} onClick={() => setOpen(expanded ? null : it.id)} className="block w-full rounded-sm border border-border bg-card p-4 text-left transition-shadow hover:shadow-elegant">
                  <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3">
                    <span className="rounded-full bg-champagne p-2 text-navy"><Icon className="size-4" /></span>
                    <div className="min-w-0">
                      <p className="eyebrow text-[0.6rem] text-muted-foreground">{CATEGORY_LABEL[it.category]}</p>
                      <p className="font-serif text-lg leading-snug">{it.title}</p>
                    </div>
                    <span className="shrink-0 text-sm text-muted-foreground">{fmtTime(it.start_time)}</span>
                  </div>
                  {expanded && <ItemDetails it={it} />}
                </button>
              );
            })}
          </div>
        </li>
      ))}
    </ol>
  );
}

function ItemDetails({ it }: { it: Item }) {
  return (
    <div className="mt-4 space-y-2 border-t border-border pt-4 text-sm text-navy/80">
      {it.description && <p>{it.description}</p>}
      {it.location && <Row icon={MapPin} label="Location" value={it.location} />}
      {it.meeting_point && <Row icon={MapPin} label="Meeting point" value={it.meeting_point} />}
      {it.start_time && <Row icon={Clock} label="Time" value={`${fmtTime(it.start_time)}${it.end_time ? ` – ${fmtTime(it.end_time)}` : ""}`} />}
      {it.provider && <Row icon={Sparkles} label="Provider" value={it.provider} />}
      {it.confirmation_code && <Row icon={Hash} label="Confirmation" value={it.confirmation_code} copy />}
      {it.instructions && <p className="rounded-sm bg-champagne/60 p-3 italic">{it.instructions}</p>}
    </div>
  );
}

function Row({ icon: Icon, label, value, copy }: { icon: typeof Plane; label: string; value: string; copy?: boolean }) {
  return (
    <p className="flex items-start gap-2">
      <Icon className="mt-0.5 size-4 shrink-0 text-gold" />
      <span className="text-muted-foreground">{label}:</span>
      <span
        className={copy ? "font-medium tracking-wider underline decoration-gold/50 underline-offset-4" : "font-medium"}
        onClick={copy ? (e) => { e.stopPropagation(); void navigator.clipboard?.writeText(value); toast.success("Reference copied"); } : undefined}
      >
        {value}
      </span>
    </p>
  );
}

function ItemGrid({ items, empty, large }: { items: Item[]; empty: string; large?: boolean }) {
  if (!items.length) return <Empty text={empty} />;
  return (
    <div className={large ? "space-y-8" : "grid gap-5 md:grid-cols-2"}>
      {items.map((it) => {
        const Icon = ICON[it.category];
        return (
          <article key={it.id} className="overflow-hidden rounded-sm border border-border bg-card shadow-elegant">
            {it.image_url && <PrivateImage src={it.image_url} alt={it.title} loading="lazy" className={large ? "aspect-[16/8] w-full object-cover" : "aspect-[16/9] w-full object-cover"} />}
            <div className="p-5">
              <p className="eyebrow flex items-center gap-2 text-[0.6rem] text-gold"><Icon className="size-3.5" />{CATEGORY_LABEL[it.category]} · {fmtDate(it.day_date, "EEE d MMM")}</p>
              <h3 className="mt-2 text-2xl">{it.title}</h3>
              <ItemDetails it={it} />
            </div>
          </article>
        );
      })}
    </div>
  );
}

function Documents({ docs }: { docs: Doc[] }) {
  if (!docs.length) return <Empty text="Travel documents and confirmations will appear here." />;
  return (
    <ul className="divide-y divide-border rounded-sm border border-border bg-card">
      {docs.map((d) => (
        <li key={d.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 p-4">
          <FileText className="size-5 text-gold" />
          <div className="min-w-0">
            <p className="truncate font-medium">{d.title}</p>
            <p className="eyebrow text-[0.6rem] text-muted-foreground">{d.kind}</p>
          </div>
          <button
            onClick={() => openDocument(d.storage_path, d.id).catch(() => toast.error("This document could not be opened."))}
            className="inline-flex items-center gap-1.5 rounded-sm border border-border px-3 py-2 text-xs uppercase tracking-wider hover:border-gold"
          >
            <Download className="size-3.5" /> Open
          </button>
        </li>
      ))}
    </ul>
  );
}

const STATUS_STYLE: Record<string, string> = {
  paid: "bg-champagne text-navy", partial: "bg-gold-soft text-navy-deep", pending: "border border-gold text-navy", overdue: "bg-destructive text-destructive-foreground",
};

function Payments({ payments }: { payments: Payment[] }) {
  if (!payments.length) return <Empty text="No payments scheduled." />;
  return (
    <div className="space-y-3">
      {payments.map((p) => {
        const owe = outstanding(p);
        return (
          <div key={p.id} className="grid gap-3 rounded-sm border border-border bg-card p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <CreditCard className="size-4 text-gold" />
                <p className="font-medium">{p.description}</p>
                <span className={`eyebrow rounded-sm px-2 py-0.5 text-[0.55rem] ${STATUS_STYLE[p.status] ?? ""}`}>{p.status}</span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {fmtMoney(Number(p.amount), p.currency)} total · {fmtMoney(Number(p.amount_paid), p.currency)} received{p.due_date ? ` · due ${fmtDate(p.due_date, "d MMM yyyy")}` : ""}
              </p>
            </div>
            {owe > 0 && p.payment_link && (
              <a href={p.payment_link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 rounded-sm bg-navy px-4 py-2.5 text-sm text-ivory hover:bg-navy-deep">
                Pay {fmtMoney(owe, p.currency)} <ExternalLink className="size-3.5" />
              </a>
            )}
          </div>
        );
      })}
      <p className="pt-2 text-xs text-muted-foreground">Payments are completed securely on our payment partner's page. Golden Key Privé never stores card details.</p>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="rounded-sm border border-dashed border-border p-10 text-center font-serif text-lg italic text-muted-foreground">{text}</p>;
}
