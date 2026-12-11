"use client";

import { useRef, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/authContext";
import { useLeaveBalance } from "@/hooks/rest/leave";
import { todayIn } from "@/lib/domain.mjs";
import { useResource } from "../shared";
import LeaveApplicationForm from "./LeaveApplicationForm";
import LeaveBalanceOverview from "./LeaveBalanceOverview";
import PersonalLeaveHistory from "./PersonalLeaveHistory";
import { leaveButton } from "./my-leave";

export default function MyLeavePage() {
  const { currentUser } = useAuth();
  const types = useResource("leave/types");
  const settings = useResource("settings");
  const today = settings.data?.timeZone ? todayIn(settings.data.timeZone) : undefined;
  const year = today ? Number(today.slice(0, 4)) : new Date().getFullYear();
  const balances = useLeaveBalance(year, currentUser.id);
  const [applying, setApplying] = useState(false);
  const applyButton = useRef(null);
  const applicationOrigin = useRef(null);

  function openApplication(event) {
    applicationOrigin.current = event.currentTarget;
    setApplying(true);
  }

  return (
    <div className="min-w-0 space-y-6">
      <header className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-[30px] leading-tight font-semibold tracking-tight">My Leave</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage your time off, view balances and track leave requests.
          </p>
        </div>
        <Button ref={applyButton} type="button" aria-haspopup="dialog" className={leaveButton} onClick={openApplication}>
          <Plus aria-hidden="true" />
          Apply for leave
        </Button>
      </header>

      <LeaveBalanceOverview balances={balances} types={types} year={year} />
      <PersonalLeaveHistory types={types.data} onApply={openApplication} />

      {applying && (
        <LeaveApplicationForm
          types={types}
          user={currentUser}
          today={today}
          year={year}
          onClose={(submitted) => {
            if (submitted) applicationOrigin.current = applyButton.current;
            setApplying(false);
          }}
          onReturnFocus={() => {
            const origin = applicationOrigin.current;
            (origin?.isConnected ? origin : applyButton.current)?.focus();
          }}
        />
      )}
    </div>
  );
}
