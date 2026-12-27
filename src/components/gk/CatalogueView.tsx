import { Info } from "lucide-react";
import { CONFIRMATION_NOTE, groupByCollection, priceLabel } from "@/lib/collections";
import type { Experience } from "@/lib/trip-utils";
import { Button } from "@/components/ui/button";

/** The catalogue as clients see it, grouped by Signature Collection. Without onRequest the cards are a read-only preview. */
export function CatalogueView({ experiences, onRequest }: { experiences: readonly Experience[]; onRequest?: (e: Experience) => void }) {
  const groups = groupByCollection(experiences);
  return (
    <div>
      <p className="flex max-w-2xl items-start gap-3 rounded-sm border border-gold/40 bg-champagne/40 p-4 text-sm text-navy">
        <Info className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />
        <span>{CONFIRMATION_NOTE}</span>
      </p>
      {groups.map((g, gi) => (
        <section key={g.name} className="mt-14" aria-labelledby={`collection-${gi}`}>
          <p className="eyebrow text-gold">Signature Collection {String(gi + 1).padStart(2, "0")}</p>
          <h2 id={`collection-${gi}`} className="mt-2 text-3xl md:text-4xl">{g.name}</h2>
          {g.tagline && <p className="mt-2 text-muted-foreground">{g.tagline}</p>}
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {g.items.map((e) => (
              <article key={e.id} className="flex flex-col overflow-hidden rounded-sm bg-card shadow-elegant">
                {e.image_url ? (
                  <img src={e.image_url} alt="" loading="lazy" width={1200} height={900} className="aspect-[4/3] w-full bg-muted object-cover" />
                ) : (
                  <div className="aspect-[4/3] w-full bg-navy" aria-hidden />
                )}
                <div className="flex flex-1 flex-col p-5">
                  <p className="eyebrow text-[0.6rem] text-gold">{e.destination}</p>
                  <h3 className="mt-1 text-2xl leading-snug">{e.title}</h3>
                  <p className="mt-2 flex-1 text-sm text-muted-foreground">{e.description}</p>
                  <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                    <span className="text-sm text-navy">{priceLabel(e.price_from, e.currency)}</span>
                    {onRequest && (
                      <Button size="sm" onClick={() => onRequest(e)} aria-label={`Request ${e.title}`} className="shrink-0 bg-navy text-ivory hover:bg-navy-deep">
                        Request
                      </Button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
