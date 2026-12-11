import assert from "node:assert/strict";
import test from "node:test";
import type { Pouch } from "../domain/models.ts";
import { BackupError, backupName, decodeBackup, encodeBackup, exportBackup, MAX_RUPEES } from "./backup.ts";

const pouch = (): Pouch => ({
  user: { name: "Fixture User", phone: "+9779800000000", createdAt: "2026-10-01T00:00:00.000Z" },
  sources: [
    { key: "cash", name: "Cash", base: "Cash", short: "Cash", type: "Manual entry", dot: "#B4721F", opening: 0, acct: null, openedAt: null, packages: [] },
    { key: "esewa", name: "eSewa", base: "eSewa", short: "eSewa", type: "Wallet · notifications", dot: "#2B3A4A", opening: 300.5, acct: null, openedAt: "2026-10-01T00:00:00.000Z", packages: [] },
  ],
  tx: [{ id: "t1", m: "Tea", amt: 100.5, dir: "debit", src: "esewa", ch: "Manual", at: "2026-10-02T00:00:00.000Z", to: null, cat: "food", rem: "Tea", auto: null, raw: null, capture: [] }],
  rules: [{ id: "r1", kw: "DARAZ", cat: "shopping", own: true }],
  goals: [{ id: "g1", name: "Laptop", target: 50000 }],
  roles: { esewa: "spending" },
  prefs: { lang: "NP", theme: "dark", appLock: true, setupComplete: true, smsSince: 1700000000000 },
});
const problem = async (text: string) => {
  try { await decodeBackup(text); } catch (e) { assert.ok(e instanceof BackupError, String(e)); return e.problem; }
  assert.fail("backup was accepted");
};
const edit = async (change: (file: { data: Pouch } & Record<string, unknown>) => void) => {
  const file = JSON.parse(await encodeBackup(pouch()));
  change(file);
  return JSON.stringify(file);
};

test("an export restores to exactly the same accounts, entries, rules, goals and settings", async () => {
  assert.deepEqual(await decodeBackup(await encodeBackup(pouch())), pouch());
  assert.equal(backupName(new Date("2026-11-08T10:00:00Z")), "thaili-backup-2026-11-08.json");
});

test("files that are not Thaili backups are rejected", async () => {
  assert.equal(await problem("not json {"), "notJson");
  assert.equal(await problem("null"), "notThaili");
  assert.equal(await problem(JSON.stringify({ app: "other", format: 1, data: pouch() })), "notThaili");
  assert.equal(await problem(await edit(f => { delete f.checksum; })), "notThaili");
  assert.equal(await problem(await edit(f => { f.format = 2; })), "newer");
});

test("an edited or damaged file fails the checksum", async () => {
  assert.equal(await problem(await edit(f => { f.data.tx[0].amt = 1; })), "damaged");
  assert.equal(await problem(await edit(f => { f.data.goals = []; })), "damaged");
});

// Re-sign the edited data so only the content checks can catch it.
const resigned = async (change: (p: Pouch) => void) => {
  const p = pouch(); change(p);
  return encodeBackup(p);
};

test("structurally invalid or inconsistent data is rejected even with a matching checksum", async () => {
  assert.equal(await problem(await resigned(p => { (p.tx[0] as { amt: unknown }).amt = "100"; })), "invalid");
  assert.equal(await problem(await resigned(p => { (p.tx[0] as { dir: string }).dir = "sideways"; })), "invalid");
  assert.equal(await problem(await resigned(p => { p.tx[0].src = "gone"; })), "invalid");
  assert.equal(await problem(await resigned(p => { p.tx[0].to = "gone"; p.tx[0].dir = "transfer"; })), "invalid");
  assert.equal(await problem(await resigned(p => { p.tx.push({ ...p.tx[0] }); })), "invalid");
  assert.equal(await problem(await resigned(p => { p.tx[0].amt = -5; })), "invalid");
  assert.equal(await problem(await resigned(p => { (p.prefs as { theme: string }).theme = "neon"; })), "invalid");
  assert.equal(await problem(await resigned(p => { p.sources = []; p.tx = []; })), "empty");
});

// ---- Hardening: every field round-trips, hostile files are refused, and nothing but a BackupError escapes. ----

