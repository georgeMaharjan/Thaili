import { categoryColor, categoryIcon, kfmt } from "../../application/config";
import { monthName } from "../../lib/bs";
import { budgetPace, monthlyFlow, niceTop, recurringBills, spendBy } from "../../lib/insight-charts";
import type { AppController } from "../../application/controller";
import { balHero, balRs, fmt, fmtTyped, rs, signed, whole } from "../../lib/format";
import { captureNotifications } from "../../lib/notifications";
import { debtRecords } from "../../lib/transactions";
import type { ViewContext } from "../context";
export function insightsViewModel(app: Pick<AppController, "patch" | "go" | "back" | "flash">, context: Pick<ViewContext, "s" | "DAY_OF_MONTH" | "DAYS_IN_MONTH" | "MONTH_KEY" | "MONTH_NP" | "spendCatsEver" | "catPrev" | "MONTH_EN" | "bsDay" | "wdShort" | "income" | "spent" | "freeToSpend" | "T" | "np" | "inMonth" | "cats" | "chip" | "keypad" | "isEss" | "txCard" | "dayMeta" | "inWin" | "rolling" | "span" | "lastDays" | "winFrom" | "debitSum" | "leakCats" | "essOut" | "leakOut" | "periodOut" | "leakTx" | "leakCut" | "periodIn" | "prevTotal" | "net" | "prevLeak" | "pctDelta" | "leakShare" | "unfiled" | "optionalPatterns" | "deltaChip" | "vsSentence" | "perDiv" | "perName" | "fit" | "savingsSources" | "savingsPot" | "floorShort" | "surplus" | "essCats" | "essMonthly" | "baseFor" | "baseDraft" | "kept" | "openBaseline">) {
  const { s, DAY_OF_MONTH, DAYS_IN_MONTH, MONTH_KEY, MONTH_NP, spendCatsEver, catPrev, MONTH_EN, bsDay, wdShort, income, spent, freeToSpend, T, np, inMonth, cats, chip, keypad, isEss, txCard, dayMeta, inWin, rolling, span, lastDays, winFrom, debitSum, leakCats, essOut, leakOut, periodOut, leakTx, leakCut, periodIn, prevTotal, net, prevLeak, pctDelta, leakShare, unfiled, optionalPatterns, deltaChip, vsSentence, perDiv, perName, fit, savingsSources, savingsPot, floorShort, surplus, essCats, essMonthly, baseFor, baseDraft, kept, openBaseline } = context;
  const tick = (v: number) => v >= 1000 && v < 10000 ? v / 1000 + "k" : kfmt(v);
  // freeToSpend accrues over this month's days, so a window reaching into last month gets at most all of it.
  const budgetForPeriod = freeToSpend * Math.min(perDiv, DAY_OF_MONTH) / Math.max(DAY_OF_MONTH, 1);
  const seg = (label: string, on: boolean, tap: () => void) => ({ label, bg: on ? "var(--surface)" : "transparent", fg: on ? "var(--ink)" : "var(--ink3)", shadow: on ? "0 1px 2px rgba(0,0,0,.08)" : "none", tap });
  const budgetOverspent = Math.max(0, periodOut - budgetForPeriod);
  const budgetOver = budgetOverspent > 0;
  return {
    debtRecords: debtRecords(s.tx).map(d => ({
      id: d.id, kind: d.kind, party: d.party, principal: rs(d.principal), paid: rs(d.paid), remaining: rs(d.remaining),
      progress: Math.min(100, Math.round(d.paid / Math.max(d.principal, 1) * 100)) + "%",
      open: d.remaining > 0,
      status: d.remaining === 0 ? (np ? "चुक्ता" : "Settled") : (np ? "बाँकी" : "Open"),
      oweLabel: d.kind === "Loan" ? (np ? "तपाईंले तिर्नुपर्ने" : "You owe") : (np ? "तपाईंलाई फिर्ता आउनुपर्ने" : "Owed to you"),
      repayLabel: d.kind === "Loan" ? (np ? "भुक्तानी लेख्नुहोस्" : "Record payment") : (np ? "फिर्ता लेख्नुहोस्" : "Record return"),
      leftLabel: np ? "बाँकी" : "left",
      repaidLine: np ? rs(d.principal) + " मध्ये " + rs(d.paid) + " तिरिएको" : rs(d.paid) + " of " + rs(d.principal) + " repaid",
      linkedLabel: np ? (s.debtExpandedId === d.id ? "लुकाउनुहोस्" : "हेर्नुहोस्") + " · " + d.transactions.length + " जोडिएका कारोबार"
        : (s.debtExpandedId === d.id ? "Hide " : "View ") + d.transactions.length + " linked transactions",
      expanded: s.debtExpandedId === d.id,
      toggle: () => app.patch({ debtExpandedId: s.debtExpandedId === d.id ? null : d.id }),
      repay: () => {
        if (d.remaining <= 0) return;
        const addKind = d.kind === "Loan" ? "Loan repayment" as const : "Lend repayment" as const;
        const addDir = d.kind === "Loan" ? "debit" as const : "credit" as const;
        app.go("add", { addKind, addDir, addDebtId: d.id, addTransferId: null, addEntry: "", addNote: "", addParty: "", addError: "", addSrc: s.sources.find(a => a.key === "cash")?.key || s.sources[0]?.key || "", addCat: "", discardAdd: false });
      },
      transactions: d.transactions.map(t => ({ id: t.id, label: t.id === d.id ? (d.kind === "Loan" ? (np ? "लिएको ऋण" : "Borrowed money") : (np ? "दिएको ऋण" : "Money lent")) : (d.kind === "Loan" ? (np ? "फिर्ता तिरेको" : "Pay back") : (np ? "फिर्ता पाएको" : "Money returned")), amount: rs(t.amt), date: new Date(t.at).toLocaleDateString(), account: s.sources.find(a => a.key === t.src)?.name || t.src, dir: t.dir }))
    })),
    debtsTitle: np ? "लिएको र दिएको ऋण" : "Borrowed & lent",
    debtsEmpty: np ? "लिएको र दिएको ऋणको विवरण यहाँ देखिनेछ।" : "Borrowed and lent records will appear here.",
    debtGroups: [
      { kind: "Loan" as const, title: np ? "लिएको ऋण" : "Borrowed money", sub: np ? "तपाईंले फिर्ता तिर्नुपर्ने रकम" : "Money you need to repay" },
      { kind: "Lend" as const, title: np ? "दिएको ऋण" : "Money lent", sub: np ? "अरूले फिर्ता गर्नुपर्ने रकम" : "Money others need to return" },
    ],
    toDebts: () => app.go("debts"),
    debtsBack: () => app.back(),
    ranges: (["Daily", "Weekly", "Monthly"] as const).map(r => ({
      label: { Daily: T.daily, Weekly: T.weeklyR, Monthly: T.monthly }[r], bg: s.range === r ? "var(--surface)" : "transparent", fg: s.range === r ? "var(--ink)" : "var(--ink3)", shadow: s.range === r ? "0 1px 2px rgba(0,0,0,.08)" : "none",
      tap: () => app.patch({ range: r })
    })),
    // Calendar period or rolling days, for week and month only.
    rangeModes: s.range === "Daily" ? [] : [
      seg(s.range === "Weekly" ? (np ? "यो हप्ता" : "This week") : (np ? "यो महिना" : "This month"), !s.insRolling, () => app.patch({ insRolling: false })),
      seg(np ? lastDays : "Last " + span + " days", s.insRolling, () => app.patch({ insRolling: true })),
    ],
    rangeLabel: perName,
    keptHeadLabel: (np ? "खुद रकम · " : "Net flow · ") + perName,
    keptBig: signed(net) + whole(net),
    keptFg: net >= 0 ? "var(--ink)" : "var(--warnInk)",
    keptSentence: periodIn > 0
      ? (net >= 0 ? "Income minus expenses · " + Math.round(net / periodIn * 100) + "% of what came in stayed with you" : "Expenses ran " + rs(-net) + " past income")
      : "No income landed in this period, so spending came from what you already had",
    inBig: "+" + whole(periodIn),
    outBig: "−" + whole(periodOut),
    budgetOverspent: rs(budgetOverspent),
    budgetRemaining: rs(Math.max(0, budgetForPeriod - periodOut)),
    budgetSpent: rs(periodOut),
    budgetLimit: rs(budgetForPeriod),
    budgetProgress: Math.min(100, periodOut / Math.max(budgetForPeriod, 1) * 100) + "%",
    budgetOver,
    flowFs: fit(Math.max(whole(periodIn).length, whole(periodOut).length) + 1, 30, 8, 18),
    inMeta: (n => n ? n + (n === 1 ? " deposit" : " deposits") : "Nothing yet")(s.tx.filter(t => t.primary !== "Loan" && t.primary !== "Lend" && t.primary !== "Transfer" && t.dir === "credit" && inWin(t)).length),
    spentChip: deltaChip(periodOut, prevTotal),
    spentSentence: vsSentence(periodOut, prevTotal),
    toFlow: () => app.go("flow", { flowDir: "debit", flowKind: "all" }),
    toFlowIn: () => app.go("flow", { flowDir: "credit" }),
    toLeaks: () => app.go("leaks"),
    leaksBack: app.back,
    leakHeadLabel: T.leaks + " · " + perName,
    leakAmtLabel: rs(leakOut),
    leakCutLabel: rs(leakCut),
    savBaseLabel: rs(s.savingsGoal),
    savSurWord: surplus > 0 ? (np ? "माथि · लक्ष्यका लागि" : "Above · for goals") : (np ? "पुग्न बाँकी" : "Still to reach"),
    savSurLabel: rs(surplus > 0 ? surplus : floorShort),
    savSurFg: surplus > 0 ? "var(--pos)" : "var(--warnInk)",
    savSurDot: surplus > 0 ? "var(--pos)" : "var(--warn)",
    savLine: surplus > 0 ? "Your cushion is covered. Only the " + rs(surplus) + " above it goes to goals." : "Goals wait until savings reach the baseline — " + rs(floorShort) + " to go.",
    savExplain: s.savExplain,
    toggleSavExplain: () => app.patch({ savExplain: !s.savExplain }),
    savExplainLine: "You set it during setup — 3 or 6 months of essential spending, or your own amount — and can change it any time. It's a cushion you leave untouched. Thaili adds up every account marked Savings and compares it with the baseline. Below it, goals wait. Above it, the extra fills your goals in priority order.",
    savSteps: [
      { n: "1", label: "Income this month", value: "+" + fmt(income), fg: "var(--pos)" },
      { n: "2", label: "Expenses this month", value: "−" + fmt(spent), fg: "var(--ink)" },
      { n: "3", label: "Kept — move it into savings", value: signed(kept) + fmt(kept), fg: kept < 0 ? "var(--warnInk)" : "var(--navy)" },
      { n: "4", label: surplus > 0 ? "Savings above baseline → goals" : "Savings still below baseline", value: rs(surplus > 0 ? surplus : floorShort), fg: surplus > 0 ? "var(--pos)" : "var(--warnInk)" }
    ],
    toBaseline: openBaseline,
    whereTitle: np ? "पैसा कहाँ गयो" : "Where it went",
    splitRows: [
      { label: np ? "आवश्यक" : "Essential", amt: essOut, color: "var(--navy)" },
      { label: T.leaks, amt: leakOut, color: "var(--warn)" },
      { label: np ? "वर्ग छैन" : "Not filed", amt: unfiled, color: "var(--barDim)" }
    ].filter((g, i) => i < 2 || g.amt > 0).map(g => Object.assign(g, {
      pct: Math.round(g.amt / Math.max(periodOut, 1) * 100) + "%",
      width: Math.round(g.amt / Math.max(periodOut, 1) * 100) + "%"
    })),
    toggleCatsAll: () => app.patch({ insCatsAll: !s.insCatsAll }),
    leakBig: whole(leakOut),
    leakFs: fit(whole(leakOut).length, 52, 8, 34),
    leakSentence: (np ? "कुल खर्चको " + leakShare + "%" : leakShare + "% of what you spent") + (vsSentence(leakOut, prevLeak) && pctDelta(leakOut, prevLeak) !== 0 ? " · " + vsSentence(leakOut, prevLeak) : ""),
    leakPerDay: rs(Math.round(leakOut / perDiv)),
    leakPerDayMeta: s.range === "Daily" ? "today so far" : "average over " + perDiv + " days",
    leaksNoneLabel: np ? "वैकल्पिक खर्च छैन" : "No optional spending this period",
    leaksNone: leakCats.filter(x => x.amt > 0).length === 0,
    leakRows: leakCats.filter(x => x.amt > 0).map(x => ({
      label: x.c.label, amount: rs(x.amt), per: kfmt(Math.round(x.amt / perDiv)) + (np ? "/दिन" : "/day"),
      width: Math.round(x.amt / Math.max(leakCats[0].amt, 1) * 100) + "%"
    })),
    leakTxRows: leakTx.map(txCard("leaks", dayMeta)),
    leakTxCount: leakTx.length + (leakTx.length === 1 ? " spend" : " spends"),
    leakStats: [
      { value: optionalPatterns.heaviest ? bsDay(optionalPatterns.heaviest[0]) + " · " + kfmt(optionalPatterns.heaviest[1]) : "—", label: np ? "सबैभन्दा महँगो दिन" : "Heaviest day" },
      { value: rs(optionalPatterns.median), label: np ? "सामान्य खर्च" : "Typical spend" }
    ],
    leakWhatLine: cats.filter(c => !isEss(c.key)).map(c => c.label).join(", ") || "No categories marked optional",
    toEssEdit: () => app.go("cats", { catsMode: "edit", catsFrom: s.screen }),
    baseSetupMode: s.baseSetup,
    baseSetupNote: "Last step",
    baseBack: () => app.go(s.baseSetup ? "cats" : (s.baseFrom || "settings")),
    baseStatus: savingsPot >= baseDraft
      ? "Covered — " + balRs(savingsPot) + " in savings, " + rs(savingsPot - baseDraft) + " above it for goals"
      : rs(baseDraft - savingsPot) + " to go — " + balRs(savingsPot) + " in savings today. Goals wait until it's reached.",
    baseStatusFg: savingsPot >= baseDraft ? "var(--pos)" : "var(--warnInk)",
    baseAmtLabel: s.baseAmt ? fmtTyped(s.baseAmt) : "",
    baseAmtFg: s.baseAmt ? "var(--ink)" : "var(--barDim)",
    baseKeys: keypad("baseAmt", s.baseFresh ? "" : s.baseAmt, 9, true).map(k => Object.assign({}, k, { tap: () => { k.tap(); app.patch({ baseFresh: false }); } })),
    baseChips: essMonthly ? ([[3, np ? "३ महिना" : "3 months"], [6, np ? "६ महिना" : "6 months"]] as const).map(([m, label]) =>
      chip(label + " · " + rs(baseFor(m)), baseDraft === baseFor(m), () => app.patch({ baseAmt: String(baseFor(m)), baseFresh: true }))) : [],
    baseBasisLine: essMonthly
      ? "Suggestions use " + rs(essMonthly) + " a month of essential spending (" + essCats.map(c => c.label).join(", ") + ") over the last three months. Optional spending is excluded."
      : "No essential spending in the last three months yet, so type your own amount.",
    baseCta: !baseDraft ? (np ? "रकम लेख्नुहोस्" : "Type an amount") : s.baseSetup ? "Save and finish" : "Save baseline",
    baseCtaBg: baseDraft ? "var(--action)" : "var(--surface2)",
    baseCtaFg: baseDraft ? "var(--onAction)" : "var(--ink3)",
    baseSave: () => {
      if (!baseDraft) return;
      if (s.baseSetup) {
        const at = Date.now();
        captureNotifications(true, true);
        app.patch({ savingsGoal: baseDraft, baseSetup: false, setupComplete: true, screen: "home",
          captureStartAt: s.captureStartAt ?? at, smsSince: s.smsSince ?? at,
          notificationSince: s.captureStartAt == null ? at : s.notificationSince });
        return;
      } // setup done: now ask for notifications
      const prev = s.savingsGoal;
      app.go(s.baseFrom || "settings", { savingsGoal: baseDraft });
      app.flash("Baseline set to " + rs(baseDraft), { savingsGoal: prev });
    },
    ...(() => {
      const pace = budgetPace(s.tx, MONTH_KEY, DAY_OF_MONTH, DAYS_IN_MONTH);
      const budget = Math.max(0, freeToSpend);
      const top = Math.max(budget, pace.projected, 1) * 1.08;
      const x = (day: number) => day / DAYS_IN_MONTH * 100, y = (amount: number) => 100 - amount / top * 100;
      const over = budget > 0 && pace.projected > budget;
      const month = np ? MONTH_NP : MONTH_EN;
      return {
        paceShown: s.range === "Monthly" && !rolling,
        ...(() => {
          const bills = recurringBills(s.tx, MONTH_KEY);
          return {
            bills: bills.map(b => ({ key: b.name, label: b.name, amount: rs(b.amount), paid: b.paid, late: !b.paid && b.day < DAY_OF_MONTH,
              status: b.paid ? (np ? "तिरियो" : "Paid") : (np ? "प्रायः " + b.day + " " + month : "Usually " + b.day + " " + month) })),
            billsTitle: np ? "नियमित बिल" : "Regular bills",
            billsCaption: (np ? "महिनामा करिब " : "About ") + rs(bills.reduce((a, b) => a + b.amount, 0)) + (np ? "" : " a month") + " · " + (np ? bills.filter(b => b.paid).length + "/" + bills.length + " तिरियो" : bills.filter(b => b.paid).length + " of " + bills.length + " paid"),
          };
        })(),
        paceTitle: np ? month + " बजेटको गति" : month + " budget pace",
        paceStatus: !budget ? "" : over ? (np ? "बढी जाँदै" : "Heading over") : (np ? "ठीक बाटोमा" : "On track"),
        paceStatusFg: over ? "var(--warnInk)" : "var(--pos)",
        paceStatusBg: over ? "var(--tintW)" : "var(--tintG)",
        paceSpent: rs(pace.total),
        paceBudget: budget ? (np ? "बजेट " : "of ") + rs(budget) : "",
        paceLine: "0,100 " + pace.running.map((a, i) => x(i + 1) + "," + y(a)).join(" "),
        paceIdeal: budget ? "0,100 100," + y(budget) : "",
        paceProjection: x(DAY_OF_MONTH) + "," + y(pace.total) + " 100," + y(pace.projected),
        paceToday: { left: x(DAY_OF_MONTH) + "%", top: y(pace.total) + "%" },
        paceBudgetTop: budget ? y(budget) + "%" : "",
        paceAxis: [np ? "१ गते" : "Day 1", np ? DAYS_IN_MONTH + " गते" : "Day " + DAYS_IN_MONTH],
        paceSentence: !budget ? (np ? "यो गतिमा महिनाभरि " + rs(pace.projected) + " खर्च हुन्छ।" : "At this pace you'll spend " + rs(pace.projected) + " this month.")
          : np ? "यो गतिमा महिनाको अन्त्यसम्म " + rs(pace.projected) + " खर्च हुन्छ, बजेटभन्दा " + rs(Math.abs(budget - pace.projected)) + (over ? " बढी।" : " कम।")
            : "At this pace you'll spend " + rs(pace.projected) + " by month end, " + rs(Math.abs(budget - pace.projected)) + (over ? " over" : " under") + " budget.",
        paceLegend: [{ label: np ? "खर्च" : "Spent", color: "var(--navy)" }, { label: np ? "समान गति" : "Even pace", color: "var(--barDim)" }],
        paceSummary: "Spent " + rs(pace.total) + " of " + rs(budget) + " by day " + DAY_OF_MONTH + "; projected " + rs(pace.projected),
      };
    })(),
    ...(() => {
      const win = s.tx.filter(inWin);
      const range = winFrom === null ? { txRange: "month" } : winFrom === 0 ? { txRange: "today" } : { txRange: "custom", txFrom: winFrom, txTo: 0 };
      const toTxns = (patch: { txCategories?: string[]; txSources?: string[] }) => () => app.go("txns", { txCategories: [], txSources: [], txSpending: "all", txQuery: "", ...range, ...patch });
      const groups = spendBy(win, t => s.insBreak === "category" ? t.cat : t.src);
      const spentSum = groups.reduce((a, g) => a + g.amount, 0), total = Math.max(spentSum, 1);
      const rows = groups.map(g => {
        const base = { key: g.key, amount: rs(g.amount), share: Math.round(g.amount / total * 100) + "%", width: (g.amount / groups[0].amount * 100) + "%",
          count: g.count + (np ? " कारोबार" : g.count === 1 ? " transaction" : " transactions") };
        if (s.insBreak === "category") {
          const c = spendCatsEver.find(x => x.key === g.key);
          const d = pctDelta(g.amount, catPrev(g.key));
          return { ...base, label: c?.label || g.key, color: categoryColor(c || { key: g.key, label: g.key }), icon: categoryIcon(c || { key: g.key, label: g.key }),
            delta: catPrev(g.key) && d ? (d > 0 ? "+" : "−") + Math.abs(d) + "%" : "", deltaFg: d > 0 ? "var(--warnInk)" : "var(--pos)", tap: toTxns({ txCategories: [g.key] }) };
        }
        const a = s.sources.find(x => x.key === g.key);
        return { ...base, label: a?.name || g.key, color: a?.dot || "var(--navy)", account: a ? { key: a.key, name: a.name, base: a.base, type: a.type, dot: a.dot } : undefined, delta: "", deltaFg: "", tap: toTxns({ txSources: [g.key] }) };
      });
      const modes = [["category", np ? "वर्ग" : "Category"], ["account", np ? "खाता" : "Account"]] as const;
      return {
        breakTitle: np ? "पैसा कहाँ गयो" : "Where it goes",
        breakModes: modes.map(([k, label]) => ({ label, bg: s.insBreak === k ? "var(--surface)" : "transparent", fg: s.insBreak === k ? "var(--ink)" : "var(--ink3)", shadow: s.insBreak === k ? "0 1px 2px rgba(0,0,0,.08)" : "none", tap: () => app.patch({ insBreak: k, insCatsAll: false }) })),
        breakRows: s.insCatsAll ? rows : rows.slice(0, 5),
        breakMore: rows.length > 5,
        breakMoreLabel: s.insCatsAll ? (np ? "कम देखाउनुहोस्" : "Show fewer") : (np ? "सबै " + rows.length + " हेर्नुहोस्" : "Show all " + rows.length),
        breakEmpty: np ? "यो अवधिमा खर्च छैन।" : "No spending in this period yet.",
        breakCaption: (np ? "कुल खर्च " : "Total spent ") + rs(spentSum) + " · " + perName,
      };
    })(),
    ...(() => {
      const buckets = s.range === "Daily" ? Array.from({ length: 6 }, (_, i) => ({ label: String(i * 4).padStart(2, "0") + "h", amount: debitSum(t => t.off === 0 && Math.floor(new Date(t.at).getHours() / 4) === i) }))
        : s.range === "Weekly" ? Array.from({ length: perDiv }, (_, i) => perDiv - 1 - i).map(off => ({ label: wdShort(off), amount: debitSum(t => t.off === off) }))
          : rolling ? Array.from({ length: 5 }, (_, i) => { const size = span / 5, hi = span - 1 - i * size, lo = hi - size + 1; return { label: bsDay(hi).split(" ")[0] + "–" + bsDay(lo).split(" ")[0], amount: debitSum(t => t.off >= lo && t.off <= hi) }; })
          : Array.from({ length: Math.ceil(DAY_OF_MONTH / 7) }, (_, i) => ({ label: (i * 7 + 1) + "–" + Math.min((i + 1) * 7, DAY_OF_MONTH), amount: debitSum(t => inMonth(t) && t.bs.d <= DAY_OF_MONTH && Math.floor((t.bs.d - 1) / 7) === i) }));
      const peak = Math.max(...buckets.map(b => b.amount));
      const top = niceTop(peak);
      const avg = buckets.reduce((sum, b) => sum + b.amount, 0) / buckets.length;
      const flow = monthlyFlow(s.tx, MONTH_KEY);
      const flowTop = niceTop(Math.max(...flow.map(f => Math.max(f.income, f.spend))));
      const now = flow[flow.length - 1];
      const rate = now.income > 0 ? Math.round((now.income - now.spend) / now.income * 100) : null;
      return {
        trendModes: [seg(np ? "खर्च" : "Spending", s.insTrend === "spend", () => app.patch({ insTrend: "spend" })),
          seg(np ? "आम्दानी र खर्च" : "Income vs expenses", s.insTrend === "flow", () => app.patch({ insTrend: "flow" }))],
        trendFlow: s.insTrend === "flow",
        spendingTrend: buckets.map((b, i) => ({ label: b.label, value: kfmt(b.amount), height: (b.amount / top * 100) + "%",
          peak: peak > 0 && b.amount === peak, current: i === buckets.length - 1 })),
        trendTicks: (s.insTrend === "flow" ? [flowTop, flowTop / 2, 0] : [top, top / 2, 0]).map(tick),
        trendAvg: avg > 0 ? (avg / top * 100) + "%" : "",
        trendAvgLabel: (np ? "औसत " : "Avg ") + kfmt(Math.round(avg)),
        flowBars: flow.map((f, i) => ({ label: monthName(f.key, np).slice(0, np ? 4 : 3), current: i === flow.length - 1,
          income: (f.income / flowTop * 100) + "%", spend: (f.spend / flowTop * 100) + "%" })),
        flowRate: rate == null ? "" : rate >= 0 ? (np ? "बचत " + rate + "%" : "Saved " + rate + "%") : (np ? "खर्च बढी" : "Overspent"),
        flowRateFg: rate != null && rate < 0 ? "var(--warnInk)" : "var(--pos)",
        flowLegend: [{ label: np ? "आम्दानी" : "Income", color: "var(--pos)", hatch: false }, { label: np ? "खर्च" : "Expenses", color: "var(--navy)", hatch: true }],
        flowCaption: np ? "पछिल्ला ६ महिना · यो महिनाको बचत दर" : "Last 6 months · savings rate is for " + MONTH_EN,
        flowSummary: flow.map(f => monthName(f.key) + ": in " + rs(f.income) + ", out " + rs(f.spend)).join("; "),
        trendTitle: s.insTrend === "flow" ? (np ? "आम्दानी र खर्च" : "Income vs expenses") : (np ? "समयअनुसार खर्च" : "Spending over time"),
        trendCaption: s.range === "Monthly" ? (rolling ? "Last 30 days · six-day ranges" : MONTH_EN + " · day ranges, month to date") : s.range === "Weekly" ? (rolling ? "Daily spending · last seven days" : "Daily spending · this week") : "Today · four-hour intervals",
        trendSummary: buckets.map(b => b.label + ": " + rs(b.amount)).join(", ")
      };
    })(),
    ...(() => {
      const sc = Math.max(savingsPot, s.savingsGoal, 1) * 1.12;
      return {
        savPotBig: balHero(savingsPot),
        savAcctLine: (np ? "बचतमा · " : "In savings · ") + savingsSources.length + (savingsSources.length === 1 ? " account" : " accounts")
          + " · " + Math.round(Math.max(0, savingsPot) / Math.max(s.savingsGoal, 1) * 100) + (np ? "% आधार" : "% of baseline"),
        // Savings progress is the current balance as a share of the baseline, capped at 100%.
        savSavedW: Math.min(100, Math.max(0, savingsPot) / Math.max(s.savingsGoal, 1) * 100) + "%",
        savGapW: floorShort / sc * 100 + "%",
        savSurW: surplus / sc * 100 + "%",
        baseLeft: s.savingsGoal / sc * 100 + "%"
      };
    })(),
    ...(() => {
      const isIn = s.flowDir === "credit";
      const kind = isIn ? "all" : s.flowKind;
      const ofKind = (k: string) => (t: { cat?: string | null }) => k === "all" || (!!t.cat && (k === "essential") === isEss(t.cat));
      const list = s.tx.filter(t => t.dir === (isIn ? "credit" : "debit") && inWin(t) && ofKind(kind)(t));
      const kindTotal = list.reduce((a, t) => a + t.amt, 0);
      return {
        flowName: isIn ? (np ? "आम्दानी" : "Income") : (np ? "खर्च" : "Expenses"),
        flowHeadLabel: (isIn ? (np ? "आम्दानी · " : "Came in · ") : (np ? "खर्च · " : "Spent · ")) + perName,
        flowBig: whole(isIn ? periodIn : kindTotal),
        flowKinds: isIn ? [] : (["all", "essential", "optional"] as const).map(k => ({
          label: { all: T.all, essential: np ? "आवश्यक" : "Essential", optional: T.leaks }[k] + " · " + kfmt(debitSum(t => inWin(t) && ofKind(k)(t))),
          bg: kind === k ? "var(--surface)" : "transparent", fg: kind === k ? "var(--ink)" : "var(--ink3)", shadow: kind === k ? "0 1px 2px rgba(0,0,0,.08)" : "none",
          tap: () => app.patch({ flowKind: k })
        })),
        flowBigFg: isIn ? "var(--pos)" : "var(--ink)",
        flowSub: isIn || kind !== "all" ? "" : vsSentence(periodOut, prevTotal),
        flowSubFg: isIn ? "var(--ink3)" : deltaChip(periodOut, prevTotal).fg,
        flowListTitle: isIn ? (np ? "जम्मा भएका" : "Deposits") : (np ? "खर्चहरू" : "Spends"),
        flowCount: list.length + (isIn ? (list.length === 1 ? " deposit" : " deposits") : (list.length === 1 ? " spend" : " spends")),
        flowRows: list.map(txCard("flow", dayMeta)),
        flowEmptyLine: list.length ? "" : isIn ? "No income in this period" : kind === "all" ? "No spending in this period" : "No " + (kind === "essential" ? "essential" : "optional") + " spending in this period"
      };
    })()
  };
}
