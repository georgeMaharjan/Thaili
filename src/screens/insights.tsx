import type { InsightsScreenModel as V } from "../features/insights/screen-model";
// Insights: one calm scroll for today, this week or this BS month — kept, income and expenses, leaks, savings, where it went.
// Income/Expenses and Leaks open their own screens; the savings baseline is set on its own screen too.
import { AccountLogo,AmountEntry,CARD,Chevron,Chips,Cta,HeadLink,Hero,Icon,Keypad,P,Section,Seg,TopBar,TxCard,cx } from "@/components/ui";
import type { ReactNode } from "react";

const NUM = "font-display tabular-nums";
const ROW_TOP = "border-t border-line";
const RANGE_ITEM = "flex min-h-[44px] min-w-0 flex-1 items-center justify-center rounded-[8px] px-3 text-[14px]";
const Ranges = ({ v }: { v: V }) => <div className="flex flex-col gap-2">
  <Seg items={v.ranges} className="w-full flex-none rounded-xl" itemClass={RANGE_ITEM} />
  {!!v.rangeModes.length && <Seg items={v.rangeModes} className="w-full flex-none rounded-xl" itemClass={RANGE_ITEM} />}
</div>;
const Dot = ({ color, hatch }: { color: string; hatch?: boolean }) => <span className={cx("size-[10px] flex-none rounded-full", hatch && "bar-hatch")} style={{ backgroundColor: color }} />;

// A labelled number in a stat row.
const Stat = ({ label, value, className, fg, fs, children }: { label: ReactNode; value: ReactNode; className: string; fg?: string; fs?: string; children?: ReactNode }) => (
  <div className="flex min-w-0 flex-col gap-0.5">
    <span className="flex items-center gap-1.5 text-[13px] font-semibold text-ink-2">{label}</span>
    <span className={cx(NUM, "whitespace-nowrap font-extrabold", className)} style={{ color: fg, fontSize: fs }}>{value}</span>
    {children}
  </div>
);

// Name, a side note, the amount, and a thin bar under it.
const BarLine = ({ label, note, noteFg, amount, width, color }: { label: string; note: ReactNode; noteFg?: string; amount: string; width: string; color: string }) => (
  <div className={cx(ROW_TOP, "flex min-h-[64px] flex-col justify-center gap-2")}>
    <div className="flex items-baseline gap-3">
      <span className="min-w-0 flex-1 truncate text-[16px] font-medium">{label}</span>
      <span className="whitespace-nowrap text-[13px] font-semibold text-ink-3" style={{ color: noteFg }}>{note}</span>
      <span className={cx(NUM, "min-w-[80px] flex-none whitespace-nowrap text-right text-[20px] font-bold")}>{amount}</span>
    </div>
    <div className="h-[4px] overflow-hidden rounded-xs bg-bar-track"><div className="h-full rounded-xs" style={{ width, background: color }} /></div>
  </div>
);

// A pushed screen with the period switch on the right of its back bar.
const RangeScreen = ({ v, title, children }: { v: V; title: ReactNode; children: ReactNode }) => (
  <div className="flex flex-1 flex-col overflow-hidden">
    <TopBar onBack={v.leaksBack} title={title} />
    <div className="flex-none px-5 pb-3"><Ranges v={v} /></div>
    <div className="flex flex-1 flex-col gap-10 overflow-auto px-5 pt-2 pb-10">{children}</div>
  </div>
);

const SEG_ITEM = "flex min-h-[44px] min-w-0 flex-1 items-center justify-center rounded-[8px] px-2 text-[13px]";

