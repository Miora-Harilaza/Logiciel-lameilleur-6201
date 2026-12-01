import type { RoleId } from "./types";

export type Permission =
  | "dashboard.read"
  | "students.read"
  | "students.write"
  | "classes.read"
  | "classes.write"
  | "fees.read"
  | "fees.write"
  | "payments.write"
  | "inscriptions.read"
  | "inscriptions.write"
  | "grades.read"
  | "grades.write"
  | "subjects.write"
  | "events.write"
  | "backup.manage"
  | "parent.read";

const ALL_ADMIN: Permission[] = [
  "dashboard.read",
  "students.read",
  "students.write",
  "classes.read",
  "classes.write",
  "fees.read",
  "fees.write",
  "payments.write",
  "inscriptions.read",
  "inscriptions.write",
  "grades.read",
  "grades.write",
  "subjects.write",
  "events.write",
  "backup.manage",
];

export const ROLE_LABELS: Record<RoleId, string> = {
  admin: "Administrateur",
  directeur: "Directeur",
  rh: "Responsable RH",
  comptable: "Comptable",
  enseignant: "Enseignant",
  secretaire: "Secrétaire",
  parent: "Parent",
};

export const ROLE_PERMISSIONS: Record<RoleId, Permission[]> = {
  admin: ALL_ADMIN,
  directeur: ALL_ADMIN,
  rh: ["dashboard.read", "students.read"],
  comptable: ["dashboard.read", "students.read", "fees.read", "fees.write", "payments.write"],
  enseignant: ["dashboard.read", "students.read", "classes.read", "grades.read", "grades.write"],
  secretaire: [
    "dashboard.read",
    "students.read",
    "students.write",
    "classes.read",
    "inscriptions.read",
    "inscriptions.write",
  ],
  parent: ["parent.read"],
};

export function can(role: RoleId | null | undefined, permission: Permission): boolean {
  if (!role) return false;
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function canAny(role: RoleId | null | undefined, permissions: Permission[]): boolean {
  return permissions.some((p) => can(role, p));
}
