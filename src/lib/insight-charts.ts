// Pure figures behind the Insights cards. Sums run in paisa (finance.ts) and come back in rupees.
import { primaryOf, type DatedTransaction } from "../domain/models";
import { monthKey } from "./bs";
import { paisa, rupees } from "./finance";

type Tx = Pick<DatedTransaction, "amt" | "dir" | "primary" | "bs">;
const isSpend = (t: Pick<DatedTransaction, "dir" | "primary">) => primaryOf(t) === "Expense" && t.dir === "debit";
const isIncome = (t: Pick<DatedTransaction, "dir" | "primary">) => primaryOf(t) === "Income" && t.dir === "credit";

/** Running spend for each BS day of this month so far, and where that pace ends the month (whole rupees). */
export function budgetPace(tx: Tx[], month: number, dayOfMonth: number, daysInMonth: number) {
  const daily = Array<number>(dayOfMonth).fill(0);
  for (const t of tx) if (isSpend(t) && monthKey(t.bs) === month && t.bs.d <= dayOfMonth) daily[t.bs.d - 1] += paisa(t.amt);
  let run = 0;
  const running = daily.map(p => rupees(run += p));
  return { running, total: rupees(run), projected: dayOfMonth ? Math.round(rupees(run) / dayOfMonth * daysInMonth) : 0 };
}

/** Income and spending per BS month, oldest first, ending with the current month. */
export function monthlyFlow(tx: Tx[], month: number, months = 6) {
  return Array.from({ length: months }, (_, i) => {
    const key = month - months + 1 + i;
    let income = 0, spend = 0;
    for (const t of tx) if (monthKey(t.bs) === key) { if (isIncome(t)) income += paisa(t.amt); else if (isSpend(t)) spend += paisa(t.amt); }
    return { key, income: rupees(income), spend: rupees(spend) };
  });
}

/** Spending grouped by a key (category, account, merchant), largest first. */
export function spendBy<T extends Pick<DatedTransaction, "amt" | "dir" | "primary">>(tx: T[], keyOf: (t: T) => string | null | undefined) {
  const totals = new Map<string, { amount: number; count: number }>();
  for (const t of tx) {
    const key = isSpend(t) && keyOf(t);
    if (!key) continue;
    const total = totals.get(key) || { amount: 0, count: 0 };
    total.amount += paisa(t.amt); total.count++;
    totals.set(key, total);
  }
  return [...totals].map(([key, v]) => ({ key, amount: rupees(v.amount), count: v.count })).sort((a, b) => b.amount - a.amount || b.count - a.count);
}

/** Axis top rounded up to 1, 2 or 5 × 10ⁿ so gridlines read as clean figures. */
export function niceTop(peak: number) {
  const step = 10 ** Math.floor(Math.log10(Math.max(peak, 1)));
  return [1, 2, 5, 10].map(m => m * step).find(v => v >= peak)!;
}

/** Bills paid once a month at a steady amount (within 25%) in at least two of the last three BS months.
 * A second payment this month, or one far off the usual amount, means it's a shop, not a bill. */
export function recurringBills(tx: Pick<DatedTransaction, "amt" | "dir" | "primary" | "bs" | "m">[], month: number) {
  const groups = new Map<string, typeof tx>();
  for (const t of tx) {
    const key = t.m.trim().toLowerCase(), age = month - monthKey(t.bs);
    if (key && isSpend(t) && age >= 0 && age <= 3) groups.set(key, [...(groups.get(key) || []), t]);
  }
  const bills: { name: string; amount: number; day: number; paid: boolean }[] = [];
  for (const list of groups.values()) {
    const past = list.filter(t => monthKey(t.bs) < month), now = list.filter(t => monthKey(t.bs) === month);
    if (past.length < 2 || now.length > 1 || new Set(past.map(t => monthKey(t.bs))).size !== past.length) continue;
    const amounts = past.map(t => t.amt).sort((a, b) => a - b), mid = amounts[amounts.length >> 1];
    if ([...amounts, ...now.map(t => t.amt)].some(a => Math.abs(a - mid) > mid * 0.25)) continue;
    const last = list.reduce((a, b) => monthKey(b.bs) * 40 + b.bs.d > monthKey(a.bs) * 40 + a.bs.d ? b : a);
    bills.push({ name: last.m.trim(), amount: mid, day: last.bs.d, paid: now.length === 1 });
  }
  return bills.sort((a, b) => a.day - b.day);
}