// Month-to-date spending as a running line against the even-spend budget line, projected to month end.
const PaceCard = ({ v }: { v: V }) => (
  <div className={cx(CARD, "flex flex-col gap-4 p-4")}>
    <div className="flex items-start justify-between gap-3">
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="text-[15px] font-semibold">{v.paceTitle}</span>
        <span className="flex items-baseline gap-1.5"><span className={cx(NUM, "text-[24px] font-bold")}>{v.paceSpent}</span><span className="text-[13px] text-ink-3">{v.paceBudget}</span></span>
      </div>
      {v.paceStatus && <span className="flex-none rounded-full px-3 py-1 text-[12px] font-semibold" style={{ color: v.paceStatusFg, background: v.paceStatusBg }}>{v.paceStatus}</span>}
    </div>
    <div role="img" aria-label={v.paceSummary} className="flex flex-col gap-2">
      <div className="relative h-[120px]">
        {v.paceBudgetTop && <span className="absolute inset-x-0 border-t border-dashed border-warn/60" style={{ top: v.paceBudgetTop }} />}
        <span className="absolute inset-x-0 bottom-0 border-t border-bar-dim" />
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden="true">
          {v.paceIdeal && <polyline points={v.paceIdeal} fill="none" stroke="var(--barDim)" strokeWidth="2" vectorEffect="non-scaling-stroke" />}
          <polyline points={v.paceProjection} fill="none" stroke="var(--navy)" strokeOpacity=".45" strokeWidth="2" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
          <polyline points={v.paceLine} fill="none" stroke="var(--navy)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
        <span className="absolute size-[12px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-navy" style={v.paceToday} />
      </div>
      <div className="flex justify-between text-[12px] text-ink-3"><span>{v.paceAxis[0]}</span><span>{v.paceAxis[1]}</span></div>
      <div className="flex gap-4">{v.paceLegend.map(l => <span key={l.label} className="flex items-center gap-1.5 text-[12px] text-ink-2"><span className="h-[3px] w-[12px] rounded-full" style={{ background: l.color }} />{l.label}</span>)}</div>
    </div>
    <p className="text-pretty text-[13px] leading-normal text-ink-2">{v.paceSentence}</p>
  </div>
);

// Merchants paid once a month at a steady amount, with whether this month's payment has gone out.
const BillsCard = ({ v }: { v: V }) => (
  <div className={cx(CARD, "flex flex-col gap-1 p-4")}>
    <span className="text-[15px] font-semibold">{v.billsTitle}</span>
    <span className="text-[12px] text-ink-3">{v.billsCaption}</span>
    <div className="flex flex-col pt-2">
      {v.bills.map(b => <div key={b.key} className="flex min-h-[48px] items-center gap-3 border-b border-line last:border-0">
        <span className="min-w-0 flex-1 truncate text-[15px] font-medium">{b.label}</span>
        <span className={cx("flex-none text-[12px] font-semibold", b.paid ? "text-pos" : b.late ? "text-warn-ink" : "text-ink-3")}>{b.status}</span>
        <span className={cx(NUM, "w-[84px] flex-none text-right text-[15px] font-semibold")}>{b.amount}</span>
      </div>)}
    </div>
  </div>
);

