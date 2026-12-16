import type { OnboardingScreenModel as V } from "../features/onboarding/screen-model";
import { Sheet } from "@/components/sheet";
// First run: welcome → register → SMS permission → app scan → accounts → 90-day history → categories.
import { Btn,CARD,Cta,Icon,IconBtn,P,PersonFields,SUB,Seg,StepHead,Stepper,Toggle,TopBar,cx } from "@/components/ui";

const PAGE = "flex flex-1 flex-col px-5 pt-4 pb-8";
// Setup steps: the content scrolls (with a visible scrollbar) and the actions stay pinned to the bottom,
// so large system font sizes can't push the buttons off screen.
const FRAME = "flex min-h-0 flex-1 flex-col pb-6";
const BODY = "scroll-visible flex min-h-0 flex-1 flex-col overflow-y-auto px-5 pt-4 pb-4";
const FOOT = "flex flex-none flex-col gap-2 px-5 pt-3";
const ROW = "flex items-center justify-between gap-3 rounded-2xl border bg-surface px-4";

// One stroke along the mark's line art; the splash reveals the mark by drawing it.
const MARK_D = "M215.0,289.0 L224.0,281.0 L232.0,265.0 L234.0,241.0 L229.0,219.0 L210.0,187.0 L178.0,147.0 L176.0,139.0 L178.0,115.0 L162.0,117.0 L160.0,113.0 L152.0,111.0 L112.0,107.0 L106.0,88.0 L68.0,48.0 L60.0,34.0 L60.0,22.0 L66.0,14.0 L80.0,8.0 L108.0,10.0 L156.0,36.0 L178.0,40.0 L204.0,22.0 L217.0,19.0 L230.0,22.0 L236.0,32.0 L231.0,53.0 L217.0,69.0 L193.0,89.0 L181.0,107.0 L179.0,115.0 L190.0,112.0 L203.0,113.0 L215.0,118.0 L217.0,124.0 L209.0,135.0 L202.0,133.0 L172.0,97.0 L169.0,89.0 L169.0,66.0 L178.0,41.0 L162.0,119.0 L134.0,126.0 L110.0,127.0 L112.0,111.0 L110.0,105.0 L87.0,110.0 L83.0,116.0 L85.0,121.0 L102.0,128.0 L108.0,126.0 L102.0,129.0 L101.0,133.0 L56.0,176.0 L33.0,207.0 L13.0,253.0 L10.0,293.0 L16.0,320.0 L32.0,349.0 L63.0,376.0 L96.0,391.0 L127.0,398.0 L172.0,399.0 L211.0,392.0 L251.0,372.0 L269.0,353.0 L280.0,332.0 L287.0,307.0 L287.0,267.0 L278.0,236.0 L264.0,207.0 L243.0,176.0 L210.0,141.0 L209.0,136.0";

// Shown while the pouch loads (and at least as long as the draw-in).
export function Splash() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-8">
      <svg viewBox="0 0 298 409" width="130" height="179" className="block flex-none" aria-label="Thaili">
        <defs>
          <mask id="th-shape"><image href="./thaili-mark-line.png" width="298" height="409" /></mask>
          <mask id="th-reveal">
            <path d={MARK_D} className="thaili-draw" fill="none" stroke="#fff" strokeWidth="46" strokeLinecap="round" strokeLinejoin="round" pathLength="1" strokeDasharray="1" />
          </mask>
        </defs>
        <g mask="url(#th-reveal)"><rect width="298" height="409" mask="url(#th-shape)" className="fill-brand" /></g>
      </svg>
      <div className="thaili-rise flex items-baseline gap-3">
        <span className="font-display text-[44px] font-bold leading-none tracking-[-0.02em]">Thaili</span>
        <span className="font-display text-[24px] font-medium leading-none text-ink-3">थैली</span>
      </div>
    </div>
  );
}

