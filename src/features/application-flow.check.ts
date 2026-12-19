import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AppController } from "../application/controller.ts";
import { SCREENS, isScreen } from "../application/routes.ts";
import { initialState } from "../application/state.ts";
import { accountBalances } from "../lib/finance.ts";
import { hydrated, snapshot } from "../lib/pouch.ts";
import Screens from "../screens/index.tsx";
import { NEPAL_BFIS } from "../lib/nepal-bfis.ts";
import { institutionForAccount } from "../lib/institutions.ts";
import { debtRecords } from "../lib/transactions.ts";

const app = new AppController({});
// A synchronous state writer exercises the same commands/models without browser or native effects.
app.patch = (update, done) => { app.state = { ...app.state, ...(typeof update === "function" ? update(app.state) : update) }; done?.(); };
app.auth = async () => ({ ok: true });
app.state = { ...initialState(), loaded: true, splash: false };
app.renderVals().toPermission(); assert.equal(app.state.screen, "register");
app.patch({ regName: "Fixture User", regPhone: "9800000000" }); app.renderVals().regSubmit();
assert.equal(app.state.user!.phone, "+9779800000000"); assert.equal(app.state.screen, "permission");
assert.deepEqual(app.state.picked, ["food", "transport", "grocery", "bills", "shopping", "health"]); assert.equal(app.state.saveTarget, 0); assert.equal(app.state.savingsGoal, 0); assert.deepEqual(app.state.rules, []);
app.renderVals().detectManual(); assert.equal(app.state.sources[0].key, "cash");
app.go("src-new", { newSrcKind: "manual", newSrcName: "Savings", newSrcAmt: "10000", newSrcRole: "savings", srcNewFrom: "source" });
app.renderVals().newSrcCreate(); assert.equal(app.state.sources.length, 2);
const savings = app.state.sources.find(s => s.key !== "cash")!;
app.patch({ sources: app.state.sources.map(s => ({ ...s, openedAt: "2026-10-01T00:00:00Z" })) });
assert.equal(app.state.roles[savings.key], "savings");
app.renderVals().setupNext(); assert.equal(app.state.screen, "cats");
app.patch({ picked: ["food", "transport", "grocery"] });
app.renderVals().catRows.find(row => row.label === "Eating out")!.icons.find(icon => icon.key === "wallet")!.tap();
assert.equal(app.state.customCats.find(category => category.key === "food")?.icon, "wallet");
const categoryMarkup = renderToStaticMarkup(createElement(Screens, { v: app.renderVals() }));
assert.ok(categoryMarkup.includes("Swipe an icon row to see more choices"));
assert.ok(categoryMarkup.includes('aria-label="Eating out icon Transfer"'));
app.renderVals().catsNext(); assert.equal(app.state.screen, "baseline");
app.patch({ baseAmt: "", baseFresh: false });
app.renderVals().baseKeys.find(k => k.label === "0")!.tap();
app.renderVals().baseKeys.find(k => k.label === "5")!.tap();
assert.equal(app.state.baseAmt, "5");
app.patch({ baseAmt: "0" });
app.renderVals().baseKeys.find(k => k.label === ".")!.tap();
app.renderVals().baseKeys.find(k => k.label === "5")!.tap();
assert.equal(app.state.baseAmt, "0.5");
app.patch({ baseAmt: "200000" });
app.renderVals().baseSave(); assert.equal(app.state.screen, "home"); assert.equal(app.state.setupComplete, true);

app.renderVals().toAdd(); app.patch({ addEntry: "100.50", addNote: "Tea", addSrc: savings.key, addCat: "food" });
app.renderVals().commitAdd(); assert.equal(app.state.tx.length, 1);
assert.equal(app.state.tx[0].amt, 100.5); assert.equal(accountBalances(app.state.sources, app.state.tx)[savings.key], 9899.5);
const tx = app.state.tx[0];
app.openDetail(tx.id, "txns"); app.patch({ remarkDraft: "A personal note" }); app.renderVals().remarkSave();
assert.equal(app.state.tx[0].rem, "A personal note"); app.renderVals().undo(); assert.equal(app.state.tx[0].rem, "Tea");
app.transactions.setCat(tx.id, "grocery", "Groceries"); assert.equal(app.state.tx[0].cat, "grocery");
app.renderVals().undo(); assert.equal(app.state.tx[0].cat, "food");
await app.renderVals().confirmDelete(); assert.equal(app.state.tx.length, 0); app.renderVals().undo(); assert.equal(app.state.tx.length, 1);
app.renderVals().toGoalNew(); app.patch({ goalName: "Laptop", goalAmt: "50000" }); app.renderVals().goalCreate();
assert.equal(app.state.screen, "goals"); assert.equal(app.state.goals[0].target, 50000);
const saved = snapshot(app.state), restored = hydrated(saved);
assert.equal(restored.tx[0].id, tx.id); assert.equal(restored.user!.name, "Fixture User"); assert.equal(restored.goals[0].name, "Laptop");
assert.equal("goalAmt" in saved.prefs, false); assert.equal("off" in saved.tx[0], false);

