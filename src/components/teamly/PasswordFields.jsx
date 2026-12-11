"use client";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { passwordRequirements } from "@/lib/password-policy.mjs";
export function PasswordInput({ id, ...props }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="flex gap-2">
      <Input id={id} {...props} type={visible ? "text" : "password"} />
      <Button
        type="button"
        variant="outline"
        size="sm"
        aria-label={`${visible ? "Hide" : "Show"} ${props.name || "password"}`}
        aria-pressed={visible}
        onClick={() => setVisible(!visible)}
      >
        {visible ? "Hide" : "Show"}
      </Button>
    </div>
  );
}
export function PasswordRequirements({ password }) {
  return (
    <ul aria-label="Password requirements" className="space-y-1 text-sm">
      {passwordRequirements.map(([label, check]) => (
        <li
          key={label}
          className={check(password) ? "text-primary" : "text-muted-foreground"}
        >
          {check(password) ? "Met:" : "Required:"} {label}
        </li>
      ))}
    </ul>
  );
}
