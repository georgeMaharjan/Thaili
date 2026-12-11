// A backup file is everything in the pouch (accounts, transactions, rules, goals, settings) wrapped in an
// envelope that says what it is, which format it uses and a checksum of its contents.
//
// The checksum catches damage and casual edits; it is not a signature (anyone can recompute it). Every file
// is therefore treated as untrusted input: it is size-capped, decoded through the same whitelist as local
// data, stripped to known fields and checked for consistency before anything is restored.
import type { Account, Category, Pouch, Preferences, Transaction } from "../domain/models.ts";
import { decodePouch } from "../infrastructure/hydration.ts";
import type { Goal } from "./goals.ts";
import type { FilingRule } from "./rules.ts";
import type { CaptureEvidence } from "./transaction-capture.ts";

export const BACKUP_FORMAT = 1;
/** Far above any real ledger (100k entries is ~40 MB), low enough that a hostile file can't exhaust memory. */
export const MAX_BACKUP_BYTES = 64 * 1024 * 1024;
/** Largest rupee value that still converts to an exact integer paisa count. */
export const MAX_RUPEES = Math.floor(Number.MAX_SAFE_INTEGER / 100);

export type BackupProblem = "notJson" | "notThaili" | "newer" | "damaged" | "invalid" | "empty" | "tooLarge";
export class BackupError extends Error {
  problem: BackupProblem;
  constructor(problem: BackupProblem, detail?: string) { super(detail || problem); this.problem = problem; }
}

async function sha256(text: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
}

export async function encodeBackup(pouch: Pouch, exportedAt = new Date()) {
  const data = JSON.stringify(pouch);
  return JSON.stringify({ app: "thaili", format: BACKUP_FORMAT, exportedAt: exportedAt.toISOString(), checksum: await sha256(data), data: pouch });
}

/**
 * Encodes and then restores the result in memory, so a file the app could not read back is never handed
 * to the user as their backup. Throws the BackupError the restore would have shown.
 */
export async function exportBackup(pouch: Pouch, exportedAt = new Date()) {
  const text = await encodeBackup(pouch, exportedAt);
  await decodeBackup(text);
  return text;
}

export const backupName = (at = new Date()) => "thaili-backup-" + at.toISOString().slice(0, 10) + ".json";

const invalid = (detail: string): never => { throw new BackupError("invalid", detail); };
function money(value: number | undefined, what: string, allowNegative = false) {
  if (value === undefined) return;
  if (Math.abs(value) > MAX_RUPEES) invalid(what + " is out of range");
  if (!allowNegative && value < 0) invalid(what + " is negative");
}
const has = <T extends object>(o: T, key: keyof T) => Object.prototype.hasOwnProperty.call(o, key);
/** Copies only the named fields, so unknown keys in a file never reach application state. */
function only<T extends object>(o: T, keys: readonly (keyof T)[]): T {
  const out = {} as T;
  for (const key of keys) if (has(o, key)) out[key] = o[key];
  return out;
}
const ACCOUNT_KEYS = ["key", "name", "base", "short", "type", "dot", "opening", "openedAt", "acct", "packages"] as const satisfies readonly (keyof Account)[];
const TX_KEYS = ["id", "m", "amt", "dir", "src", "to", "primary", "party", "debtId", "pairedTransferId", "cat", "rem", "auto", "ch", "raw", "at", "added", "capture"] as const satisfies readonly (keyof Transaction)[];
const EVIDENCE_KEYS = ["ch", "id", "src", "dir", "at", "ref", "fingerprint"] as const satisfies readonly (keyof CaptureEvidence)[];
const RULE_KEYS = ["id", "kw", "cat", "own"] as const satisfies readonly (keyof FilingRule)[];
const GOAL_KEYS = ["id", "name", "target"] as const satisfies readonly (keyof Goal)[];
const CATEGORY_KEYS = ["key", "label", "limit", "in", "gone", "color", "icon", "createdAt"] as const satisfies readonly (keyof Category)[];

