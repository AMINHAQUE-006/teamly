"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Field, State, useAction, useResource } from "../shared";
export default function LeaveReviewDialog({ request, decision, onClose }) {
  const action = useAction(),
    [remarks, setRemarks] = useState("");
  const preview = useResource("availability", {
    from: request.leaveStartDate,
    to: request.leaveEndDate,
    requestId: request.id,
  });
  async function confirm(event) {
    event.preventDefault();
    try {
      await action.mutateAsync({
        path: `leave/requests/${request.id}/${decision}`,
        body: { remarks },
      });
      onClose();
    } catch {}
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !action.isPending) onClose();
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {decision === "approve" ? "Approve leave" : "Reject leave"}
          </DialogTitle>
          <DialogDescription>
            Confirm your decision for {request.employeeName}. One eligible
            decision completes the review.
          </DialogDescription>
        </DialogHeader>
        <State query={preview}>
          <div className="max-h-40 space-y-2 overflow-y-auto text-sm">
            {preview.data?.map((r) => (
              <p
                key={r.date + r.departmentId}
                className={
                  r.conflict ? "text-destructive" : "text-muted-foreground"
                }
              >
                {r.date}:{" "}
                {r.nonWorkingDay
                  ? "Non-working day"
                  : `${r.available} available of ${r.working} working; ${r.pending} pending; minimum ${r.minimumStaffing}${r.conflict ? " - Staffing warning" : ""}`}
              </p>
            ))}
          </div>
        </State>
        <p className="text-sm text-muted-foreground">
          Staffing warnings inform the decision and do not automatically block
          approval.
        </p>
        <form className="space-y-4" onSubmit={confirm}>
          <Field
            label={
              decision === "reject"
                ? "Rejection reason (required)"
                : "Reviewer remarks (optional)"
            }
          >
            <Textarea
              required={decision === "reject"}
              maxLength={500}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
            />
          </Field>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={action.isPending}
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button
              variant={decision === "reject" ? "destructive" : "default"}
              disabled={
                action.isPending ||
                preview.isLoading ||
                preview.isError ||
                (decision === "reject" && !remarks.trim())
              }
            >
              {action.isPending ? "Saving..." : "Confirm decision"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
