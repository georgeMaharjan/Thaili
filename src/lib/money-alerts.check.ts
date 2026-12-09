import assert from "node:assert/strict";
import { adOf, bsOf, monthKey } from "./bs.ts";
import { BUDGET_ALERT, WEEKLY_ALERT, planAlerts } from "./money-alerts.ts";

const today = adOf(2083, 7, 10); today.setHours(12);
const M = monthKey(bsOf(today));
const tx = (m: string, amt: number, month: number, d: number) =>
  ({ id: m + month, m, amt, dir: "debit" as const, src: "nabil", cat: "bills", ch: "Manual", at: "", added: "", off: 0, time: "", bs: { y: Math.floor(month / 12), m: month % 12, d } });
const plan = (spent: number, list = [] as ReturnType<typeof tx>[]) => planAlerts({ tx: list, today, limit: 1000, spent, np: false });

// The weekly summary is always pending; budget alerts step at 80% and 100%, keyed per month.
assert.deepEqual(plan(500).map(a => a.id), [WEEKLY_ALERT]);
assert.equal(plan(800).find(a => a.id === BUDGET_ALERT)!.once, M + ":80");
assert.equal(plan(1200).find(a => a.id === BUDGET_ALERT)!.once, M + ":100");
assert.equal(planAlerts({ tx: [], today, limit: 0, spent: 50, np: false }).length, 1);

// Unpaid bill due on the 15th: reminder 9:00 the day before. Paid bill: next month. Bill already past: none.
const bills = [tx("NEA", 3000, M - 2, 15), tx("NEA", 3000, M - 1, 15), tx("Wlink", 1500, M - 2, 5), tx("Wlink", 1500, M - 1, 5), tx("Wlink", 1500, M, 5),
  tx("Gym", 900, M - 2, 3), tx("Gym", 900, M - 1, 3)];
const due = plan(0, bills).filter(a => a.at);
const nea = adOf(2083, 7, 14); nea.setHours(9, 0, 0, 0);
const wlink = adOf(2083, 8, 4); wlink.setHours(9, 0, 0, 0);
assert.deepEqual(due.map(a => [a.title, a.at!.getTime()]), [["NEA is due tomorrow", nea.getTime()], ["Wlink is due tomorrow", wlink.getTime()]]);
assert.match(due[0].body, /Rs 3,000 on 15 Mangsir/);
