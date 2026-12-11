import { useId, useState } from "react";
import { CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { holidayApplies } from "@/lib/holiday-rules.mjs";
import { useResource } from "../shared";
import { calendarDate, formatLeaveRange, leaveButton, leaveDateValue } from "./my-leave";

function LeaveRangeCalendar({ user, today, range, onChange, onDone }) {
  const [month, setMonth] = useState(range?.from || calendarDate(today) || new Date());
  const holidays = useResource("holidays", {
    year: month.getFullYear(),
    month: month.getMonth() + 1,
    active: true,
    mine: true,
    limit: 100,
  });
  const applicable = holidays.data?.items.filter((holiday) => holidayApplies(holiday, user)) ?? [];
  const selectingEnd = range?.from && !range.to;
  const rangeYear = range?.from?.getFullYear();

  return (
    <>
      <Calendar
        mode="range"
        autoFocus
        resetOnSelect
        required
        showOutsideDays={false}
        month={month}
        onMonthChange={setMonth}
        selected={range}
        onSelect={onChange}
        disabled={(day) =>
          Boolean((today && leaveDateValue(day) < today) || (selectingEnd && day.getFullYear() !== rangeYear))
        }
        modifiers={{
          holiday: applicable.filter((item) => item.category !== "optional").map(({ date }) => calendarDate(date)),
          optional: applicable.filter((item) => item.category === "optional").map(({ date }) => calendarDate(date)),
        }}
        modifiersClassNames={{
          holiday: "[&>button]:underline [&>button]:decoration-2 [&>button]:underline-offset-4",
          optional: "[&>button]:border [&>button]:border-dashed [&>button]:border-current",
        }}
        className="mx-auto p-1"
      />
      <div className="space-y-2 border-t px-2 pt-3">
        <p className="text-xs text-muted-foreground">
          Underlined dates are holidays. Dashed dates are optional holidays and may be charged as working days.
        </p>
        {holidays.isError && (
          <p role="status" className="text-xs text-error">Holiday markers are unavailable. The server will still check selected dates.</p>
        )}
        {applicable.length > 0 && (
          <ul aria-label="Holidays this month" className="max-h-20 space-y-0.5 overflow-y-auto text-xs text-muted-foreground">
            {applicable.map((item) => (
              <li key={item.id}>{formatLeaveRange(item.date)} · {item.name}{item.category === "optional" ? " (optional)" : ""}</li>
            ))}
          </ul>
        )}
        <p role="status" className="text-sm">
          {range?.from
            ? formatLeaveRange(leaveDateValue(range.from), leaveDateValue(range.to))
            : "Choose a start date."}
        </p>
        {selectingEnd && (
          <p className="text-xs text-muted-foreground">Choose an end date in {rangeYear}, or use this date for single-day leave.</p>
        )}
        <div className="flex justify-end gap-2">
          {range?.from && (
            <Button type="button" variant="ghost" className={leaveButton} onClick={() => onChange(undefined)}>Clear</Button>
          )}
          <Button type="button" className={leaveButton} onClick={onDone}>
            {range?.from ? "Use dates" : "Done"}
          </Button>
        </div>
      </div>
    </>
  );
}

export default function LeaveDateRangePicker({ user, today, from, to, onChange, disabled }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(undefined);
  const id = useId();

  function togglePicker(next) {
    if (next) setDraft(from ? { from: calendarDate(from), to: calendarDate(to) } : undefined);
    setOpen(next);
  }

  function apply() {
    onChange({ from: leaveDateValue(draft?.from), to: leaveDateValue(draft?.to || draft?.from) });
    setOpen(false);
  }

  return (
    <div className="space-y-2">
      <label id={id} className="text-sm font-semibold">Leave dates</label>
      <Popover open={open} onOpenChange={togglePicker} modal>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            disabled={disabled}
            aria-labelledby={`${id} ${id}-value`}
            className={`w-full justify-start bg-background text-left font-normal ${leaveButton}`}
          >
            <CalendarDays aria-hidden="true" />
            <span id={`${id}-value`}>{from ? formatLeaveRange(from, to) : "Select a date range"}</span>
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          aria-label="Choose leave dates"
          className="z-[60] w-[min(20rem,calc(100vw-1.5rem))] max-h-[var(--radix-popover-content-available-height)] overflow-auto rounded-[8px] p-2"
          onOpenAutoFocus={(event) => event.preventDefault()}
        >
          <LeaveRangeCalendar user={user} today={today} range={draft} onChange={setDraft} onDone={apply} />
        </PopoverContent>
      </Popover>
    </div>
  );
}