function clean(p: Pouch): Pouch {
  const prefs: Preferences = { ...p.prefs };
  if (prefs.customCats) prefs.customCats = prefs.customCats.map(c => only(c, CATEGORY_KEYS));
  return {
    user: p.user && { name: p.user.name, phone: p.user.phone, createdAt: p.user.createdAt },
    sources: p.sources.map(a => only(a, ACCOUNT_KEYS)),
    tx: p.tx.map(t => {
      const out = only(t, TX_KEYS);
      if (out.capture) out.capture = out.capture.map(e => only(e, EVIDENCE_KEYS));
      return out;
    }),
    rules: p.rules.map(r => only(r, RULE_KEYS)),
    goals: p.goals.map(g => only(g, GOAL_KEYS)),
    roles: p.roles,
    prefs,
  };
}

function checkConsistency(pouch: Pouch) {
  const unique = (ids: string[], what: string) => { if (new Set(ids).size !== ids.length) invalid("Duplicate " + what); };
  unique(pouch.sources.map(s => s.key), "account");
  unique(pouch.tx.map(t => t.id), "transaction");
  unique(pouch.rules.map(r => r.id), "rule");
  unique(pouch.goals.map(g => g.id), "goal");
  if (pouch.sources.some(s => !s.key) || pouch.tx.some(t => !t.id)) invalid("Empty identifier");
  const accounts = new Set(pouch.sources.map(s => s.key));
  for (const s of pouch.sources) money(s.opening, "Opening balance of " + s.key, true);
  for (const t of pouch.tx) {
    if (!accounts.has(t.src) || (t.to != null && !accounts.has(t.to))) invalid("Transaction " + t.id + " names a missing account");
    if (t.amt < 0) invalid("Negative amount in " + t.id);
    money(t.amt, "Amount of " + t.id);
  }
  for (const g of pouch.goals) money(g.target, "Target of goal " + g.id);
  const { saveTarget, savingsGoal, expenseGoalMode, expenseGoalValue, customCats } = pouch.prefs;
  money(saveTarget, "Savings target"); money(savingsGoal, "Savings goal"); money(expenseGoalValue, "Expense goal");
  if (expenseGoalMode === "percent" && expenseGoalValue !== undefined && expenseGoalValue > 100) invalid("Expense goal above 100%");
  for (const c of customCats ?? []) money(c.limit, "Limit of category " + c.key);
}

/** Every check runs before anything is restored; any failure rejects the whole file. */
export async function decodeBackup(text: string, maxBytes = MAX_BACKUP_BYTES): Promise<Pouch> {
  // UTF-16 length is at most the UTF-8 byte length, so this never rejects a file under the cap.
  if (text.length > maxBytes) throw new BackupError("tooLarge");
  let file: Record<string, unknown>;
  // A UTF-8 byte-order mark (added by some editors and file providers) is not part of the JSON.
  try { file = JSON.parse(text.charCodeAt(0) === 0xFEFF ? text.slice(1) : text); } catch { throw new BackupError("notJson"); }
  if (!file || typeof file !== "object" || Array.isArray(file) || file.app !== "thaili" || typeof file.format !== "number") throw new BackupError("notThaili");
  if (!Number.isInteger(file.format) || file.format < 1) throw new BackupError("notThaili");
  if (file.format > BACKUP_FORMAT) throw new BackupError("newer");
  if (typeof file.checksum !== "string" || file.data === undefined) throw new BackupError("notThaili");
  // JSON.parse → JSON.stringify reproduces the exported text exactly, so any edit or corruption shows here.
  if (await sha256(JSON.stringify(file.data)) !== file.checksum.toLowerCase()) throw new BackupError("damaged");
  let pouch: Pouch;
  try { pouch = clean(decodePouch(file.data)); } catch (e) { throw e instanceof BackupError ? e : new BackupError("invalid", (e as Error).message); }
  if (!pouch.sources.length) throw new BackupError("empty");
  checkConsistency(pouch);
  return pouch;
}
