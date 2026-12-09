// What local notifications Thaili should have pending right now. Pure: notifications.ts posts them.
import { BS_EN, BS_NP, adOf, bsOf, daysInBsMonth, monthKey } from "./bs";
import { rs } from "./format";
import { recurringBills } from "./insight-charts";

export type MoneyAlert = {
  id: number; title: string; body: string; open: "insights" | "weekly";
  at?: Date;        // scheduled time; none = post now
  weekly?: boolean; // repeats Saturday 18:00
  once?: string;    // post at most once per key
};

export const BUDGET_ALERT = 10, WEEKLY_ALERT = 11, BILL_ALERTS = Array.from({ length: 10 }, (_, i) => 20 + i);

export function planAlerts(o: { tx: Parameters<typeof recurringBills>[0]; today: Date; limit: number; spent: number; np: boolean }): MoneyAlert[] {
  const { np, limit, spent, today } = o;
  const now = bsOf(today), month = monthKey(now);
  const alerts: MoneyAlert[] = [{
    id: WEEKLY_ALERT, weekly: true, open: "weekly",
    title: np ? "हप्ताको सारांश" : "Your week in money",
    body: np ? "यो हप्ता पैसा कहाँ गयो हेर्नुहोस्।" : "See where your money went this week.",
  }];

  const step = limit > 0 && spent >= limit ? 100 : limit > 0 && spent >= limit * 0.8 ? 80 : 0;
  if (step) {
    const daysLeft = Math.max(1, daysInBsMonth(now.y, now.m) - now.d + 1); // today counts
    alerts.push({
      id: BUDGET_ALERT, once: month + ":" + step, open: "insights",
      title: step === 100 ? (np ? "यो महिनाको बजेट सकियो" : "Monthly budget used up") : (np ? "बजेटको ८०% खर्च भयो" : "80% of your budget is spent"),
      body: step === 100
        ? (np ? rs(spent) + " खर्च भयो, बजेट " + rs(limit) + "।" : rs(spent) + " spent against a " + rs(limit) + " budget.")
        : (np ? daysLeft + " दिनका लागि " + rs(limit - spent) + " बाँकी।" : rs(limit - spent) + " left for the next " + daysLeft + " days."),
    });
  }

  // Remind at 9:00 the day before each regular bill is usually paid; paid ones roll to next month.
  const bills = recurringBills(o.tx, month).map(b => {
    const due = b.paid ? { y: now.m === 11 ? now.y + 1 : now.y, m: (now.m + 1) % 12 } : { y: now.y, m: now.m };
    const day = Math.min(b.day, daysInBsMonth(due.y, due.m));
    const at = adOf(due.y, due.m, day);
    at.setDate(at.getDate() - 1); at.setHours(9, 0, 0, 0);
    return { ...b, at, when: day + " " + (np ? BS_NP : BS_EN)[due.m] };
  }).filter(b => b.at > today).sort((a, b) => +a.at - +b.at).slice(0, BILL_ALERTS.length);
  bills.forEach((b, i) => alerts.push({
    id: BILL_ALERTS[i], at: b.at, open: "insights",
    title: np ? b.name + " तिर्ने बेला भयो" : b.name + " is due tomorrow",
    body: np ? "प्रायः " + b.when + " मा करिब " + rs(b.amount) + " तिर्नुहुन्छ।" : "You usually pay about " + rs(b.amount) + " on " + b.when + ".",
  }));
  return alerts;
}