// Bars over time: spending per bucket (peak in red, average rule) or income against expenses per month.
const SpendingChart = ({ v }: { v: V }) => (
  <div className={cx(CARD, "flex flex-col gap-4 p-4")}>
    <Seg items={v.trendModes} className="w-full rounded-xl" itemClass={SEG_ITEM} />
    <div className="flex items-start justify-between gap-3">
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="text-[15px] font-semibold">{v.trendTitle}</span>
        <span className="text-[12px] text-ink-3">{v.trendFlow ? v.flowCaption : v.trendCaption}</span>
      </div>
      {v.trendFlow ? v.flowRate && <span className="flex-none rounded-full bg-surface-2 px-3 py-1 text-[12px] font-semibold tabular-nums" style={{ color: v.flowRateFg }}>{v.flowRate}</span>
        : v.trendAvg && <span className="flex flex-none items-center gap-1.5 rounded-full bg-surface-2 px-3 py-1 text-[12px] font-semibold tabular-nums text-ink-2"><span className="h-0 w-[12px] border-t-[1.5px] border-dashed border-ink-3" />{v.trendAvgLabel}</span>}
    </div>
    <div role="img" aria-label={v.trendFlow ? v.flowSummary : v.trendSummary} className="flex flex-col gap-2">
      <div className="flex gap-2">
        <div className="relative h-[150px] flex-1">
          {[0, 50, 100].map(y => <span key={y} className={cx("absolute inset-x-0 border-t", y ? "border-dashed border-line" : "border-bar-dim")} style={{ bottom: y + "%" }} />)}
          {!v.trendFlow && v.trendAvg && <span className="absolute inset-x-0 z-10 border-t-[1.5px] border-dashed border-ink-3/70" style={{ bottom: v.trendAvg }} />}
          <div className="absolute inset-0 flex items-end">
            {v.trendFlow ? v.flowBars.map((d, i) => <div key={i} className="flex h-full flex-1 items-end justify-center gap-0.5">
              <div className="w-[30%] max-w-[14px] rounded-t-[3px] transition-[height] duration-500" style={{ height: d.income, minHeight: 2, background: "var(--pos)", opacity: d.current ? 1 : .55 }} />
              <div className="bar-hatch w-[30%] max-w-[14px] rounded-t-[3px] transition-[height] duration-500" style={{ height: d.spend, minHeight: 2, backgroundColor: "var(--navy)", opacity: d.current ? 1 : .55 }} />
            </div>) : v.spendingTrend.map((d, i) => <div key={i} className="relative flex h-full flex-1 items-end justify-center">
              {d.peak && <span className={cx(NUM, "absolute z-20 -translate-y-full whitespace-nowrap rounded-md bg-ink px-1.5 pt-0.5 text-[12px] font-bold leading-[1.4] text-canvas")} style={{ bottom: `calc(${d.height} + 6px)` }}>{d.value}</span>}
              <div className="w-[58%] max-w-[30px] rounded-t-[7px] transition-[height] duration-500" style={{ height: d.height === "0%" ? "2px" : d.height, background: d.current ? "var(--navy)" : "var(--barDim)" }} />
            </div>)}
          </div>
        </div>
        <div className="flex h-[150px] w-[36px] flex-none flex-col justify-between text-right text-[12px] leading-none tabular-nums text-ink-3">{v.trendTicks.map((t, i) => <span key={i} className={cx(i === 0 && "-mt-[5px]", i === 2 && "-mb-[5px]")}>{t}</span>)}</div>
      </div>
      <div className="flex gap-2"><div className="flex flex-1">{(v.trendFlow ? v.flowBars : v.spendingTrend).map((d, i) => <span key={i} className={cx("min-w-0 flex-1 truncate text-center text-[12px]", d.current ? "font-semibold text-ink" : "text-ink-3")}>{d.label}</span>)}</div><span className="w-[36px] flex-none" /></div>
      {v.trendFlow && <div className="flex gap-4 pt-1">{v.flowLegend.map(l => <span key={l.label} className="flex items-center gap-1.5 text-[12px] text-ink-2"><Dot color={l.color} hatch={l.hatch} />{l.label}</span>)}</div>}
    </div>
  </div>
);

