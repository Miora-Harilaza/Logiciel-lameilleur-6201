import { motion } from "framer-motion";
import { Target, Eye, Sparkles, History, UserRound } from "lucide-react";
import { PublicLayout } from "@/components/layout/public-layout";
import { PageBanner, SectionHeading } from "@/components/public/section";
import { Avatar, Skeleton } from "@/components/ui/misc";
import { useTeachers } from "@/queries/school";
import { SCHOOL_INFO } from "@/lib/levels";
import { initials } from "@/lib/format";

const VALUES = [
  { title: "Bienveillance", text: "Chaque enfant est écouté et respecté dans sa singularité." },
  { title: "Exigence", text: "Des objectifs clairs et un accompagnement pour les atteindre." },
  { title: "Respect", text: "Des règles partagées qui apprennent la vie en communauté." },
  { title: "Ouverture", text: "Curiosité, culture et dialogue avec les familles." },
];

const OBJECTIVES = [
  "Acquérir les bases de la lecture, de l'écriture et du calcul",
  "Développer l'autonomie, la confiance en soi et le sens des responsabilités",
  "Favoriser la créativité et l'expression artistique",
  "Apprendre à coopérer, à partager et à résoudre les conflits",
  "Éveiller la curiosité scientifique et l'observation du monde",
];

const TIMELINE = [
  { year: "1998", text: "Ouverture de la première classe de petite section à Ankadifotsy, avec 24 élèves." },
  { year: "2005", text: "Création de la grande section et d'un jardin pédagogique." },
  { year: "2012", text: "Extension aux classes élémentaires, du CP au CM2." },
  { year: "2020", text: "Modernisation de la gestion scolaire et de l'accueil des familles." },
  { year: "2026", text: "Nouveau coin lecture et équipement numérique pour les classes élémentaires." },
];

export default function AboutPage() {
  const teachers = useTeachers();
  const staff = (teachers.data ?? []).filter((t) => t.type === "enseignant");

  return (
    <PublicLayout>
      <PageBanner
        eyebrow="À propos"
        title="Une école fondée sur la confiance et la curiosité."
        description="Depuis 1998, LE MEILLEUR accompagne les enfants de 2 à 11 ans dans leurs premiers apprentissages, avec une équipe engagée et des familles partenaires."
        image="/images/bibliotheque.jpg"
      />

      {/* Historique */}
      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <div className="grid gap-14 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <SectionHeading eyebrow="Notre histoire" title="Plus de 25 ans au service des enfants." />
            <p className="leading-relaxed text-mist-500">
              Fondée en {SCHOOL_INFO.founded} par des enseignants passionnés, l'école a grandi avec les familles du quartier. Aujourd'hui, elle accueille des élèves du jardin d'enfants au CM2 dans des salles lumineuses et des espaces de jeux sécurisés.
            </p>
          </div>
          <ol className="relative space-y-8 border-l-2 border-brand-100 pl-8">
            {TIMELINE.map((item, i) => (
              <motion.li key={item.year} initial={{ opacity: 0, x: -12 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }} className="relative">
                <span className="absolute -left-[41px] top-1 flex size-4 items-center justify-center rounded-full bg-brand-600 ring-4 ring-white" />
                <p className="text-sm font-extrabold text-brand-600">{item.year}</p>
                <p className="mt-1 text-brand-900">{item.text}</p>
              </motion.li>
            ))}
          </ol>
        </div>
      </section>

      {/* Direction */}
      <section className="bg-white py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2">
          <img src="/images/classe-science.jpg" alt="Élèves observant des plantes en classe" className="h-[420px] w-full rounded-3xl object-cover shadow-lift" />
          <div>
            <SectionHeading eyebrow="Direction" title="Un pilotage proche des familles." />
            <div className="card flex items-center gap-5 p-6">
              <Avatar initials={initials(SCHOOL_INFO.director.split(" ").slice(1)[0] ?? "", SCHOOL_INFO.director.split(" ").slice(-1)[0] ?? "")} color="#172554" size="lg" />
              <div>
                <p className="text-lg font-bold text-brand-900">{SCHOOL_INFO.director}</p>
                <p className="text-sm text-mist-500">Directrice de l'établissement</p>
                <p className="mt-2 text-sm text-mist-700">Disponible sur rendez-vous pendant les heures d'ouverture.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Vision & valeurs */}
      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <SectionHeading eyebrow="Vision et valeurs" title="Ce qui guide chacun de nos gestes." />
        <div className="grid gap-6 lg:grid-cols-[1fr_2fr]">
          <div className="card flex flex-col gap-6 p-7">
            <div className="flex items-start gap-4">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><Eye className="size-5" /></span>
              <div>
                <h3 className="font-bold text-brand-900">Vision</h3>
                <p className="mt-1 text-sm leading-relaxed text-mist-500">Être la référence de l'éducation de la petite enfance, où chaque élève révèle son potentiel.</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-sun-100 text-amber-700"><Target className="size-5" /></span>
              <div>
                <h3 className="font-bold text-brand-900">Mission</h3>
                <p className="mt-1 text-sm leading-relaxed text-mist-500">Accompagner chaque enfant vers l'autonomie, le savoir et le respect d'autrui.</p>
              </div>
            </div>
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            {VALUES.map((v) => (
              <div key={v.title} className="card p-6">
                <Sparkles className="mb-4 size-5 text-sun-500" />
                <h3 className="font-bold text-brand-900">{v.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-mist-500">{v.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Objectifs pédagogiques */}
      <section className="bg-brand-900 py-24 text-white">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-2">
          <div>
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-sun-300">Objectifs pédagogiques</p>
            <h2 className="text-3xl font-extrabold leading-tight sm:text-4xl">Ce que nos élèves apprennent à faire.</h2>
            <p className="mt-4 text-brand-200">Un programme progressif, du jardin d'enfants au CM2, qui combine savoirs fondamentaux, expression et vie collective.</p>
          </div>
          <ul className="space-y-4">
            {OBJECTIVES.map((o) => (
              <li key={o} className="flex gap-4 rounded-2xl bg-white/5 p-5 ring-1 ring-white/10">
                <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-sun-400 text-xs font-extrabold text-brand-900">✓</span>
                <span className="text-brand-100">{o}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Équipe */}
      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <SectionHeading eyebrow="Équipe éducative" title="Des enseignants qualifiés et passionnés." description="Chaque classe est confiée à une enseignante ou un enseignant formé à la pédagogie de son niveau." />
        {teachers.isLoading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-32" />)}</div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {staff.map((t) => (
              <motion.div key={t.id} initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="card flex items-center gap-4 p-5">
                <Avatar initials={initials(t.firstName, t.lastName)} color="#2563EB" />
                <div className="min-w-0">
                  <p className="truncate font-bold text-brand-900">{t.firstName} {t.lastName}</p>
                  <p className="truncate text-sm text-mist-500">{t.role}</p>
                  <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-brand-600"><UserRound className="size-3.5" />{t.subject}</p>
                </div>
              </motion.div>
            ))}
            {staff.length === 0 && <p className="col-span-full text-sm text-mist-500">L'équipe pédagogique sera bientôt présentée ici.</p>}
          </div>
        )}
        <p className="mt-10 flex items-center gap-2 text-sm text-mist-500"><History className="size-4" /> Les informations présentées sont mises à jour par la direction.</p>
      </section>
    </PublicLayout>
  );
}
