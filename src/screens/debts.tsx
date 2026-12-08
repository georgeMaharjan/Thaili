import type { AppViewModel } from "../features/view-model";
import { Bar,Chevron,Section,TopBar } from "@/components/ui";

type V = Pick<AppViewModel, "debtRecords" | "debtsBack" | "debtsTitle" | "debtsEmpty" | "debtGroups">;

export function Debts({ v }: { v: V }) {
  return <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
    <TopBar onBack={v.debtsBack} title={v.debtsTitle} />
    <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-auto px-5 pb-8">
      {!v.debtRecords.length && <p className="rounded-2xl bg-surface-2 p-4 text-[14px] text-ink-3">{v.debtsEmpty}</p>}
      {v.debtGroups.map(group => {
        const records = v.debtRecords.filter(record => record.kind === group.kind);
        if (!records.length) return null;
        return <Section key={group.kind} title={group.title} className="gap-3">
          <p className="text-[13px] text-ink-3">{group.sub}</p>
          {records.map(record => <article key={record.id} className="rounded-2xl bg-surface-2 p-4">
            <div className="flex items-start gap-3">
              <button type="button" onClick={record.toggle} aria-expanded={record.expanded} className="press min-w-0 flex-1 text-left">
                <span className="flex items-center justify-between gap-2"><strong className="truncate text-[15px]">{record.party}</strong><span className="flex-none text-[12px] text-ink-3">{record.status}</span></span>
                <span className="mt-1 block text-[12px] text-ink-3">{record.oweLabel}</span>
              </button>
              {record.open && <button type="button" onClick={record.repay} className="press flex-none rounded-xl bg-action px-3 py-2 text-[12px] font-semibold text-on-action">{record.repayLabel}</button>}
            </div>
            <div className="mt-3 flex items-baseline justify-between gap-3"><span className="font-display text-[18px] font-bold tabular-nums">{record.remaining} <span className="text-[12px] font-medium text-ink-3">{record.leftLabel}</span></span><span className="text-[12px] text-ink-3">{record.repaidLine}</span></div>
            <Bar width={record.progress} color="var(--pos)" className="mt-2 h-[6px] w-full rounded-full" />
            <button type="button" onClick={record.toggle} aria-expanded={record.expanded} className="press mt-2 flex min-h-[40px] w-full items-center justify-between text-left text-[12px] font-semibold text-action">
              <span>{record.linkedLabel}</span><Chevron />
            </button>
            {record.expanded && <div className="mt-1 border-t border-line">
              {record.transactions.map(transaction => <div key={transaction.id} className="flex min-h-[52px] items-center gap-2 border-b border-line last:border-0">
                <span className="min-w-0 flex-1"><strong className="block truncate text-[13px]">{transaction.label}</strong><span className="block truncate text-[12px] text-ink-3">{transaction.date} · {transaction.account}</span></span>
                <span className="font-display text-[14px] font-semibold tabular-nums">{transaction.dir === "credit" ? "+" : "−"}{transaction.amount}</span>
              </div>)}
            </div>}
          </article>)}
        </Section>;
      })}
    </div>
  </div>;
}