// Top spending by category or account as a ranked list with share bars.
const BreakdownCard = ({ v }: { v: V }) => (
  <div className={cx(CARD, "flex flex-col gap-3 p-4")}>
    <div className="flex flex-col gap-0.5">
      <span className="text-[15px] font-semibold">{v.breakTitle}</span>
      <span className="text-[12px] text-ink-3">{v.breakCaption}</span>
    </div>
    <Seg items={v.breakModes} className="w-full rounded-xl" itemClass={SEG_ITEM} />
    <div className="flex flex-col">
      {v.breakRows.map(r => <button key={r.key} type="button" onClick={r.tap} className="press flex min-h-[64px] items-center gap-3 border-b border-line py-2 text-left last:border-0">
        {"account" in r && r.account ? <AccountLogo account={r.account} size={36} />
          : "icon" in r && r.icon ? <span className="flex size-[36px] flex-none items-center justify-center rounded-xl" style={{ background: `color-mix(in srgb, ${r.color} 14%, transparent)`, color: r.color }}><Icon d={r.icon} size={18} /></span>
            : <span className="flex size-[36px] flex-none items-center justify-center rounded-xl bg-surface-2 font-display text-[15px] font-bold text-ink-2">{r.label.slice(0, 1).toUpperCase()}</span>}
        <span className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className="flex items-baseline gap-2"><span className="min-w-0 flex-1 truncate text-[15px] font-medium">{r.label}</span><span className={cx(NUM, "flex-none text-[15px] font-semibold")}>{r.amount}</span></span>
          <span className="h-[5px] overflow-hidden rounded-full bg-bar-track"><span className="block h-full rounded-full" style={{ width: r.width, background: r.color }} /></span>
          <span className="flex items-center gap-2 text-[12px] text-ink-3"><span className="flex-1">{r.count}</span>{r.delta && <span className="font-semibold" style={{ color: r.deltaFg }}>{r.delta}</span>}<span className="font-semibold text-ink-2">{r.share}</span></span>
        </span>
      </button>)}
      {!v.breakRows.length && <p className="py-4 text-[14px] text-ink-3">{v.breakEmpty}</p>}
    </div>
    {v.breakMore && <button type="button" onClick={v.toggleCatsAll} className="flex min-h-[44px] items-center text-[14px] font-semibold text-action">{v.breakMoreLabel}</button>}
  </div>
);

const SpendingPatterns = ({ v }: { v: V }) => {
  return <Section title={v.t.spendingPatterns} className="gap-4">
    <SpendingChart v={v} />
    <button onClick={v.toLeaks} className="press flex flex-col gap-2 rounded-2xl bg-tint-w p-4 text-left">
      <span className="flex w-full items-center justify-between gap-2"><span className="text-[15px] font-semibold">{v.t.optionalSpending}</span><Chevron /></span><span className="font-display text-[28px] font-bold tabular-nums">{v.leakAmtLabel}</span><span className="text-[12px] leading-normal text-ink-2">{v.t.oneThirdLess(v.leakCutLabel)}</span>
    </button>
    <div className="flex flex-col gap-3">
      <span className="text-[14px] font-semibold text-ink-2">{v.whereTitle}</span>
      <div className="flex h-[10px] gap-0.5 overflow-hidden rounded-[5px] bg-bar-track">{v.splitRows.map((g, i: number) => <div key={i} className="h-full" style={{ width: g.width, background: g.color }} />)}</div>
      <div className="grid grid-cols-3 gap-3">{v.splitRows.map((g, i: number) => <div key={i} className="flex min-w-0 flex-col gap-0.5"><span className={cx(NUM, "text-[28px] font-extrabold leading-[1.1]")}>{g.pct}</span><span className="flex items-center gap-1.5 whitespace-nowrap text-[13px] text-ink-2"><Dot color={g.color} />{g.label}</span></div>)}</div>
    </div>
  </Section>;
};