// The full catalog is reachable in the real account form, and selection drives saved identity.
app.go("src-new", { newSrcKind: "bank", newSrcName: "Nabil Bank", newSrcAmt: "5000", newSrcAcct: "1234" });
assert.equal(app.renderVals().newSrcNameOptions.length, 106);
for (const institution of NEPAL_BFIS) {
  app.renderVals().pickSrcName({ target: { value: institution.name } });
  assert.equal(app.state.newSrcName, institution.name);
}
app.renderVals().pickSrcName({ target: { value: "Unknown Bank" } });
assert.equal(app.state.newSrcName, NEPAL_BFIS.at(-1)!.name);
app.renderVals().pickSrcName({ target: { value: "Prime Commercial Bank" } });
const accountForm = renderToStaticMarkup(createElement(Screens, { v: app.renderVals() }));
assert.ok(accountForm.includes('aria-label="Choose a bank or wallet"'));
assert.ok(accountForm.includes(">Prime Commercial Bank<"));
const pickable = app.renderVals().newSrcNameOptions.map(o => o.value);
for (const institution of NEPAL_BFIS) assert.ok(pickable.includes(institution.name));
app.renderVals().newSrcCreate();
assert.equal(institutionForAccount(app.state.sources.at(-1)!)?.key, "prime");

// Wallets never ask for a phone number: no field, and the balance alone completes the account.
app.go("src-new", { newSrcKind: "wallet", newSrcName: "eSewa", newSrcAmt: "300", newSrcAcct: "", srcNewFrom: "accounts" });
assert.equal(app.renderVals().srcNeedsAcct, false);
assert.ok(!renderToStaticMarkup(createElement(Screens, { v: app.renderVals() })).includes("last 4 digits"));
app.renderVals().newSrcCreate();
const wallet = app.state.sources.at(-1)!;
assert.equal(wallet.base, "eSewa"); assert.equal(wallet.acct, null);
assert.equal(app.renderVals().setupSources.find(x => x.name === "eSewa")!.acct, "No number needed");

// Demo flow: named loans/lends accumulate linked repayments; transfers link opposite-side entries.
let model = app.renderVals();
model.toAdd(); model = app.renderVals();
assert.equal(model.homeDebts.length, 0);
assert.ok(!model.addKindOptions.some(x => x.label === "Pay back" || x.label === "Money returned"));
model.addKindOptions.find(x => x.label === "Borrowed money")!.tap();
app.patch({ addEntry: "1000", addParty: "Asha", addSrc: savings.key });
model = app.renderVals(); assert.equal(model.addReady, true); model.commitAdd();
let loan = debtRecords(app.state.tx).find(x => x.kind === "Loan")!;
assert.equal(loan.remaining, 1000); assert.equal(loan.transactions.length, 1);
assert.ok(app.renderVals().homeDebts.some(d => d.id === loan.id && d.status.includes("left")));
app.renderVals().homeDebts.find(d => d.id === loan.id)!.tap();
assert.equal(app.state.screen, "debts");
assert.ok(app.renderVals().debtRecords.find(d => d.id === loan.id)?.expanded);
const debtsMarkup = renderToStaticMarkup(createElement(Screens, { v: app.renderVals() }));
assert.ok(debtsMarkup.includes("Record payment")); assert.ok(debtsMarkup.includes("Borrowed money"));
app.patch({ screen: "home" });
model = app.renderVals(); model.debtRecords.find(x => x.id === loan.id)!.repay();
app.patch({ addEntry: "400", addSrc: savings.key });
model = app.renderVals(); assert.equal(model.addReady, true); model.commitAdd();
loan = debtRecords(app.state.tx).find(x => x.id === loan.id)!;
assert.equal(loan.remaining, 600); assert.equal(loan.transactions.length, 2);
model = app.renderVals(); model.debtRecords.find(x => x.id === loan.id)!.repay();
app.patch({ addEntry: "601", addSrc: savings.key });
assert.equal(app.renderVals().addReady, false);
app.patch({ addEntry: "600" }); app.renderVals().commitAdd();
loan = debtRecords(app.state.tx).find(x => x.id === loan.id)!;
assert.equal(loan.remaining, 0); assert.equal(loan.transactions.length, 3);
assert.ok(app.renderVals().homeDebts.some(d => d.id === loan.id && d.status === "Settled"));
assert.ok(!app.renderVals().addKindOptions.some(x => x.label === "Pay back"));

