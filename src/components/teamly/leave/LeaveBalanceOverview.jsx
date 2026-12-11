import { CalendarCheck, WalletCards } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import LeaveQueryError from "./LeaveQueryError";

const balanceGrid = "grid gap-4 sm:grid-cols-[repeat(auto-fit,minmax(min(100%,16rem),1fr))]";

export default function LeaveBalanceOverview({ balances, types, year }) {
  const entries = balances.data?.[0]?.leaves ?? [];
  const typeByCode = new Map(types.data?.map((type) => [type.code, type]));
  return (
    <section aria-labelledby="my-leave-balances" className="min-w-0 space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="my-leave-balances" className="text-lg font-semibold">Leave balances</h2>
        <p className="text-xs text-muted-foreground">{year} entitlement</p>
      </div>
      {balances.isPending ? (
        <div className={balanceGrid} role="status">
          <span className="sr-only">Loading leave balances</span>
          <Skeleton className="h-36 rounded-[8px]" />
          <Skeleton className="h-36 rounded-[8px]" />
        </div>
      ) : balances.isError && !balances.data ? (
        <LeaveQueryError message="Could not load leave balances." query={balances} />
      ) : entries.length ? (
        <>
          {types.isError && !types.data && <LeaveQueryError message="Could not load leave type names." query={types} />}
          {balances.isError && <LeaveQueryError message="Could not refresh leave balances." query={balances} />}
          <div className={balanceGrid}>
            {entries.map(({ leaveTypeCode, balance, allocated }) => {
              const type = typeByCode.get(leaveTypeCode);
              const name = type?.name || leaveTypeCode;
              const Icon = type?.paid === false ? CalendarCheck : WalletCards;
              return (
                <Card key={leaveTypeCode} className="min-w-0 space-y-3 rounded-[8px] p-5 shadow-none">
                  <div className="flex items-center gap-3">
                    <span className="grid size-8 shrink-0 place-items-center rounded-[6px] bg-accent text-accent-foreground">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <h3 className="min-w-0 flex-1 text-sm font-semibold break-words">{name}</h3>
                    {name !== leaveTypeCode && <span className="text-xs font-medium text-muted-foreground">{leaveTypeCode}</span>}
                  </div>
                  <p className="flex flex-wrap items-baseline gap-x-2">
                    <span className="text-[34px] leading-none font-semibold tracking-tight tabular-nums">{balance}</span>
                    <span className="text-sm text-muted-foreground">{balance === 1 ? "day" : "days"} available</span>
                  </p>
                  <div className="space-y-2">
                    <Progress
                      value={allocated ? balance / allocated * 100 : 0}
                      aria-label={`${name} available balance`}
                      getValueLabel={() => `${balance} out of ${allocated} days available`}
                      className="h-1.5"
                    />
                    <p className="text-xs text-muted-foreground">{allocated} {allocated === 1 ? "day" : "days"} total entitlement</p>
                  </div>
                </Card>
              );
            })}
          </div>
          <p className="text-xs text-muted-foreground">Available balances reflect paid leave reserved on submission.</p>
        </>
      ) : (
        <p className="rounded-[8px] border bg-card p-5 text-sm text-muted-foreground">
          No leave balances have been set up for {year}. Contact your administrator to initialize them.
        </p>
      )}
    </section>
  );
}
