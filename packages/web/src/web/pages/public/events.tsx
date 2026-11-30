import { useMemo, useState } from "react";
import { CalendarDays, Clock, MapPin } from "lucide-react";
import { PublicLayout } from "@/components/layout/public-layout";
import { PageBanner } from "@/components/public/section";
import { EmptyState, Skeleton } from "@/components/ui/misc";
import { useEvents } from "@/queries/school";
import { formatDate, todayIso } from "@/lib/format";
import type { EventCategory } from "@/lib/types";

const CATEGORIES: EventCategory[] = ["Fête scolaire", "Journée culturelle", "Activité sportive", "Sortie pédagogique", "Cérémonie & réunion"];

export function EventsPage() {
  const events = useEvents();
  const [category, setCategory] = useState<EventCategory | "Tous">("Tous");
  const today = todayIso();

  const list = useMemo(
    () =>
      (events.data ?? [])
        .filter((e) => category === "Tous" || e.category === category)
        .sort((a, b) => a.date.localeCompare(b.date)),
    [events.data, category],
  );
  const upcoming = list.filter((e) => e.date >= today);
  const past = list.filter((e) => e.date < today).reverse();

  return (
    <PublicLayout>
      <PageBanner
        eyebrow="Événements"
        title="Au fil de l'année, la vie de l'école."
        description="Fêtes, sorties, spectacles et rencontres sportives : retrouvez le calendrier des temps forts."
        image="/images/fete-scolaire.jpg"
      />
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <fieldset className="mb-10 flex flex-wrap gap-2">
          <legend className="sr-only">Filtrer par catégorie</legend>
          {(["Tous", ...CATEGORIES] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              aria-pressed={category === c}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition ${category === c ? "bg-brand-700 text-white" : "bg-mist-100 text-mist-700 hover:bg-mist-200"}`}
            >
              {c}
            </button>
          ))}
        </fieldset>

        {events.isLoading ? (
          <div className="grid gap-6 md:grid-cols-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-44" />)}</div>
        ) : list.length === 0 ? (
          <EmptyState icon={CalendarDays} title="Aucun événement dans cette catégorie" description="Essayez une autre catégorie ou revenez bientôt." />
        ) : (
          <>
            <h2 className="mb-6 text-xl font-extrabold text-brand-900">À venir</h2>
            {upcoming.length === 0 ? (
              <p className="mb-12 text-mist-500">Aucun événement programmé pour le moment.</p>
            ) : (
              <div className="mb-14 grid gap-6 md:grid-cols-2">
                {upcoming.map((e) => (
                  <article key={e.id} className="card flex gap-5 p-6">
                    <div className="flex w-20 shrink-0 flex-col items-center justify-center rounded-2xl bg-brand-900 py-4 text-center text-white">
                      <span className="text-xs font-bold uppercase text-sun-300">{new Date(`${e.date}T00:00:00`).toLocaleString("fr-FR", { month: "short" })}</span>
                      <span className="text-3xl font-extrabold">{new Date(`${e.date}T00:00:00`).getDate()}</span>
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs font-bold uppercase tracking-wider text-brand-600">{e.category}</span>
                      <h3 className="mt-1 text-lg font-bold text-brand-900">{e.title}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-mist-600">{e.description}</p>
                      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-mist-500">
                        <span className="flex items-center gap-1"><Clock className="size-3.5" /> {e.time}</span>
                        <span className="flex items-center gap-1"><MapPin className="size-3.5" /> {e.location}</span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
            {past.length > 0 && (
              <>
                <h2 className="mb-6 text-xl font-extrabold text-brand-900">Événements passés</h2>
                <ul className="divide-y divide-mist-200 rounded-2xl border border-mist-200 bg-white">
                  {past.map((e) => (
                    <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 px-6 py-4">
                      <div>
                        <p className="font-semibold text-brand-900">{e.title}</p>
                        <p className="text-xs text-mist-500">{e.category} · {e.location}</p>
                      </div>
                      <span className="text-sm font-medium text-mist-500">{formatDate(e.date)}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </>
        )}
      </section>
    </PublicLayout>
  );
}
