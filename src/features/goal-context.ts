import { now } from "../application/config";
import type { AppController } from "../application/controller";
import { essentialMonthly, monthlySavingsRate } from "../lib/finance";
import { allocateGoals, savingsGoal } from "../lib/goals";
import { debtRecords, manualEntry } from "../lib/transactions";
import type { SharedContext } from "./shared-context";

export function goalContext(app: Pick<AppController, "go">, context: Pick<SharedContext, "s" | "TODAY_BS" | "balance" | "income" | "spent" | "cats" | "incomeCats" | "isEss">) {
  const { s, TODAY_BS, balance, income, spent, cats, incomeCats, isEss } = context;
  const addCategories = s.addKind === "Income" ? incomeCats : s.addKind === "Expense" ? cats : [];
  let entryError = "";
  try {
    if (s.addKind === "Income" || s.addKind === "Expense") manualEntry({ amount: s.addEntry, direction: s.addDir, category: s.addCat, account: s.addSrc, note: s.addNote }, s.sources, addCategories, now(), "validation");
    else {
      if (!/^(0|[1-9]\d{0,8})(\.\d{1,2})?$/.test(s.addEntry) || Number(s.addEntry) <= 0) throw new Error("Enter an amount greater than zero, with up to two decimal places.");
      if (!s.sources.some(a => a.key === s.addSrc)) throw new Error("Choose an account for this transaction.");
      const debts = debtRecords(s.tx);
      if (s.addKind === "Loan" || s.addKind === "Lend") {
        if (!s.addParty.trim()) throw new Error("Enter the person's name.");
      } else if (s.addKind === "Loan repayment" || s.addKind === "Lend repayment") {
        const debt = debts.find(d => d.id === s.addDebtId && d.kind === (s.addKind === "Loan repayment" ? "Loan" : "Lend"));
        if (!debt || debt.remaining <= 0) throw new Error("Choose an open loan or lend record.");
        if (Number(s.addEntry) > debt.remaining) throw new Error("Repayment cannot be more than the outstanding amount.");
      } else if (s.addKind === "Transfer") {
        const match = s.tx.find(t => t.id === s.addTransferId && (t.primary === "Income" || t.primary === "Expense" || !t.primary) && t.src !== s.addSrc && (t.dir === "credit" || t.dir === "debit") && t.dir !== s.addDir && !t.pairedTransferId && Math.abs(t.amt - Number(s.addEntry)) <= 10);
        if (!match) throw new Error("Choose the matching transaction within Rs 10.");
      }
    }
  } catch (e) { entryError = (e instanceof Error ? e.message : String(e)); }
  const isSavings = (k: string) => s.roles[k] === "savings";
  const savingsSources = s.sources.filter(x => isSavings(x.key));
  const savingsPot = savingsSources.reduce((a, x) => a + balance(x.key), 0);
  const monthlyIn = monthlySavingsRate(s.tx, s.roles, TODAY_BS);
  const { allocations: alloc, floorPct, floorShort, surplus, unallocated, claimed, fundedCount } =
    allocateGoals(s.goals, savingsPot, s.savingsGoal, monthlyIn, s.splitMode);
  const cumulativeShort = floorShort + alloc.reduce((sum, a) => sum + a.short, 0);
  const goalAmtNum = parseFloat(s.goalAmt || "0");
  let goalError = "";
  try { savingsGoal(s.goalName, s.goalAmt, "validation"); } catch (e) { goalError = (e instanceof Error ? e.message : String(e)); }
  const essCats = cats.filter(c => isEss(c.key));
  const essMonthly = essentialMonthly(s.tx, essCats.map(c => c.key), TODAY_BS);
  const baseFor = (m: number) => Math.ceil(essMonthly * m / 5000) * 5000;
  const baseDraft = parseFloat(s.baseAmt || "0");
  const kept = income - spent;
  const openBaseline = () => app.go("baseline", { baseFrom: s.screen, baseSetup: false, baseAmt: String(s.savingsGoal), baseFresh: true });
  return { addCategories, entryError, isSavings, savingsSources, savingsPot, monthlyIn, alloc, floorPct, floorShort, surplus, unallocated, claimed, fundedCount, cumulativeShort, goalAmtNum, goalError, essCats, essMonthly, baseFor, baseDraft, kept, openBaseline };
}
export type GoalContext = ReturnType<typeof goalContext>;
