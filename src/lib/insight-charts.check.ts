import assert from "node:assert/strict";
import { budgetPace, monthlyFlow, niceTop, recurringBills, spendBy } from "./insight-charts.ts";

const M = 2083 * 12 + 7; // Mangsir 2083
const tx = (amt: number, dir: "debit" | "credit", d: number, month = M, m = "Shop") =>
  ({ amt, dir, bs: { y: Math.floor(month / 12), m: month % 12, d }, m, src: "nabil" });
const all = [tx(100.1, "debit", 1), tx(200.2, "debit", 3), tx(5000, "credit", 2), tx(50, "debit", 9), tx(70, "debit", 2, M - 1, "Cafe"),
  { ...tx(999, "debit", 2), primary: "Transfer" as const }];

// Running total is cumulative per day, ignores income, transfers and days after today; paisa keep 0.1 + 0.2 exact.
const pace = budgetPace(all, M, 4, 30);
assert.deepEqual(pace.running, [100.1, 100.1, 300.3, 300.3]);
assert.equal(pace.total, 300.3);
assert.equal(pace.projected, 2252);
assert.deepEqual(budgetPace([], M, 0, 30), { running: [], total: 0, projected: 0 });

// Months run oldest first and end with the current one.
const flow = monthlyFlow(all, M, 3);
assert.deepEqual(flow.map(f => f.key), [M - 2, M - 1, M]);
assert.deepEqual(flow.map(f => [f.income, f.spend]), [[0, 0], [0, 70], [5000, 350.3]]);

// Grouping skips non-spending and empty keys, largest first.
assert.deepEqual(spendBy(all, t => t.m), [{ key: "Shop", amount: 350.3, count: 3 }, { key: "Cafe", amount: 70, count: 1 }]);
assert.deepEqual(spendBy(all, () => ""), []);

assert.deepEqual([0, 1, 7, 13230, 20000, 20001].map(niceTop), [1, 1, 10, 20000, 20000, 50000]);

// Bills: one steady payment a month in 2+ of the last 3 months; frequent shops and swinging amounts are not bills.
const bill = (m: string, amt: number, month: number, d: number) => ({ ...tx(amt, "debit", d, month), m });
const billTx = [bill("NEA", 3000, M - 2, 12), bill("NEA", 3300, M - 1, 11), bill("Wlink ", 1500, M - 3, 5), bill("Wlink", 1500, M - 1, 5), bill("Wlink", 1500, M, 6),
  bill("Shop", 900, M - 1, 2), bill("Shop", 800, M - 1, 9), bill("Shop", 900, M - 2, 3), bill("Daraz", 1000, M - 2, 1), bill("Daraz", 9000, M - 1, 1), bill("Cafe", 400, M - 2, 1), bill("Cafe", 400, M - 1, 1), bill("Cafe", 90, M, 1),
  bill("Gas", 2000, M - 2, 1), bill("Gas", 2000, M - 1, 1), bill("Gas", 2000, M, 1), bill("Gas", 2000, M, 9), bill("Old", 500, M - 5, 1), bill("Old", 500, M - 4, 1)];
assert.deepEqual(recurringBills(billTx, M), [{ name: "Wlink", amount: 1500, day: 6, paid: true }, { name: "NEA", amount: 3300, day: 11, paid: false }]);
