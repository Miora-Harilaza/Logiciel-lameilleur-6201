import { Link } from "wouter";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from "recharts";
import { Banknote, CalendarCheck, ClipboardList, GraduationCap, School, Users, Wallet, AlertTriangle, UserCheck, UserX } from "lucide-react";
import { RouteGuard } from "@/components/auth/route-guard";
import { AdminLayout } from "@/components/layout/area";
import { EmptyState, PageHeader, Skeleton, StatCard, Badge } from "@/components/ui/misc";
import { useDashboard } from "@/queries/school";
import { formatAr, formatDateTime, formatNumber, percent } from "@/lib/format";

export default function AdminDashboardPage() {
  return (
    <RouteGuard area="admin" permission="dashboard.read">
      <AdminLayout title="Tableau de bord">
        <DashboardView />
      </AdminLayout>
    </RouteGuard>
  );
}

const KIND_TONE = { paiement: "green", inscription: "blue", élève: "sun", classe: "slate", annonce: "amber" } as const;

function DashboardView() {
  const { data, isLoading } = useDashboard();

  if (isLoading || !data) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28" />)}</div>
        <Skeleton className="h-80" />
      </div>
    );
  }

  const attendanceTotal = data.presentToday + data.absentToday + data.lateToday;
  const attendanceData = [
    { name: "Présents", value: data.presentToday, color: "#16a34a" },
    { name: "Absents", value: data.absentToday, color: "#dc2626" },
    { name: "Retards", value: data.lateToday, color: "#f59e0b" },
  ];

  return (
    <div className="space-y-8">
      <PageHeader title="Vue d'ensemble" description={`Année scolaire 2026-2027 · situation au ${new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}`} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Élèves actifs" value={formatNumber(data.totalStudents)} icon={GraduationCap} tone="blue" />
        <StatCard label="Enseignants" value={data.totalTeachers} icon={Users} tone="sun" hint={`${data.totalStaff} personnel administratif`} />
        <StatCard label="Classes" value={data.totalClasses} icon={School} tone="green" />
        <StatCard label="Recettes de l'année" value={formatAr(data.revenueYear)} icon={Banknote} tone="green" />
        <StatCard label="Impayés" value={formatAr(data.unpaidAmount)} icon={Wallet} tone="red" hint={`${data.unpaidStudents} élève(s) en retard`} />
        <StatCard label="Inscriptions à traiter" value={data.pendingInscriptions} icon={ClipboardList} tone="sun" />
        <StatCard label="Présences aujourd'hui" value={`${data.presentToday}`} icon={UserCheck} tone="green" hint={`${data.absentToday} absent(s) · ${data.lateToday} en retard`} />
        <StatCard label="Congés en attente" value={data.pendingLeaves} icon={CalendarCheck} tone="slate" />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <section className="card p-6 xl:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-bold text-brand-900">Recettes mensuelles</h2>
            <Link href="/admin/ecolage" className="text-sm font-semibold text-brand-700 hover:underline">Voir l'écolage</Link>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.monthlyRevenue} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(v: number) => `${Math.round(v / 1000)}k`} width={50} />
                <Tooltip formatter={(v) => formatAr(Number(v))} cursor={{ fill: "#eef4fb" }} />
                <Bar dataKey="amount" name="Encaissé" fill="#1d4f8f" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="card p-6">
          <h2 className="font-bold text-brand-900">Présences du jour</h2>
          {attendanceTotal === 0 ? (
            <EmptyState icon={UserX} title="Pas de pointage aujourd'hui" description="Les présences apparaîtront ici dès l'appel." />
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={attendanceData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3}>
                    {attendanceData.map((d) => (
                      <Cell key={d.name} fill={d.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend verticalAlign="bottom" iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
          <p className="mt-2 text-center text-xs text-mist-500">Taux de présence : {percent(data.presentToday, attendanceTotal)} %</p>
        </section>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <section className="card p-6 xl:col-span-2">
          <h2 className="font-bold text-brand-900">Effectifs par classe</h2>
          <ul className="mt-5 space-y-4">
            {data.enrollmentByLevel.map((row) => {
              const fill = percent(row.count, row.capacity);
              return (
                <li key={row.label}>
                  <div className="mb-1.5 flex items-center justify-between text-sm">
                    <span className="font-semibold text-brand-900">{row.label}</span>
                    <span className="text-mist-500">{row.count} / {row.capacity}</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-mist-100" aria-hidden>
                    <div className={`h-full rounded-full ${fill >= 100 ? "bg-red-500" : fill >= 85 ? "bg-amber-500" : "bg-brand-600"}`} style={{ width: `${Math.min(fill, 100)}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
          {data.unpaidStudents > 0 && (
            <div className="mt-6 flex items-start gap-3 rounded-xl bg-red-50 p-4 text-sm text-red-800">
              <AlertTriangle className="mt-0.5 size-5 shrink-0" />
              <p>{data.unpaidStudents} élève(s) ont une échéance dépassée, pour un total de {formatAr(data.unpaidAmount)}.</p>
            </div>
          )}
        </section>

        <section className="card p-6">
          <h2 className="font-bold text-brand-900">Activité récente</h2>
          {data.activity.length === 0 ? (
            <p className="mt-4 text-sm text-mist-500">Aucune activité pour le moment.</p>
          ) : (
            <ol className="mt-4 space-y-4">
              {data.activity.slice(0, 8).map((a) => (
                <li key={a.id} className="flex gap-3">
                  <Badge tone={KIND_TONE[a.kind]}>{a.kind}</Badge>
                  <div className="min-w-0">
                    <p className="text-sm text-brand-900">{a.text}</p>
                    <p className="text-xs text-mist-500">{formatDateTime(a.at)}</p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}
