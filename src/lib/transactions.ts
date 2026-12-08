import { primaryOf, type Transaction, type TransactionPrimary } from "../domain/models";
import { paisa, rupees } from "./finance";
/** Shared rules for manual entry and the transaction filters. Amounts are always
 * positive; direction alone determines whether an account gains or loses money. */
export type Entry = { amt: number; dir: string; primary?: TransactionPrimary; party?: string | null; debtId?: string | null; pairedTransferId?: string | null; cat?: string | null; src: string; m: string; rem?: string | null; off: number; at: string };
export type Filters = { query: string; categories: string[]; spending: string; sources?: string[] };

export function filterEntries<T extends Entry>(entries: T[], filters: Filters, context: {
  inRange: (t: T) => boolean;
  essential: (key: string) => boolean; category: (key: string) => string; account: (key: string) => string;
}): T[] {
  const query = filters.query.trim().toLowerCase().replace(/,/g, "");
  const sources = filters.sources || [];
  return entries.filter(t => context.inRange(t)
    && (!sources.length || sources.includes(t.src))
    && (!filters.categories.length || filters.categories.includes(primaryOf(t as Pick<Transaction, "dir" | "primary">) === "Transfer" ? "transfer" : t.cat || "uncategorised"))
    && (filters.spending === "all" || primaryOf(t as Pick<Transaction, "dir" | "primary">) === "Expense" && t.dir === "debit" && !!t.cat && context.essential(t.cat) === (filters.spending === "essential"))
    && (!query || [t.m, t.rem, t.party, t.cat ? context.category(t.cat) : "Uncategorised", context.account(t.src), t.amt]
      .join(" ").toLowerCase().replace(/,/g, "").includes(query)))
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}

export const flowTotals = (entries: Pick<Entry, "amt" | "dir" | "primary">[]) => entries.reduce((sum, t) => ({
  income: sum.income + (primaryOf(t as Pick<Transaction, "dir" | "primary">) === "Income" ? t.amt : 0),
  expenses: sum.expenses + (primaryOf(t as Pick<Transaction, "dir" | "primary">) === "Expense" ? t.amt : 0),
}), { income: 0, expenses: 0 });

export type DebtRecord = { id: string; kind: "Loan" | "Lend"; party: string; principal: number; paid: number; remaining: number; transactions: Transaction[] };
export function debtRecords(entries: Transaction[]): DebtRecord[] {
  return entries.filter(t => (t.primary === "Loan" || t.primary === "Lend") && t.debtId === t.id)
    .map(root => {
      const transactions = entries.filter(t => t.debtId === root.id).sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
      const repayments = transactions.filter(t => t.id !== root.id);
      const paid = repayments.reduce((sum, t) => sum + paisa(t.amt), 0);
      return { id: root.id, kind: root.primary as "Loan" | "Lend", party: root.party || root.m, principal: root.amt, paid: rupees(paid), remaining: rupees(Math.max(0, paisa(root.amt) - paid)), transactions };
    }).sort((a, b) => Date.parse(b.transactions[0]?.at || "") - Date.parse(a.transactions[0]?.at || ""));
}

// Before a transaction is deleted or retyped, release what depends on it: its paired
// transfer and, for a loan/lend record, its repayments go back to plain income/expense.
export function detachLinks<T extends Pick<Transaction, "id" | "dir" | "primary" | "party" | "debtId" | "pairedTransferId">>(entries: T[], id: string): T[] {
  return entries.map(t => t.id !== id && (t.pairedTransferId === id || t.debtId === id)
    ? { ...t, primary: t.dir === "credit" ? "Income" : "Expense", pairedTransferId: null, debtId: null, party: null }
    : t);
}

export function manualEntry(draft: { amount: string; direction: string; category: string; account: string; note: string },
  accounts: { key: string; name: string }[], categories: { key: string; label: string }[], at: string, id: string): Transaction {
  if (!/^(0|[1-9]\d{0,8})(\.\d{1,2})?$/.test(draft.amount) || Number(draft.amount) <= 0) throw new Error("Enter an amount greater than zero, with up to two decimal places.");
  if (draft.direction !== "credit" && draft.direction !== "debit") throw new Error("Choose income or expense.");
  const account = accounts.find(a => a.key === draft.account);
  if (!account) throw new Error("Choose an account for this transaction.");
  const category = categories.find(c => c.key === draft.category);
  if (!category) throw new Error("Choose a category.");
  const note = draft.note.trim().slice(0, 80);
  return { id, at, amt: Number(draft.amount), dir: draft.direction, primary: draft.direction === "credit" ? "Income" : "Expense", src: account.key, cat: category.key,
    m: note || category.label, rem: note || category.label, ch: "Manual", raw: "Entered by hand." };
}

/** Call with the selected period and spending type, never all-time expenses. */
export function spendingPatterns(entries: Pick<Entry, "amt" | "off">[]) {
  const sorted = entries.map(t => t.amt).sort((a, b) => a - b), mid = Math.floor(sorted.length / 2);
  const median = !sorted.length ? 0 : sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  const days = new Map<number, number>();
  entries.forEach(t => days.set(t.off, (days.get(t.off) || 0) + t.amt));
  const heaviest = [...days].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0];
  return { median, heaviest };
}