export function Welcome({ v }: { v: V }) {
  const lang = [
    { label: "EN", tap: v.setEn, bg: v.enBg, fg: v.enFg, shadow: v.enSh },
    { label: "नेपाली", tap: v.setNp, bg: v.npBg, fg: v.npFg, shadow: v.npSh },
  ];
  const chips = [
    { label: v.t.w1, icon: <><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 7.5-2M4 4l16 16" /></> },
    { label: v.t.w2, icon: <path d="M4 5h16v11H9l-5 4z" /> },
    { label: v.t.w3, icon: <><rect x="7" y="3" width="10" height="18" rx="2" /><path d="M11 17h2" /></> },
  ];
  return (
    <div className={cx(FRAME, "pt-1")}>
      <div className="flex flex-none justify-end px-6">
        <Seg items={lang} itemClass="rounded-[8px] px-4 py-3 text-[13px]" />
      </div>
      <div className="scroll-visible min-h-0 flex-1 overflow-y-auto px-6">
      <div className="flex min-h-full flex-col items-center justify-center gap-8 py-4">
        <div role="img" aria-label="Thaili" className="aspect-[298/409] h-[224px] max-h-[28vh] flex-none bg-brand [mask:url(/thaili-mark-line.png)_center/contain_no-repeat]" />
        <div className="thaili-intro flex flex-col items-center gap-3 text-center" style={{ animationDelay: "150ms" }}>
          <div className="flex items-baseline gap-3">
            <span className="font-display text-[52px] font-bold leading-none tracking-[-0.02em]">Thaili</span>
            <span className="font-display text-[28px] font-medium leading-none text-ink-3">थैली</span>
          </div>
          <div className="max-w-[310px] font-display text-[18px] font-medium leading-[1.4] text-balance text-ink-2">{v.t.tagline}</div>
        </div>
        <div className="thaili-intro flex flex-wrap justify-center gap-2" style={{ animationDelay: "330ms" }}>
          {chips.map(c => (
            <span key={c.label} className="flex h-[32px] items-center gap-1.5 whitespace-nowrap rounded-xl bg-surface-2 px-3 text-[13px] font-semibold text-ink-2">
              <Icon size={15} sw={2.1} className="text-brand">{c.icon}</Icon>{c.label}
            </span>
          ))}
        </div>
      </div>
      </div>
      <div className="thaili-intro flex flex-none flex-col gap-3 px-6 pt-3" style={{ animationDelay: "510ms" }}>
        <Btn onClick={v.toPermission}>{v.t.getStarted}</Btn>
        {/* After a reinstall: pick the file saved with Settings → Export all data. */}
        <label className="press flex min-h-[52px] cursor-pointer items-center justify-center rounded-2xl border border-line bg-surface px-6 text-center text-[15px] font-semibold text-ink">
          {v.restoreLabel}
          <input type="file" className="sr-only" onChange={v.restorePick} />
        </label>
      </div>
    </div>
  );
}

export function Permission({ v }: { v: V }) {
  return (
    <div className={FRAME}>
      <div className={cx(BODY, "gap-5")}>
      <StepHead v={v} onBack={v.obBack} step={v.t.step1} title={v.t.permTitle} sub={v.t.permSub} />
      <div className="flex flex-col gap-3">
        {v.perms.map((p, i: number) => (
          <button key={i} onClick={p.tap} className={cx(ROW, "border-line py-4")}>
            <div className="flex flex-col gap-0.5">
              <span className="text-[15px] font-semibold leading-[1.35]">{p.name}</span>
              <span className="text-[13px] leading-[1.5] text-ink-3">{p.detail}</span>
            </div>
            <Toggle t={p} />
          </button>
        ))}
      </div>
      <div className="rounded-2xl bg-tint-n px-4 py-4 text-[13px] leading-[1.6] text-ink-2">{v.permNote}</div>
      <button onClick={v.openPrivacy} className="min-h-[44px] text-left text-[14px] font-semibold text-action underline">{v.privacyTitle}</button>
      </div>
      <div className={FOOT}><Btn onClick={v.toDetect}>{v.permCta}</Btn></div>
    </div>
  );
}

export function Detect({ v }: { v: V }) {
  return (
    <div className={FRAME}>
      <div className={cx(BODY, "gap-4")}>
      <StepHead v={v} onBack={v.detectBack} step={v.detectStep} title={v.detectTitle} sub={v.detectSub} className="flex-none gap-2" />
      {v.detectScanning && (
        <div className="flex flex-1 flex-col justify-center gap-3">
          <div className="h-[6px] overflow-hidden rounded-[3px] bg-bar-track">
            <div className="h-full w-2/5 animate-[thaili-sweep_1.15s_ease-in-out_infinite] rounded-[3px] bg-action" />
          </div>
          <span className="text-[13px] text-ink-3">{v.detectProgress}</span>
        </div>
      )}
      {v.detectDone && (
          <div className="flex flex-col gap-3">
            {v.detectRows.map((d) => (
              <button key={d.key} onClick={d.tap} disabled={d.added} aria-pressed={d.added || d.justify === "flex-end"} className={cx(ROW, "py-4", d.added && "opacity-60")} style={{ borderColor: d.border }}>
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-[15px] font-semibold leading-[1.35]">{d.app}</span>
                  <span className="text-[13px] leading-[1.45] text-ink-3">{d.detail}</span>
                </div>
                {d.added ? <span className="flex-none text-[12px] font-semibold text-ink-3">{v.detectAddedLabel}</span> : <Toggle t={d} />}
              </button>
            ))}
          </div>
      )}
      </div>
      {v.detectDone && (
          <div className={FOOT}>
            {v.detectCanAdd && <Cta onClick={v.detectConfirm} bg={v.detectCtaBg} fg={v.detectCtaFg} className="p-4 text-[15px]">{v.detectCta}</Cta>}
            <Btn kind="secondary" onClick={v.detectRetry}>Scan again</Btn>
            <button onClick={v.detectSkip} className="p-1 text-center text-[13px] font-semibold text-ink-3">{v.detectSkipLabel}</button>
          </div>
      )}
      {(v.detectError || v.detectUnavailable) && (
        <div className={cx(FOOT, "gap-3")}>
          {v.detectError && <Btn onClick={v.detectRetry}>Try scanning again</Btn>}
          <Btn kind="secondary" onClick={v.detectManual}>Add accounts by hand</Btn>
          {v.detectAccounts && <button onClick={v.detectSkip} className="p-1 text-center text-[13px] font-semibold text-ink-3">{v.detectSkipLabel}</button>}
        </div>
      )}
    </div>
  );
}

export function Source({ v }: { v: V }) {
  return (
    <div className={FRAME}>
      <div className={cx(BODY, "gap-4")}>
      <StepHead v={v} onBack={v.obBack} step={v.t.step3} title={v.t.srcTitle} sub={v.t.srcSub} />
      <div className="flex flex-col gap-3">
        {v.setupSources.map((s, i: number) => (
          <button key={i} onClick={s.tap} className={cx(ROW, "press border-line py-4")}>
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="text-[15px] font-semibold leading-[1.35]">{s.name}</span>
              <span className="text-[13px] leading-[1.4] text-ink-3">{s.detail}</span>
              <span className="text-[13px] font-semibold leading-[1.4]" style={{ color: s.acctFg }}>{s.acct}</span>
            </div>
            <div className="flex flex-none flex-col items-end gap-0.5">
              <span className="font-display text-[15px] font-semibold tabular-nums" style={{ color: s.openFg }}>{s.opening}</span>
              <span className="text-[12px] text-ink-3">{s.openLabel}</span>
            </div>
          </button>
        ))}
        <button onClick={v.toSrcNew} className="press rounded-2xl border border-dashed border-bar-dim px-4 py-4 text-[14px] font-semibold text-ink-2">
          Add what the scan can&apos;t see
        </button>
      </div>
      </div>
      <div className={FOOT}><Cta onClick={v.setupNext} bg={v.setupCtaBg} fg={v.setupCtaFg} className="p-4 text-[15px]">{v.setupContinue}</Cta></div>
    </div>
  );
}

export function Scan({ v }: { v: V }) {
  return (
    <div className={FRAME}>
      <div className={cx(BODY, "gap-4")}>
      <StepHead v={v} onBack={v.obBack} step={v.t.step4} title={v.scanTitle} sub={v.scanSub} />
      <div className="flex flex-col gap-3">
        {v.scanGroups.map((g, i: number) => (
          <div key={i} className={cx(ROW, "border-line py-4")}>
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="text-[14px] font-semibold leading-[1.35]">{g.label}</span>
              <span className="text-[13px] leading-[1.4] text-ink-3">{g.meta}</span>
            </div>
            {g.tag && <span className="flex-none rounded-lg px-3 py-1 text-[13px] font-bold" style={{ background: g.tagBg, color: g.tagFg }}>{g.tag}</span>}
          </div>
        ))}
      </div>
      </div>
      <div className={FOOT}>
        <Btn onClick={v.toCats}>{v.scanCta}</Btn>
        <button onClick={v.scanSkipTap} className="-mb-3 p-3 text-center text-[13px] font-semibold text-ink-3">{v.scanSkip}</button>
      </div>
    </div>
  );
}

export function Cats({ v }: { v: V }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className={cx("scroll-visible", v.catsEdit ? "flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-5 pt-2 pb-3" : cx(PAGE, "min-h-0 gap-4 overflow-y-auto"))}>
      {v.catsEdit
        ? <TopBar onBack={v.obBack} title={v.t.categories} />
        : <StepHead v={v} onBack={v.obBack} step={v.catsStepLabel} title={v.t.catsTitle} sub={v.t.catsSub} className="flex-none gap-2" />}
      {v.catsEdit && <Seg items={v.catDirs} itemClass="flex-1 rounded-lg px-3 py-2 text-[13px]" />}
      {v.catsEdit && <div className="flex items-center gap-3"><input value={v.catsQuery} onChange={v.catsQueryType} aria-label="Search categories" placeholder="Search categories" className="min-h-[48px] min-w-0 flex-1 rounded-xl border border-line bg-surface px-4 text-[14px] outline-none focus:border-action" /><button type="button" onClick={() => v.catsAddOpenSet(true)} className="min-h-[48px] flex-none rounded-xl bg-action px-4 text-[14px] font-semibold text-on-action">Add</button></div>}
      {!v.catsEdit && <div className={cx(CARD, "flex flex-col gap-3 p-4")}>
        <Seg items={v.catDirs} itemClass="flex-1 rounded-lg px-3 py-2 text-[13px]" />
        <div className="flex items-center gap-2">
          <input value={v.newCatName} onChange={v.newCatType} aria-label="New category name"
            className="min-w-0 flex-1 rounded-xl border border-line bg-surface-2 px-4 py-3 text-[14px] text-ink outline-none" />
          <button onClick={v.addCustomCat} className="flex-none rounded-xl border border-line bg-surface-2 px-4 py-3 text-[13px] font-semibold" style={{ color: v.newCatFg }}>Add</button>
        </div>
        <span className="text-[12px] text-ink-3">Swipe an icon row to see more choices →</span>
      </div>}
      <div className={cx(CARD, "flex flex-col p-4")}>
        {v.catsEdit && <span className="mb-2 text-[12px] text-ink-3">Swipe an icon row to see more choices →</span>}
      <div className="flex flex-col">
          {v.catRows.map(r => (
            <div key={r.key} className="flex flex-col gap-1 border-b border-line py-2 last:border-b-0">
              <div className="flex min-h-[40px] items-center gap-2">
                <span aria-hidden="true" className="size-[12px] flex-none rounded-full" style={{backgroundColor:r.color}} />
                {r.on !== null && (
                  <button type="button" onClick={r.toggle} aria-pressed={r.on} aria-label={(r.on ? "Stop using " : "Use ") + r.label}
                    className={cx("press flex size-[24px] flex-none items-center justify-center rounded-full border-2", r.on ? "border-action bg-action text-on-action" : "border-bar-dim")}>
                    {r.on && <Icon d={P.check} size={14} sw={3} />}
                  </button>
                )}
                <input defaultValue={r.label} onBlur={r.rename} aria-label={"Rename " + r.label}
                  className={cx("min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-2 py-2 text-[14px] outline-none focus:border-line focus:bg-surface-2", r.on === false ? "text-ink-3" : "text-ink")} />
                {v.catsEdit && r.on && (
                  <button type="button" onClick={r.toggleEss} aria-label={r.label + ": " + (r.ess ? "essential" : "optional") + ", tap to switch"}
                    className={cx("press flex-none rounded-full px-3 py-1 text-[12px] font-semibold", r.ess ? "bg-tint-n text-navy" : "bg-tint-w text-warn-ink")}>
                    {r.ess ? "Essential" : "Optional"}
                  </button>
                )}
                <IconBtn d={P.trash} label={"Delete " + r.label} onClick={r.remove} className="flex-none text-ink-3" size={18} />
              </div>
              <div className="relative ml-5 min-w-0">
                <div className="flex min-w-0 items-center gap-1 overflow-x-auto pr-6"><span className="mr-1 text-[12px] text-ink-3">Icon</span>{r.icons.map(icon => <button key={icon.key} ref={el => { if (el && icon.selected) el.scrollIntoView({ block: "nearest", inline: "center" }); }} type="button" aria-label={r.label + " icon " + icon.label} aria-pressed={icon.selected} onClick={icon.tap}
                  className="flex size-[32px] flex-none items-center justify-center rounded-lg" style={{ color: r.color, background: icon.selected ? r.color + "20" : "transparent", boxShadow: icon.selected ? "inset 0 0 0 1.5px " + r.color : "none" }}><Icon d={icon.d} size={17} /></button>)}</div>
                <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 flex w-[32px] items-center justify-end bg-gradient-to-l from-surface via-surface/90 to-transparent pr-1 text-ink-3"><Icon d={P.next} size={15} /></span>
              </div>
              <div className="ml-5 flex items-center gap-1"><span className="mr-1 text-[12px] text-ink-3">Color</span>{r.colors.map(c => <button key={c.color} type="button" aria-label={r.label + " color " + c.color} aria-pressed={c.selected} onClick={c.tap} className="flex size-[28px] items-center justify-center rounded-full"><span className="size-[15px] rounded-full" style={{backgroundColor:c.color,boxShadow:c.selected?"0 0 0 2px var(--canvas), 0 0 0 3px var(--ink)":"none"}} /></button>)}</div>
            </div>
          ))}
        </div>
        {!v.catsEdit && <button type="button" onClick={v.catsShowAllToggle} className="min-h-[44px] self-start text-[14px] font-semibold text-action">{v.catsShowAll ? "Show fewer" : "Show all categories"}</button>}
      </div>
      <div className={cx(CARD, "flex flex-col gap-2 p-4")}>
        <span className="text-[14px] font-semibold">Monthly savings target</span>
        <div className="flex items-center gap-2">
          <span className="font-display text-[16px] font-semibold text-ink-3">Rs</span>
          <span className="font-display text-[28px] font-bold tracking-[-0.02em]">{v.saveTargetLabel}</span>
          <span className="flex-1" />
          <Stepper onClick={v.saveDown}>−</Stepper>
          <Stepper onClick={v.saveUp}>+</Stepper>
        </div>
        <span className="text-pretty text-[13px] leading-[1.5] text-ink-3">{v.saveTargetNote}</span>
      </div>
      </div>
      <div className="flex-none border-t border-line bg-canvas px-5 pt-3 pb-2"><Cta onClick={v.catsNext} bg={v.catCtaBg} fg={v.catCtaFg} className="p-4 text-[15px]">{v.catCta}</Cta></div>
      {v.catDeleteOpen && <Sheet title={v.catDeleteTitle} onClose={v.catDeleteCancel}>
        <p role="alert" className="text-pretty text-[14px] leading-[1.6] text-ink-2">{v.catDeleteLine}</p>
        <div className="flex gap-3 pt-1">
          <button onClick={v.catDeleteCancel} className="flex-1 rounded-xl border border-line bg-surface-2 p-4 text-center text-[14px] font-semibold text-ink-2">Cancel</button>
          <Btn onClick={v.catDeleteConfirm} className="flex-1">Delete category</Btn>
        </div>
      </Sheet>}
      {v.catsEdit && v.catsAddOpen && <Sheet title="Add a category" onClose={() => v.catsAddOpenSet(false)}>
        <Seg items={v.catDirs} itemClass="flex-1 rounded-lg px-3 py-2 text-[13px]" />
        <label className="field">Category name<input autoFocus value={v.newCatName} onChange={v.newCatType} maxLength={40} /></label>
        <section className="flex flex-col gap-2"><h3 className="text-[14px] font-semibold">Icon</h3><div className="grid grid-cols-6 gap-2">{v.newCatIcons.map(icon => <button key={icon.key} type="button" aria-label={icon.label} aria-pressed={icon.selected} onClick={() => v.newCatIconSet(icon.key)} className="flex size-[44px] items-center justify-center rounded-xl" style={{color:v.newCatColor,background:icon.selected?v.newCatColor+"20":"var(--surface2)",boxShadow:icon.selected?`inset 0 0 0 1.5px ${v.newCatColor}`:"none"}}><Icon d={icon.d} size={20} /></button>)}</div></section>
        <section className="flex flex-col gap-3"><h3 className="text-[14px] font-semibold">Color</h3>{v.newCatPalettes.map(palette => <div key={palette.name} className="flex items-center gap-2"><span className="w-[58px] text-[12px] text-ink-3">{palette.name}</span>{palette.colors.map(color => <button key={color} type="button" aria-label={`${palette.name} ${color}`} aria-pressed={v.newCatColor===color} onClick={() => v.newCatColorSet(color)} className="flex size-[34px] items-center justify-center rounded-full"><span className="size-[20px] rounded-full" style={{backgroundColor:color,boxShadow:v.newCatColor===color?"0 0 0 2px var(--canvas), 0 0 0 3px var(--ink)":"none"}} /></button>)}</div>)}</section>
        <Btn onClick={v.addCustomCat}>Add category</Btn>
      </Sheet>}
    </div>
  );
}

