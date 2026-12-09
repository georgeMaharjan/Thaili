import { kfmt } from "../../application/config";
import type { AppController } from "../../application/controller";
import { balHero, balRs, fmt, fmtTyped, rs, signed, whole } from "../../lib/format";
import { captureNotifications } from "../../lib/notifications";
import { debtRecords } from "../../lib/transactions";
import type { ViewContext } from "../context";
export function insightsViewModel(app: Pick<AppController, "patch" | "go" | "back" | "flash">, context: Pick<ViewContext, "s" | "DAY_OF_MONTH" | "MONTH_EN" | "bsDay" | "wdShort" | "income" | "spent" | "freeToSpend" | "T" | "np" | "inMonth" | "cats" | "chip" | "keypad" | "isEss" | "txCard" | "dayMeta" | "inWin" | "debitSum" | "leakCats" | "essOut" | "leakOut" | "periodOut" | "leakTx" | "leakCut" | "periodIn" | "prevTotal" | "net" | "prevLeak" | "pctDelta" | "leakShare" | "unfiled" | "optionalPatterns" | "deltaChip" | "catRows" | "vsSentence" | "perDiv" | "perName" | "fit" | "savingsSources" | "savingsPot" | "floorShort" | "surplus" | "essCats" | "essMonthly" | "baseFor" | "baseDraft" | "kept" | "openBaseline">) {
  const { s, DAY_OF_MONTH, MONTH_EN, bsDay, wdShort, income, spent, freeToSpend, T, np, inMonth, cats, chip, keypad, isEss, txCard, dayMeta, inWin, debitSum, leakCats, essOut, leakOut, periodOut, leakTx, leakCut, periodIn, prevTotal, net, prevLeak, pctDelta, leakShare, unfiled, optionalPatterns, deltaChip, catRows, vsSentence, perDiv, perName, fit, savingsSources, savingsPot, floorShort, surplus, essCats, essMonthly, baseFor, baseDraft, kept, openBaseline } = context;
  const budgetDays = s.range === "Monthly" ? DAY_OF_MONTH : s.range === "Weekly" ? Math.min(DAY_OF_MONTH, 7) : 1;
  const budgetForPeriod = freeToSpend * budgetDays / Math.max(DAY_OF_MONTH, 1);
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
    catRowsShown: s.insCatsAll ? catRows : catRows.slice(0, 5),
    catMore: catRows.length > 5,
    catMoreLabel: s.insCatsAll ? (np ? "कम देखाउनुहोस्" : "Show fewer") : (np ? "सबै " + catRows.length + " वर्ग" : "Show all " + catRows.length + " categories"),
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
      const buckets = s.range === "Daily" ? Array.from({ length: 6 }, (_, i) => ({ label: String(i * 4).padStart(2, "0") + "h", amount: debitSum(t => t.off === 0 && Math.floor(new Date(t.at).getHours() / 4) === i) }))
        : s.range === "Weekly" ? [6, 5, 4, 3, 2, 1, 0].map(off => ({ label: wdShort(off), amount: debitSum(t => t.off === off) }))
          : Array.from({ length: Math.ceil(DAY_OF_MONTH / 7) }, (_, i) => ({ label: (i * 7 + 1) + "–" + Math.min((i + 1) * 7, DAY_OF_MONTH), amount: debitSum(t => inMonth(t) && t.bs.d <= DAY_OF_MONTH && Math.floor((t.bs.d - 1) / 7) === i) }));
      const peak = Math.max(...buckets.map(b => b.amount));
      // Round the axis top up to 1, 2 or 5 × 10ⁿ so gridlines read as clean figures.
      const step = 10 ** Math.floor(Math.log10(Math.max(peak, 1)));
      const top = [1, 2, 5, 10].map(m => m * step).find(v => v >= peak) || step * 10;
      const avg = buckets.reduce((sum, b) => sum + b.amount, 0) / buckets.length;
      return {
        spendingTrend: buckets.map((b, i) => ({ label: b.label, value: kfmt(b.amount), height: (b.amount / top * 100) + "%",
          peak: peak > 0 && b.amount === peak, current: i === buckets.length - 1 })),
        trendTicks: [top, top / 2, 0].map(v => v >= 1000 && v < 10000 ? v / 1000 + "k" : kfmt(v)),
        trendAvg: avg > 0 ? (avg / top * 100) + "%" : "",
        trendAvgLabel: (np ? "औसत " : "Avg ") + kfmt(Math.round(avg)),
        trendTitle: np ? "समयअनुसार खर्च" : "Spending over time",
        trendCaption: s.range === "Monthly" ? MONTH_EN + " · day ranges, month to date" : s.range === "Weekly" ? "Daily spending · last seven days" : "Today · four-hour intervals",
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
