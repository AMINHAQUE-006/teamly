import { useRef, useState } from "react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import PersonalLeaveStatus from "./PersonalLeaveStatus";
import { useAuth } from "@/contexts/authContext";
import { Field, PrivateFileButton, useAction, useResource } from "../shared";
import LeaveQueryError from "./LeaveQueryError";
import { formatLeaveDate, formatLeaveRange, leaveButton, leaveSheet } from "./my-leave";

function RequestOverview({ request, typeName }) {
  const metrics = [
    ["Dates", formatLeaveRange(request.leaveStartDate, request.leaveEndDate)],
    ["Charged days", request.days],
    ["Submitted on", formatLeaveDate(request.createdAt)],
  ];
  return (
    <section aria-labelledby="personal-request-overview" className="space-y-3 rounded-[8px] border bg-surface-subtle p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="personal-request-overview" className="text-base font-semibold">{typeName}</h3>
        <PersonalLeaveStatus status={request.status} />
      </div>
      <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
        {metrics.map(([label, value]) => (
          <div key={label} className={label === "Dates" ? "col-span-2" : ""}>
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="mt-0.5 font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function RequestReview({ request }) {
  const history = request.decisions ?? [];
  const latest = history.at(-1);
  const cancelled = latest?.action === "cancel" || request.status === "CANCELLED";
  const reviewer = latest?.actorName || (cancelled ? null : request.approvedBy || request.rejectedBy);
  const reviewedAt = latest?.timestamp || request.decisionAt || request.approvedOn || request.rejectedOn;
  const remarks = latest?.remarks || request.remarks;

  if (!reviewer && !reviewedAt && !remarks && history.length < 2) return null;
  return (
    <section className="space-y-2 border-t pt-4" aria-labelledby="personal-request-review">
      <h3 id="personal-request-review" className="text-base font-semibold">{cancelled ? "Cancellation" : "Review information"}</h3>
      <dl className="space-y-2 text-sm">
        {reviewer && <div><dt className="text-xs text-muted-foreground">{cancelled ? "Cancelled by" : "Reviewer"}</dt><dd>{reviewer}</dd></div>}
        {reviewedAt && <div><dt className="text-xs text-muted-foreground">{cancelled ? "Cancelled on" : "Reviewed on"}</dt><dd>{formatLeaveDate(reviewedAt)}</dd></div>}
        {remarks && <div><dt className="text-xs text-muted-foreground">Remarks</dt><dd className="whitespace-pre-wrap break-words">{remarks}</dd></div>}
      </dl>
      {history.length > 1 && (
        <details className="text-sm">
          <summary className="cursor-pointer font-medium">Decision history</summary>
          <ul className="mt-2 space-y-2">
            {history.map((entry, index) => (
              <li key={`${entry.timestamp}-${index}`} className="rounded-[6px] border p-2">
                <p className="capitalize">{entry.action}{entry.actorName ? ` · ${entry.actorName}` : ""}</p>
                {entry.timestamp && <p className="text-xs text-muted-foreground">{formatLeaveDate(entry.timestamp)}</p>}
                {entry.remarks && <p className="mt-1 whitespace-pre-wrap break-words">{entry.remarks}</p>}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

export default function PersonalLeaveDetails({
  requestId,
  cancelRequested,
  typeNames,
  onClose,
  onCancelled,
  onReturnFocus,
}) {
  const { currentUser } = useAuth();
  const path = `leave/requests/${requestId}`;
  const query = useResource(path);
  const files = useResource("files", { requestId });
  const action = useAction();
  const request = query.data;
  const [confirmCancel, setConfirmCancel] = useState(cancelRequested);
  const [cancelError, setCancelError] = useState("");
  const operation = useRef(false);
  const title = useRef(null);
  const cancelButton = useRef(null);
  const closeButton = useRef(null);

  async function mutate(values, onSuccess) {
    if (operation.current) return;
    operation.current = true;
    try {
      await action.mutateAsync(values);
      onSuccess?.();
    } catch (error) {
      if (values.path.endsWith("/cancel")) setCancelError(error.message);
    } finally {
      operation.current = false;
    }
  }

  function upload(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    form.set("purpose", "attachments");
    form.set("requestId", requestId);
    mutate({ path: "files", body: form }, () => formElement.reset());
  }

  function saveReason(event) {
    event.preventDefault();
    const reason = new FormData(event.currentTarget).get("reason");
    mutate({ path, method: "PATCH", body: { reason } });
  }

  return (
    <Sheet open onOpenChange={(open) => { if (!open && !operation.current) onClose(); }}>
      <SheetContent
        className={leaveSheet}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          if (!confirmCancel || !request?.actions?.cancel) title.current?.focus();
        }}
        onCloseAutoFocus={(event) => { event.preventDefault(); onReturnFocus(); }}
      >
        <SheetHeader className="shrink-0 space-y-0 gap-1 border-b px-5 py-4 pr-14 text-left">
          <SheetTitle ref={title} tabIndex={-1}>Leave request details</SheetTitle>
          <SheetDescription>Review request information and attachments.</SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-5">
          {query.isPending && (
            <div role="status" className="space-y-3">
              <span className="sr-only">Loading request details</span>
              <Skeleton className="h-30 rounded-[8px]" />
              <Skeleton className="h-14 rounded-[8px]" />
              <Skeleton className="h-12 rounded-[8px]" />
            </div>
          )}
          {query.isError && <LeaveQueryError message="Could not load request details." query={query} />}
          {request && (
            <>
              {cancelRequested && confirmCancel && !request.actions?.cancel && (
                <p role="status" className="rounded-[8px] border bg-muted p-3 text-sm">This request is no longer eligible for cancellation.</p>
              )}
              <RequestOverview request={request} typeName={typeNames.get(request.leaveTypeCode) || request.leaveTypeCode} />
              <section className="space-y-2" aria-labelledby="personal-request-info">
                <h3 id="personal-request-info" className="text-base font-semibold">Request information</h3>
                <p className="text-xs font-medium text-muted-foreground">Reason for leave</p>
                <p className="text-sm whitespace-pre-wrap break-words">{request.reason}</p>
                {request.paid === false && <p className="text-sm text-muted-foreground">Unpaid leave</p>}
                {request.balance && (
                  <p className="text-sm text-muted-foreground">
                    Current balance for {request.year}: {request.balance.balance} of {request.balance.allocated} days available.
                  </p>
                )}
                {request.applicableHolidays?.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">Holidays recorded at submission</p>
                    <ul className="mt-1 space-y-0.5 text-sm">
                      {request.applicableHolidays.map((holiday, index) => (
                        <li key={`${holiday.date}-${index}`}>{formatLeaveDate(holiday.date)} · {holiday.name}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {request.requesterRole === "admin" && request.status === "PENDING" && (
                  <p role="status" className="rounded-[8px] border p-3 text-sm">Super Admin leave has no eligible reviewer under the strict higher-rank policy.</p>
                )}
                {request.actions?.edit && (
                  <form key={request.updatedAt} className="space-y-2" onSubmit={saveReason}>
                    <Field label="Edit your reason">
                      <Textarea name="reason" required minLength={10} maxLength={1000} defaultValue={request.reason} className="rounded-[6px] text-sm shadow-none" />
                    </Field>
                    <Button type="submit" variant="outline" className={leaveButton} disabled={action.isPending}>Save reason</Button>
                  </form>
                )}
              </section>
              <RequestReview request={request} />
              <section className="space-y-2 border-t pt-4" aria-labelledby="personal-request-attachments">
                <h3 id="personal-request-attachments" className="text-base font-semibold">Attachments</h3>
                {files.isPending && <p role="status" className="text-sm text-muted-foreground">Loading attachments…</p>}
                {files.isError && <LeaveQueryError message="Could not load attachments." query={files} />}
                {files.data?.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {files.data.map((file) => <PrivateFileButton key={file.id} file={file} />)}
                  </div>
                )}
                {files.data?.length === 0 && <p className="text-sm text-muted-foreground">No attachments.</p>}
                {request.employeeId === currentUser.id && (
                  <form onSubmit={upload} className="space-y-2">
                    <Field label="Private attachment (up to 5 MiB)">
                      <Input type="file" name="file" required accept="image/png,image/jpeg,image/webp,application/pdf" className="h-10 rounded-[6px] shadow-none" />
                    </Field>
                    <Button type="submit" variant="outline" className={leaveButton} disabled={action.isPending}>Upload attachment</Button>
                  </form>
                )}
              </section>
            </>
          )}
        </div>
        <footer className="flex flex-wrap justify-end gap-2 border-t px-5 py-3">
          <Button ref={closeButton} type="button" variant="outline" className={leaveButton} disabled={action.isPending} onClick={onClose}>Close details</Button>
          {request?.actions?.cancel && (
            <Button
              ref={cancelButton}
              type="button"
              variant="destructive"
              className={leaveButton}
              disabled={action.isPending}
              onClick={() => { setCancelError(""); setConfirmCancel(true); }}
            >
              Cancel request
            </Button>
          )}
        </footer>
        {request?.actions?.cancel && (
          <AlertDialog open={confirmCancel} onOpenChange={(open) => { if (!operation.current) setConfirmCancel(open); }}>
            <AlertDialogContent className="z-[70] rounded-[8px]" onCloseAutoFocus={(event) => {
              event.preventDefault();
              (cancelButton.current || closeButton.current)?.focus();
            }}>
              <AlertDialogHeader>
                <AlertDialogTitle>Cancel this leave request?</AlertDialogTitle>
                <AlertDialogDescription>
                  {request.reserved ? "The reserved days will be returned to your balance. " : ""}This action cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              {cancelError && <p role="alert" className="text-sm text-error">{cancelError}</p>}
              <AlertDialogFooter>
                <AlertDialogCancel className={leaveButton} disabled={action.isPending}>Keep request</AlertDialogCancel>
                <AlertDialogAction
                  className={`${leaveButton} bg-destructive text-destructive-foreground hover:bg-destructive/90`}
                  disabled={action.isPending}
                  onClick={(event) => {
                    event.preventDefault();
                    setCancelError("");
                    mutate({ path: `${path}/cancel`, body: { remarks: "" } }, onCancelled);
                  }}
                >
                  {action.isPending ? "Cancelling…" : "Confirm cancellation"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </SheetContent>
    </Sheet>
  );
}