// Name and mobile, required between Welcome and SMS permission (and before Home for anyone who skipped it).
export function Register({ v }: { v: V }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden pb-5">
      <div className="scroll-visible min-h-0 flex-1 overflow-y-auto px-5 pt-4 pb-1.5">
      <div className="flex flex-col gap-2">
        {v.regCanBack ? <IconBtn d={P.back} label="Back" onClick={v.regBack} className="-mt-3 mb-0.5 -ml-3 text-ink" /> : <span className="h-[32px]" />}
        <div className="text-[13px] font-semibold text-action">{v.regStepLabel}</div>
        <div className="font-display text-[28px] font-bold leading-[1.18] tracking-[-0.015em]">{v.regTitle}</div>
        <div className={SUB}>{v.regSub}</div>
      </div>
      <div className="pt-5">
        <PersonFields editingLabel={v.numericEditingLabel} labels={v.regLabels} name={v.regName} onName={v.regNameType} nameBorder={v.regNameBorder}
          phone={v.regPhone} onPhone={v.regPhoneType} phoneBorder={v.regPhoneBorder} hint={v.regPhoneHint} hintFg={v.regPhoneHintFg} />
      </div>
      </div>
      <div className="flex flex-none flex-col gap-2 px-5 pt-3">
        <Cta onClick={v.regSubmit} bg={v.regCtaBg} fg={v.regCtaFg} className="min-h-[52px] text-[15px]">{v.regCta}</Cta>
        <span className="text-pretty px-2 py-1 text-center text-[12px] leading-normal text-ink-3">{v.regFine}</span>
      </div>
    </div>
  );
}