model = app.renderVals(); model.toAdd(); model = app.renderVals();
model.addKindOptions.find(x => x.label === "Money lent")!.tap();
app.patch({ addEntry: "500", addParty: "Bikash", addSrc: savings.key });
app.renderVals().commitAdd();
let lend = debtRecords(app.state.tx).find(x => x.kind === "Lend")!;
assert.equal(lend.remaining, 500);
assert.ok(app.renderVals().addKindOptions.some(x => x.label === "Money returned"));
model = app.renderVals(); model.debtRecords.find(x => x.id === lend.id)!.repay();
app.patch({ addEntry: "200", addSrc: savings.key }); app.renderVals().commitAdd();
lend = debtRecords(app.state.tx).find(x => x.id === lend.id)!;
assert.equal(lend.remaining, 300); assert.equal(lend.transactions.length, 2);

model = app.renderVals(); model.toAdd(); model = app.renderVals();
model.addKindOptions.find(x => x.label === "Income")!.tap();
app.patch({ addEntry: "750", addSrc: wallet.key, addCat: app.renderVals().addCategoryOptions[0]?.key || "salary", addNote: "Wallet deposit" });
app.renderVals().commitAdd();
model = app.renderVals(); model.toAdd(); model = app.renderVals();
model.addKindOptions.find(x => x.label === "Transfer")!.tap();
app.patch({ addEntry: "744", addSrc: savings.key });
model = app.renderVals();
const matchingCredit = model.addTransferMatches.find(x => app.state.tx.find(t => t.id === x.id)?.src === wallet.key)!;
assert.ok(matchingCredit); matchingCredit.tap();
app.renderVals().commitAdd();
const linked = app.state.tx.filter(t => t.primary === "Transfer" && t.pairedTransferId);
assert.equal(linked.length, 2); assert.equal(linked[0].cat, null); assert.equal(linked[0].pairedTransferId, linked[1].id);
assert.equal(app.renderVals().txTotals.income, "Rs 0");

