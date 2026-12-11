"use client";
import { useState } from "react";
import { useAuth } from "@/contexts/authContext";
import { useMyLeaveRequests, useLeaveBalance } from "@/hooks/rest/leave";
import {
  Field,
  Heading,
  Pager,
  Panel,
  selectClass,
  State,
  useResource,
} from "../shared";
import LeaveApplicationForm from "./LeaveApplicationForm";
import LeaveRequestDetails from "./LeaveRequestDetails";
import LeaveRequestsTable from "./LeaveRequestsTable";
export default function MyLeavePage() {
  const { currentUser } = useAuth();
  const [page, setPage] = useState(1),
    [status, setStatus] = useState(""),
    [selected, setSelected] = useState(null);
  const query = useMyLeaveRequests({ page, status }),
    types = useResource("leave/types"),
    departments = useResource("departments"),
    balances = useLeaveBalance(new Date().getFullYear(), currentUser.id);
  const holidays = useResource("holidays", {
    year: new Date().getFullYear(),
    active: true,
    limit: 100,
  });
  return (
    <>
      <Heading
        title="My Leave"
        description="Request time away, track decisions and view personal balances."
      />
      <div className="space-y-6">
        <State query={balances}>
          <Panel title="My leave balances">
            <div className="flex flex-wrap gap-5">
              {balances.data?.[0]?.leaves.map((b) => (
                <p key={b.leaveTypeCode}>
                  {b.leaveTypeCode}: {b.balance} available of {b.allocated}
                </p>
              ))}
            </div>
            {!balances.data?.length && (
              <p className="text-sm text-muted-foreground">
                Contact your administrator to initialize balances.
              </p>
            )}
          </Panel>
        </State>
        {currentUser.role === "admin" && (
          <p className="rounded-md border p-3 text-sm">
            Your leave has no eligible reviewer under the strict higher-rank
            policy.
          </p>
        )}
        <State query={types}>
          <LeaveApplicationForm
            types={types.data || []}
            holidays={holidays.data?.items || []}
          />
        </State>
        <Field label="Status">
          <select
            className={selectClass}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All requests</option>
            {["PENDING", "APPROVED", "REJECTED", "CANCELLED"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </Field>
        <State query={query}>
          <LeaveRequestsTable
            items={query.data?.items}
            departments={departments.data}
            onSelect={setSelected}
          />
          <Pager data={query.data} page={page} setPage={setPage} />
        </State>
      </div>
      {selected && (
        <LeaveRequestDetails
          key={selected}
          requestId={selected}
          onClose={() => setSelected(null)}
        />
      )}
    </>
  );
}
