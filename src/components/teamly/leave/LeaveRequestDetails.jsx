"use client";
import { useState } from "react";
import { useAuth } from "@/contexts/authContext";
import { ROLES } from "@/lib/rbac.mjs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
import {
  Field,
  PrivateFileButton,
  State,
  useAction,
  useResource,
} from "../shared";
import LeaveReviewDialog from "./LeaveReviewDialog";
export default function LeaveRequestDetails({ requestId, onClose }) {
  const query = useResource(`leave/requests/${requestId}`),
    files = useResource("files", { requestId }),
    action = useAction();
  const { currentUser } = useAuth();
  const [decision, setDecision] = useState(null),
    [cancel, setCancel] = useState(false);
  const request = query.data;
  async function upload(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    form.set("purpose", "attachments");
    form.set("requestId", requestId);
    try {
      await action.mutateAsync({ path: "files", body: form });
      event.target.reset();
    } catch {}
  }
  return (
    <>
      {decision && request ? (
        <LeaveReviewDialog
          request={request}
          decision={decision}
          onClose={() => {
            setDecision(null);
            query.refetch();
          }}
        />
      ) : (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open && !action.isPending) onClose();
          }}
        >
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>Leave request details</DialogTitle>
              <DialogDescription>
                Request information, attachments and approval decision.
              </DialogDescription>
            </DialogHeader>
            <State query={query}>
              {request && (
                <div className="space-y-4 text-sm">
                  <p className="font-semibold">
                    {request.employeeName} |{" "}
                    {ROLES[request.requesterRole]?.label} | {request.status}
                  </p>
                  <p>
                    {request.leaveTypeCode}: {request.leaveStartDate} to{" "}
                    {request.leaveEndDate} | {request.days} chargeable days
                  </p>
                  <p>
                    {request.departmentName} | {request.designation}
                  </p>
                  <p>Submitted: {request.createdAt?.slice(0, 10)}</p>
                  <p className="whitespace-pre-wrap">{request.reason}</p>
                  <p>
                    Holidays at submission:{" "}
                    {request.applicableHolidays
                      ?.map((h) => `${h.date} (${h.name})`)
                      .join(", ") || "None recorded"}
                  </p>
                  <p>
                    Current balance:{" "}
                    {request.balance
                      ? `${request.balance.balance} available of ${request.balance.allocated}`
                      : "Unpaid or not initialized"}
                  </p>
                  {request.processedBy && (
                    <p>
                      Decision: {request.status} | Reviewer:{" "}
                      {request.decisions?.at(-1)?.actorName || request.approvedBy ||
                        request.rejectedBy ||
                        request.processedBy}{" "}
                      |{" "}
                      {ROLES[request.reviewerRole]?.label || "Legacy reviewer"}{" "}
                      |{" "}
                      {request.decisionAt ||
                        request.approvedOn ||
                        request.rejectedOn}
                    </p>
                  )}
                  {request.decisions?.length > 0 && (
                    <div>
                      <p className="font-medium">Decision history</p>
                      {request.decisions.map((d, i) => (
                        <p key={i}>
                          {d.timestamp} | {d.action} | {d.actorName} (
                          {ROLES[d.actorRole]?.label}) | {d.remarks}
                        </p>
                      ))}
                    </div>
                  )}
                  {request.remarks && (
                    <p>Reviewer remarks: {request.remarks}</p>
                  )}
                  {request.requesterRole === "admin" &&
                    request.status === "PENDING" && (
                      <p role="status" className="rounded-md bg-muted p-3">
                        Super Admin leave has no eligible reviewer under the
                        strict higher-rank policy. Self-approval is unavailable.
                      </p>
                    )}
                  <div className="flex gap-2">
                    {request.actions?.approve && (
                      <Button onClick={() => setDecision("approve")}>
                        Approve
                      </Button>
                    )}
                    {request.actions?.reject && (
                      <Button
                        variant="destructive"
                        onClick={() => setDecision("reject")}
                      >
                        Reject
                      </Button>
                    )}
                    {request.actions?.cancel && (
                      <Button
                        variant="outline"
                        disabled={action.isPending}
                        onClick={() => setCancel(true)}
                      >
                        Cancel request
                      </Button>
                    )}
                  </div>
                  {request.actions?.edit && (
                    <form
                      key={request.updatedAt}
                      className="space-y-3"
                      onSubmit={async (e) => {
                        e.preventDefault();
                        try {
                          await action.mutateAsync({
                            path: `leave/requests/${requestId}`,
                            method: "PATCH",
                            body: {
                              reason: new FormData(e.currentTarget).get(
                                "reason",
                              ),
                            },
                          });
                        } catch {}
                      }}
                    >
                      <Field label="Edit your reason">
                        <Textarea
                          name="reason"
                          required
                          minLength={10}
                          maxLength={1000}
                          defaultValue={request.reason}
                        />
                      </Field>
                      <Button disabled={action.isPending}>Save reason</Button>
                    </form>
                  )}
                  <State query={files}>
                    <div className="flex flex-wrap gap-2">
                      {files.data?.map((file) => (
                        <PrivateFileButton key={file.id} file={file} />
                      ))}
                    </div>
                  </State>
                  {request.employeeId === currentUser.id && (
                    <form
                      onSubmit={upload}
                      className="flex flex-wrap items-end gap-3"
                    >
                      <Field label="Private attachment (up to 5 MiB)">
                        <Input
                          type="file"
                          name="file"
                          required
                          accept="image/png,image/jpeg,image/webp,application/pdf"
                        />
                      </Field>
                      <Button disabled={action.isPending}>
                        Upload attachment
                      </Button>
                    </form>
                  )}
                  <Button variant="outline" onClick={onClose}>
                    Close details
                  </Button>
                </div>
              )}
            </State>
          </DialogContent>
        </Dialog>
      )}
      <AlertDialog open={cancel} onOpenChange={setCancel}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel this leave request?</AlertDialogTitle>
            <AlertDialogDescription>
              The reserved balance will be refunded once. This action cannot be
              undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={action.isPending}>
              Keep request
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={action.isPending}
              onClick={async (e) => {
                e.preventDefault();
                try {
                  await action.mutateAsync({
                    path: `leave/requests/${requestId}/cancel`,
                    body: { remarks: "" },
                  });
                  setCancel(false);
                  onClose();
                } catch {}
              }}
            >
              Confirm cancellation
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
