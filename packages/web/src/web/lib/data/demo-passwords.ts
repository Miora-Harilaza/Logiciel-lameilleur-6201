/**
 * Mots de passe par défaut des comptes de démonstration. Ils servent tant que l'administration
 * n'a pas défini un mot de passe personnalisé (stocké haché dans les données).
 * Ce ne sont pas une sécurité : ils sont dans le bundle client.
 */
export const DEMO_PASSWORDS: Record<string, string> = {
  "u-admin": "admin2026",
  "u-directeur": "directeur2026",
  "u-rh": "rh2026",
  "u-comptable": "comptable2026",
  "u-enseignant": "enseignant2026",
  "u-secretaire": "secretaire2026",
  "u-parent": "parent2026",
};
