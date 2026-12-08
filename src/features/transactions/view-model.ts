import { SI, WD_FULL, categoryColor, categoryIcon } from "../../application/config";
import type { AppController } from "../../application/controller";
import { primaryOf } from "../../domain/models";
import { adOf, monthName, npDigits } from "../../lib/bs";
import { rs } from "../../lib/format";
import { checkRule, hay, words } from "../../lib/rules";
import { evidenceFor } from "../../lib/transaction-capture";
import { filterEntries } from "../../lib/transactions";
import { detachLinks } from "../../lib/transactions";
import type { ViewContext } from "../context";
export function transactionsViewModel(app: Pick<AppController, "patch" | "back" | "transactions" | "go" | "openDetail">, context: Pick<ViewContext, "s" | "MONTH_KEY" | "dayOf" | "bsLabel" | "bsDay" | "adLabel" | "np" | "allCats" | "incomeCats" | "clabel" | "cats" | "detail" | "srcOf" | "chip" | "isEss" | "catDot" | "filterContext" | "appliedFilters" | "filtered" | "draftFilters" | "previewFilters" | "previewRows" | "filteredTotals" | "rows" | "calY" | "calM" | "calDays" | "offOf" | "calLo" | "calHi" | "fit" | "debitCount" | "autoFiled">) {
  const { s, MONTH_KEY, dayOf, bsLabel, bsDay, adLabel, np, allCats, incomeCats, clabel, cats, detail, srcOf, chip, isEss, catDot, filterContext, appliedFilters, filtered, draftFilters, previewFilters, previewRows, filteredTotals, rows, calY, calM, calDays, offOf, calLo, calHi, fit, debitCount, autoFiled } = context;
  const detailPrimary = primaryOf(detail);
  const pairedTransfer = detail.pairedTransferId ? s.tx.find(t => t.id === detail.pairedTransferId) : undefined;
  const detailTransferMatches = detailPrimary === "Transfer"
    ? s.tx.filter(t => t.id !== detail.id && t.src !== detail.src && primaryOf(t) === "Transfer" && !t.pairedTransferId && Math.abs(t.amt - detail.amt) <= 10)
    : (detailPrimary === "Income" || detailPrimary === "Expense")
      ? s.tx.filter(t => t.id !== detail.id && t.src !== detail.src && (t.dir === "credit" || t.dir === "debit") && t.dir !== detail.dir && (primaryOf(t) === "Income" || primaryOf(t) === "Expense") && !t.pairedTransferId && Math.abs(t.amt - detail.amt) <= 10)
      : [];
  const sourceFacetRows = filterEntries(s.tx, { ...previewFilters, sources: [] }, filterContext);
  const categoryFacetRows = filterEntries(s.tx, { ...previewFilters, categories: [] }, filterContext);
  const sourceCounts = new Map<string, number>(), categoryCounts = new Map<string, number>();
  sourceFacetRows.forEach(t => sourceCounts.set(t.src, (sourceCounts.get(t.src) || 0) + 1));
  categoryFacetRows.forEach(t => {
    const key = primaryOf(t) === "Transfer" ? "transfer" : t.cat || "uncategorised";
    categoryCounts.set(key, (categoryCounts.get(key) || 0) + 1);
  });
  const usedCategories = new Set(s.tx.map(t => t.cat).filter((key): key is string => !!key));
  const toggleFilter = (field: "sources" | "categories", key: string) => {
    const selected = (draftFilters[field] || []) as string[];
    app.patch({ filterDraft: { ...draftFilters, [field]: selected.includes(key) ? selected.filter(value => value !== key) : [...selected, key] } });
  };
  return {
    txRows: rows,
    txCount: filtered.length,
    txTotals: { income: rs(filteredTotals.income), expenses: rs(filteredTotals.expenses) },
    txRange: s.txRange,
    txRangeSet: (e: { target: { value: string } }) => e.target.value === "custom" ? app.patch({ calOpen: true, calA: s.txFrom, calB: s.txTo }) : app.patch({ txRange: e.target.value }),
    txFilterCount: s.txCategories.length + s.txSources.length + (s.txSpending !== "all" ? 1 : 0),
    txFilterSummary: [s.txSpending !== "all" ? (s.txSpending === "essential" ? "Essential" : "Optional") : "", s.txCategories.length ? s.txCategories.length + (s.txCategories.length === 1 ? " category" : " categories") : "", s.txSources.length ? s.txSources.length + (s.txSources.length === 1 ? " source" : " sources") : ""].filter(Boolean).join(" · "),
    txReset: () => app.patch({ txQuery: "", txCategories: [], txSources: [], txSpending: "all", txRange: "month" }),
    filtersOpen: s.filtersOpen,
    filtersShow: () => app.patch({ filtersOpen: true, filterDraft: { ...appliedFilters, categories: [...s.txCategories], sources: [...s.txSources] } }),
    filtersClose: () => app.patch({ filtersOpen: false, filterDraft: null }),
    filterSpending: draftFilters.spending,
    filterSpendingSet: (value: string) => app.patch({ filterDraft: { ...draftFilters, spending: value } }),
    filterSources: s.sources.map(a => ({ key: a.key, label: a.name, account: a, selected: (draftFilters.sources || []).includes(a.key), count: sourceCounts.get(a.key) || 0, tap: () => toggleFilter("sources", a.key) })),
    filterCategories: allCats.concat(incomeCats).filter(c => s.picked.includes(c.key) || usedCategories.has(c.key) || draftFilters.categories.includes(c.key)).concat([{ key: "uncategorised", label: "Uncategorised" }, { key: "transfer", label: "Transfers" }]).map(c => ({
      key: c.key, label: c.label, selected: draftFilters.categories.includes(c.key), icon: c.key === "transfer" ? SI.xfer : c.key === "uncategorised" ? SI.ask : categoryIcon(c), color: c.key === "transfer" ? "var(--navy)" : c.key === "uncategorised" ? "var(--uncat)" : categoryColor(c),
      count: categoryCounts.get(c.key) || 0,
      tap: () => toggleFilter("categories", c.key),
    })),
    filterResultCount: previewRows.length,
    filtersReset: () => app.patch({ filterDraft: { ...draftFilters, categories: [], sources: [], spending: "all" } }),
    filtersApply: () => app.patch({ txCategories: draftFilters.categories, txSources: draftFilters.sources || [], txSpending: draftFilters.spending, filtersOpen: false, filterDraft: null }),
    dateChips: [["today", "Today"], ["week", "Week"], ["month", "Month"],
    ["custom", s.txRange !== "custom" ? "Custom" : s.txFrom === s.txTo ? bsDay(s.txFrom ?? 0) : bsDay(s.txFrom ?? 0) + " – " + bsDay(s.txTo ?? 0)]
    ].map(([k, label]) => {
      const on = s.txRange === k;
      return {
        label: label, isCustom: k === "custom", bg: on ? "var(--ink)" : "transparent", fg: on ? "var(--canvas)" : "var(--ink2)", border: on ? "var(--ink)" : "var(--line)",
        tap: () => k === "custom" ? app.patch({ calOpen: true, calA: s.txFrom, calB: s.txTo, toast: null }) : app.patch({ txRange: k, toast: null })
      };
    }),
    txEmpty: !rows.length,
    txEmptyTitle: "No matching transactions",
    txEmptyLine: "Try fewer filters, another search or a wider date range.",
    txQuery: s.txQuery,
    txQueryType: (e: { target: { value: string } }) => app.patch({ txQuery: e.target.value.slice(0, 40) }),
    txQueryClear: () => app.patch({ txQuery: "" }),
    calOpen: s.calOpen,
    calShow: () => app.patch({ calOpen: true, calA: s.txFrom, calB: s.txTo }),
    calClose: () => app.patch({ calOpen: false }),
    calPickFrom: () => app.patch({ calA: null, calB: null }),
    calPickTo: () => app.patch({ calB: null }),
    calFromLabel: s.calA !== null ? bsDay(s.calA) : "Pick a day",
    calToLabel: s.calB !== null ? bsDay(s.calB) : s.calA !== null ? "Same day" : "—",
    calFromFg: s.calA !== null ? "var(--ink)" : "var(--ink3)",
    calToFg: s.calB !== null ? "var(--ink)" : "var(--ink3)",
    calFromBorder: s.calA === null || s.calB !== null ? "var(--action)" : "var(--line)",
    calToBorder: s.calA !== null && s.calB === null ? "var(--action)" : "var(--line)",
    calTitle: monthName(s.calKey, np) + " " + (np ? npDigits(calY) : calY),
    calPrev: () => app.patch({ calKey: s.calKey - 1 }),
    calNext: () => { if (s.calKey < MONTH_KEY) app.patch({ calKey: s.calKey + 1 }); },
    calHasNext: s.calKey < MONTH_KEY,
    calCells: (() => {
      const blank = { label: "", band: "transparent", bandR: "0", bg: "transparent", fg: "var(--ink)", ring: "none", weight: 500 };
      const out: (typeof blank & { future?: boolean; tap?: () => void })[] = Array.from({ length: adOf(calY, calM, 1).getDay() }, () => blank);
      for (let d = 1; d <= calDays; d++) {
        const off = offOf(d), future = off < 0, end = calLo !== null && (off === calLo || off === calHi);
        const inR = calLo !== null && off <= calLo && off >= (calHi ?? 0), span = calLo !== null && calHi !== calLo;
        out.push({
          label: String(d), future: future,
          band: inR && span ? "var(--tintN)" : "transparent",
          bandR: span && off === calLo ? "21px 0 0 21px" : span && off === calHi ? "0 21px 21px 0" : "0",
          bg: end ? "var(--ink)" : "transparent",
          fg: end ? "var(--canvas)" : future ? "var(--barDim)" : "var(--ink)",
          ring: off === 0 && !end ? "inset 0 0 0 1.5px var(--action)" : "none",
          weight: end || off === 0 ? 700 : 500,
          tap: () => {
            if (future) return;
            if (s.calA === null || s.calB !== null) app.patch({ calA: off, calB: null });
            else if (off > s.calA) app.patch({ calA: off });
            else app.patch({ calB: off });
          }
        });
      }
      while (out.length % 7) out.push(blank);
      return out;
    })(),
    calCta: s.calA !== null ? "Show " + ((calLo ?? 0) - (calHi ?? 0) + 1) + (calLo === calHi ? " day" : " days") : "Pick a start date",
    calCtaBg: s.calA !== null ? "var(--action)" : "var(--surface2)",
    calCtaFg: s.calA !== null ? "var(--onAction)" : "var(--ink3)",
    calApply: () => { if (s.calA === null) return; app.patch({ txRange: "custom", txFrom: calLo, txTo: calHi, calOpen: false }); },
    detailAmount: detailPrimary === "Transfer" ? "→ " + rs(detail.amt) : (detail.dir === "credit" ? "+" : "−") + rs(detail.amt),
    detailKindLabel: detailPrimary === "Transfer" ? "Money moved" : detailPrimary === "Loan" ? (detail.debtId === detail.id ? "Borrowed money" : "Pay back") : detailPrimary === "Lend" ? (detail.debtId === detail.id ? "Money lent" : "Money returned") : detail.dir === "credit" ? "Money in" : "Money out",
    typeEditOpen: s.typeEditOpen,
    typeEditClose: () => app.patch({ typeEditOpen: false, typeTransferForId: null, typePartyMode: false, typePartyDraft: "" }),
    typeTransferMode: s.typeTransferForId === detail.id,
    typePartyMode: s.typePartyMode,
    typePartyLabel: detail.dir === "credit" ? "Borrowed from" : "Lent to",
    typePartyDraft: s.typePartyDraft,
    typePartyDraftType: (e: { target: { value: string } }) => app.patch({ typePartyDraft: e.target.value.slice(0, 60) }),
    typePartySave: () => {
      const party = s.typePartyDraft.trim().replace(/\s+/g, " ");
      if (!party) return;
      const type = detail.dir === "credit" ? "Loan" as const : "Lend" as const;
      app.patch({ tx: (detail.debtId === detail.id ? s.tx : detachLinks(s.tx, detail.id)).map(t => t.id === detail.id ? { ...t, primary: type, party, debtId: t.id, cat: null, pairedTransferId: null } : t), typeEditOpen: false, typePartyMode: false, typePartyDraft: "", typeTransferForId: null });
    },
    typePartyCancel: () => app.patch({ typePartyMode: false, typePartyDraft: "" }),
    typeTransferMatches: detailTransferMatches.map(t => ({ id: t.id, label: t.m + " · Rs " + t.amt.toLocaleString() + " · " + srcOf(t.src).name, tap: () => {
      app.patch({ tx: detachLinks(s.tx, detail.id).map(x => x.id === detail.id ? { ...x, primary: "Transfer" as const, cat: null, party: null, debtId: null, pairedTransferId: t.id } : x.id === t.id ? { ...x, primary: "Transfer" as const, cat: null, pairedTransferId: detail.id } : x), typeEditOpen: false, typeTransferForId: null });
    } })),
    typeOptions: (detail.dir === "credit" ? [
      { type: "Income", label: "Income", icon: SI.inA, selected: detailPrimary === "Income" },
      { type: "Loan", label: "Borrowed money", icon: SI.inA, selected: detailPrimary === "Loan" },
      { type: "Transfer", label: "Transfer", icon: SI.xfer, selected: detailPrimary === "Transfer" },
    ] : [
      { type: "Expense", label: "Expense", icon: SI.outA, selected: detailPrimary === "Expense" },
      { type: "Lend", label: "Money lent", icon: SI.outA, selected: detailPrimary === "Lend" },
      { type: "Transfer", label: "Transfer", icon: SI.xfer, selected: detailPrimary === "Transfer" },
    ]).map(option => ({ ...option, tap: () => {
      if (option.type === "Transfer") { app.patch({ typeTransferForId: detail.id, typePartyMode: false }); return; }
      if (option.type === "Loan" || option.type === "Lend") { app.patch({ typePartyMode: true, typePartyDraft: detail.party || "", typeTransferForId: null }); return; }
      const type = option.type as "Income" | "Expense";
      app.patch({ tx: detachLinks(s.tx, detail.id).map(t => t.id === detail.id ? { ...t, primary: type, party: null, debtId: null, pairedTransferId: null, cat: null } : t), typeEditOpen: false, typeTransferForId: null, typePartyMode: false, typePartyDraft: "" });
    } })),
    detailKindIcon: detailPrimary === "Transfer" ? SI.xfer : detail.dir === "credit" ? SI.inA : SI.outA,
    detailFg: detailPrimary === "Transfer" ? "var(--navy)" : detail.dir === "credit" ? "var(--pos)" : "var(--ink)",
    detailMerchant: detail.m,
    detailFs: fit(rs(detail.amt).length + 1, 44, 10, 24),
    detailBack: app.back,
    detailCats: (detail.dir === "credit" ? incomeCats : cats).map(c => {
      const selected = detail.cat === c.key, color = categoryColor(c);
      return Object.assign(chip(c.label, selected, () => { app.transactions.setCat(detail.id, c.key, c.label); app.patch({ editing: false }); }), {
        icon: categoryIcon(c), iconFg: color, bg: selected ? color + "20" : "var(--surface2)",
        fg: "var(--ink)", border: selected ? color : "var(--line)"
      });
    }),
    detailCategoryNew: () => app.go("cats", { catsMode: "edit", catsFrom: "detail", newCatIn: detail.dir === "credit" }),
    detailShowCats: (detailPrimary === "Income" || detailPrimary === "Expense") && s.editing,
    detailEditClose: () => app.patch({ editing: false }),
    detailDate: bsLabel(detail.off),
    detailAccount: srcOf(detail.src).name,
    detailCatsTitle: detailPrimary === "Income" ? "Income category" : "Expense category",
    detailAuto: !!detail.auto,
    detailAutoLine: detail.auto ? "“" + detail.auto + "” in the message means " + clabel(detail.cat) + ". Filed without asking." : "",
    detailAutoDrop: () => {
      const r = s.rules.filter(x => x.kw === detail.auto)[0];
      if (r) app.transactions.dropRule(r.id);
    },
    promptOpen: !!s.rulePrompt,
    promptLine: s.rulePrompt ? "Every time “" + s.rulePrompt.kw + "” shows up, file it as " + s.rulePrompt.label + "?" : "",
    promptYes: () => { const p = s.rulePrompt; if (p) app.transactions.addRule(p.kw || "", p.cat, p.label); },
    promptNo: () => app.patch({ rulePrompt: null }),
    rulesBack: () => app.go("settings"),
    rulesStat: autoFiled + " of " + debitCount + " spends this month were filed by a rule. The rest asked you.",
    rulesCount: s.rules.length + (s.rules.length === 1 ? " rule" : " rules"),
    ruleNew: () => app.patch({ ruleEdit: { id: null, kw: "", cat: cats[0] ? cats[0].key : null }, toast: null }),
    ruleSheet: !!s.ruleEdit,
    ruleClose: () => app.patch({ ruleEdit: null }),
    ruleSheetTitle: s.ruleEdit && s.ruleEdit.id ? "Edit rule" : "New rule",
    ruleIsEdit: !!(s.ruleEdit && s.ruleEdit.id),
    ruleKw: s.ruleEdit ? s.ruleEdit.kw : "",
    ruleKwType: (e: { target: { value: string } }) => app.patch({ ruleEdit: Object.assign({}, s.ruleEdit, { kw: e.target.value.toUpperCase().replace(/\s+/g, " ").slice(0, 32) }) }),
    ruleKwClear: () => app.patch({ ruleEdit: Object.assign({}, s.ruleEdit, { kw: "" }) }),
    ruleRows: s.rules.map(r => ({
      kw: r.kw, cat: clabel(r.cat), catFg: isEss(r.cat) ? "var(--navy)" : "var(--warnInk)",
      edit: () => app.patch({ ruleEdit: { id: r.id, kw: r.kw, cat: r.cat }, toast: null }),
      origin: r.own ? "You taught this" : "Built in",
      matches: s.tx.filter(t => hay(t).indexOf(r.kw) > -1).length + " matched",
      drop: () => app.transactions.dropRule(r.id)
    })),
    rulesEmpty: s.rules.length === 0,
    detailFields: [
      { label: "Transaction type", value: detailPrimary === "Transfer" ? "Money moved" : detailPrimary === "Loan" ? (detail.debtId === detail.id ? "Borrowed money" : "Pay back") : detailPrimary === "Lend" ? (detail.debtId === detail.id ? "Money lent" : "Money returned") : detail.dir === "credit" ? "Income" : "Expense", fg: "var(--ink)", action: "Change", tap: () => app.patch({ typeEditOpen: true }) },
      ...(detailPrimary === "Transfer" || detailPrimary === "Loan" || detailPrimary === "Lend" ? [] : [{ label: detailPrimary === "Income" ? "Income category" : "Expense category", value: detail.cat ? clabel(detail.cat) : "Not set", fg: detail.cat ? "var(--ink)" : "var(--uncat)", action: s.editing ? "" : "Change", tap: () => app.patch({ editing: true, toast: null }) }]),
      { label: "Account", value: srcOf(detail.src).name, fg: "var(--ink)" },
      ...(pairedTransfer ? [{ label: "Linked transfer", value: pairedTransfer.m + " · " + rs(pairedTransfer.amt) + " · " + srcOf(pairedTransfer.src).name, fg: "var(--navy)", action: "Open", tap: () => app.openDetail(pairedTransfer.id, s.from === "detail" ? "txns" : s.from) }] : []),
      ...(detail.to ? [{ label: "To account", value: srcOf(detail.to).name, fg: "var(--ink)" }] : []),
      { label: "Date", value: bsLabel(detail.off) + " · " + detail.time, fg: "var(--ink)" },
      { label: "Gregorian", value: adLabel(detail.off) + " · " + WD_FULL[dayOf(detail.off).getDay()], fg: "var(--ink3)" },
      {
        label: "Remarks", value: detail.rem || "None", fg: detail.rem ? "var(--ink)" : "var(--ink3)",
        action: s.remarkDraft != null ? "" : detail.rem ? "Edit" : "Add",
        tap: () => { if (s.remarkDraft == null) app.patch({ remarkDraft: detail.rem || "", toast: null }); }
      },
      { label: "Captured by", value: [...new Set(evidenceFor(detail).map(e => e.ch))].join(" + ") || detail.ch, fg: "var(--ink3)" },
      { label: "Receipt", value: "None attached", fg: "var(--ink3)" }
    ],
    remarkOpen: s.remarkDraft != null,
    remarkDraft: s.remarkDraft || "",
    remarkTitle: detail.rem ? "Edit the remark" : "Add a remark",
    remarkCount: (s.remarkDraft || "").length + " / 80",
    remarkType: (e: { target: { value: string } }) => app.patch({ remarkDraft: e.target.value.slice(0, 80) }),
    remarkSave: () => app.transactions.saveRemark(detail.id),
    remarkCancel: () => app.patch({ remarkDraft: null }),
    rawOpen: s.rawOpen,
    toggleRaw: () => app.patch({ rawOpen: !s.rawOpen }),
    detailRaw: detail.raw,
    askDelete: () => app.patch({ deleting: true }),
    ...(() => {
      const e = s.ruleEdit, kw = e ? words(e.kw) : "", v = e ? checkRule(kw, e.id, s.rules, allCats) : { block: true, msg: "" };
      const hits = kw ? s.tx.filter(t => t.dir === "debit" && hay(t).indexOf(kw) > -1).length : 0;
      const c = e && cats.filter(x => x.key === e.cat)[0];
      const ok = !!e && !v.block && !!c;
      return {
        ruleMsg: v.msg || "", ruleMsgFg: v.block ? "var(--action)" : "var(--warnInk)",
        ruleMsgLink: !!v.dupId,
        ruleOpenDup: () => { const d = s.rules.filter(r => r.id === v.dupId)[0]; if (d) app.patch({ ruleEdit: { id: d.id, kw: d.kw, cat: d.cat } }); },
        ruleKwBorder: v.msg && v.block ? "var(--action)" : v.warn ? "var(--warn)" : "var(--line)",
        ruleHint: !kw ? "Copy a word that always appears in this shop's SMS or notification."
          : hits ? "Matches " + hits + (hits === 1 ? " past spend" : " past spends") + " — uncategorised ones get filed on save."
            : "No past spends match yet. It will apply to new ones.",
        ruleCats: cats.map(x => Object.assign(chip(x.label, !!e && e.cat === x.key, () => app.patch({ ruleEdit: Object.assign({}, s.ruleEdit, { cat: x.key }) })),
          { dot: e && e.cat === x.key ? "var(--canvas)" : catDot(x.key) })),
        ruleSaveLabel: e && e.id ? "Save changes" : "Add rule",
        ruleSaveBg: ok ? "var(--action)" : "var(--surface2)", ruleSaveFg: ok ? "var(--onAction)" : "var(--ink3)",
        ruleSave: () => { if (ok) app.transactions.saveRule(c.label); },
        ruleDelete: () => { if (e && e.id) { app.patch({ ruleEdit: null }); app.transactions.dropRule(e.id); } }
      };
    })()
  };
}
