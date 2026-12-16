import type { HomeScreenModel as V } from "../features/home/screen-model";
// Balance-led Home and native manual-entry form.
import { Picker } from "@/components/sheet";
import { AccountLogo,Bar,Btn,CARD,Chevron,Chips,HeadLink,Hero,Icon,IconBtn,P,Pull,Section,Tile,TopBar,TxCard,cx } from "@/components/ui";

export function Home({ v }: { v: V }) {
  return <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
    <header className="flex flex-none items-center gap-3 px-5 py-4">
      <span className="flex h-[40px] w-[35px] items-center justify-center rounded-xl bg-brand"><img src="./thaili-mark-line.png" alt="Thaili" className="h-[30px] w-[23px] object-contain" /></span>
      <div className="min-w-0 flex-1"><div className="font-display text-[24px] font-bold leading-tight">Thaili <span className="text-[16px]">थैली</span></div><div className="text-[13px] text-ink-3">{v.bsMonth}</div></div>
    </header>
    <Pull onRefresh={v.refreshTransactions} className="min-h-0 flex-1">
      <div className="flex flex-col gap-6 px-5 pb-[48px]">
        <section className="balance-card rounded-[20px] px-5 pt-4 pb-3" aria-label={v.t.accountBalances}>
          <div className="flex items-center justify-between"><span className="text-[13px] font-semibold uppercase tracking-[.08em] text-ink-2">{v.haveLabel}</span><button onClick={v.toggleBal} aria-label={v.balEyeLabel} className="press flex size-[44px] items-center justify-center"><Icon d={v.balEyeD} size={19} /></button></div>
          <Hero value={v.totalBal} fs="36px" rs="text-[16px] opacity-80" />
          <div className="mt-4 grid grid-cols-2 gap-2">
            {[{label:v.t.spentThisMonth, total:v.homeSpentCompact, tap:v.toTxns},{label:v.t.savingsBalance, total:v.homeSavingsTotal, tap:v.manageHomeAccounts}].map((g) => <button key={g.label} onClick={g.tap} className="press min-h-[48px] rounded-2xl bg-white/12 px-3 py-2 text-left ring-1 ring-white/15 ring-inset"><span className="block text-[12px] text-ink-2">{g.label}</span><span className="break-words font-display text-[20px] font-semibold tabular-nums">{g.total}</span></button>)}
          </div>
          <button type="button" onClick={v.toggleHomeAccounts} aria-expanded={v.homeAccountsOpen} aria-controls="home-accounts-list" className="press mt-3 flex min-h-[44px] w-full items-center justify-between border-t border-white/15 pt-3 text-left text-[13px] font-semibold text-ink-2"><span>{v.homeAccountsHeading}</span><Icon d={P.expand} size={17} className={cx("transition-transform motion-reduce:transition-none",v.homeAccountsOpen&&"rotate-180")} /></button>
          <div id="home-accounts-list" role="region" aria-label={v.homeAccountsHeading} hidden={!v.homeAccountsOpen}>
            {v.homeAccountsGroups.map(group => <div key={group.key} className="mb-3 last:mb-0">
              <h2 className="mb-1 px-1 text-[12px] font-semibold text-ink-2">{group.label}</h2>
              {group.rows.map((account, i: number) => <button key={account.key} type="button" onClick={account.tap} className={cx("press flex min-h-[56px] w-full items-center gap-3 text-left", i > 0 && "border-t border-white/10")}>
                <AccountLogo account={account} size={34} />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5"><span className="truncate text-[14px] font-semibold">{account.name}</span>{account.meta && <span className="truncate text-[12px] text-ink-2">{account.meta}</span>}</span>
                <span className="flex-none font-display text-[15px] font-semibold tabular-nums">{account.balance}</span><Chevron />
              </button>)}
            </div>)}
            {!v.homeAccountsGroups.length && <p className="px-1 py-3 text-[13px] text-ink-2">{v.homeAccountsEmpty}</p>}
            <button type="button" onClick={v.manageHomeAccounts} className="press mt-2 flex min-h-[44px] w-full items-center justify-center border-t border-white/15 pt-2 text-[13px] font-semibold">{v.homeManageAccountsLabel}</button>
          </div>
        </section>
        {v.showPermsCard && <button type="button" onClick={v.toPermissions} className="press flex items-center gap-3 rounded-2xl bg-tint-w p-4 text-left"><Tile d={P.bell} tint="var(--surface)" fg="var(--warnInk)" /><span className="min-w-0 flex-1"><strong className="block text-[15px]">{v.permsCardTitle}</strong><span className="text-[13px] text-ink-2">{v.permsCardSub}</span></span><Chevron /></button>}
        {v.showReviewBanner && <div className="flex items-center rounded-2xl bg-tint-u"><button onClick={v.toReviewStack} className="press flex min-w-0 flex-1 items-center gap-3 p-4 pr-1 text-left"><span className="flex min-w-[32px] items-center justify-center rounded-lg bg-uncat px-2 py-1 text-[16px] font-semibold text-canvas">{v.reviewCount}</span><span className="flex-1"><strong className="block text-[15px]">{v.t.readyToSort}</strong><span className="text-[13px] text-ink-2">{v.t.readyToSortSub}</span></span><Chevron /></button><IconBtn d={P.close} label={v.t.xDismiss} onClick={v.dismissReviewBanner} size={18} className="mr-1 text-ink-3" /></div>}
        <Section title={v.t.goals} action={<HeadLink onClick={v.toGoal}>{v.t.manage}</HeadLink>} className="gap-3">
          <button onClick={v.toGoal} className={cx(CARD,"press flex min-h-[64px] w-full items-center gap-3 px-4 py-3 text-left")}><Tile d={P.wallet} tint="var(--tintG)" fg="var(--pos)" /><span className="min-w-0 flex-1"><strong className="block text-[15px]">{v.t.monthlySavingsGoal}</strong><span className="text-[12px] text-ink-3">{v.t.targetToSetAside}</span></span><strong className="font-display text-[20px] tabular-nums">{v.homeSavingsTarget}</strong></button>
          {v.homeGoals.slice(0,2).map((g, i: number) => <button key={i} onClick={g.tap} className={cx(CARD,"press flex flex-col gap-3 p-4 text-left")}><span className="flex w-full items-center justify-between gap-3"><strong className="min-w-0 truncate text-[15px]">{g.name}</strong><span className="rounded-full bg-tint-g px-2 py-0.5 text-[12px] font-semibold text-pos">{g.pct}</span></span><Bar width={g.width} color="var(--pos)" className="h-[6px] w-full rounded-full" /><span className="text-[13px] text-ink-2">{g.got} of Rs {g.target}</span></button>)}
        </Section>
        {!!v.homeDebts.length && <Section title={v.t.xBorrowedLent} className="gap-3">
          {v.homeDebts.map(d => <button key={d.id} type="button" onClick={d.tap} className={cx(CARD,"press flex flex-col gap-2 p-4 text-left")}>
            <span className="flex items-center justify-between gap-3"><span className="min-w-0 truncate text-[14px] font-semibold">{d.kindLabel} {d.party}</span><span className="flex-none text-[12px] text-ink-3">{d.status}</span></span>
            <Bar width={d.progress} color="var(--pos)" className="h-[6px] w-full rounded-full" />
            <span className="text-[12px] text-ink-3">{d.paid} of {d.principal} repaid · {d.remaining} remaining</span>
          </button>)}
        </Section>}
        <Section title={v.t.xMonthlyBudget}>
          <button onClick={v.toBudget} className={cx(CARD,"press flex w-full flex-col gap-3 p-4 text-left",v.homeBudgetOver&&"border-warn/40 bg-tint-w")}>
            <div className="grid w-full grid-cols-2 gap-3"><span className="text-[13px] text-ink-2">{v.t.xAvailable}<strong className="mt-1 block font-display text-[20px] text-ink">{v.homeBudgetAvailable}</strong></span><span className="text-[13px] text-ink-2">{v.t.xUsed}<strong className="mt-1 block font-display text-[20px] text-ink">{v.homeBudgetUsed}</strong></span></div>
            <Bar width={v.homeBudgetWidth} color={v.homeBudgetOver?"var(--warnInk)":"var(--navy)"} className="h-[6px] w-full rounded-full" />
            <span className="flex w-full items-center justify-between gap-2 text-[12px] text-ink-3"><span className="truncate">{v.homeBudgetOver?v.t.overBudgetBy(v.homeBudgetOverAmount):v.homeBudgetRule}</span><Chevron /></span>
          </button>
        </Section>
        <Section title={v.t.recent} action={<HeadLink onClick={v.toTxns}>{v.t.seeAll}</HeadLink>}>{v.recent.slice(0,3).map((r, i: number) => <TxCard key={i} r={r} />)}{!v.recent.length && <p className="py-4 text-[14px] text-ink-3">{v.t.homeEmpty}</p>}</Section>
      </div>
    </Pull>
  </div>;
}

