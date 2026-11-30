import { Link } from "wouter";
import { motion } from "framer-motion";
import { ArrowRight, BookOpen, Heart, Languages, Palette, Shield, Trophy, MapPin, Clock } from "lucide-react";
import { PublicLayout } from "@/components/layout/public-layout";
import { SectionHeading } from "@/components/public/section";
import { Skeleton, StatCard, Badge } from "@/components/ui/misc";
import { useDashboard, useEvents, useNews } from "@/queries/school";
import { formatDate, todayIso } from "@/lib/format";
import { SCHOOL_INFO } from "@/lib/levels";
import { Users as UsersIcon, GraduationCap, School } from "lucide-react";

const ADVANTAGES = [
  { icon: Heart, title: "Un accueil bienveillant", text: "Chaque enfant est accompagné par une équipe attentive à son rythme, ses émotions et ses besoins." },
  { icon: BookOpen, title: "Des apprentissages solides", text: "Lecture, écriture et calcul sont abordés progressivement, avec des objectifs clairs à chaque niveau." },
  { icon: Palette, title: "Éveil artistique et créatif", text: "Peinture, musique, théâtre et travaux manuels nourrissent l'imagination dès le plus jeune âge." },
  { icon: Languages, title: "Ouverture linguistique", text: "Un enseignement du français renforcé et une initiation progressive aux langues étrangères." },
  { icon: Shield, title: "Sécurité et suivi", text: "Des locaux sécurisés, des entrées contrôlées et une information régulière des familles." },
  { icon: Trophy, title: "Sport et épanouissement", text: "Activités physiques, jeux collectifs et rencontres inter-écoles pour développer confiance et esprit d'équipe." },
];

const containerStagger = { hidden: {}, show: { transition: { staggerChildren: 0.09 } } };
const itemFade = { hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { duration: 0.5 } } };

