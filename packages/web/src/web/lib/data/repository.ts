// Contrat d'accès aux données. Les écrans ne parlent qu'à cette interface.
// Implémentation démo : local-repository.ts. Pour une vraie API, créer une autre implémentation
// (fetch/oRPC) qui respecte les mêmes signatures, puis l'exporter dans repository-instance.ts.

import type {
  ActivityItem,
  AttendanceRecord,
  Charge,
  ContactMessage,
  EmergencyContact,
  FeeStructure,
  GalleryAlbum,
  Inscription,
  LeaveRequest,
  LevelCode,
  NewsItem,
  Parent,
  Payment,
  PaymentMethod,
  SchoolClass,
  SchoolEvent,
  Student,
  Teacher,
} from "../types";

export interface StudentInput {
  firstName: string;
  lastName: string;
  gender: "F" | "M";
  birthDate: string;
  classId: string | null;
  address: string;
  medicalNotes: string;
  reductionPercent: number;
  exempt: boolean;
  parents: Omit<Parent, "id">[];
  emergencyContacts: EmergencyContact[];
  photoColor: string;
}

export interface ClassInput {
  name: string;
  level: LevelCode;
  teacherId: string | null;
  capacity: number;
  room: string;
}

export interface PaymentInput {
  studentId: string;
  chargeId: string;
  amount: number;
  method: PaymentMethod;
  paidAt: string;
}

export interface InscriptionRequestInput {
  childFirstName: string;
  childLastName: string;
  birthDate: string;
  requestedLevel: LevelCode;
  parentName: string;
  parentPhone: string;
  parentEmail: string;
  message: string;
}

export interface StudentAccount {
  student: Student;
  charges: ChargeStatus[];
  payments: Payment[];
  due: number;
  paid: number;
  balance: number;
}

export interface ChargeStatus extends Charge {
  paid: number;
  remaining: number;
  status: "payé" | "partiel" | "impayé" | "exonéré";
}

export interface DashboardStats {
  totalStudents: number;
  totalTeachers: number;
  totalStaff: number;
  totalClasses: number;
  presentToday: number;
  absentToday: number;
  lateToday: number;
  revenueYear: number;
  unpaidAmount: number;
  unpaidStudents: number;
  pendingInscriptions: number;
  pendingLeaves: number;
  monthlyRevenue: { month: string; amount: number }[];
  enrollmentByLevel: { level: LevelCode; label: string; count: number; capacity: number }[];
  activity: ActivityItem[];
}

export interface ContactInput {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}

export interface Repository {
  // Élèves
  listStudents(): Promise<Student[]>;
  getStudent(id: string): Promise<Student | null>;
  createStudent(input: StudentInput): Promise<Student>;
  updateStudent(id: string, input: StudentInput): Promise<Student>;
  archiveStudent(id: string): Promise<void>;
  restoreStudent(id: string): Promise<void>;
  deleteStudent(id: string): Promise<void>;
  getStudentAccount(studentId: string): Promise<StudentAccount>;

  // Classes
  listClasses(): Promise<SchoolClass[]>;
  getClass(id: string): Promise<SchoolClass | null>;
  createClass(input: ClassInput): Promise<SchoolClass>;
  updateClass(id: string, input: ClassInput): Promise<SchoolClass>;
  deleteClass(id: string): Promise<void>;

  // Enseignants & personnel
  listTeachers(): Promise<Teacher[]>;

  // Écolage
  listFees(): Promise<FeeStructure[]>;
  updateFee(level: LevelCode, patch: Partial<Omit<FeeStructure, "level">>): Promise<FeeStructure>;
  listCharges(): Promise<ChargeStatus[]>;
  listPayments(): Promise<Payment[]>;
  recordPayment(input: PaymentInput): Promise<Payment>;
  getPayment(id: string): Promise<Payment | null>;

  // Inscriptions
  listInscriptions(): Promise<Inscription[]>;
  createInscription(input: InscriptionRequestInput): Promise<Inscription>;
  validateInscription(id: string, classId: string): Promise<Inscription>;
  markInscriptionIncomplete(id: string, missing: string[]): Promise<Inscription>;
  rejectInscription(id: string, reason: string): Promise<Inscription>;
  admitInscription(id: string): Promise<Student>;

  // Contenu public
  listEvents(): Promise<SchoolEvent[]>;
  listNews(): Promise<NewsItem[]>;
  listAlbums(): Promise<GalleryAlbum[]>;

  // Contact
  sendContactMessage(input: ContactInput): Promise<ContactMessage>;

  // Vue d'ensemble
  listAttendance(): Promise<AttendanceRecord[]>;
  listLeaves(): Promise<LeaveRequest[]>;
  getDashboardStats(): Promise<DashboardStats>;
}
