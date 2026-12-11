import { Skeleton } from "@/components/ui/skeleton";
import LeaveQueryError from "./LeaveQueryError";
import { formatLeaveDate } from "./my-leave";

export default function LeaveImpactPreview({ enabled, query }) {
  const preview = query.data;
  const nonWorking = new Set(preview?.nonWorkingDates);
  const holidayDates = new Set(preview?.applicableHolidays.map(({ date }) => date));
  const additionalHolidayDays = [...holidayDates].filter((date) => !nonWorking.has(date)).length;

  return (
    <section aria-labelledby="leave-preview-title" className="space-y-3 rounded-[8px] border bg-surface-subtle p-4">
      <h3 id="leave-preview-title" className="text-sm font-semibold">Request summary</h3>
      {!enabled ? (
        <p className="text-sm text-muted-foreground">Select a leave type and dates to see the estimated impact.</p>
      ) : query.isError && query.error?.status === 400 ? (
        <p role="alert" className="text-sm text-error">{query.error.message}</p>
      ) : query.isError ? (
        <LeaveQueryError message="Could not calculate leave for these dates." query={query} />
      ) : query.isFetching ? (
        <div role="status" className="space-y-2">
          <span className="sr-only">Calculating leave days</span>
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      ) : preview && (
        <>
          <dl aria-live="polite" className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1.5 text-sm tabular-nums">
            {[
              ["Calendar days selected", preview.calendarDays],
              ["Non-working days", nonWorking.size],
              ["Additional holiday days excluded", additionalHolidayDays],
              ["Chargeable leave days", preview.days],
              ...(preview.paid ? [
                ["Current available balance", preview.availableBalance ?? "Not initialized"],
                ["Estimated remaining balance", preview.remainingBalance ?? "Not available"],
              ] : []),
            ].map(([label, value]) => (
              <div key={label} className={`col-span-2 grid grid-cols-subgrid ${label === "Chargeable leave days" ? "mt-1 border-t pt-2 font-semibold" : ""}`}>
                <dt>{label}</dt><dd className="text-right">{value}</dd>
              </div>
            ))}
          </dl>
          {!preview.paid && <p className="text-xs text-muted-foreground">Unpaid leave does not draw from a paid balance.</p>}
          {preview.applicableHolidays.length > 0 && (
            <ul aria-label="Applicable holidays" className="space-y-0.5 text-xs text-muted-foreground">
              {preview.applicableHolidays.map(({ name, date }, index) => (
                <li key={`${date}-${index}`}>{formatLeaveDate(date)} · {name}{nonWorking.has(date) ? " (already a non-working day)" : ""}</li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