export function Insights({ v }: { v: V }) {
  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <header className="flex flex-none flex-col gap-3 px-5 pt-4 pb-3"><h1 className="font-display text-[28px] font-bold">{v.t.insights}</h1><Ranges v={v} /></header>
      <div className="flex flex-1 flex-col gap-6 overflow-auto px-5 pt-2 pb-[48px]">

        <div className={cx(CARD,"flex flex-col gap-2 p-5")}>
          <span className="text-[14px] font-semibold text-ink-2">Income and expenses · {v.rangeLabel}</span>
          <div className="grid grid-cols-2 gap-4 pt-2">
            <button onClick={v.toFlowIn} className="press self-start text-left">
              <Stat label={<><Dot color="var(--pos)" />{v.t.xIncome}<Chevron /></>} value={v.inBig} fg="var(--pos)" fs={v.flowFs} className="leading-[1.15] tracking-[-0.01em]">
                <span className="text-[13px] text-ink-3">{v.inMeta}</span>
              </Stat>
            </button>
            <button onClick={v.toFlow} className="press self-start text-left">
              <Stat label={<><Dot color="var(--out)" />{v.t.xExpenses}<Chevron /></>} value={v.outBig} fs={v.flowFs} className="leading-[1.15] tracking-[-0.01em]">
                <span className="text-[13px]" style={{ color: v.spentChip.fg }}>{v.spentSentence}</span>
              </Stat>
            </button>
          </div>
          <div className="mt-2 border-t border-line pt-3"><span className="text-[12px] text-ink-3">{v.keptHeadLabel}</span><p className="font-display text-[22px] font-bold" style={{color:v.keptFg}}>Rs {v.keptBig}</p></div>
          <span className="text-[12px] text-ink-3">{v.t.transfersBetween}</span>
        </div>

        {!!v.debtRecords.length && <button type="button" onClick={v.toDebts} className={cx(CARD,"press flex min-h-[64px] items-center justify-between gap-3 px-4 py-3 text-left")}>
          <span><strong className="block text-[14px]">{v.t.xBorrowedLent}</strong><span className="text-[12px] text-ink-3">{v.t.viewRecords(v.debtRecords.length)}</span></span><Chevron />
        </button>}

        {v.paceShown ? <PaceCard v={v} /> : <section className={cx(CARD,"flex flex-col gap-3 p-4",v.budgetOver&&"border-warn/40 bg-tint-w")}>
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 flex-col gap-1">
              <span className="text-[14px] font-semibold">{v.budgetOver?v.t.overBudget:v.t.budgetRemaining}</span>
            </div>
            <span className="flex-none font-display text-[24px] font-bold tabular-nums" style={{color:v.budgetOver?"var(--warnInk)":"var(--pos)"}}>{v.budgetOver?v.budgetOverspent:v.budgetRemaining}</span>
          </div>
          <div className="h-[7px] overflow-hidden rounded-full bg-bar-track"><div className="h-full rounded-full" style={{ width: v.budgetProgress, background: v.budgetOver ? "var(--warn)" : "var(--pos)" }} /></div>
          <div className="flex justify-between gap-3 text-[12px] tabular-nums text-ink-3"><span>Used {v.budgetSpent}</span><span>Budget {v.budgetLimit}</span></div>
        </section>}
        {v.paceShown && !!v.bills.length && <BillsCard v={v} />}

        <SpendingPatterns v={v} />

        <BreakdownCard v={v} />

        <Section title={v.t.savings} action={<HeadLink onClick={v.toBaseline}>{v.editLabel}</HeadLink>}>
          <button onClick={v.toAccounts} className="press flex flex-col gap-1 pt-1 pb-3 text-left">
            <span className="flex items-center justify-between gap-3 text-[13px] text-ink-3">{v.savAcctLine}<Chevron /></span>
            <Hero value={v.savPotBig} fs="44px" />
          </button>
          <div className="h-[8px] overflow-hidden rounded-full bg-bar-track" role="meter" aria-label={v.t.savingsProgress} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(parseFloat(v.savSavedW))}>
            <div className="h-full rounded-full bg-navy transition-[width]" style={{ width: v.savSavedW }} />
          </div>
          <div className="grid grid-cols-2 gap-4 pt-3">
            <Stat label={<><span className="h-[12px] w-[2px] flex-none rounded-xs bg-ink" />{v.t.baseline}</>} value={v.savBaseLabel} className="text-[22px] leading-[1.2]" />
            <div className="flex min-w-0 flex-col items-end gap-0.5">
              <span className="flex items-center gap-1.5 text-[13px] font-semibold text-ink-2">
                <span className="size-[10px] flex-none rounded-[3px]" style={{ background: v.savSurDot }} />{v.savSurWord}
              </span>
              <span className={cx(NUM, "whitespace-nowrap text-[22px] font-extrabold leading-[1.2]")} style={{ color: v.savSurFg }}>{v.savSurLabel}</span>
            </div>
          </div>
          <span className="text-pretty pt-3 text-[14px] leading-normal text-ink-2">{v.savLine}</span>
          <button onClick={v.toggleSavExplain} className={cx(ROW_TOP, "mt-4 flex min-h-[52px] items-center justify-between")}>
            <span className="text-[15px] font-semibold">{v.t.howBaseline}</span>
            <Icon d={P.expand} size={18} sw={2.2} className={cx("text-ink-3 transition-transform duration-200", v.savExplain && "rotate-180")} />
          </button>
          {v.savExplain && (
            <div className="flex flex-col gap-3 pb-1">
              <span className="text-pretty text-[14px] leading-[1.6] text-ink-2">{v.savExplainLine}</span>
              <div className="flex flex-col">
                {v.savSteps.map((x, i: number) => (
                  <div key={i} className={cx(ROW_TOP, "flex min-h-[50px] items-center gap-3")}>
                    <span className="flex size-[22px] flex-none items-center justify-center rounded-full bg-surface-2 font-display text-[12px] font-bold text-ink-2">{x.n}</span>
                    <span className="min-w-0 flex-1 text-[15px] leading-[1.35]">{x.label}</span>
                    <span className={cx(NUM, "whitespace-nowrap text-[18px] font-bold")} style={{ color: x.fg }}>{x.value}</span>
                  </div>
                ))}
                <button onClick={v.toBaseline} className={cx(ROW_TOP, "flex min-h-[52px] items-center gap-3")}>
                  <span className="flex-1 text-left text-[15px] font-semibold">{v.t.changeBaseline}</span>
                  <span className="text-[14px] text-ink-3">{v.savBaseLabel}</span>
                  <Chevron />
                </button>
              </div>
            </div>
          )}
        </Section>

      </div>
    </div>
  );
}

