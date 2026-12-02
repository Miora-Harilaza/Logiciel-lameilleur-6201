import { z } from "zod";
import { desc, eq, sql } from "drizzle-orm";
import { base } from "../__core/app.js";
import { db } from "../database/index.js";
import * as schema from "../database/schema.js";

const STATE_ID = "main";

export const backups = {
  // Liste sans le contenu JSON (léger).
  list: base.handler(async () => {
    const rows = await db
      .select({
        id: schema.backups.id,
        createdAt: schema.backups.createdAt,
        kind: schema.backups.kind,
        label: schema.backups.label,
        sizeChars: sql<number>`length(${schema.backups.data})`,
      })
      .from(schema.backups)
      .orderBy(desc(schema.backups.createdAt));
    return rows.map(({ sizeChars, ...rest }) => ({ ...rest, sizeKb: Math.round(Number(sizeChars) / 1024) }));
  }),

  // Copie l'état courant de la base dans une nouvelle sauvegarde manuelle.
  create: base.input(z.object({ label: z.string().trim().max(120).optional() })).handler(async ({ input }) => {
    const current = await db.select().from(schema.schoolState).where(eq(schema.schoolState.id, STATE_ID)).limit(1);
    if (!current[0]) throw new Error("Aucune donnée à sauvegarder.");
    const createdAt = new Date().toISOString();
    const id = crypto.randomUUID();
    const label = input.label || `Sauvegarde du ${new Date(createdAt).toLocaleString("fr-FR")}`;
    await db.insert(schema.backups).values({ id, createdAt, kind: "manual", label, data: current[0].data });
    return { id, createdAt, kind: "manual" as const, label };
  }),

  // Contenu JSON d'une sauvegarde, pour téléchargement.
  get: base.input(z.object({ id: z.string() })).handler(async ({ input }) => {
    const rows = await db.select().from(schema.backups).where(eq(schema.backups.id, input.id)).limit(1);
    const row = rows[0];
    if (!row) throw new Error("Sauvegarde introuvable.");
    const backupRows = await db.select().from(schema.backups).orderBy(desc(schema.backups.createdAt));
    const fullExport = {
      format: "lemeilleur-database-backup",
      version: 1,
      exportedAt: new Date().toISOString(),
      backup: { id: row.id, createdAt: row.createdAt, kind: row.kind, label: row.label },
      tables: {
        school_state: [{ id: STATE_ID, data: row.data, updated_at: row.createdAt }],
        backups: backupRows.map((backup) => ({
          id: backup.id,
          created_at: backup.createdAt,
          kind: backup.kind,
          label: backup.label,
          data: backup.data,
        })),
      },
    };
    return {
      filename: `lemeilleur-sauvegarde-${row.createdAt.slice(0, 19).replace(/[:T]/g, "-")}.json`,
      json: JSON.stringify(fullExport, null, 2),
    };
  }),
};
