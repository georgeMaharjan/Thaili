import { isScreen } from "./routes";
import { App as CapApp } from "@capacitor/app";
import { SystemBars, SystemBarsStyle } from "@capacitor/core";
import React from "react";
import type { AppState, StatePatch } from "../application/state";
import { TransactionCommands } from "../features/transactions/commands";
import { createAppViewModel } from "../features/view-model";
import { AuthenticationSession, authenticationMessage } from "../lib/authentication";
import { authenticate, distribution, installedApps, openStore, installUpdate as installUpdateApk, isDevice, permStatus, readNotifications, readSms, readSmsSenders, requestSms, openAppSettings, resetDeviceData, saveFile, setCapture } from "../lib/device";
import { BackupError, backupName, decodeBackup, exportBackup, MAX_BACKUP_BYTES } from "../lib/backup";
import { bsOf, daysInBsMonth, npDigits } from "../lib/bs";
import { accountBalances, monthlyBudget, spendLimit } from "../lib/finance";
import { planAlerts } from "../lib/money-alerts";
import { hydrated, snapshot } from "../lib/pouch";
import { rememberMoneyPackages } from "../lib/money-apps";
import { TABS, backDismissal, gate, needsReview, nextStack } from "../lib/nav";
import { captureNotifications, syncDailyReviewReminder, syncMoneyAlerts } from "../lib/notifications";
import { SMS_HISTORY_MS } from "../lib/sms";
import { checkForUpdate, releaseNotes } from "../lib/update";
import { initializeStore, load, mergeIncoming, save, subscribeStore } from "../lib/store";
import { CalendarClock } from "./calendar-clock";
import { CaptureCoordinator, captureConfiguration } from "./capture";
import { SRC_KINDS, newId } from "./config";
import { MoneyAppDiscovery } from "./discovery";
import { createAppLifecycle } from "./runtime";
import { initialState } from "./state";