// Every deposit or every spend behind the Insights Income / Expenses figure.
export function Flow({ v }: { v: V }) {
  return (
    <RangeScreen v={v} title={v.flowName}>
      <div className="flex flex-col gap-1 pt-3">
        <span className="text-[14px] font-semibold text-ink-2">{v.flowHeadLabel}</span>
        <Hero value={v.flowBig} fg={v.flowBigFg} />
        {v.flowSub && <span className="text-[14px]" style={{ color: v.flowSubFg }}>{v.flowSub}</span>}
      </div>
      {v.flowKinds.length > 0 && <Seg items={v.flowKinds} className="-mt-6 w-full rounded-xl" itemClass="flex min-h-[44px] min-w-0 flex-1 items-center justify-center rounded-[8px] px-1 text-[13px]" />}
      <Section title={v.flowListTitle} action={<span className="text-[13px] text-ink-3">{v.flowCount}</span>}>
        {v.flowRows.map((r, i: number) => <TxCard key={i} r={r} />)}
        {v.flowEmptyLine && <span className={cx(ROW_TOP, "flex min-h-[60px] items-center text-[14px] text-ink-3")}>{v.flowEmptyLine}</span>}
      </Section>
    </RangeScreen>
  );
}

// Spending outside the necessities: how much, what a third less would keep, where and when it goes.
export function Leaks({ v }: { v: V }) {
  return (
    <RangeScreen v={v} title={v.t.leaks}>
      <div className="flex flex-col gap-1.5 pt-3">
        <span className="text-[14px] font-semibold text-ink-2">{v.leakHeadLabel}</span>
        <Hero value={v.leakBig} fs={v.leakFs} fg="var(--warnInk)" />
        <span className="text-pretty text-[15px] font-medium leading-[1.45] text-ink-2">{v.leakSentence}</span>
        <div className="mt-5 grid grid-cols-2 gap-4 border-t border-line pt-4">
          <Stat label={v.t.potentialSavings} value={v.leakCutLabel} fg="var(--pos)" className="text-[28px] leading-[1.15]">
            <span className="text-[13px] leading-[1.4] text-ink-3">{v.t.withOneThird}</span>
          </Stat>
          <Stat label={v.t.dailyAverage} value={v.leakPerDay} className="text-[28px] leading-[1.15]">
            <span className="text-[13px] leading-[1.4] text-ink-3">{v.leakPerDayMeta}</span>
          </Stat>
        </div>
      </div>

      <Section title={v.t.byCategory}>
        {v.leaksNone && (
          <div className={cx(ROW_TOP, "flex min-h-[56px] items-center gap-3 text-[15px] font-medium text-pos")}>
            <Icon d={P.check} size={18} sw={2.4} />{v.leaksNoneLabel}
          </div>
        )}
        {v.leakRows.map((l, i: number) => <BarLine key={i} label={l.label} note={l.per} amount={l.amount} width={l.width} color="var(--warn)" />)}
      </Section>

      {v.leakTxRows.length > 0 && (
        <Section title={v.t.optionalTx} action={<span className="text-[13px] text-ink-3">{v.leakTxCount}</span>}>
          {v.leakTxRows.map((r, i: number) => <TxCard key={i} r={r} />)}
        </Section>
      )}

      <Section title={v.t.patterns}>
        <div className={cx(ROW_TOP, "grid grid-cols-2 gap-4 pt-4")}>
          {v.leakStats.map((m, i: number) => (
            <div key={i} className="flex min-w-0 flex-col gap-0.5">
              <span className="text-[13px] text-ink-3">{m.label}</span>
              <span className={cx(NUM, "truncate text-[24px] font-extrabold leading-[1.2]")}>{m.value}</span>
            </div>
          ))}
        </div>
      </Section>

      <button onClick={v.toEssEdit} className="press flex min-h-[64px] items-center gap-4 border-y border-line text-left">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-[16px] font-medium">{v.t.whatOptional}</span>
          <span className="truncate text-[13px] leading-[1.4] text-ink-3">{v.leakWhatLine}</span>
        </div>
        <Chevron />
      </button>
    </RangeScreen>
  );
}

