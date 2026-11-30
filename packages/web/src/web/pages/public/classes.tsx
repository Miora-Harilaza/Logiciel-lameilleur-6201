import { Link, useParams } from "wouter";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, CalendarRange, CheckCircle2, ClipboardList, Target, Wallet } from "lucide-react";
import { PublicLayout } from "@/components/layout/public-layout";
import { PageBanner, SectionHeading } from "@/components/public/section";
import { EmptyState, Skeleton } from "@/components/ui/misc";
import { LEVELS, LEVEL_BY_CODE } from "@/lib/levels";
import { useClasses, useFees } from "@/queries/school";
import { formatAr } from "@/lib/format";

export function ClassesPage() {
  const classes = useClasses();
  return (
    <PublicLayout>
      <PageBanner
        eyebrow="Nos classes"
        title="Du jardin d'enfants au CM2, un parcours complet."
        description="Chaque niveau propose des objectifs adaptés à l'âge des enfants, dans un cadre rassurant et stimulant."
        image="/images/recreation.jpg"
      />
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {LEVELS.map((level, i) => {
            const count = (classes.data ?? []).filter((c) => c.level === level.code).length;
            const maternelle = level.cycle === "Maternelle";
            return (
              <motion.div key={level.code} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: (i % 3) * 0.08 }}>
                <Link href={`/classes/${level.code}`} className="card group flex h-full flex-col p-6 transition hover:-translate-y-1 hover:shadow-lift">
                  <div className="flex items-center justify-between">
                    <span className={`flex size-14 items-center justify-center rounded-2xl text-lg font-extrabold ${maternelle ? "bg-brand-100 text-brand-700" : "bg-sun-100 text-amber-800"}`}>{level.code}</span>
                    <span className="text-xs font-semibold uppercase tracking-wide text-mist-500">{level.cycle}</span>
                  </div>
                  <h3 className="mt-5 text-xl font-extrabold text-brand-900">{level.label}</h3>
                  <p className="mt-1 text-sm font-semibold text-brand-600">{level.ageRange}</p>
                  <p className="mt-3 flex-1 text-sm leading-relaxed text-mist-500">{level.shortDescription}</p>
                  <div className="mt-6 flex items-center justify-between border-t border-mist-200 pt-4 text-sm">
                    {classes.isLoading ? <Skeleton className="h-4 w-24" /> : <span className="text-mist-500">{count} classe{count > 1 ? "s" : ""} ouverte{count > 1 ? "s" : ""}</span>}
                    <span className="flex items-center gap-1 font-semibold text-brand-600 group-hover:text-brand-800">Voir la fiche <ArrowRight className="size-4 transition group-hover:translate-x-0.5" /></span>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>
    </PublicLayout>
  );
}

export function ClassDetailPage() {
  const params = useParams<{ code: string }>();
  const code = (params.code ?? "").toUpperCase();
  const level = LEVEL_BY_CODE[code as keyof typeof LEVEL_BY_CODE];
  const fees = useFees();
  const classes = useClasses();

  if (!level) {
    return (
      <PublicLayout>
        <div className="mx-auto max-w-3xl px-4 py-24">
          <EmptyState icon={ArrowLeft} title="Niveau introuvable" description="Ce niveau n'existe pas dans notre établissement." action={<Link href="/classes" className="btn-primary">Voir tous les niveaux</Link>} />
        </div>
      </PublicLayout>
    );
  }

  const fee = fees.data?.find((f) => f.level === level.code);
  const groups = (classes.data ?? []).filter((c) => c.level === level.code);
  const maternelle = level.cycle === "Maternelle";

  return (
    <PublicLayout>
      <PageBanner eyebrow={`${level.cycle} · ${level.ageRange}`} title={level.label} description={level.shortDescription} image={maternelle ? "/images/hero-classe.jpg" : "/images/classe-science.jpg"}>
        <Link href={`/admissions?niveau=${level.code}`} className="btn-accent px-6 py-3">Inscrire mon enfant en {level.code}</Link>
        <Link href="/classes" className="btn border border-white/30 px-6 py-3 text-white hover:bg-white/10"><ArrowLeft className="size-4" /> Tous les niveaux</Link>
      </PageBanner>

      <section className="mx-auto grid max-w-7xl gap-8 px-4 py-20 sm:px-6 lg:grid-cols-3">
        <div className="space-y-8 lg:col-span-2">
          <div className="card p-7">
            <h2 className="text-xl font-extrabold text-brand-900">Description</h2>
            <p className="mt-3 leading-relaxed text-mist-500">{level.description}</p>
          </div>
          <div className="card p-7">
            <h2 className="flex items-center gap-2 text-xl font-extrabold text-brand-900"><Target className="size-5 text-brand-600" /> Objectifs pédagogiques</h2>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2">
              {level.objectives.map((o) => (
                <li key={o} className="flex gap-3 rounded-xl bg-mist-50 p-4 text-sm text-mist-700">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-green-600" /> {o}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <aside className="space-y-6">
          <div className="card p-6">
            <h3 className="flex items-center gap-2 font-bold text-brand-900"><CalendarRange className="size-5 text-brand-600" /> Âge recommandé</h3>
            <p className="mt-2 text-2xl font-extrabold text-brand-600">{level.ageRange}</p>
            <p className="mt-2 text-sm text-mist-500">Groupes de {groups.length > 0 ? groups.reduce((s, c) => s + c.capacity, 0) / groups.length : "—"} élèves maximum.</p>
          </div>
          <div className="card p-6">
            <h3 className="flex items-center gap-2 font-bold text-brand-900"><ClipboardList className="size-5 text-brand-600" /> Informations d'inscription</h3>
            <ul className="mt-4 space-y-3 text-sm text-mist-700">
              {level.registration.map((r) => (
                <li key={r} className="flex gap-2"><span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-sun-500" />{r}</li>
              ))}
            </ul>
          </div>
          <div className="card p-6">
            <h3 className="flex items-center gap-2 font-bold text-brand-900"><Wallet className="size-5 text-brand-600" /> Tarifs</h3>
            {fees.isLoading || !fee ? (
              <Skeleton className="mt-4 h-16" />
            ) : (
              <dl className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between"><dt className="text-mist-500">Frais d'inscription</dt><dd className="font-bold text-brand-900">{formatAr(fee.registrationFee)}</dd></div>
                <div className="flex justify-between"><dt className="text-mist-500">Mensualité</dt><dd className="font-bold text-brand-900">{formatAr(fee.monthlyFee)}</dd></div>
              </dl>
            )}
          </div>
          <Link href={`/admissions?niveau=${level.code}`} className="btn-primary w-full">Demander une inscription</Link>
        </aside>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6">
        <SectionHeading eyebrow="Autres niveaux" title="Poursuivre le parcours" />
        <div className="flex flex-wrap gap-3">
          {LEVELS.filter((l) => l.code !== level.code).map((l) => (
            <Link key={l.code} href={`/classes/${l.code}`} className="rounded-full border border-mist-200 bg-white px-4 py-2 text-sm font-semibold text-brand-800 transition hover:border-brand-300 hover:text-brand-600">
              {l.label}
            </Link>
          ))}
        </div>
      </section>
    </PublicLayout>
  );
}
