"use client";
import { useState } from "react";
import { toast } from "sonner";
import { auth } from "@/firebase/client";
import {
  changeOwnPassword,
  passwordErrorMessage,
} from "@/lib/change-password.mjs";
import { passwordChangeSchema } from "@/lib/password-policy.mjs";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Field, Panel } from "./shared";
import { PasswordInput, PasswordRequirements } from "./PasswordFields";
const empty = () => ({
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
});
export default function AccountSecurity({ employee }) {
  const [open, setOpen] = useState(false),
    [values, setValues] = useState(empty),
    [pending, setPending] = useState(false),
    [error, setError] = useState("");
  function close(next) {
    if (pending) return;
    setValues(empty());
    setError("");
    setOpen(next);
  }
  async function submit(event) {
    event.preventDefault();
    const parsed = passwordChangeSchema.safeParse(values);
    if (!parsed.success) {
      setError(parsed.error.issues.map((i) => i.message).join(" "));
      return;
    }
    setPending(true);
    setError("");
    try {
      await changeOwnPassword(auth?.currentUser, values);
      toast.success("Password updated successfully.");
      setOpen(false);
    } catch (e) {
      setError(passwordErrorMessage(e));
    } finally {
      setValues(empty());
      setPending(false);
    }
  }
  return (
    <Panel title="Account & Security">
      <p className="mb-3 text-sm">
        {employee.email} |{" "}
        {employee.active ? "Active account" : "Inactive account"}
      </p>
      <Button variant="outline" onClick={() => close(true)}>
        Change Password
      </Button>
      <Dialog open={open} onOpenChange={close}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change password</DialogTitle>
            <DialogDescription>
              Verify your current password and choose a secure new password.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            {[
              ["currentPassword", "Current password"],
              ["newPassword", "New password"],
              ["confirmPassword", "Confirm new password"],
            ].map(([key, label]) => (
              <Field key={key} label={label}>
                <PasswordInput
                  name={key}
                  autoComplete={
                    key === "currentPassword"
                      ? "current-password"
                      : "new-password"
                  }
                  required
                  disabled={pending}
                  value={values[key]}
                  onChange={(e) =>
                    setValues({ ...values, [key]: e.target.value })
                  }
                />
              </Field>
            ))}
            <PasswordRequirements password={values.newPassword} />
            {values.confirmPassword &&
              values.newPassword !== values.confirmPassword && (
                <p role="alert" className="text-sm text-destructive">
                  Passwords do not match.
                </p>
              )}
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={pending}
                onClick={() => close(false)}
              >
                Cancel
              </Button>
              <Button disabled={pending}>
                {pending ? "Updating..." : "Update Password"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </Panel>
  );
}
