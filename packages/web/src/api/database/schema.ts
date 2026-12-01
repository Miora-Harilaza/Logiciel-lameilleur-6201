import { sqliteTable, text } from "drizzle-orm/sqlite-core";

// État courant de l'école : une seule ligne (id = "main"), JSON complet de SchoolData.
export const schoolState = sqliteTable("school_state", {
  id: text("id").primaryKey(),
  data: text("data").notNull(),
  updatedAt: text("updated_at").notNull(),
});

// Sauvegardes : copie JSON de l'état à un instant donné.
export const backups = sqliteTable("backups", {
  id: text("id").primaryKey(),
  createdAt: text("created_at").notNull(),
  kind: text("kind", { enum: ["manual", "auto"] }).notNull(),
  label: text("label").notNull(),
  data: text("data").notNull(),
});
