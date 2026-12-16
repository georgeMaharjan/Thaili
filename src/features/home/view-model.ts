import { P } from "@/components/ui";
import { categoryColor, categoryIcon, newId, now, SI } from "../../application/config";
import type { AddKind } from "../../application/state";
import type { AppController } from "../../application/controller";
import { dated, npDigits } from "../../lib/bs";
import { balHero, fmt, rs } from "../../lib/format";
import { debtRecords, manualEntry } from "../../lib/transactions";
import type { ViewContext } from "../context";

export function homeViewModel(app: Pick<AppController, "go" | "back" | "transactions" | "patch" | "flash" | "openDetail" | "adding">, context: Pick<ViewContext, "s" | "TODAY_BS" | "MONTH_EN" | "MONTH_NP" | "bsLabel" | "dayLabel" | "spent" | "remaining" | "overspent" | "targetPctNum" | "np" | "cats" | "incomeCats" | "review" | "card" | "srcOf" | "acctGroups" | "chip" | "catDot" | "txCard" | "addCategories" | "entryError" | "alloc" | "floorShort">) {
  const { s, TODAY_BS, MONTH_EN, MONTH_NP, bsLabel, dayLabel, spent, remaining, overspent, targetPctNum, np, cats, incomeCats, review, card, srcOf, acctGroups, chip, txCard, addCategories, entryError, alloc, floorShort } = context;
  return {
    toTxns: () => app.go("txns"),
    toGoal: () => app.go("goals", { goalsFrom: s.screen }),
    toReviewStack: () => app.go("stack", { stackIdx: 0 }),
    bsMonth: np ? MONTH_NP + " " + npDigits(TODAY_BS.y) : MONTH_EN + " " + TODAY_BS.y,
    haveLabel: np ? "कुल मौज्दात" : "Total balance",
    homeSpentCompact: balHero(spent, s.hideBal),
    homeSavingsTotal: balHero((acctGroups.find(g => g.key === "savings") || { sum: 0 }).sum, s.hideBal),
    homeSavingsTarget: rs(s.saveTarget),
    homeBudgetAvailable: rs(Math.max(0, remaining)),
    homeBudgetUsed: rs(spent),
    homeBudgetOver: overspent > 0,
    homeBudgetOverAmount: rs(overspent),
    homeBudgetWidth: Math.min(100, targetPctNum) + "%",
    homeBudgetRule: s.expenseGoalSet
      ? s.expenseGoalMode === "percent" ? s.expenseGoalValue + "% of monthly income" : "Fixed monthly limit"
      : "Income after your monthly savings target",
    toBudget: () => app.go("budget"),
    homeAccountsHeading: np ? "खाताहरू" : "Accounts",
    homeAccountsOpen: s.homeAccountsOpen,
    homeAccountsEmpty: np ? "अहिलेसम्म कुनै खाता छैन" : "No accounts yet",
    homeManageAccountsLabel: np ? "खाता व्यवस्थापन" : "Manage accounts",
    homeAccountsGroups: [...acctGroups].sort((a, b) => Number(b.key === "savings") - Number(a.key === "savings")).map(group => ({
      key: group.key, label: group.label,
      rows: group.rows.map(account => ({ ...account, tap: () => app.go("source-detail", { srcKey: account.key, srcFrom: "home" }) }))
    })),
    manageHomeAccounts: () => app.go("accounts"),
    toggleHomeAccounts: () => { try { localStorage.setItem("thaili-home-accounts", s.homeAccountsOpen ? "closed" : "open"); } catch { /* private mode: lasts this session */ } app.patch({ homeAccountsOpen: !s.homeAccountsOpen }); },
    showPermsCard: !s.perms[0] || !s.perms[1],
    permsCardTitle: np ? "स्वचालित कारोबार बन्द छ" : "Auto-capture is off",
    permsCardSub: np ? "कारोबार आफैं दर्ता गर्न अनुमति दिनुहोस्" : "Allow permissions so transactions are added for you",
    toPermissions: () => app.go("capture-setup"),
    floorPending: floorShort > 0,
    floorLine: np ? "बचत आधार " + rs(s.savingsGoal) + " पुगेपछि लक्ष्य भरिन थाल्छन् · " + rs(floorShort) + " बाँकी"
      : "Goals start filling once savings clear the " + rs(s.savingsGoal) + " baseline · " + rs(floorShort) + " to go",
    homeGoals: alloc.map(a => {
      const pct = Math.min(100, Math.round(a.got / Math.max(a.g.target, 1) * 100));
      return {
        name: a.g.name, got: rs(a.got), target: fmt(a.g.target), pct: pct + "%", width: pct + "%",
        ring: "conic-gradient(var(--pos) " + pct + "%, var(--barTrack) 0)",
        pctFg: a.short === 0 ? "var(--pos)" : "var(--ink)",
        tap: () => app.go("goals", { goalsFrom: "home" })
      };
    }),
    homeDebts: debtRecords(s.tx).map(d => ({
      id: d.id, party: d.party, kind: d.kind,
      kindLabel: d.kind === "Loan" ? (np ? "ऋण लिएको · " : "Borrowed from ") : (np ? "ऋण दिएको · " : "Lent to "),
      principal: rs(d.principal), paid: rs(d.paid), remaining: rs(d.remaining),
      progress: Math.min(100, Math.round(d.paid / Math.max(d.principal, 1) * 100)) + "%",
      status: d.remaining === 0 ? (np ? "चुक्ता" : "Settled") : rs(d.remaining) + (np ? " बाँकी" : " left"),
      tap: () => app.go("debts", { debtExpandedId: d.id })
    })),
    recent: s.tx.slice(0, 4).map(txCard("home")),
    stackProgress: review.length ? (Math.min(s.stackIdx + 1, review.length) + " of " + review.length) : "All clear",
    stackHasCard: !!card && review.length > 0,
    stackDone: review.length === 0,
    stackExit: app.back,
    cardAmount: card ? "−" + rs(card.amt) : "",
    cardMerchant: card ? card.m : "",
    cardMeta: card ? (dayLabel(card.off) + " · " + card.time + " · " + srcOf(card.src).name) : "",
    cardCats: cats.map(c => {
      const color = categoryColor(c), selected = !!(card && card.cat === c.key);
      return Object.assign(chip(c.label, selected, () => card && app.transactions.setCat(card.id, c.key, c.label)), {
        icon: categoryIcon(c), iconFg: color, bg: selected ? color + "20" : "var(--surface2)",
        fg: "var(--ink)", border: selected ? color : "var(--line)"
      });
    }),
    cardSkip: () => app.patch({ stackIdx: s.stackIdx + 1, toast: null }),
    cardOpen: () => card && app.openDetail(card.id, "stack", true),
    addDirection: s.addDir,
    addDirectionSet: (dir: "credit" | "debit") => app.patch({ addDir: dir, addCat: (dir === "credit" ? incomeCats : cats)[0]?.key || "", addError: "" }),
    addKind: s.addKind,
    addKindOptions: (["Expense", "Income", "Loan", "Lend", "Loan repayment", "Lend repayment", "Transfer"] as AddKind[]).filter(kind => kind !== "Loan repayment" || debtRecords(s.tx).some(d => d.kind === "Loan" && d.remaining > 0)).filter(kind => kind !== "Lend repayment" || debtRecords(s.tx).some(d => d.kind === "Lend" && d.remaining > 0)).map(kind => ({ label: kind === "Loan" ? "Borrowed money" : kind === "Lend" ? "Money lent" : kind === "Loan repayment" ? "Pay back" : kind === "Lend repayment" ? "Money returned" : kind, icon: kind === "Expense" ? SI.outA : kind === "Income" ? SI.inA : kind === "Loan" ? SI.inA : kind === "Lend" ? SI.outA : kind === "Loan repayment" ? SI.outA : kind === "Lend repayment" ? SI.inA : SI.xfer, selected: s.addKind === kind, tap: () => {
      const dir = kind === "Income" || kind === "Loan" || kind === "Lend repayment" || (kind === "Transfer" && s.addDir === "credit") ? "credit" : "debit";
      const debtKind = kind === "Loan repayment" ? "Loan" : kind === "Lend repayment" ? "Lend" : null;
      const debt = debtKind ? debtRecords(s.tx).find(d => d.kind === debtKind && d.remaining > 0) : null;
      app.patch({ addKind: kind, addDir: dir, addCat: (kind === "Income" ? incomeCats : cats)[0]?.key || "", addParty: "", addDebtId: debt?.id || null, addTransferId: null, addError: "" });
    } })),
    addParty: s.addParty,
    addPartyType: (e: { target: { value: string } }) => app.patch({ addParty: e.target.value.slice(0, 60), addError: "" }),
    addDebtId: s.addDebtId,
    addDebtOptions: debtRecords(s.tx).filter(d => d.remaining > 0 && d.kind === (s.addKind === "Loan repayment" ? "Loan" : "Lend")).map(d => ({ id: d.id, label: d.party + " · Rs " + d.principal.toLocaleString() + " started " + new Date(d.transactions[0]?.at || "").toLocaleDateString() + " · Rs " + d.remaining.toLocaleString() + " remaining", selected: s.addDebtId === d.id, tap: () => app.patch({ addDebtId: d.id, addError: "" }) })),
    addTransferMatches: s.addEntry ? s.tx.filter(t => (t.primary === "Income" || t.primary === "Expense" || !t.primary) && t.dir !== "transfer" && t.dir !== s.addDir && t.src !== s.addSrc && !t.pairedTransferId && Math.abs(t.amt - Number(s.addEntry)) <= 10).map(t => ({ id: t.id, label: t.m + " · Rs " + t.amt.toLocaleString() + " · " + (s.sources.find(a => a.key === t.src)?.name || t.src), selected: s.addTransferId === t.id, tap: () => app.patch({ addTransferId: t.id, addError: "" }) })) : [],
    addTransferId: s.addTransferId,
    addAmount: s.addEntry,
    addAmountType: (e: { target: { value: string } }) => { const value = e.target.value.replace(/,/g, ""); if (/^\d{0,9}(\.\d{0,2})?$/.test(value)) app.patch({ addEntry: value, addError: "" }); },
    addCategoryOptions: addCategories.map(c => {
      const color = categoryColor(c);
      const selected = s.addCat === c.key;
      return Object.assign(chip(c.label, selected, () => app.patch({ addCat: c.key, addError: "" })), {
        key: c.key, icon: categoryIcon(c), color, selected,
        bg: selected ? color + "20" : "var(--surface2)", fg: "var(--ink)", border: selected ? color : "var(--line)", iconFg: color
      });
    }),
    addCategoryNew: () => app.go("cats", { catsMode: "edit", catsFrom: "add", newCatIn: s.addKind === "Income" }),
    addAccount: s.addSrc,
    addAccounts: s.sources,
    addAccountSet: (e: { target: { value: string } }) => app.patch({ addSrc: e.target.value, addError: "" }),
    addNote: s.addNote,
    addNoteType: (e: { target: { value: string } }) => app.patch({ addNote: e.target.value.slice(0, 80) }),
    addDateLabel: bsLabel(0),
    addError: s.addError,
    addReady: !entryError,
    addCta: s.addKind === "Transfer" ? "Link transfer" : s.addKind === "Loan repayment" ? "Record payment" : s.addKind === "Lend repayment" ? "Record return" : s.addKind === "Loan" ? "Record borrowed money" : s.addKind === "Lend" ? "Record money lent" : s.addKind === "Income" ? "Save income" : "Save expense",
    addCancel: app.back,
    commitAdd: () => {
      if (app.adding) return;
      try {
        if (entryError) throw new Error(entryError);
        const id = newId(), at = now(), note = s.addNote.trim().slice(0, 80);
        const debt = debtRecords(s.tx).find(d => d.id === s.addDebtId);
        const matched = s.tx.find(t => t.id === s.addTransferId);
        let entry = s.addKind === "Income" || s.addKind === "Expense"
          ? manualEntry({ amount: s.addEntry, direction: s.addDir, category: s.addCat, account: s.addSrc, note }, s.sources, addCategories, at, id)
          : { id, at, amt: Number(s.addEntry), dir: s.addDir, primary: s.addKind === "Loan repayment" ? "Loan" as const : s.addKind === "Lend repayment" ? "Lend" as const : s.addKind === "Loan" || s.addKind === "Lend" ? s.addKind : "Transfer" as const, src: s.addSrc, ch: "Manual" as const, m: s.addKind === "Loan" || s.addKind === "Lend" ? s.addParty.trim() : debt ? debt.party + " · repayment" : matched ? "Transfer · " + matched.m : "Transfer", rem: note || null, party: s.addKind === "Loan" || s.addKind === "Lend" ? s.addParty.trim() : debt?.party || null, ...(s.addKind === "Loan" || s.addKind === "Lend" ? { debtId: id } : debt ? { debtId: debt.id } : matched ? { pairedTransferId: matched.id, cat: null } : {}) };
        if (matched) entry = { ...entry, pairedTransferId: matched.id, cat: null };
        if (debt) entry = { ...entry, debtId: debt.id, primary: debt.kind, party: debt.party };
        const savedEntry = dated(entry);
        savedEntry.added = savedEntry.at;
        app.adding = true;
        const prev = s.tx;
        const tx = matched ? prev.map(t => t.id === matched.id ? { ...t, primary: "Transfer" as const, cat: null, pairedTransferId: id } : t) : prev;
        app.patch({ tx: [savedEntry].concat(tx), addEntry: "", addNote: "", addParty: "", addTransferId: null, addDebtId: null, addError: "" }, () => {
          app.back(); app.adding = false;
          app.flash((savedEntry.primary || (savedEntry.dir === "credit" ? "Income" : "Expense")) + " saved · " + rs(savedEntry.amt), { tx: prev });
        });
      } catch (e) { app.patch({ addError: (e instanceof Error ? e.message : String(e)) }); }
    },
    toggleBal: (e: import("react").MouseEvent<HTMLElement>) => { e.stopPropagation(); app.patch({ hideBal: !s.hideBal }); },
    balEyeD: s.hideBal ? P.eyeOff : P.eye,
    balEyeLabel: s.hideBal ? (np ? "मौज्दात देखाउनुहोस्" : "Show balance") : (np ? "मौज्दात लुकाउनुहोस्" : "Hide balance")
  };
}
