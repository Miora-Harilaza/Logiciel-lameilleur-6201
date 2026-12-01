# LE MEILLEUR — Design

Logiciel de gestion scolaire pour un établissement de la maternelle (jardin d'enfants) au CM2.
Deux parties : un site public de l'école et un espace privé (administration par rôle + espace parent).
Plateforme : web (responsive ordinateur, tablette, téléphone). Langue : français. Devise : Ariary (Ar).

## Brand & Colors

Tokens CSS dans `packages/web/src/web/styles.css` (préfixés `brand-*`, mappés dans Tailwind).

| Token | Hex | Usage |
|-------|-----|-------|
| brand-600 (principal) | #2563EB | Boutons, liens, états actifs, graphiques |
| brand-900 (foncé) | #172554 | Titres, sidebar, bandeaux, footer |
| sun-400 (jaune) | #FBBF24 | Accents, badges "important", CTA secondaires |
| white | #FFFFFF | Cartes, fond principal |
| mist-50 (gris clair) | #F8FAFC | Fond de page admin et public |
| ink | #0F172A | Texte principal |
| muted | #64748B | Texte secondaire |
| border | #E2E8F0 | Séparateurs, bordures de cartes |
| success / warning / danger | #16A34A / #F59E0B / #DC2626 | Statuts (payé, partiel, impayé) |

## Typography

- Affichage et texte : **Plus Jakarta Sans** (Google Fonts, poids 400 à 800).
- Titres : 700–800, interlignage serré. Corps : 15–16 px, interlignage 1.6.

## Shape, depth, motion

- Cartes : `rounded-2xl`, bordure fine `border`, ombre discrète `shadow-sm` (survol : `shadow-md`).
- Boutons et champs : `rounded-xl`. Badges : pilule.
- Tableaux : en-têtes gris clair, lignes séparées, survol léger, recherche + tri + filtre au-dessus.
- Animations (Framer Motion) : une entrée échelonnée sur les pages publiques (accueil), fondu + glissement
  pour les modales, transitions de contenu sur les onglets. Pas d'animations gratuites.

## Layout

- Public : barre de navigation claire et sticky, sections larges, bandeau hero avec photo et voile bleu foncé.
- Admin : sidebar foncée (bleu foncé) fixe sur desktop, tiroir sur mobile ; topbar avec recherche, rôle et
  déconnexion ; contenu sur fond gris clair.
- Parent : même coquille que l'admin, navigation simplifiée.

## Pages & Screens

Public (`src/web/pages/public/`)
- Accueil `/` : bannière, vision/mission, chiffres clés, avantages, actualités, événements, CTA inscription.
- À propos `/a-propos` : historique, direction, vision & valeurs, objectifs pédagogiques, équipe.
- Nos classes `/classes` et fiche `/classes/:code` : niveaux JE → CM2, description, âge, objectifs, inscription.
- Événements `/evenements` : calendrier, filtres par catégorie.
- Galerie `/galerie` : albums par année scolaire, visionneuse.
- Actualités `/actualites` : annonces, informations, communiqués.
- Admissions `/admissions` : conditions, documents, formulaire de demande (crée une demande d'inscription).
- Contact `/contact` : coordonnées, formulaire, carte.

Accès (`src/web/pages/auth/`)
- Connexion `/connexion` : sélecteur de comptes de démonstration par rôle.

Administration (`src/web/pages/admin/`), protégée par permissions
- Tableau de bord `/admin`
- Élèves `/admin/eleves`, fiche `/admin/eleves/:id`
- Classes `/admin/classes`, détail `/admin/classes/:id`
- Écolage `/admin/ecolage` (frais, paiements, impayés, reçus, rapports)
- Inscriptions `/admin/inscriptions`

Espace parent (`src/web/pages/parent/`)
- Mes enfants `/espace-parent` : fiche, frais, paiements, annonces, événements.

## Roles & permissions

| Rôle | Accès |
|------|-------|
| Administrateur | Tout |
| Directeur | Tout (supervision, validation) |
| Responsable RH | Tableau de bord, lecture élèves (modules RH à venir) |
| Comptable | Élèves (lecture), écolage complet |
| Enseignant | Élèves et classes (lecture) |
| Secrétaire | Élèves (lecture/écriture), classes (lecture), inscriptions |
| Parent | Espace parent uniquement, ses enfants |

Les permissions sont des chaînes (`students.write`, `fees.write`…) définies dans `lib/permissions.ts`.

## Key User Flows

1. Visiteur → Admissions → remplit la demande → la demande apparaît dans Inscriptions (statut « en attente ».)
2. Secrétaire → Inscriptions → valide en choisissant une classe → « Transformer en élève » → le dossier élève
   et l'échéancier d'écolage sont créés.
3. Comptable → Écolage → « Enregistrer un paiement » → le solde se met à jour → reçu imprimable.
4. Admin → Élèves → ajouter / modifier / archiver (confirmation) → exporter PDF ou Excel.

## Architecture

- UI : React 19 + TypeScript, Tailwind 4, Lucide, Framer Motion, Recharts, react-hook-form + zod.
- Routing : wouter. Guards par permission dans `AdminLayout`.
- Données : interface `Repository` (`lib/data/repository.ts`). Les données sont chargées depuis Neon PostgreSQL au démarrage,
  gardées en mémoire pendant la session, puis sauvegardées dans `school_state` à chaque modification.
- Requêtes : TanStack Query, un fichier par domaine dans `queries/`.
- Session : `lib/auth.tsx` (compte choisi conservé uniquement en mémoire jusqu'au rechargement ou à la déconnexion).
- Notifications : `components/ui/toast.tsx` (succès / erreur).