// The savings baseline: the cushion goals never touch. Typed on a keypad; 3 or 6 months of essentials are one tap away.
export function Baseline({ v }: { v: V }) {
  return (
    <div className="flex flex-1 flex-col overflow-hidden pt-2 pb-6">
      <TopBar onBack={v.baseBack} title={v.t.xSavingsBaseline} />
      <div className="flex flex-1 flex-col gap-1.5 overflow-auto">
        <div className="flex flex-col gap-1.5 px-5">
          {v.baseSetupMode && <span className="text-[13px] font-semibold text-action">{v.baseSetupNote}</span>}
          <span className="text-pretty text-[14px] leading-normal text-ink-2">{v.t.baselineIntro}</span>
        </div>
        <AmountEntry value={v.baseAmtLabel} fg={v.baseAmtFg} className="text-[52px]" caret="h-[40px]" />
        <span className="text-pretty px-5 text-[13px] leading-normal" style={{ color: v.baseStatusFg }}>{v.baseStatus}</span>
        {v.baseChips.length > 0 && (<>
          <span className="px-5 pt-3 text-[13px] font-semibold text-ink-3">{v.t.suggestedMonths}</span>
          <Chips items={v.baseChips} className="px-4" />
        </>)}
        <span className="text-pretty px-5 pt-3 text-[13px] leading-normal text-ink-3">{v.baseBasisLine}</span>
      </div>
      <Keypad keys={v.baseKeys} />
      <div className="flex-none px-5 pt-3 pb-5">
        <Cta onClick={v.baseSave} bg={v.baseCtaBg} fg={v.baseCtaFg} className="p-4 text-[15px]">{v.baseCta}</Cta>
      </div>
    </div>
  );
}
