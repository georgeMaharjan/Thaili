import { SI } from "../application/config";
import type { AppController } from "../application/controller";
import type { DatedTransaction } from "../domain/models";
import { monthKey, npDigits } from "../lib/bs";
import { spendingPatterns } from "../lib/transactions";
import { paisa, rupees } from "../lib/finance";
import { primaryOf } from "../domain/models";
import type { SharedContext } from "./shared-context";

export function insightContext(app: Pick<AppController, never>, context: Pick<SharedContext, "s" | "MONTH_KEY" | "DAY_OF_MONTH" | "MONTH_EN" | "MONTH_NP" | "PREV_MONTH_EN" | "wdShort" | "today" | "np" | "spendCatsEver" | "inMonth" | "isEss">) {
  const { s, MONTH_KEY, DAY_OF_MONTH, MONTH_EN, MONTH_NP, PREV_MONTH_EN, wdShort, today, np, spendCatsEver: allCats, inMonth, isEss } = context;
  // Week and month are either calendar (this week since Sunday, this BS month) or rolling (last 7 / 30 days).
  const rolling = s.insRolling && s.range !== "Daily", span = s.range === "Weekly" ? 7 : 30;
  // The window as days back from today (0 = today); null = this BS month to date.
  const winFrom = s.range === "Daily" ? 0 : rolling ? span - 1 : s.range === "Weekly" ? today.getDay() : null;
  const shift = s.range === "Daily" ? 1 : rolling ? span : 7; // the previous window sits this many days earlier
  const lastDays = np ? "पछिल्लो " + npDigits(span) + " दिन" : "last " + span + " days";
  const daysBefore = np ? "अघिल्लो " + npDigits(span) + " दिन" : "the " + span + " days before";
  const inWin = (t: DatedTransaction) => winFrom === null ? inMonth(t) && t.bs.d <= DAY_OF_MONTH : t.off >= 0 && t.off <= winFrom;
  const inPrev = (t: DatedTransaction) => winFrom === null ? monthKey(t.bs) === MONTH_KEY - 1 && t.bs.d <= DAY_OF_MONTH : t.off >= shift && t.off <= winFrom + shift;
  const debitSum = (pred: (t: DatedTransaction) => boolean) => s.tx.filter(t => primaryOf(t) === "Expense" && t.dir === "debit" && pred(t)).reduce((a, t) => rupees(paisa(a) + paisa(t.amt)), 0);
  const currentCategories = new Map<string, { amount: number; count: number }>();
  const previousCategories = new Map<string, { amount: number; count: number }>();
  const addCategoryTotal = (totals: Map<string, { amount: number; count: number }>, t: DatedTransaction) => {
    if (!t.cat) return;
    const total = totals.get(t.cat) || { amount: 0, count: 0 };
    total.amount = rupees(paisa(total.amount) + paisa(t.amt));
    total.count++;
    totals.set(t.cat, total);
  };
  s.tx.forEach(t => {
    if (primaryOf(t) !== "Expense" || t.dir !== "debit") return;
    if (inWin(t)) addCategoryTotal(currentCategories, t);
    if (inPrev(t)) addCategoryTotal(previousCategories, t);
  });
  const catIn = (key: string) => currentCategories.get(key)?.amount || 0;
  const catPrev = (key: string) => previousCategories.get(key)?.amount || 0;
  const leakCats = allCats.filter(c => !isEss(c.key)).map(c => ({ c: c, amt: catIn(c.key) })).sort((a, b) => b.amt - a.amt);
  const essOut = allCats.filter(c => isEss(c.key)).reduce((a, c) => rupees(paisa(a) + paisa(catIn(c.key))), 0);
  const leakOut = leakCats.reduce((a, x) => rupees(paisa(a) + paisa(x.amt)), 0);
  const periodOut = debitSum(inWin);
  const leakTx = s.tx.filter(t => primaryOf(t) === "Expense" && t.dir === "debit" && t.cat && !isEss(t.cat) && inWin(t));
  const leakCut = rupees(Math.round(paisa(leakOut) / 3));
  const periodIn = s.tx.filter(t => primaryOf(t) === "Income" && t.dir === "credit" && inWin(t)).reduce((a, t) => rupees(paisa(a) + paisa(t.amt)), 0);
  const prevTotal = debitSum(inPrev);
  const net = rupees(paisa(periodIn) - paisa(periodOut));
  const prevName = rolling ? (np ? daysBefore : "Prev " + span + "d") : { Daily: "Yest.", Weekly: "Last wk", Monthly: PREV_MONTH_EN }[s.range];
  const prevLeak = allCats.filter(c => !isEss(c.key)).reduce((a, c) => rupees(paisa(a) + paisa(catPrev(c.key))), 0);
  const pctDelta = (now: number, was: number) => was ? Math.round((now - was) / was * 100) : 0;
  const leakShare = Math.round(leakOut / Math.max(periodOut, 1) * 100);
  const unfiled = Math.max(0, rupees(paisa(periodOut) - paisa(essOut) - paisa(leakOut)));
  const trendDaily = [6, 5, 4, 3, 2, 1, 0].map(o => [wdShort(o), debitSum(t => t.off === o)]);
  const optionalPatterns = spendingPatterns(leakTx);
  const deltaChip = (now: number, was: number) => {
    const d = pctDelta(now, was);
    return { icon: d > 0 ? SI.up : d < 0 ? SI.down : SI.flat, text: Math.abs(d) + "%", fg: d === 0 ? "var(--ink3)" : d < 0 ? "var(--pos)" : "var(--warnInk)", bg: d === 0 ? "var(--surface2)" : d < 0 ? "var(--tintG)" : "var(--surface)" };
  };
  const prevWord = rolling ? daysBefore : { Daily: np ? "हिजो" : "yesterday", Weekly: np ? "गत हप्ता" : "last week", Monthly: "the same days in " + PREV_MONTH_EN }[s.range];
  const vsSentence = (now: number, was: number) => {
    const d = pctDelta(now, was);
    return !was ? "" : d === 0 ? (np ? prevWord + " जत्तिकै" : "Same as " + prevWord)
      : np ? prevWord + " भन्दा " + Math.abs(d) + "% " + (d > 0 ? "बढी" : "कम") : Math.abs(d) + "% " + (d > 0 ? "more" : "less") + " than " + prevWord;
  };
  const perDiv = winFrom === null ? DAY_OF_MONTH : winFrom + 1;
  const perName = rolling ? lastDays : s.range === "Monthly" ? (np ? MONTH_NP : MONTH_EN) : s.range === "Weekly" ? (np ? "यो हप्ता" : "this week") : (np ? "आज" : "today");
  const fit = (len: number, full: number, n: number, min: number) => (len <= n ? full : Math.max(min, Math.floor(full * n / len))) + "px";
  return { rolling, span, lastDays, winFrom, inWin, inPrev, debitSum, catIn, catPrev, leakCats, essOut, leakOut, periodOut, leakTx, leakCut, periodIn, prevTotal, net, prevName, prevLeak, pctDelta, leakShare, unfiled, trendDaily, optionalPatterns, deltaChip, prevWord, vsSentence, perDiv, perName, fit };
}
export type InsightContext = ReturnType<typeof insightContext>;
