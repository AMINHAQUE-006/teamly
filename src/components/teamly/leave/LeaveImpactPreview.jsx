"use client";
import { Panel, State } from "../shared";
export default function LeaveImpactPreview({ query, from, to }) {
  return (
    <Panel title="Leave calculation preview">
      <State query={query}>
        {query.data && (
          <div className="space-y-2 text-sm">
            <p>
              {from} to {to}: {query.data.calendarDays} calendar days
            </p>
            <p>Non-working weekdays: {query.data.nonWorkingDates.length}</p>
            <p>
              Applicable holidays:{" "}
              {query.data.applicableHolidays
                .map((h) => `${h.date} (${h.name})`)
                .join(", ") || "None"}
            </p>
            <p className="font-semibold">
              Chargeable leave: {query.data.days} days
            </p>
            <p>
              {query.data.paid
                ? `Available: ${query.data.availableBalance ?? "Not initialized"} | Remaining: ${query.data.remainingBalance ?? "Not initialized"}`
                : "Unpaid leave"}
            </p>
          </div>
        )}
      </State>
    </Panel>
  );
}