export default function HomePage() {
  const dashboard = useDashboard();
  const news = useNews();
  const events = useEvents();

  const latestNews = [...(news.data ?? [])].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  const today = todayIso();
  const upcoming = (events.data ?? [])
    .filter((e) => e.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 3);

  return (
    <PublicLayout>
      {/* Bannière */}
      <section className="relative isolate overflow-hidden bg-brand-900">
        <img src="/images/hero-classe.jpg" alt="Enfants souriants en classe, en train de peindre" className="absolute inset-0 -z-10 size-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-brand-900 via-brand-900/80 to-brand-900/20" />
        <div className="mx-auto flex min-h-[600px] max-w-7xl flex-col justify-center px-4 py-24 sm:px-6 lg:min-h-[680px]">
          <motion.div variants={containerStagger} initial="hidden" animate="show" className="max-w-2xl">
            <motion.span variants={itemFade} className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-semibold text-sun-300 ring-1 ring-white/15 backdrop-blur">
              <span className="size-1.5 rounded-full bg-sun-400" /> Année scolaire {SCHOOL_INFO.schoolYear} · Inscriptions ouvertes
            </motion.span>
            <motion.h1 variants={itemFade} className="mt-6 text-4xl font-extrabold leading-[1.1] text-white sm:text-5xl lg:text-6xl">
              Là où chaque enfant devient <span className="text-sun-400">le meilleur de lui-même</span>.
            </motion.h1>
            <motion.p variants={itemFade} className="mt-6 max-w-xl text-base leading-relaxed text-brand-100 sm:text-lg">
              Du jardin d'enfants au CM2, LE MEILLEUR accompagne vos enfants dans la découverte, l'autonomie et la confiance en soi.
            </motion.p>
            <motion.div variants={itemFade} className="mt-9 flex flex-wrap gap-3">
              <Link href="/admissions" className="btn-accent px-6 py-3 text-base">
                Demander une inscription <ArrowRight className="size-4" />
              </Link>
              <Link href="/classes" className="btn border border-white/30 bg-white/5 px-6 py-3 text-base text-white backdrop-blur hover:bg-white/15">
                Découvrir nos classes
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Chiffres clés */}
      <section className="relative z-10 -mt-14 px-4 sm:px-6">
        <div className="mx-auto grid max-w-5xl gap-4 sm:grid-cols-3">
          {dashboard.isLoading ? (
            [0, 1, 2].map((i) => <Skeleton key={i} className="h-28" />)
          ) : (
            <>
              <StatCard label="Élèves" value={dashboard.data?.totalStudents ?? 0} icon={UsersIcon} hint="inscrits cette année" />
              <StatCard label="Enseignants" value={dashboard.data?.totalTeachers ?? 0} icon={GraduationCap} tone="sun" hint="au service de vos enfants" />
              <StatCard label="Classes" value={dashboard.data?.totalClasses ?? 0} icon={School} tone="green" hint="du JE au CM2" />
            </>
          )}
        </div>
      </section>

      {/* Vision & mission */}
      <section className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-24 sm:px-6 lg:grid-cols-2">
        <SectionHeading eyebrow="Notre vision" title="Éduquer avec exigence, accueillir avec le cœur." description="" />
        <div className="space-y-6 lg:-mt-10">
          <motion.div initial={{ opacity: 0, x: 20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.5 }} className="card p-7">
            <h3 className="text-lg font-bold text-brand-900">Notre mission</h3>
            <p className="mt-2 leading-relaxed text-mist-500">
              Offrir à chaque enfant un parcours scolaire structuré, joyeux et sûr, qui développe ses savoirs, ses talents et son sens de la responsabilité.
            </p>
          </motion.div>
          <motion.div initial={{ opacity: 0, x: 20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: 0.1 }} className="card p-7">
            <h3 className="text-lg font-bold text-brand-900">Notre vision</h3>
            <p className="mt-2 leading-relaxed text-mist-500">
              Former des enfants curieux, respectueux et autonomes, capables de construire l'avenir de Madagascar avec confiance.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Avantages */}
      <section className="bg-white py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading eyebrow="Pourquoi nous choisir" title="Un établissement qui prend le temps de bien faire." align="center" />
          <motion.div variants={containerStagger} initial="hidden" whileInView="show" viewport={{ once: true, margin: "-80px" }} className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {ADVANTAGES.map((a) => (
              <motion.div key={a.title} variants={itemFade} className="card group p-7 transition hover:-translate-y-1 hover:shadow-lift">
                <div className="mb-5 flex size-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600 transition group-hover:bg-brand-600 group-hover:text-white">
                  <a.icon className="size-6" />
                </div>
                <h3 className="text-lg font-bold text-brand-900">{a.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-mist-500">{a.text}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Actualités & événements */}
      <section className="mx-auto grid max-w-7xl gap-12 px-4 py-24 sm:px-6 lg:grid-cols-2">
        <div>
          <div className="mb-6 flex items-end justify-between">
            <h2 className="text-2xl font-extrabold text-brand-900">Dernières actualités</h2>
            <Link href="/actualites" className="text-sm font-semibold text-brand-600 hover:text-brand-800">Toutes les actualités →</Link>
          </div>
          <div className="space-y-4">
            {news.isLoading && [0, 1, 2].map((i) => <Skeleton key={i} className="h-24" />)}
            {latestNews.map((n) => (
              <Link key={n.id} href="/actualites" className="card flex gap-4 p-5 transition hover:shadow-lift">
                <div className="min-w-0">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    {n.important && <Badge tone="sun">Important</Badge>}
                    <span className="text-xs font-medium text-mist-500">{formatDate(n.date)} · {n.category}</span>
                  </div>
                  <h3 className="font-bold text-brand-900">{n.title}</h3>
                  <p className="mt-1 line-clamp-2 text-sm text-mist-500">{n.body}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-6 flex items-end justify-between">
            <h2 className="text-2xl font-extrabold text-brand-900">Événements à venir</h2>
            <Link href="/evenements" className="text-sm font-semibold text-brand-600 hover:text-brand-800">Tout le calendrier →</Link>
          </div>
          <div className="space-y-4">
            {events.isLoading && [0, 1, 2].map((i) => <Skeleton key={i} className="h-24" />)}
            {!events.isLoading && upcoming.length === 0 && <div className="card p-6 text-sm text-mist-500">Aucun événement programmé pour le moment.</div>}
            {upcoming.map((e) => {
              const [y, m, d] = e.date.split("-");
              return (
                <Link key={e.id} href="/evenements" className="card flex gap-5 p-5 transition hover:shadow-lift">
                  <div className="flex w-16 shrink-0 flex-col items-center justify-center rounded-xl bg-brand-600 py-2 text-white">
                    <span className="text-2xl font-extrabold leading-none">{d}</span>
                    <span className="mt-1 text-xs font-semibold uppercase">{new Date(`${y}-${m}-01`).toLocaleDateString("fr-FR", { month: "short" })}</span>
                  </div>
                  <div className="min-w-0">
                    <Badge tone="blue">{e.category}</Badge>
                    <h3 className="mt-2 font-bold text-brand-900">{e.title}</h3>
                    <p className="mt-1 flex flex-wrap gap-x-4 text-xs text-mist-500">
                      <span className="flex items-center gap-1"><Clock className="size-3.5" />{e.time}</span>
                      <span className="flex items-center gap-1"><MapPin className="size-3.5" />{e.location}</span>
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-4 pb-24 sm:px-6">
        <div className="relative mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 overflow-hidden rounded-3xl bg-brand-900 px-8 py-14 text-white sm:px-14 md:flex-row md:items-center">
          <div className="absolute -right-24 -top-24 size-72 rounded-full bg-sun-400/20 blur-3xl" />
          <div className="relative max-w-xl">
            <h2 className="text-3xl font-extrabold">Prêt à rejoindre la famille LE MEILLEUR ?</h2>
            <p className="mt-3 text-brand-100">Déposez votre demande en quelques minutes. Notre équipe vous répond sous 48 heures ouvrées.</p>
          </div>
          <div className="relative flex flex-wrap gap-3">
            <Link href="/admissions" className="btn-accent px-6 py-3 text-base">Demande d'inscription</Link>
            <Link href="/contact" className="btn border border-white/30 px-6 py-3 text-base text-white hover:bg-white/10">Demander des informations</Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