const full = (): Pouch => ({
  ...pouch(),
  sources: [
    ...pouch().sources,
    { key: "nabil", name: "Nabil Bank", base: "Nabil", short: "Nabil", type: "Bank · SMS", dot: "#C8102E", opening: -1250.75, acct: "1234", openedAt: "2026-09-01T00:00:00.000Z", packages: ["com.f1soft.nabilmbank"] },
  ],
  tx: [
    ...pouch().tx,
    { id: "t2", m: "FONEPAY DARAZ", amt: 2499, dir: "debit", src: "nabil", ch: "SMS", at: "2026-10-03T04:05:06.000Z", added: "2026-10-03T04:06:00.000Z", to: null, cat: "shopping", rem: null, auto: "r1", raw: null, primary: "Expense",
      capture: [{ ch: "SMS", id: "sms-1", src: "nabil", dir: "debit", at: "2026-10-03T04:05:06.000Z", ref: "FT123", fingerprint: "nabil|2499" }] },
    { id: "t3", m: "Transfer", amt: 1000, dir: "transfer", src: "nabil", to: "esewa", ch: "Manual", at: "2026-10-04T00:00:00.000Z", primary: "Transfer", cat: null, rem: null, auto: null, raw: null, capture: [] },
    { id: "t4", m: "Ram", amt: 5000, dir: "credit", src: "cash", ch: "Manual", at: "2026-10-05T00:00:00.000Z", primary: "Loan", party: "Ram", debtId: "t4", pairedTransferId: null, to: null, cat: null, rem: "for rent", auto: null, raw: null, capture: [] },
  ],
  prefs: {
    ...pouch().prefs, smsBanks: ["nabil"], smsSenders: { nabil: ["NABIL_ALERT"] }, picked: ["food", "shopping", "rent"],
    customCats: [{ key: "c1", label: "Cafe", color: "#3975B8", icon: "food", limit: 4000, createdAt: "2026-10-01T00:00:00.000Z" }, { key: "rent", label: "Rent", gone: true }],
    ess: { food: true, shopping: false }, saveTarget: 20000, savingsGoal: 100000, expenseGoalMode: "percent", expenseGoalValue: 62.5, expenseGoalSet: true,
    splitMode: "Share", syncRaw: false, hideBal: true, notifMode: "Off", notificationSince: null, captureStartAt: 1690000000000,
  },
});

test("every saved field, including the monthly expense goal and category dates, survives export and restore", async () => {
  assert.deepEqual(await decodeBackup(await encodeBackup(full())), full());
  const at = new Date("2026-12-01T00:00:00Z");
  // Restoring normalizes key order once; after that, export → restore → export is byte-identical.
  const twice = await exportBackup(await decodeBackup(await exportBackup(full(), at)), at);
  assert.equal(await exportBackup(await decodeBackup(twice), at), twice);
});

test("a large ledger round-trips exactly", async () => {
  const p = full();
  for (let i = 0; i < 5000; i++) p.tx.push({ id: "bulk" + i, m: "Shop " + (i % 97) + " नेपाल 🙂", amt: (i * 137 % 100000) / 100, dir: i % 3 ? "debit" : "credit",
    src: i % 2 ? "esewa" : "nabil", ch: "Manual", at: new Date(Date.UTC(2026, 0, 1) + i * 3600000).toISOString(), to: null, cat: null, rem: null, auto: null, raw: null, capture: [] });
  assert.deepEqual(await decodeBackup(await encodeBackup(p)), p);
});

test("unknown fields in a file are dropped and cannot reach the prototype", async () => {
  const p = full() as unknown as { sources: Record<string, unknown>[]; tx: Record<string, unknown>[]; goals: Record<string, unknown>[]; prefs: Record<string, unknown> };
  p.sources[0].isAdmin = true; p.tx[0].off = 99; p.goals[0].hacked = "yes"; p.prefs.screen = "settings"; p.prefs.locked = false;
  const text = (await encodeBackup(p as unknown as Pouch)).replace('"data":{', '"data":{"__proto__":{"polluted":true},');
  const resigned = JSON.parse(text);
  const restored = await decodeBackup(await encodeBackup(resigned.data));
  assert.deepEqual(restored, full());
  assert.equal(({} as Record<string, unknown>).polluted, undefined);
});

test("format, envelope and encoding edge cases", async () => {
  const good = await encodeBackup(pouch());
  assert.deepEqual(await decodeBackup("﻿" + good), pouch(), "a byte-order mark from an editor is tolerated");
  const upper = JSON.parse(good); upper.checksum = upper.checksum.toUpperCase();
  assert.deepEqual(await decodeBackup(JSON.stringify(upper)), pouch(), "checksum case doesn't matter");
  assert.deepEqual(await decodeBackup(JSON.stringify(JSON.parse(good), null, 2)), pouch(), "re-indented by a file viewer");
  for (const format of [0, -1, 1.5, "1", null]) assert.equal(await problem(await edit(f => { f.format = format; })), "notThaili", String(format));
  assert.equal(await problem(await edit(f => { delete (f as Record<string, unknown>).data; })), "notThaili");
  assert.equal(await problem(await edit(f => { f.checksum = 42; })), "notThaili");
  assert.equal(await problem("[]"), "notThaili");
  assert.equal(await problem('"thaili"'), "notThaili");
  assert.equal(await problem(""), "notJson");
  for (let cut = 1; cut < good.length; cut += Math.ceil(good.length / 40)) assert.equal(await problem(good.slice(0, cut)), "notJson", "truncated at " + cut);
  await assert.rejects(decodeBackup(good, 100), (e: unknown) => e instanceof BackupError && e.problem === "tooLarge");
});