// Detail type choices follow the signed direction and can create named lend/loan records.
let detailModel = app.renderVals();
assert.equal(detailModel.homeAccountsOpen, true);
detailModel.toggleHomeAccounts(); assert.equal(app.renderVals().homeAccountsOpen, false);
app.renderVals().toggleHomeAccounts(); assert.equal(app.renderVals().homeAccountsOpen, true);
// The collapsed accounts list survives a relaunch.
const stored = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: (k: string) => stored.get(k) ?? null, setItem: (k: string, v: string) => stored.set(k, v) } });
app.renderVals().toggleHomeAccounts(); assert.equal(initialState().homeAccountsOpen, false);
app.renderVals().toggleHomeAccounts(); assert.equal(initialState().homeAccountsOpen, true);
// Custom range: the second day ends the range whichever side of the first it falls on.
{
  const calKey = app.state.calKey; app.patch({ calOpen: true, calA: null, calB: null, calKey: calKey - 1 });
  const day = (n: number) => app.renderVals().calCells.filter(c => c.label)[n - 1];
  day(20).tap!(); day(5).tap!();
  const [from, to] = [app.state.calA!, app.state.calB!];
  assert.ok(from > to, "earlier day becomes From"); day(10).tap!(); day(25).tap!();
  assert.notEqual(app.state.calB, null, "picking an earlier To keeps both ends"); assert.ok(app.state.calA! > app.state.calB!); assert.notEqual(app.state.calA, from);
  app.patch({ calOpen: false, calA: null, calB: null, calKey });
}
// Missing capture permissions show a Home card that opens a list of only what is still off.
const homeFrom = app.state.screen, homePerms = app.state.perms; app.go("home");
app.patch({ perms: [false, true] }); assert.equal(app.renderVals().showPermsCard, true);
app.renderVals().toPermissions(); assert.equal(app.state.screen, "capture-setup");
assert.deepEqual(app.renderVals().missingPermissionRows.map(r => r.key), ["sms"]);
assert.ok(renderToStaticMarkup(createElement(Screens, { v: app.renderVals() })).includes("Bank SMS access"));
app.patch({ perms: [true, true] }); assert.equal(app.renderVals().missingPermissionRows.length, 0); assert.equal(app.renderVals().showPermsCard, false);
app.renderVals().captureSetupBack(); assert.equal(app.state.screen, "home"); app.patch({ perms: homePerms }); app.go(homeFrom);
app.openDetail(linked[0].id, "txns");
detailModel = app.renderVals();
assert.ok(detailModel.detailFields.some(f => f.label === "Linked transfer"));
detailModel.detailFields.find(f => f.label === "Linked transfer")!.tap!();
assert.equal(app.renderVals().detailMerchant, app.state.tx.find(t => t.id === linked[0].pairedTransferId)!.m);
const unpairedTransfer = { ...linked[0], id: "unpaired-transfer-a", amt: 503, pairedTransferId: null };
const otherUnpairedTransfer = { ...linked[1], id: "unpaired-transfer-b", amt: 500, pairedTransferId: null };
app.patch({ tx: [...app.state.tx, unpairedTransfer, otherUnpairedTransfer] });
app.openDetail(unpairedTransfer.id, "txns"); detailModel = app.renderVals();
detailModel.typeOptions.find(o => o.type === "Transfer")!.tap();
detailModel = app.renderVals();
assert.ok(detailModel.typeTransferMatches.some(t => t.id === otherUnpairedTransfer.id));
detailModel.typeTransferMatches.find(t => t.id === otherUnpairedTransfer.id)!.tap();
assert.equal(app.state.tx.find(t => t.id === unpairedTransfer.id)!.pairedTransferId, otherUnpairedTransfer.id);
assert.equal(app.state.tx.find(t => t.id === otherUnpairedTransfer.id)!.pairedTransferId, unpairedTransfer.id);
const negativeDetail = app.state.tx.find(t => t.dir === "debit" && t.primary === "Expense")!;
app.openDetail(negativeDetail.id, "txns"); detailModel = app.renderVals();
assert.deepEqual(detailModel.typeOptions.map(o => o.label), ["Expense", "Money lent", "Transfer"]);
detailModel.typeOptions.find(o => o.type === "Lend")!.tap();
detailModel = app.renderVals(); assert.equal(detailModel.typePartyMode, true);
detailModel.typePartyDraftType({ target: { value: "Nima" } }); app.renderVals().typePartySave();
assert.equal(debtRecords(app.state.tx).find(d => d.id === negativeDetail.id)?.party, "Nima");
model = app.renderVals(); model.toAdd(); model = app.renderVals();
model.addKindOptions.find(o => o.label === "Income")!.tap();
app.patch({ addEntry: "125", addSrc: wallet.key, addCat: "salary" }); app.renderVals().commitAdd();
const positiveDetail = app.state.tx.find(t => t.dir === "credit" && t.primary === "Income")!;
app.openDetail(positiveDetail.id, "txns"); detailModel = app.renderVals();
assert.deepEqual(detailModel.typeOptions.map(o => o.label), ["Income", "Borrowed money", "Transfer"]);
detailModel.typeOptions.find(o => o.type === "Loan")!.tap();
detailModel = app.renderVals(); detailModel.typePartyDraftType({ target: { value: "Asha" } }); app.renderVals().typePartySave();
assert.equal(debtRecords(app.state.tx).find(d => d.id === positiveDetail.id)?.party, "Asha");
app.go("cats", { catsMode: "edit", catsFrom: "settings", newCatIn: true, catsQuery: "" });
assert.ok(app.renderVals().catRows.some(c => c.label === "Salary"));

// Retired prototypes cannot be reached or invoked. Review notes use Details' real editor.
for (const retired of ["signup", "restore", "merge", "sync"]) {
  assert.equal(isScreen(retired), false); assert.throws(() => app.go(retired), /Unknown screen/);
}
for (const action of ["authSubmit", "restoreNow", "mergeNow", "backupNow", "stopThis", "deleteSynced", "cardNote", "cardReceipt"]) {
  assert.equal(action in app.renderVals(), false, action);
}
app.go("settings");
const settingsMarkup = renderToStaticMarkup(createElement(Screens, { v: app.renderVals() }));
assert.ok(!settingsMarkup.includes("Thaili cloud sync and backup are unavailable."));
assert.ok(!settingsMarkup.includes("Sync settings"));
app.patch({ storageStatus: { kind: "error", pending: false } });
assert.ok(app.renderVals().storageLine.includes("Keep Thaili open"));
app.go("stack");
const reviewMarkup = renderToStaticMarkup(createElement(Screens, { v: app.renderVals() }));
assert.ok(!reviewMarkup.includes("Receipt")); assert.ok(!reviewMarkup.includes("Typed in the notification"));

// All routes render with an empty pouch and with the completed setup, in both languages.
const populated = app.state;
let renders = 0;
for (const screen of SCREENS) for (const empty of [true, false]) for (const lang of ["EN", "NP"] as const) {
  app.state = { ...(empty ? initialState() : populated), screen, lang };
  const markup = renderToStaticMarkup(createElement(Screens, { v: app.renderVals() }));
  assert.ok(markup.length > 0, screen); renders++;
}
assert.equal(renders, SCREENS.length * 4);
app.componentWillUnmount();
console.log("application flow: setup, account creation, transaction edits/delete/undo, goals, persistence and all supported route renders pass");
