import { useState } from "react";
import { Images, X } from "lucide-react";
import { PublicLayout } from "@/components/layout/public-layout";
import { PageBanner } from "@/components/public/section";
import { EmptyState, Skeleton } from "@/components/ui/misc";
import { useAlbums } from "@/queries/school";
import type { GalleryPhoto } from "@/lib/types";

export function GalleryPage() {
  const albums = useAlbums();
  const [albumId, setAlbumId] = useState<string | null>(null);
  const [photo, setPhoto] = useState<GalleryPhoto | null>(null);

  const list = albums.data ?? [];
  const current = list.find((a) => a.id === (albumId ?? list[0]?.id));

  return (
    <PublicLayout>
      <PageBanner
        eyebrow="Galerie"
        title="Des souvenirs qui racontent l'année."
        description="Ateliers, fêtes et sorties : quelques instants partagés par nos élèves et nos équipes."
        image="/images/classe-science.jpg"
      />
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        {albums.isLoading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="aspect-[4/3]" />)}</div>
        ) : !current ? (
          <EmptyState icon={Images} title="Aucun album pour le moment" description="Les photos de l'année seront publiées ici." />
        ) : (
          <>
            <div className="mb-8 flex flex-wrap gap-2" role="tablist" aria-label="Albums">
              {list.map((a) => (
                <button
                  key={a.id}
                  role="tab"
                  aria-selected={a.id === current.id}
                  onClick={() => setAlbumId(a.id)}
                  className={`rounded-full px-4 py-2 text-sm font-semibold transition ${a.id === current.id ? "bg-brand-700 text-white" : "bg-mist-100 text-mist-700 hover:bg-mist-200"}`}
                >
                  {a.title} <span className="opacity-70">· {a.schoolYear}</span>
                </button>
              ))}
            </div>
            {current.photos.length === 0 ? (
              <EmptyState icon={Images} title="Cet album est vide" />
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {current.photos.map((p) => (
                  <button key={p.id} type="button" onClick={() => setPhoto(p)} className="group relative aspect-[4/3] overflow-hidden rounded-2xl bg-mist-100 text-left shadow-card">
                    <img src={p.src} alt={p.caption} loading="lazy" className="size-full object-cover transition duration-500 group-hover:scale-105" />
                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-brand-900/85 to-transparent p-4 text-sm font-semibold text-white">{p.caption}</span>
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </section>

      {photo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-900/90 p-4">
          <button type="button" className="absolute inset-0 cursor-default" aria-label="Fermer la photo" onClick={() => setPhoto(null)} />
          <button type="button" onClick={() => setPhoto(null)} className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20" aria-label="Fermer">
            <X className="size-5" />
          </button>
          <figure className="relative max-w-4xl pointer-events-none">
            <img src={photo.src} alt={photo.caption} className="max-h-[80vh] rounded-2xl object-contain" />
            <figcaption className="mt-3 text-center text-sm text-brand-100">{photo.caption}</figcaption>
          </figure>
        </div>
      )}
    </PublicLayout>
  );
}