export function Add({ v }: { v: V }) {
  return <form className="flex min-h-0 flex-1 flex-col overflow-hidden" onSubmit={e => { e.preventDefault(); v.commitAdd(); }}>
    <TopBar onBack={v.addCancel} icon={P.close} label={v.t.cancelTx} title={v.t.newTx} />
    <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-auto px-5 pt-3 pb-6">
      <div className="grid grid-cols-2 gap-2" aria-label={v.t.txType}>{v.addKindOptions.map((item, i: number) => <button type="button" key={i} aria-pressed={item.selected} onClick={item.tap} className={cx("press flex min-h-[52px] items-center gap-2 rounded-xl border px-3 py-2 text-left text-[14px] font-medium",item.selected?"border-action bg-tint-r text-ink":"border-line bg-surface text-ink-2")}><Icon d={item.icon} size={18} className={item.selected?"text-action":"text-ink-3"} />{item.label}</button>)}</div>
      <label className="flex flex-col gap-2 rounded-[20px] bg-surface-2 p-5"><span className="text-[14px] text-ink-2">{v.addKind === "Loan" ? v.t.amtBorrowed : v.addKind === "Lend" ? v.t.amtLent : v.addKind === "Loan repayment" ? v.t.amtPayment : v.addKind === "Lend repayment" ? v.t.amtReturned : v.addKind === "Transfer" ? v.t.amtTransfer : v.addDirection === "credit" ? v.t.amtReceived : v.t.amtPaid}</span><span className="flex min-w-0 items-baseline gap-2"><span className="font-display text-[22px] text-ink-3">Rs</span><input aria-label={v.t.amount} inputMode="decimal" autoComplete="off" value={v.addAmount} onChange={v.addAmountType} className="min-w-0 w-full bg-transparent font-display text-[44px] font-bold tabular-nums outline-none" /></span></label>
      <Picker label={v.addKind === "Transfer" ? (v.addDirection === "credit" ? v.t.moneyArrives : v.t.moneyLeaves) : v.addDirection === "credit" ? v.t.receivedInto : v.t.paidFrom} value={v.addAccount} onChange={v.addAccountSet} options={v.addAccounts.map((a) => ({ value: a.key, label: a.name, account: a }))} />
      {(v.addKind === "Loan" || v.addKind === "Lend") && <label className="field">{v.addKind === "Loan" ? v.t.borrowedFrom : v.t.lentTo} <input value={v.addParty} onChange={v.addPartyType} placeholder={v.t.xPersonName} maxLength={60} /></label>}
      {(v.addKind === "Loan repayment" || v.addKind === "Lend repayment") && <section className="flex flex-col gap-2" aria-label={v.t.chooseOpenBalance}><h2 className="text-[14px] font-semibold">{v.addKind === "Loan repayment" ? v.t.choosePayingBack : v.t.chooseReturned}</h2>{v.addDebtOptions.map((d,i: number) => <button type="button" key={i} onClick={d.tap} aria-pressed={d.selected} className={cx("press flex min-h-[48px] items-center justify-between rounded-xl border px-4 text-left",d.selected?"border-action bg-tint-u":"border-line bg-surface")}><span>{d.label}</span>{d.selected&&<span aria-hidden="true">✓</span>}</button>)}</section>}
      {v.addKind === "Transfer" && <section className="flex flex-col gap-2" aria-label={v.t.matchTransfer}><h2 className="text-[14px] font-semibold">{v.t.matchingTx} <span className="font-normal text-ink-3">{v.t.withinRs10}</span></h2>{v.addTransferMatches.map((m,i: number) => <button type="button" key={i} onClick={m.tap} aria-pressed={m.selected} className={cx("press flex min-h-[48px] items-center justify-between rounded-xl border px-4 text-left",m.selected?"border-action bg-tint-u":"border-line bg-surface")}><span className="truncate">{m.label}</span>{m.selected&&<span aria-hidden="true">✓</span>}</button>)}{v.addAmount&&v.addTransferMatches.length===0&&<p className="text-[13px] text-ink-3">{v.t.xNoMatch}</p>}</section>}
      {(v.addKind === "Income" || v.addKind === "Expense") && <section className="flex flex-col gap-3" aria-label={v.t.xCategory}>
        <h2 className="text-[14px] font-semibold">{v.t.xCategory}</h2>
        <Chips items={v.addCategoryOptions} className="gap-2" chipClass="min-h-[44px] px-3 py-2 text-[14px]" />
        <button type="button" onClick={v.addCategoryNew} className="min-h-[48px] self-start text-[14px] font-semibold text-action">{v.t.xAddCategory}</button>
      </section>}
      <label className="field">{v.t.xNote} <span className="sr-only">{v.t.optional}</span><textarea rows={2} value={v.addNote} onChange={v.addNoteType} maxLength={80} /></label>
      <div className="flex items-center gap-2 text-[13px] text-ink-3"><Icon d={P.calendar} size={17} />{v.t.today} · {v.addDateLabel}</div>
      {v.addError && <p role="alert" className="text-[14px] text-action">{v.addError}</p>}
      {!v.addAccounts.length && <p role="status" className="text-[14px] text-ink-2">{v.t.addAccountFirst}</p>}
    </div>
    <div className="flex-none border-t border-line bg-canvas px-5 py-4"><button type="submit" disabled={!v.addReady} className="press flex min-h-[52px] w-full items-center justify-center rounded-2xl bg-action px-4 py-3 text-center text-[16px] font-semibold text-on-action">{v.addCta}</button></div>
  </form>;
}

