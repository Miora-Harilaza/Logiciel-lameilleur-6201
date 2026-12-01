import type { Repository } from "./repository";
import { localRepository } from "./local-repository";

// Point d'entrée unique des données. Pour brancher une API réelle, remplacer l'implémentation ici.
export const repo: Repository = localRepository;

export type * from "./repository";
export { hydrate, resetDemoData, resolveRequestedAccount } from "./local-repository";
export { getSyncStatus, subscribeSync, type SyncStatus } from "./sync";
export { DEMO_ACCOUNTS, SCHOOL_YEAR, TODAY } from "./seed";
export { DEMO_PASSWORDS } from "./demo-passwords";