export class AppController extends React.Component<Record<string, never>, AppState> {
  root: HTMLDivElement | null = null;
  shownScreen = "";
  anim = "";
  popping = false;
  private disposed = false;
  private startup = 0;
  saving = false;
  pendingOpen: { open: string; at: number } | null = null;
  smsSenderGeneration = 0;
  _t?: ReturnType<typeof setTimeout>;
  _s?: ReturnType<typeof setTimeout>;
  storeSub?: () => void;
  lifecycle = createAppLifecycle();
  state = initialState();
  transactions = new TransactionCommands({ snapshot: () => this.state, commit: (update, done) => this.patch(update, done), message: (text, undo) => this.flash(text, undo) });
  creatingGoal = false;
  adding = false;
  patch: import("./state").StateWriter = (update, done) => {
    if (this.disposed) { done?.(); return; }
    this.setState(state => ({ ...state, ...(typeof update === "function" ? update(state) : update) }), done);
  };
  private createCapture = () => new CaptureCoordinator({
    snapshot: () => this.state,
    commit: update => new Promise<void>(done => this.patch(update, done)),
    apps: () => this.appDiscovery,
    readSms, readNotifications, message: text => this.flash(text), now: Date.now, newId,
  });
  capture = this.createCapture();
  queueCapture = () => this.capture.queue();
  catchUpSms = (manual = false) => this.capture.catchUp(manual);
  syncCapture() {
    const s = this.state;
    const sources = rememberMoneyPackages(s.sources, s.moneyApps);
    if (sources !== s.sources) this.patch({ sources });
    void setCapture(captureConfiguration({ ...s, sources }));
  }
  /** Budget, weekly and bill notifications follow the ledger; see money-alerts.ts. */
  syncAlerts() {
    const s = this.state, today = new Date(), now = bsOf(today);
    const budget = monthlyBudget(s.tx, now, daysInBsMonth(now.y, now.m), s.saveTarget);
    const alerts = planAlerts({ tx: s.tx, today, limit: spendLimit(s, budget), spent: budget.spent, np: s.lang === "NP" });
    void syncMoneyAlerts(s.notifMode !== "Off", alerts).catch(console.warn);
  }
  openFromNotification = (o: { open: string; at: number }) => {
    if (!this.state.loaded) { this.pendingOpen = o; return; }
    if (o.open === "weekly" || o.open === "insights") { this.go("insights", { range: o.open === "weekly" ? "Weekly" : "Monthly" }); return; }
    if (o.open === "daily-review") {
      void Promise.resolve(this.catchUpSms()).then(() => {
        const hasReview = this.state.tx.some(t => needsReview(t, Date.now()));
        this.go(hasReview ? "txns" : "insights", hasReview ? {
          txCategories: [], txSources: [], txSpending: "all",
          txQuery: "", txRange: "month", txFrom: null, txTo: null
        } : undefined);
      });
      return;
    }
    Promise.resolve(this.catchUpSms()).then(() => {
      const matches = this.state.tx.filter(x => Math.abs(Date.parse(x.at) - o.at) <= 180000);
      if (matches.length === 1) {
        this.openDetail(matches[0].id, "home");
        return;
      }
      // A money-capture notification can represent income, a transfer, or an
      // already-filed spend. Don't send those to Needs review when identity is
      // ambiguous or catch-up has not produced a matching row yet.
      this.go("txns", {
        txCategories: [], txSources: [], txSpending: "all",
        txQuery: "", txRange: "month", txFrom: null, txTo: null
      });
    });
  };
  stack: string[] = [];
  back = () => {
    const s = this.state;
    if (s.locked) return false;
    const dismissal = backDismissal(s);
    if (dismissal) { this.patch(dismissal as StatePatch); return true; }
    if (s.screen === "add" && (s.addEntry || s.addNote)) { this.patch({ discardAdd: true }); return true; }
    if (s.screen === "goal-new" && (s.goalName || s.goalAmt)) { this.patch({ discardGoal: true }); return true; }
    if (s.screen === "settings" && s.settingsFrom !== "settings") { this.go(s.settingsFrom || "home"); return true; }
    while (this.stack.length) {
      const to = this.stack.pop()!;
      if (to === "scan") continue; // back never re-enters the history import
      this.popping = true;
      this.go(to!);
      return true;
    }
    if (TABS.indexOf(s.screen) > 0) { this.go("home"); return true; }
    return false; // a root: let Android background the app
  };
  onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !e.defaultPrevented) { e.preventDefault(); this.back(); } };
  scrollPositions = new Map<string, number[]>();
  getSnapshotBeforeUpdate(_: Record<string, never>, prev: AppState) {
    if (prev.screen !== this.state.screen) this.scrollPositions.set(prev.screen,
      Array.from(this.root?.querySelectorAll<HTMLElement>(".scr .overflow-auto, .scr .overflow-y-auto") || []).map(el => el.scrollTop));
    return null;
  }
  paintBars = () => {
    if (isDevice) SystemBars.setStyle({ style: this.state.theme === "dark" ? SystemBarsStyle.Dark : SystemBarsStyle.Light });
  };
  /** Asks GitHub Releases for a newer APK. Quiet on launch; a manual check always answers.
   * The Google Play build never checks GitHub (Play policy): a manual check opens the Play listing instead. */
  checkUpdate = async (manual = false) => {
    const np = this.state.lang === "NP";
    if (!isDevice) { if (manual) this.flash(np ? "अपडेट Android एपमा मात्र जाँचिन्छ" : "Updates are checked in the Android app"); return; }
    try {
      const store = await distribution();
      if (store !== this.state.store) this.patch({ store });
      if (store === "play") {
        if (!this.state.appVersion) this.patch({ appVersion: (await CapApp.getInfo()).version });
        if (manual) await openStore();
        return;
      }
      const version = this.state.appVersion || (await CapApp.getInfo()).version;
      const update = await checkForUpdate(version);
      this.patch({ appVersion: version, update });
      if (update) this.flash(np ? "थैली " + update.version + " आयो — सेटिङबाट अपडेट गर्नुहोस्" : "Thaili " + update.version + " is available — update from Settings");
      else if (manual) this.flash(np ? "थैली " + version + " नै नयाँ संस्करण हो" : "Thaili " + version + " is the latest version");
    } catch (e) {
      console.warn("[thaili] update check failed", e);
      if (manual) this.flash(np ? "अपडेट जाँच्न सकिएन। इन्टरनेट जाँचेर फेरि प्रयास गर्नुहोस्।" : "Couldn't check for updates. Check your connection and try again.");
    }
  };
  /** After an update, shows that version's release notes once. A fresh install (setup not done) just records the version. */
  showWhatsNew = async () => {
    if (!isDevice) return;
    const KEY = "thaili-seen-version";
    try {
      const version = this.state.appVersion || (await CapApp.getInfo()).version;
      const seen = localStorage.getItem(KEY);
      if (seen === version) return;
      if (!this.state.setupComplete) { localStorage.setItem(KEY, version); return; }
      const notes = await releaseNotes(version);
      localStorage.setItem(KEY, version); // only once the notes arrived; offline launches try again
      if (notes) this.patch({ whatsNew: { version, notes } });
    } catch (e) { console.warn("[thaili] release notes failed", e); }
  };
  installUpdate = async () => {
    const np = this.state.lang === "NP";
    const update = this.state.update;
    if (this.state.store === "play") { void openStore().catch(console.warn); return; }
    if (!update || this.state.updateBusy) return;
    this.patch({ updateBusy: true });
    try {
      await installUpdateApk(update.url);
    } catch (error) {
      console.warn("[thaili] update install handoff failed", error);
      this.flash(np
        ? "अपडेट डाउनलोड वा खोल्न सकिएन। अनुमति र इन्टरनेट जाँचेर फेरि प्रयास गर्नुहोस्।"
        : "Couldn't download the update. Check install permission and your connection, then try again.");
    } finally {
      this.patch({ updateBusy: false });
    }
  };
  /** Saves everything to a file the user places outside the app, so it survives an uninstall. */
  exportData = async () => {
    const np = this.state.lang === "NP";
    if (!isDevice) { this.flash(np ? "निर्यात Android एपमा मात्र हुन्छ" : "Export works in the Android app"); return; }
    let text: string;
    try { text = await exportBackup(snapshot(this.state)); }
    catch (e) {
      // The file would not restore: never hand the user a backup that can't be read back.
      console.error("[thaili] export failed its restore check", e);
      this.flash(np ? "ब्याकअप जाँचमा असफल भयो, त्यसैले फाइल बनाइएन। कृपया समस्या रिपोर्ट गर्नुहोस्।" : "The backup failed its restore check, so no file was saved. Please report this problem.");
      return;
    }
    try {
      if (await saveFile(backupName(), text))
        this.flash(np ? "सबै डेटा फाइलमा सुरक्षित भयो" : "All data saved to the backup file");
    } catch (e) {
      console.error("[thaili] export failed", e);
      this.flash(np ? "फाइल सुरक्षित गर्न सकिएन। फेरि प्रयास गर्नुहोस्।" : "Couldn't save the backup file. Try again.");
    }
  };
  /** Clears the saved pouch and returns the app to first-run setup. */
  resetData = async () => {
    const current = this.state;
    const result = await this.auth("Reset all Thaili data");
    if (!result.ok) {
      this.flash(result.reason === "cancelled" ? "Data was not reset" : "Could not verify your identity. Data was not reset.");
      return;
    }
    try { await resetDeviceData(); }
    catch (error) {
      console.error("[thaili] could not clear retained notification data", error);
      this.flash("Could not erase all saved data. Nothing was reset.");
      return;
    }
    const fresh = initialState();
    this.stack = [];
    this.capture.dispose(); this.capture = this.createCapture();
    this.discovery.dispose(); this.discovery = this.createDiscovery();
    captureNotifications(false);
    this.patch({ ...fresh, loaded: true, splash: false, screen: "welcome", storageStatus: current.storageStatus,
      theme: current.theme, lang: current.lang, density: current.density, perms: current.perms,
      appVersion: current.appVersion, update: current.update, moneyApps: current.moneyApps,
      resetDataOpen: false, toast: current.lang === "NP" ? "सबै डेटा मेटाइयो" : "All Thaili data was reset" });
  };
  private importing = false;
  /** Restores a backup into a fresh install only; it never replaces data already on this phone. */
  importData = async (file: Blob | undefined) => {
    const s = this.state, np = s.lang === "NP";
    if (!file || this.importing) return;
    if (!s.loaded) return; // the saved ledger hasn't been read yet; restoring now could race it
    if (s.setupComplete) { this.flash(np ? "यो फोनमा पहिले नै डेटा छ" : "This phone already has Thaili data, so nothing was restored"); return; }
    this.importing = true;
    try {
      if (file.size > MAX_BACKUP_BYTES) throw new BackupError("tooLarge");
      const pouch = await decodeBackup(await file.text());
      // The state may have moved on while the file was read (setup finished, data reset or loaded).
      if (this.state.setupComplete) { this.flash(np ? "यो फोनमा पहिले नै डेटा छ" : "This phone already has Thaili data, so nothing was restored"); return; }
      this.stack = [];
      this.applySavedPouch(hydrated(pouch), true, () => {
        this.flash(np ? npDigits(pouch.tx.length) + " कारोबार र " + npDigits(pouch.sources.length) + " खाता फिर्ता आए" : "Restored " + pouch.tx.length + " transactions and " + pouch.sources.length + " accounts");
      });
    } catch (e) {
      console.warn("[thaili] import rejected", e);
      const problem = e instanceof BackupError ? e.problem : "notJson";
      this.flash({
        notJson: np ? "यो फाइल पढ्न सकिएन" : "That file can't be read",
        notThaili: np ? "यो थैलीको ब्याकअप फाइल होइन" : "That isn't a Thaili backup file",
        newer: np ? "यो ब्याकअप नयाँ थैलीबाट हो। पहिले एप अपडेट गर्नुहोस्।" : "This backup is from a newer Thaili. Update the app first.",
        damaged: np ? "ब्याकअप फाइल बिग्रिएको वा बदलिएको छ" : "The backup file is damaged or was changed",
        invalid: np ? "ब्याकअपको डेटा मिलेन" : "The backup's data doesn't check out",
        empty: np ? "ब्याकअपमा कुनै खाता छैन" : "The backup has no accounts in it",
        tooLarge: np ? "यो फाइल थैली ब्याकअपको लागि धेरै ठूलो छ" : "That file is too large to be a Thaili backup",
      }[problem]);
    } finally {
      this.importing = false;
    }
  };
  requestSmsPermission = async () => {
    const np = this.state.lang === "NP";
    if (!isDevice) { this.flash(np ? "SMS अनुमति Android फोनमा दिनुहोस्" : "Grant SMS permission on your Android phone"); return; }
    try {
      const permissions = await requestSms();
      this.patch(state => ({ perms: [permissions.sms, permissions.notifications],
        ...(permissions.sms ? { smsSince: Math.min(state.smsSince ?? Date.now(), Date.now() - SMS_HISTORY_MS) } : {}) }));
      this.flash(permissions.sms
        ? (np ? "SMS अनुमति चालु छ। बैंक र प्रेषक छान्नुहोस्।" : "SMS permission is on. Choose banks and sender IDs.")
        : (np ? "SMS अनुमति बन्द छ। Android सेटिङ → अनुमति → SMS बाट चालु गर्न सकिन्छ।" : "SMS permission is off. Use Android app settings → Permissions → SMS if the dialog no longer appears."));
    } catch { this.flash(np ? "SMS अनुमति जाँच्न सकिएन" : "Could not check SMS permission"); }
  };
  openSmsPermission = () => this.state.perms[0] ? void openAppSettings() : void this.requestSmsPermission();
  refreshPerms = () => permStatus().then(p => this.patch({ perms: [p.sms, p.notifications] }));
  refreshSmsSenders = async () => {
    const generation = (this.smsSenderGeneration || 0) + 1;
    this.smsSenderGeneration = generation;
    if (!isDevice || !this.state.perms[0]) {
      this.patch({ smsSenderCandidates: [], smsSenderScan: "ready" });
      return;
    }
    this.patch({ smsSenderScan: "loading" });
    try {
      const candidates = await readSmsSenders(Date.now() - SMS_HISTORY_MS);
      if (this.disposed || generation !== this.smsSenderGeneration) return;
      this.patch({ smsSenderCandidates: [...new Set(candidates.map(sender => sender.trim()).filter(Boolean))], smsSenderScan: "ready" });
    } catch {
      if (!this.disposed && generation === this.smsSenderGeneration) this.patch({ smsSenderScan: "error" });
    }
  };
  authentication = new AuthenticationSession(authenticate, () => document.visibilityState === "visible",
    active => this.patch({ unlockBusy: active }));
  get authing() { return this.authentication.active; }
  auth = (title: string) => this.authentication.run(title);
  unlock = () => {
    if (this.authing || document.visibilityState !== "visible") return;
    this.patch({ unlockError: null });
    this.auth("Unlock Thaili").then(r => {
      if (r.ok) this.patch({ locked: false, unlockError: null });
      else this.patch({ unlockError: authenticationMessage(r.reason) });
    });
  };
  onVisible = () => {
    if (document.visibilityState === "hidden") {
      if (this.state.appLock && !this.authing) this.patch({ locked: true });
      return;
    }
    if (this.state.locked && !this.authing) this.unlock();
    this.refreshCalendar();
    this.refreshPerms();
    void this.discovery.refresh(true);
    this.catchUpSms();
  };
  calendar = new CalendarClock(() => this.state, (update, done) => this.patch(update, done));
  refreshCalendar = () => this.calendar.refresh();
  private createDiscovery = () => new MoneyAppDiscovery({
    snapshot: () => this.state, commit: (update, done) => this.patch(update, done),
    navigate: (screen, patch) => this.go(screen, patch), supported: isDevice,
    installed: installedApps, senders: readSmsSenders, history: readSms, now: Date.now,
    message: text => this.flash(text),
  });
  discovery = this.createDiscovery();
  get appDiscovery() { return this.discovery.promise; }
  startDetection = (from = "setup") => { void this.discovery.scan(from); };
  confirmDetection = () => { void this.discovery.confirm(); };
  cancelDetection = () => this.discovery.cancel();
  componentDidMount() {
    this.disposed = false;
    this.saving = false;
    const startup = ++this.startup;
    this.capture.dispose(); this.capture = this.createCapture();
    this.discovery.dispose(); this.discovery = this.createDiscovery();
    this.lifecycle.dispose(); this.lifecycle = createAppLifecycle();
    this.refreshCalendar();
    this.lifecycle.start({
      visible: this.onVisible, key: this.onKey, open: this.openFromNotification, money: this.queueCapture,
      back: () => { if (!this.back()) void CapApp.minimizeApp(); },
    });
    captureNotifications(false).catch(console.warn); // cancel reminders from previous versions
    this.paintBars();
    this._s = setTimeout(() => this.patch({ splash: false }), 2200); // let the mark finish drawing
    this.refreshPerms();
    void this.checkUpdate();
    this.discovery.refresh().catch(() => { }); // Setup offers a retry if discovery fails.
    this.storeSub = subscribeStore((storageStatus, pouch) => {
      this.patch({ storageStatus });
      if (pouch) this.applySavedPouch(pouch, false);
    });
    load().then(d => {
      if (this.disposed || startup !== this.startup) return;
      const ready = async () => {
        if (this.disposed || startup !== this.startup) return;
        const initial = this.state;
        try {
          await initializeStore(initial);
          if (this.disposed || startup !== this.startup) return;
          this.saving = true;
          save(initial, this.state);
        } catch (e) {
          console.error("[thaili] local initialization failed", e);
          this.flash("Unable to save on this phone. Check available storage and reopen Thaili.");
          return;
        }
        captureNotifications(this.state.notifMode !== "Off");
        if (this.state.locked && document.visibilityState === "visible") this.unlock();
        if (this.pendingOpen) { this.openFromNotification(this.pendingOpen); this.pendingOpen = null; }
        else this.catchUpSms();
      };
      if (d) this.applySavedPouch(d, true, ready);
      else this.patch({ loaded: true }, ready);
    }).catch((e: unknown) => {
      if (this.disposed || startup !== this.startup) return;
      // A disk read failure must never replace an existing pouch with an empty one.
      console.error("[thaili] local load failed", e);
      this.patch({ loaded: true });
      this.flash("Unable to open saved data on this phone. Reopen Thaili to try again.");
    });
  }
  applySavedPouch(d: import("../lib/store").IncomingPouch, opening: boolean, done?: () => void) {
    if (!opening) d = mergeIncoming(d, this.state);
    const complete = d.prefs.setupComplete ?? !!d.sources.length;
    const screen = complete ? "home" : d.user ? (d.sources.length ? "source" : "permission") : "welcome";
    const patch: StatePatch = Object.assign({}, d.prefs, {
      setupComplete: complete, user: d.user, sources: rememberMoneyPackages(d.sources, this.state.moneyApps), roles: d.roles,
      tx: d.tx, rules: d.rules, goals: d.goals,
    });
    if (opening) Object.assign(patch, { loaded: true, locked: !!d.prefs.appLock, screen });
    // Returning cloud-only installs are restored in the background after local startup.
    else if (complete && !this.state.setupComplete && !this.state.user) {
      Object.assign(patch, { screen, locked: !!d.prefs.appLock });
      this.stack = [];
    }
    if (!d.sources.some(x => x.key === this.state.srcKey)) patch.srcKey = d.sources[0]?.key || null;
    if (!d.sources.some(x => x.key === this.state.addSrc)) patch.addSrc = d.sources[0]?.key || "cash";
    this.patch(patch, () => {
      done?.();
      if (!opening) {
        this.catchUpSms();
      }
    });
  }
  componentDidUpdate(_: Record<string, never>, prev: AppState) {
    // Setup stays in memory until the user finishes the baseline step. A half-finished
    // setup must not become a saved ledger that blocks restoring a backup.
    if (this.saving && prev.loaded && this.state.setupComplete) save(prev, this.state);
    const n = this.state;
    if (n.loaded && (prev.sources !== n.sources || prev.smsBanks !== n.smsBanks || prev.smsSenders !== n.smsSenders || prev.rules !== n.rules || prev.notifMode !== n.notifMode || prev.moneyApps !== n.moneyApps || prev.setupComplete !== n.setupComplete || !prev.loaded)) this.syncCapture();
    if (n.loaded && (prev.notifMode !== n.notifMode || prev.setupComplete !== n.setupComplete || !prev.loaded)) {
      const ask = prev.loaded && !prev.setupComplete && n.setupComplete;
      void syncDailyReviewReminder(n.setupComplete && n.notifMode !== "Off", ask, n.lang).catch(console.warn);
    }
    if (n.loaded && !prev.loaded) void this.showWhatsNew();
    if (n.loaded && n.setupComplete && (!prev.setupComplete || !prev.loaded || prev.tx !== n.tx || prev.notifMode !== n.notifMode || prev.lang !== n.lang || prev.calendarDay !== n.calendarDay)) this.syncAlerts();
    if (n.loaded && n.setupComplete && (!prev.setupComplete || prev.captureStartAt !== n.captureStartAt || prev.smsBanks !== n.smsBanks || prev.smsSenders !== n.smsSenders || (!prev.perms[0] && n.perms[0]))) void this.catchUpSms().catch(console.warn);
    if (n.screen === "bank-sms" && (prev.screen !== n.screen || (!prev.perms[0] && n.perms[0]))) void this.refreshSmsSenders();
    if (prev.theme !== this.state.theme) this.paintBars();
    const to = this.state.screen;
    if (prev.screen === to) return;
    const positions = this.scrollPositions.get(to) || [];
    Array.from(this.root?.querySelectorAll<HTMLElement>(".scr .overflow-auto, .scr .overflow-y-auto") || []).forEach((el, i) => { el.scrollTop = positions[i] || 0; });
    // Every road to Home passes the register gate.
    if (gate(to, !!n.user) !== to) {
      this.stack = []; this.popping = true; // nothing to go back to: back leaves the app
      this.patch({ screen: "register", regThen: to, regName: "", regPhone: "" });
      return;
    }
    if (this.popping) { this.popping = false; return; }
    const tabs = to === "settings" && n.settingsFrom !== "settings" ? TABS.filter(tab => tab !== "settings") : TABS;
    this.stack = nextStack(this.stack, prev.screen, to, tabs);
  }
  componentWillUnmount() { this.disposed = true; this.startup++; this.capture.dispose(); this.calendar.dispose(); this.discovery.dispose(); this.storeSub?.(); this.lifecycle.dispose(); clearTimeout(this._t); clearTimeout(this._s); }
  startSetup() {
    if (this.state.user) this.go("permission");
    else this.go("register", { regThen: "permission", regName: "", regPhone: "" });
  }
  flash(msg: string, undoState?: StatePatch) {
    clearTimeout(this._t);
    this._t = setTimeout(() => this.patch({ toast: null, undoState: null }), 3800);
    this.patch({ toast: msg, undoState: undoState || null });
  }
  go(screen: string, extra?: StatePatch) { if (!isScreen(screen)) throw new Error("Unknown screen: " + screen); clearTimeout(this._t); this.patch(Object.assign({ screen: screen, toast: null, undoState: null, calOpen: false, filtersOpen: false, ruleEdit: null }, extra)); }
  openDetail(id: string | null, from: import("./routes").Screen, raw = false, edit = false) {
    this.go("detail", { detailId: id, from: from, rawOpen: !!raw, editing: !!edit, remarkDraft: null });
  }
  moveGoal(i: number, dir: number) {
    const j = i + dir;
    const prev = this.state.goals;
    if (j < 0 || j >= prev.length) return;
    const next = prev.slice();
    next[i] = prev[j]; next[j] = prev[i];
    this.patch({ goals: next });
    this.flash(next[j].name + " moved to #" + (j + 1), { goals: prev });
  }
  editSource(key: string | null) {
    const x = this.state.sources.filter(y => y.key === key)[0];
    if (!x) return;
    const kind = SRC_KINDS.filter(k => k.type === x.type)[0] || SRC_KINDS[2];
    const currentBalance = accountBalances(this.state.sources, this.state.tx)[x.key] ?? x.opening;
    this.go("src-new", {
      editSrcKey: key, srcNewFrom: this.state.screen,
      newSrcKind: kind.key, newSrcName: x.base || x.name, newSrcColor: x.dot, newSrcAmt: String(currentBalance),
      newSrcAcct: x.acct ? x.acct.slice(-4) : "", newSrcField: kind.key === "manual" ? "amt" : (x.acct ? "amt" : "acct"),
      newSrcRole: this.state.roles[key || ""] || "savings"
    });
  }
  renderVals() { return createAppViewModel(this); }
}
