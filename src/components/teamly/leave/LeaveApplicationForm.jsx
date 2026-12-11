"use client";

import { useId, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useLeaveBalance } from "@/hooks/rest/leave";
import { api } from "@/lib/api/client";
import { Field, useAction } from "../shared";
import LeaveDateRangePicker from "./LeaveDateRangePicker";
import LeaveImpactPreview from "./LeaveImpactPreview";
import LeaveQueryError from "./LeaveQueryError";
import { leaveButton, leaveSheet } from "./my-leave";

function LeaveTypePicker({ types, code, onChange, balanceQuery, year, disabled }) {
  const id = useId();
  const active = types.data?.filter((type) => type.active) ?? [];
  const balances = new Map(balanceQuery.data?.[0]?.leaves.map((entry) => [entry.leaveTypeCode, entry.balance]));
  const balanceLabel = (type) => {
    if (!type.paid) return "Unpaid";
    const balance = balances.get(type.code);
    if (balance !== undefined) return `${balance} ${balance === 1 ? "day" : "days"} available`;
    if (balanceQuery.isPending) return "Loading balance";
    return balanceQuery.isError ? "Balance unavailable" : "Balance not initialized";
  };

  if (types.isPending) {
    return <div role="status"><span className="sr-only">Loading leave types</span><Skeleton className="h-19 rounded-[8px]" /></div>;
  }

  if (!active.length && !types.isError) {
    return <p role="status" className="rounded-[8px] border p-3 text-sm">No active leave types are available. Contact your administrator.</p>;
  }

  return (
    <fieldset disabled={disabled} className="min-w-0 space-y-2">
      <legend id={id} className="text-sm font-semibold">Leave type</legend>
      {types.isError && <LeaveQueryError message="Could not load leave types." query={types} />}
      {active.length > 0 && (
        <>
          <p className="text-xs text-muted-foreground">Balances shown for {year}.</p>
          {balanceQuery.isError && !balanceQuery.data && <LeaveQueryError message="Could not load balance amounts." query={balanceQuery} />}
          {active.length <= 4 ? (
            <div className="grid gap-2 sm:grid-cols-2">
              {active.map((type) => (
                <label
                  key={type.code}
                  className="flex min-w-0 cursor-pointer items-start gap-3 rounded-[8px] border bg-background p-3 has-checked:border-ring has-checked:bg-accent has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring"
                >
                  <input type="radio" required name="leaveTypeCode" value={type.code} checked={code === type.code} onChange={() => onChange(type.code)} className="mt-0.5 size-4 shrink-0 accent-primary" />
                  <span className="min-w-0">
                    <span className="block text-sm font-medium break-words">{type.name} <span className="text-xs text-muted-foreground">({type.code})</span></span>
                    <span className="mt-1 block text-xs text-muted-foreground">{balanceLabel(type)}</span>
                  </span>
                </label>
              ))}
            </div>
          ) : (
            <Select value={code} onValueChange={onChange} required disabled={disabled}>
              <SelectTrigger aria-labelledby={id} className="h-10 rounded-[6px] bg-background shadow-none"><SelectValue placeholder="Select leave type" /></SelectTrigger>
              <SelectContent className="z-[60]">
                {active.map((type) => (
                  <SelectItem key={type.code} value={type.code}>{type.name} ({type.code}) · {balanceLabel(type)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </>
      )}
    </fieldset>
  );
}

export default function LeaveApplicationForm({ types, user, today, year, onClose, onReturnFocus }) {
  const [code, setCode] = useState("");
  const [range, setRange] = useState({ from: "", to: "" });
  const [reason, setReason] = useState("");
  const [reasonTouched, setReasonTouched] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const title = useRef(null);
  const saving = useRef(false);
  const formId = useId();
  const reasonHelp = `${formId}-reason-help`;
  const reasonError = `${formId}-reason-error`;
  const action = useAction();
  const selectedYear = range.from ? Number(range.from.slice(0, 4)) : year;
  const balances = useLeaveBalance(selectedYear, user.id);
  const type = types.data?.find((type) => type.code === code && type.active);
  const dates = { leaveTypeCode: code, leaveStartDate: range.from, leaveEndDate: range.to };
  const dateError = range.from && today && range.from < today ? "Choose dates that start today or later." :
    range.from && (range.from > range.to || range.from.slice(0, 4) !== range.to.slice(0, 4)) ?
      "Choose an ordered date range within one calendar year." : "";
  const canPreview = Boolean(type && range.from && range.to && !dateError);
  const preview = useQuery({
    queryKey: ["leave-preview", user.id, dates],
    queryFn: ({ signal }) => api("leave/preview", { method: "POST", body: dates, signal }),
    enabled: canPreview,
    retry: false,
  });
  const reasonValid = reason.trim().length >= 10 && reason.trim().length <= 1000;
  const remaining = preview.data?.remainingBalance;
  const blocker = !type ? "Choose an active leave type to continue." :
    !range.from ? "Select your leave dates to continue." :
    dateError || (preview.isFetching ? "Checking dates and balance…" :
      preview.isError || !preview.data ? "Resolve the request summary before submitting." :
        preview.data.paid && remaining === null ? "Ask your administrator to initialize the balance for this leave type." :
          preview.data.paid && remaining < 0 ? "There is not enough available balance for these dates." :
            !reasonValid ? "Enter a reason of at least 10 characters." : "");

  function closeApplication() {
    if (saving.current || action.isPending) return;
    if (code || range.from || reason) setConfirmDiscard(true);
    else onClose();
  }

  async function submit(event) {
    event.preventDefault();
    if (saving.current || blocker || action.isPending) return;

    saving.current = true;
    setSubmitError("");
    try {
      await action.mutateAsync({ path: "leave/requests", body: { ...dates, reason } });
      onClose(true);
    } catch (error) {
      setSubmitError(error.message);
    } finally {
      saving.current = false;
    }
  }

  return (
    <Sheet open onOpenChange={(open) => { if (!open) closeApplication(); }}>
      <SheetContent
        className={leaveSheet}
        onOpenAutoFocus={(event) => { event.preventDefault(); title.current?.focus(); }}
        onCloseAutoFocus={(event) => { event.preventDefault(); onReturnFocus(); }}
      >
        <SheetHeader className="shrink-0 space-y-0 gap-1 border-b px-5 py-4 pr-14 text-left">
          <SheetTitle ref={title} tabIndex={-1}>Apply for leave</SheetTitle>
          <SheetDescription>Submit a new time-off request.</SheetDescription>
        </SheetHeader>
        <form id={formId} onSubmit={submit} className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 py-4">
          <LeaveTypePicker
            types={types}
            code={code}
            year={selectedYear}
            balanceQuery={balances}
            disabled={action.isPending}
            onChange={(value) => { setCode(value); setSubmitError(""); }}
          />
          <LeaveDateRangePicker
            user={user}
            today={today}
            from={range.from}
            to={range.to}
            disabled={action.isPending}
            onChange={(value) => { setRange(value); setSubmitError(""); }}
          />
          {dateError && <p role="alert" className="text-sm text-error">{dateError}</p>}
          <div className="space-y-1.5">
            <Field label="Reason for leave">
              <Textarea
                name="reason"
                required
                minLength={10}
                maxLength={1000}
                rows={3}
                disabled={action.isPending}
                value={reason}
                onBlur={() => setReasonTouched(true)}
                onChange={(event) => { setReason(event.target.value); setSubmitError(""); }}
                placeholder="Briefly describe your reason for taking leave..."
                aria-invalid={reasonTouched && !reasonValid || undefined}
                aria-describedby={reasonTouched && !reasonValid ? `${reasonHelp} ${reasonError}` : reasonHelp}
                className="min-h-20 rounded-[6px] bg-background text-sm shadow-none"
              />
            </Field>
            <p id={reasonHelp} className="text-xs text-muted-foreground">Only authorized reviewers can view your reason.</p>
            {reasonTouched && !reasonValid && <p id={reasonError} className="text-xs text-error">Enter a reason of at least 10 characters.</p>}
          </div>
          <LeaveImpactPreview enabled={canPreview} query={preview} />
          <div className="space-y-1.5 border-t pt-3 text-xs text-muted-foreground">
            <h3 className="text-sm font-semibold text-foreground">Leave policy</h3>
            <p>Paid leave is reserved on submission. Final chargeable days are recalculated by the server.</p>
            <p>Requests must start today or later. Split requests that span calendar years.</p>
            {user.role === "admin" && <p>Your leave has no eligible reviewer under the strict higher-rank policy.</p>}
          </div>
        </form>
        <footer className="space-y-2 border-t bg-card px-5 py-3">
          {submitError && <p role="alert" className="text-sm text-error">{submitError}</p>}
          {blocker && !action.isPending && <p role="status" className="text-xs text-muted-foreground">{blocker}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" className={leaveButton} disabled={action.isPending} onClick={closeApplication}>Cancel</Button>
            <Button type="submit" form={formId} className={leaveButton} disabled={Boolean(blocker)} loading={action.isPending}>
              {action.isPending ? "Submitting…" : "Submit request"}
            </Button>
          </div>
        </footer>
        <AlertDialog open={confirmDiscard} onOpenChange={setConfirmDiscard}>
          <AlertDialogContent className="z-[70] rounded-[8px]" onCloseAutoFocus={(event) => { event.preventDefault(); title.current?.focus(); }}>
            <AlertDialogHeader>
              <AlertDialogTitle>Discard this request?</AlertDialogTitle>
              <AlertDialogDescription>Your selected leave dates and reason will be cleared.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className={leaveButton}>Keep editing</AlertDialogCancel>
              <AlertDialogAction className={leaveButton} onClick={() => onClose()}>Discard draft</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </SheetContent>
    </Sheet>
  );
}
