import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { repo } from "../lib/data";
import type { AccountRequestInput, ClassInput, ContactInput, EventInput, GradeInput, InscriptionRequestInput, PaymentInput, StudentInput, SubjectInput } from "../lib/data";
import type { LevelCode, Term } from "../lib/types";
// Seam vers l'API réelle : aujourd'hui les données viennent de lib/data (repository local).
// Quand une API oRPC existe, son implémentation du Repository utilisera ce client typé.
import type { client } from "../lib/api";

export type ApiTransport = typeof client;

// Toutes les clés commencent par "school" : une invalidation globale recharge les vues après chaque écriture.
const KEY = "school";

export const schoolKeys = {
  students: [KEY, "students"] as const,
  student: (id: string) => [KEY, "student", id] as const,
  account: (id: string) => [KEY, "account", id] as const,
  classes: [KEY, "classes"] as const,
  classItem: (id: string) => [KEY, "class", id] as const,
  teachers: [KEY, "teachers"] as const,
  fees: [KEY, "fees"] as const,
  charges: [KEY, "charges"] as const,
  payments: [KEY, "payments"] as const,
  inscriptions: [KEY, "inscriptions"] as const,
  accountRequests: [KEY, "accountRequests"] as const,
  managedAccounts: [KEY, "managedAccounts"] as const,
  events: [KEY, "events"] as const,
  news: [KEY, "news"] as const,
  albums: [KEY, "albums"] as const,
  attendance: [KEY, "attendance"] as const,
  leaves: [KEY, "leaves"] as const,
  dashboard: [KEY, "dashboard"] as const,
  subjects: [KEY, "subjects"] as const,
  grades: [KEY, "grades"] as const,
  classReport: (classId: string, term: Term) => [KEY, "classReport", classId, term] as const,
  studentReport: (id: string) => [KEY, "studentReport", id] as const,
};

export const useStudents = () => useQuery({ queryKey: schoolKeys.students, queryFn: () => repo.listStudents(), placeholderData: keepPreviousData });
export const useStudent = (id: string) => useQuery({ queryKey: schoolKeys.student(id), queryFn: () => repo.getStudent(id), enabled: !!id });
export const useStudentAccount = (id: string) => useQuery({ queryKey: schoolKeys.account(id), queryFn: () => repo.getStudentAccount(id), enabled: !!id });
export const useClasses = () => useQuery({ queryKey: schoolKeys.classes, queryFn: () => repo.listClasses() });
export const useClassItem = (id: string) => useQuery({ queryKey: schoolKeys.classItem(id), queryFn: () => repo.getClass(id), enabled: !!id });
export const useTeachers = () => useQuery({ queryKey: schoolKeys.teachers, queryFn: () => repo.listTeachers() });
export const useFees = () => useQuery({ queryKey: schoolKeys.fees, queryFn: () => repo.listFees() });
export const useCharges = () => useQuery({ queryKey: schoolKeys.charges, queryFn: () => repo.listCharges() });
export const usePayments = () => useQuery({ queryKey: schoolKeys.payments, queryFn: () => repo.listPayments() });
export const useInscriptions = () => useQuery({ queryKey: schoolKeys.inscriptions, queryFn: () => repo.listInscriptions() });
export const useAccountRequests = () => useQuery({ queryKey: schoolKeys.accountRequests, queryFn: () => repo.listAccountRequests() });
export const useManagedAccounts = () => useQuery({ queryKey: schoolKeys.managedAccounts, queryFn: () => repo.listManagedAccounts() });
export const useEvents = () => useQuery({ queryKey: schoolKeys.events, queryFn: () => repo.listEvents() });
export const useNews = () => useQuery({ queryKey: schoolKeys.news, queryFn: () => repo.listNews() });
export const useAlbums = () => useQuery({ queryKey: schoolKeys.albums, queryFn: () => repo.listAlbums() });
export const useAttendance = () => useQuery({ queryKey: schoolKeys.attendance, queryFn: () => repo.listAttendance() });
export const useLeaves = () => useQuery({ queryKey: schoolKeys.leaves, queryFn: () => repo.listLeaves() });
export const useDashboard = () => useQuery({ queryKey: schoolKeys.dashboard, queryFn: () => repo.getDashboardStats() });
export const useSubjects = () => useQuery({ queryKey: schoolKeys.subjects, queryFn: () => repo.listSubjects() });
export const useGrades = () => useQuery({ queryKey: schoolKeys.grades, queryFn: () => repo.listGrades() });
export const useClassReport = (classId: string, term: Term) =>
  useQuery({ queryKey: schoolKeys.classReport(classId, term), queryFn: () => repo.getClassReport(classId, term), enabled: !!classId });
