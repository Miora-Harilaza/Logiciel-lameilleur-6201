import { useMemo } from "react";
import { Link } from "wouter";
import { Baby, CalendarDays, CheckCircle2, Newspaper, Wallet, XCircle, Clock } from "lucide-react";
import { RouteGuard } from "@/components/auth/route-guard";
import { ParentLayout } from "@/components/layout/area";
import { Avatar, Badge, EmptyState, PageHeader, Skeleton, StatCard } from "@/components/ui/misc";
import { useAttendance, useClasses, useEvents, useNews, useStudent, useStudentAccount } from "@/queries/school";
import { useAuth } from "@/lib/auth";
import { ageFrom, formatAr, formatDate, initials, todayIso } from "@/lib/format";
import { levelLabel } from "@/lib/levels";
import { StudentGrades } from "@/components/grades/student-grades";
import type { ChargeStatus } from "@/lib/data";

export default function ParentDashboardPage() {
  return (
    <RouteGuard area="parent" permission="parent.read">
      <ParentLayout title="Mes enfants">
        <ParentView />
      </ParentLayout>
    </RouteGuard>
  );
}

function ParentView() {
  const { account } = useAuth();
  const childIds = account?.childrenIds ?? [];
  const events = useEvents();
  const news = useNews();

  const upcoming = useMemo(
    () => [...(events.data ?? [])].filter((e) => e.date >= todayIso()).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4),
    [events.data],
  );
  const latestNews = useMemo(() => [...(news.data ?? [])].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3), [news.data]);

  return (
    <>
      <PageHeader
        title={`Bonjour ${account?.name.split(" ")[0] ?? ""}`}
        description="Suivez la scolarité de vos enfants : classe, présences, écolage et actualités de l'école."
      />

      {childIds.length === 0 ? (
        <div className="card">
          <EmptyState icon={Baby} title="Aucun enfant rattaché" description="Votre compte n'est encore lié à aucun dossier élève. Contactez le secrétariat." />
        </div>
      ) : (
        <div className="space-y-6">
          {childIds.map((id) => (
            <ChildCard key={id} studentId={id} />
          ))}
        </div>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-brand-900">
            <CalendarDays className="size-5 text-brand-600" /> Prochains événements
          </h2>
          {events.isLoading ? (
            <Skeleton className="h-40" />
          ) : upcoming.length === 0 ? (
            <p className="text-sm text-mist-500">Aucun événement à venir.</p>
          ) : (
            <ul className="divide-y divide-mist-200">
              {upcoming.map((e) => (
                <li key={e.id} className="py-3">
                  <p className="font-semibold text-brand-900">{e.title}</p>
                  <p className="text-xs text-mist-500">
                    {formatDate(e.date)} · {e.time} · {e.location}
                  </p>
                </li>
              ))}
            </ul>
          )}
          <Link href="/evenements" className="mt-3 inline-block text-sm font-semibold text-brand-700 hover:underline">
            Voir le calendrier complet
          </Link>
        </section>

        <section className="card p-5">
          <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-brand-900">
            <Newspaper className="size-5 text-brand-600" /> Dernières actualités
          </h2>
          {news.isLoading ? (
            <Skeleton className="h-40" />
          ) : latestNews.length === 0 ? (
            <p className="text-sm text-mist-500">Aucune actualité publiée.</p>
          ) : (
            <ul className="divide-y divide-mist-200">
              {latestNews.map((n) => (
                <li key={n.id} className="py-3">
                  <div className="flex items-center gap-2">
                    {n.important && <Badge tone="red">Important</Badge>}
                    <p className="font-semibold text-brand-900">{n.title}</p>
                  </div>
                  <p className="mt-0.5 text-xs text-mist-500">{formatDate(n.date)} · {n.category}</p>
                </li>
              ))}
            </ul>
          )}
          <Link href="/actualites" className="mt-3 inline-block text-sm font-semibold text-brand-700 hover:underline">
            Toutes les actualités
          </Link>
        </section>
      </div>
    </>
  );
}

const CHARGE_TONE: Record<ChargeStatus["status"], "green" | "amber" | "red" | "sun"> = {
  payé: "green",
  partiel: "amber",
  impayé: "red",
  exonéré: "sun",
};

function ChildCard({ studentId }: { studentId: string }) {
  const student = useStudent(studentId);
  const account = useStudentAccount(studentId);
  const attendance = useAttendance();
  const classes = useClasses();

  if (student.isLoading || account.isLoading) return <Skeleton className="h-72" />;
  if (!student.data || !account.data) {
    return (
      <div className="card">
        <EmptyState icon={Baby} title="Dossier introuvable" description="Ce dossier élève n'existe plus ou n'est pas accessible." />
      </div>
    );
  }

  const s = student.data;
  const acc = account.data;
  const cls = classes.data?.find((c) => c.id === s.classId);
  const records = (attendance.data ?? []).filter((r) => r.studentId === s.id);
  const present = records.filter((r) => r.status === "present").length;
  const absent = records.filter((r) => r.status === "absent").length;
  const late = records.filter((r) => r.status === "retard").length;
  const attendanceRate = records.length ? Math.round((present / records.length) * 100) : null;

  return (
    <article className="card overflow-hidden">
      <div className="flex flex-col gap-4 border-b border-mist-200 p-5 sm:flex-row sm:items-center">
        <Avatar initials={initials(s.firstName, s.lastName)} color={s.photoColor} size="lg" />
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-extrabold text-brand-900">
            {s.firstName} {s.lastName}
          </h2>
          <p className="text-sm text-mist-500">
            {cls ? `${cls.name} · ${levelLabel(cls.level)}` : "Classe non affectée"} · {ageFrom(s.birthDate)} ans · Matricule {s.matricule}
          </p>
        </div>
        <Badge tone={s.status === "actif" ? "green" : "slate"}>{s.status === "actif" ? "Inscrit(e)" : "Archivé"}</Badge>
      </div>

      <div className="grid gap-4 p-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Reste à payer" value={formatAr(acc.balance)} icon={Wallet} tone={acc.balance > 0 ? "red" : "green"} hint={`Payé : ${formatAr(acc.paid)}`} />
        <StatCard label="Présence" value={attendanceRate === null ? "—" : `${attendanceRate} %`} icon={CheckCircle2} tone="green" hint={`${records.length} jour(s) relevé(s)`} />
        <StatCard label="Absences" value={absent} icon={XCircle} tone="red" hint="Sur la période" />
        <StatCard label="Retards" value={late} icon={Clock} tone="sun" hint="Sur la période" />
      </div>

      <div className="border-t border-mist-200 p-5">
        <h3 className="mb-3 text-sm font-bold text-brand-900">Échéancier d'écolage</h3>
        {acc.charges.length === 0 ? (
          <p className="text-sm text-mist-500">Aucune échéance pour cette année.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-left text-sm">
              <thead>
                <tr>
                  <th className="th">Échéance</th>
                  <th className="th">Date limite</th>
                  <th className="th text-right">Montant dû</th>
                  <th className="th text-right">Reste</th>
                  <th className="th">Statut</th>
                </tr>
              </thead>
              <tbody>
                {acc.charges.map((c) => (
                  <tr key={c.id}>
                    <td className="td font-medium">{c.label}</td>
                    <td className="td whitespace-nowrap">{formatDate(c.dueDate)}</td>
                    <td className="td text-right">{formatAr(c.amountDue)}</td>
                    <td className="td text-right font-semibold">{formatAr(c.remaining)}</td>
                    <td className="td">
                      <Badge tone={CHARGE_TONE[c.status]}>{c.status}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-3 text-xs text-mist-500">
          Pour régler une échéance, présentez-vous au secrétariat ou au comptable de l'école. Un reçu vous sera remis.
        </p>
      </div>

      <div className="border-t border-mist-200 p-5">
        <StudentGrades studentId={s.id} />
      </div>
    </article>
  );
}
