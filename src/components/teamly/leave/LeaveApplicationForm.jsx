"use client";
import { Calendar } from "@/components/ui/calendar";
import { useAuth } from "@/contexts/authContext";
import { holidayApplies } from "@/lib/holiday-rules.mjs";
import { useResource } from "../shared";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, Panel, selectClass, useAction } from "../shared";
import LeaveImpactPreview from "./LeaveImpactPreview";
export default function LeaveApplicationForm({ types, holidays = [] }) {
  const action = useAction();
  const { currentUser } = useAuth();
  const [month, setMonth] = useState(new Date());
  const calendarHolidays = useResource("holidays", {
    year: month.getFullYear(),
    month: month.getMonth() + 1,
    active: true,
    mine: true,
    limit: 100,
  });
  const applicable = (calendarHolidays.data?.items || []).filter((h) =>
    holidayApplies(h, currentUser),
  );
  const toLocalDate = (value) =>
    value ? new Date(value + "T00:00:00") : undefined;
  const toDateOnly = (value) =>
    value
      ? `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`
      : "";
  const [dates, setDates] = useState({
    leaveStartDate: "",
    leaveEndDate: "",
    leaveTypeCode: "",
  });
  const preview = useQuery({
    queryKey: ["leave-preview", dates],
    queryFn: () => api("leave/preview", { method: "POST", body: dates }),
    enabled: Object.values(dates).every(Boolean),
    retry: false,
  });
  async function submit(event) {
    event.preventDefault();
    try {
      await action.mutateAsync({
        path: "leave/requests",
        body: Object.fromEntries(new FormData(event.currentTarget)),
      });
      event.target.reset();
      setDates({ leaveStartDate: "", leaveEndDate: "", leaveTypeCode: "" });
    } catch {}
  }
  return (
    <Panel title="Apply for leave">
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <Field label="Leave type">
          <select
            required
            name="leaveTypeCode"
            className={selectClass}
            value={dates.leaveTypeCode}
            onChange={(e) =>
              setDates({ ...dates, leaveTypeCode: e.target.value })
            }
          >
            <option value="">Select leave type</option>
            {types
              .filter((t) => t.active)
              .map((t) => (
                <option key={t.code} value={t.code}>
                  {t.name} ({t.paid ? "Paid" : "Unpaid"})
                </option>
              ))}
          </select>
        </Field>
        <div />
        {[
          ["leaveStartDate", "From date"],
          ["leaveEndDate", "To date"],
        ].map(([key, label]) => (
          <Field key={key} label={label}>
            <Input
              type="date"
              required
              name={key}
              value={dates[key]}
              onChange={(e) => setDates({ ...dates, [key]: e.target.value })}
            />
          </Field>
        ))}
        <details className="rounded-md border p-3 sm:col-span-2">
          <summary className="cursor-pointer text-sm font-medium">
            Choose leave dates on calendar
          </summary>
          <Calendar
            mode="range"
            month={month}
            onMonthChange={setMonth}
            selected={{
              from: toLocalDate(dates.leaveStartDate),
              to: toLocalDate(dates.leaveEndDate),
            }}
            onSelect={(range) =>
              setDates({
                ...dates,
                leaveStartDate: toDateOnly(range?.from),
                leaveEndDate: toDateOnly(range?.to),
              })
            }
            modifiers={{
              holiday: applicable
                .filter((h) => h.category !== "optional")
                .map((h) => toLocalDate(h.date)),
              optional: applicable
                .filter((h) => h.category === "optional")
                .map((h) => toLocalDate(h.date)),
            }}
            modifiersClassNames={{
              holiday: "rounded-md bg-primary/15 font-semibold text-primary",
              optional: "rounded-md border border-dashed border-primary",
            }}
          />
          <p className="text-sm text-muted-foreground">
            Shaded: non-working holiday. Dashed: optional holiday, charged as a
            working day.
          </p>
          {calendarHolidays.error && (
            <p role="alert" className="text-sm text-destructive">
              Holiday markers are unavailable. The server preview still
              validates your dates.
            </p>
          )}
          {applicable.map((h) => (
            <p key={h.id} className="mt-1 text-sm">
              {h.date} | {h.name}
            </p>
          ))}
        </details>
        <div className="sm:col-span-2">
          <p className="mb-3 text-sm text-muted-foreground">
            Upcoming holidays:{" "}
            {holidays
              .slice(0, 8)
              .map(
                (h) =>
                  `${h.date}: ${h.name}${h.category === "optional" ? " (optional, working day)" : ""}`,
              )
              .join("; ") || "None configured"}
          </p>
          <Field label="Reason (visible to authorized reviewers)">
            <Textarea name="reason" required minLength={10} maxLength={1000} />
          </Field>
        </div>
        {Object.values(dates).every(Boolean) && (
          <div className="sm:col-span-2">
            <LeaveImpactPreview
              query={preview}
              from={dates.leaveStartDate}
              to={dates.leaveEndDate}
            />
          </div>
        )}
        <p className="text-sm text-muted-foreground sm:col-span-2">
          Paid leave is reserved on submission. The server recalculates working
          days and holidays. Split requests across calendar years.
        </p>
        <Button
          disabled={
            action.isPending ||
            !preview.data ||
            preview.isFetching ||
            preview.isError ||
            (preview.data.paid &&
              (preview.data.remainingBalance === null ||
                preview.data.remainingBalance < 0))
          }
        >
          {action.isPending ? "Submitting..." : "Submit request"}
        </Button>
      </form>
    </Panel>
  );
}
