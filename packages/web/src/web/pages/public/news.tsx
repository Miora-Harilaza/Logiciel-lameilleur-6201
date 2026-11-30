import { useMemo, useState } from "react";
import { Newspaper, Search, Star } from "lucide-react";
import { PublicLayout } from "@/components/layout/public-layout";
import { PageBanner } from "@/components/public/section";
import { Badge, EmptyState, Skeleton } from "@/components/ui/misc";
import { useNews } from "@/queries/school";
import { formatDate } from "@/lib/format";
import type { NewsCategory } from "@/lib/types";

const CATEGORIES: NewsCategory[] = ["Annonce", "Information", "Communiqué"];

export function NewsPage() {
  const news = useNews();
  const [category, setCategory] = useState<NewsCategory | "Toutes">("Toutes");
  const [query, setQuery] = useState("");

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (news.data ?? [])
      .filter((n) => category === "Toutes" || n.category === category)
      .filter((n) => !q || `${n.title} ${n.body}`.toLowerCase().includes(q))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [news.data, category, query]);

  return (
    <PublicLayout>
      <PageBanner
        eyebrow="Actualités"
        title="Les nouvelles de l'école."
        description="Annonces, informations pratiques et communiqués destinés aux familles."
        image="/images/bibliotheque.jpg"
      />
      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <fieldset className="flex flex-wrap gap-2">
            <legend className="sr-only">Filtrer par type</legend>
            {(["Toutes", ...CATEGORIES] as const).map((c) => (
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
          <div className="relative block sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-mist-400" />
            <input className="input pl-9" aria-label="Rechercher une actualité" placeholder="Rechercher…" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
        </div>

        {news.isLoading ? (
          <div className="space-y-4">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-32" />)}</div>
        ) : list.length === 0 ? (
          <EmptyState icon={Newspaper} title="Aucune actualité trouvée" description="Modifiez la recherche ou le filtre." />
        ) : (
          <div className="space-y-5">
            {list.map((n) => (
              <article key={n.id} className="card p-6">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <Badge tone={n.category === "Communiqué" ? "sun" : "blue"}>{n.category}</Badge>
                  {n.important && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700">
                      <Star className="size-3.5 fill-amber-500 text-amber-500" /> Important
                    </span>
                  )}
                  <time className="ml-auto text-xs text-mist-500" dateTime={n.date}>{formatDate(n.date)}</time>
                </div>
                <h2 className="text-xl font-bold text-brand-900">{n.title}</h2>
                <p className="mt-3 leading-relaxed text-mist-600">{n.body}</p>
              </article>
            ))}
          </div>
        )}
      </section>
    </PublicLayout>
  );
}