export function Stack({ v }: { v: V }) {
  const action = "flex min-h-[48px] items-center gap-1.5 px-1 py-3 text-[13px] font-semibold";
  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <TopBar onBack={v.stackExit} icon={P.close} label={v.t.xClose} title={v.t.review}>
        <span className="flex-none px-3 text-[13px] font-semibold text-ink-3">{v.stackProgress}</span>
      </TopBar>
      {v.stackHasCard && (
        <div className="flex flex-1 flex-col gap-4 overflow-auto px-5 pb-6">
          <div className={cx(CARD, "flex flex-col gap-5 px-6 py-6")}>
            <div className="flex flex-col gap-1">
              <span className="font-display text-[52px] font-extrabold leading-none tracking-[-0.03em]">{v.cardAmount}</span>
              <span className="text-[15px] font-semibold text-ink-2">{v.cardMerchant}</span>
              <span className="text-[12px] text-ink-3">{v.cardMeta}</span>
            </div>
            <Chips items={v.cardCats} className="" chipClass="min-h-[44px] px-3 py-2 text-[14px]" />
          </div>
          <div className="flex items-center justify-between px-1.5">
            <button onClick={v.cardSkip} className={cx(action, "text-ink-3")}>{v.t.skip}<Icon d="M5 12h14M13 6l6 6-6 6" size={16} /></button>
            <button onClick={v.cardOpen} className={cx(action, "text-action")}><Icon d="M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 1 0 0-17ZM12 11v5M12 7.8h.01" size={17} />{v.t.details}</button>
          </div>
        </div>
      )}
      {v.stackDone && (
        <div className="flex flex-1 flex-col justify-center gap-4 px-6 pb-8">
          <span className="flex size-[56px] items-center justify-center rounded-card bg-tint-g text-pos"><Icon d={P.check} size={30} sw={2.4} /></span>
          <div className="font-display text-[32px] font-bold leading-[1.15] tracking-[-0.02em]">{v.t.nothingUncat}</div>
          <Btn onClick={v.stackExit} className="self-start">{v.t.backHome}</Btn>
        </div>
      )}
    </div>
  );
}