export const useStudentReport = (id: string) =>
  useQuery({ queryKey: schoolKeys.studentReport(id), queryFn: () => repo.getStudentReport(id), enabled: !!id });

/** Écriture + invalidation de toutes les vues du module école. */
function useWrite<TArgs, TResult>(fn: (args: TArgs) => Promise<TResult>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => qc.invalidateQueries({ queryKey: [KEY] }),
  });
}

export const useSaveStudent = (id?: string) =>
  useWrite((input: StudentInput) => (id ? repo.updateStudent(id, input) : repo.createStudent(input)));
export const useArchiveStudent = () => useWrite((id: string) => repo.archiveStudent(id));
export const useRestoreStudent = () => useWrite((id: string) => repo.restoreStudent(id));
export const useDeleteStudent = () => useWrite((id: string) => repo.deleteStudent(id));

export const useSaveClass = (id?: string) =>
  useWrite((input: ClassInput) => (id ? repo.updateClass(id, input) : repo.createClass(input)));
export const useDeleteClass = () => useWrite((id: string) => repo.deleteClass(id));

export const useSaveEvent = (id?: string) =>
  useWrite((input: EventInput) => (id ? repo.updateEvent(id, input) : repo.createEvent(input)));
export const useDeleteEvent = () => useWrite((id: string) => repo.deleteEvent(id));

export const useRecordPayment = () => useWrite((input: PaymentInput) => repo.recordPayment(input));
export const useUpdateFee = () =>
  useWrite(({ level, patch }: { level: LevelCode; patch: { registrationFee?: number; monthlyFee?: number } }) => repo.updateFee(level, patch));

export const useCreateInscription = () => useWrite((input: InscriptionRequestInput) => repo.createInscription(input));
export const useValidateInscription = () => useWrite(({ id, classId }: { id: string; classId: string }) => repo.validateInscription(id, classId));
export const useMarkIncomplete = () => useWrite(({ id, missing }: { id: string; missing: string[] }) => repo.markInscriptionIncomplete(id, missing));
export const useRejectInscription = () => useWrite(({ id, reason }: { id: string; reason: string }) => repo.rejectInscription(id, reason));
export const useAdmitInscription = () => useWrite((id: string) => repo.admitInscription(id));
export const useSendContact = () => useWrite((input: ContactInput) => repo.sendContactMessage(input));

export const useCreateAccountRequest = () => useWrite((input: AccountRequestInput) => repo.createAccountRequest(input));
export const useValidateAccountRequest = () => useWrite((id: string) => repo.validateAccountRequest(id));
export const useActivateAccountRequest = () => useWrite((id: string) => repo.activateAccountRequest(id));
export const useCancelAccountRequest = () => useWrite((id: string) => repo.cancelAccountRequest(id));
export const useSetAccountPassword = () =>
  useWrite((input: { accountId: string; password: string }) => repo.setAccountPassword(input.accountId, input.password));

export const useCreateSubject = () => useWrite((input: SubjectInput) => repo.createSubject(input));
export const useUpdateSubject = (id: string) => useWrite((input: SubjectInput) => repo.updateSubject(id, input));
export const useDeleteSubject = () => useWrite((id: string) => repo.deleteSubject(id));
export const useSaveGrade = () =>
  useWrite(({ input, recordedBy }: { input: GradeInput; recordedBy: string | null }) => repo.saveGrade(input, recordedBy));
export const useDeleteGrade = () => useWrite((id: string) => repo.deleteGrade(id));
