"use client";
import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/authContext";
import { useLeaveRequests } from "@/hooks/rest/leave";
import { Button } from "@/components/ui/button";
import {
  Heading,
  Pager,
  Panel,
  PermissionOnly,
  State,
  useResource,
} from "../shared";
import LeaveRequestFilters from "./LeaveRequestFilters";
import LeaveRequestsTable from "./LeaveRequestsTable";
import LeaveRequestDetails from "./LeaveRequestDetails";
export default function LeaveRequestsPage() {
  const { currentUser } = useAuth();
  const [filters, setFilters] = useState({ status: "PENDING" }),
    [search, setSearch] = useState(""),
    [page, setPage] = useState(1),
    [selected, setSelected] = useState(null);
  useEffect(() => {
    const timer = setTimeout(() => setSearch(filters.search || ""), 300);
    return () => clearTimeout(timer);
  }, [filters.search]);
  const query = useLeaveRequests({ ...filters, search, page }),
    departments = useResource("departments"),
    types = useResource("leave/types");
  const summary = query.data?.summary || {};
  return (
    <PermissionOnly permission="leave.review">
      <Heading
        title="Leave Requests"
        description="Review eligible requests and assess their impact on department staffing."
      >
        <span className="text-sm">{summary.PENDING || 0} pending requests</span>
      </Heading>
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            ["Pending", summary.PENDING],
            ["Approved", summary.APPROVED],
            ["Rejected", summary.REJECTED],
            ["Employees on leave today", query.data?.onLeaveToday],
          ].map(([label, value]) => (
            <Panel key={label}>
              <p className="text-sm text-muted-foreground">{label}</p>
              <p className="mt-2 text-2xl font-semibold">{value || 0}</p>
            </Panel>
          ))}
        </div>
        <div
          role="tablist"
          aria-label="Request status"
          className="flex flex-wrap gap-2"
        >
          {["PENDING", "APPROVED", "REJECTED", "CANCELLED", ""].map(
            (status) => (
              <Button
                key={status}
                role="tab"
                aria-selected={filters.status === status}
                variant={filters.status === status ? "default" : "outline"}
                onClick={() => {
                  setFilters({ ...filters, status });
                  setPage(1);
                }}
              >
                {status || "All requests"}
              </Button>
            ),
          )}
        </div>
        <LeaveRequestFilters
          filters={filters}
          onChange={(next) => {
            setFilters(next);
            setPage(1);
          }}
          departments={departments.data}
          types={types.data}
          admin={currentUser.role === "admin"}
        />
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
    </PermissionOnly>
  );
}