test("amounts and settings outside what the app can represent are refused", async () => {
  assert.equal(await problem(await resigned(p => { p.tx[0].amt = MAX_RUPEES * 10; })), "invalid");
  assert.equal(await problem(await resigned(p => { p.sources[0].opening = -MAX_RUPEES * 10; })), "invalid");
  assert.equal(await problem(await resigned(p => { p.goals[0].target = -1; })), "invalid");
  assert.equal(await problem(await resigned(p => { p.prefs.saveTarget = -10; })), "invalid");
  assert.equal(await problem(await resigned(p => { p.prefs.expenseGoalMode = "percent"; p.prefs.expenseGoalValue = 250; })), "invalid");
  assert.equal(await problem(await resigned(p => { (p.prefs as { expenseGoalMode: string }).expenseGoalMode = "vibes"; })), "invalid");
  assert.equal(await problem(await resigned(p => { p.sources[0].key = ""; p.tx = []; })), "invalid");
  // 1e400 parses to Infinity, which JSON.stringify writes back as null.
  const infinite = (await encodeBackup(pouch())).replace('"amt":100.5', '"amt":1e400');
  assert.ok(["damaged", "invalid"].includes((await problem(infinite))!));
  // Negative opening balances are real (overdrafts, credit) and must restore.
  assert.equal((await decodeBackup(await resigned(p => { p.sources[0].opening = -500; }))).sources[0].opening, -500);
});

test("exportBackup refuses to produce a file that would not restore", async () => {
  await assert.rejects(exportBackup({ ...pouch(), sources: [], tx: [] }), (e: unknown) => e instanceof BackupError && e.problem === "empty");
  await assert.rejects(exportBackup({ ...pouch(), tx: [{ ...pouch().tx[0], src: "gone" }] }), (e: unknown) => e instanceof BackupError && e.problem === "invalid");
});

// Deterministic fuzz: random structural damage to a re-signed file must either be refused with a BackupError or
// restore to a ledger whose invariants hold. Nothing else (TypeError, RangeError, a half-valid pouch) may escape.
test("randomly damaged files are refused cleanly or restore to a consistent ledger", async () => {
  let seed = 20261211;
  const rand = (n: number) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  const junk = [null, true, 0, -1, 1e308, "", "x", [], {}, [1], { a: 1 }, "2026-13-45", "nabil", "transfer", "__proto__"];
  const paths = (value: unknown, path: (string | number)[] = [], out: (string | number)[][] = []) => {
    out.push(path);
    if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) paths(v, [...path, Array.isArray(value) ? Number(k) : k], out);
    return out;
  };
  for (let round = 0; round < 400; round++) {
    const data = JSON.parse(JSON.stringify(full())) as Record<string, unknown>;
    const all = paths(data).filter(p => p.length);
    for (let edits = 1 + rand(3); edits > 0; edits--) {
      const path = all[rand(all.length)];
      let parent = data as Record<string | number, unknown>;
      for (const key of path.slice(0, -1)) parent = parent?.[key] as Record<string | number, unknown>;
      if (!parent || typeof parent !== "object") continue;
      const last = path[path.length - 1];
      if (rand(4) === 0) delete parent[last]; else parent[last] = junk[rand(junk.length)];
    }
    let restored: Pouch;
    try { restored = await decodeBackup(await encodeBackup(data as unknown as Pouch)); }
    catch (e) { assert.ok(e instanceof BackupError, "round " + round + ": " + String(e)); continue; }
    const keys = new Set(restored.sources.map(s => s.key));
    assert.ok(restored.sources.length > 0);
    for (const t of restored.tx) {
      assert.ok(keys.has(t.src) && (t.to == null || keys.has(t.to)), "round " + round);
      assert.ok(Number.isFinite(t.amt) && t.amt >= 0 && t.amt <= MAX_RUPEES, "round " + round);
      assert.ok(Number.isFinite(Date.parse(t.at)), "round " + round);
    }
  }
});
