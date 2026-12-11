"use client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ROLES } from "@/lib/rbac.mjs";
import { Empty } from "../shared";
export default function LeaveRequestsTable({ items, departments, onSelect }) {
  if (!items?.length)
    return <Empty>No leave requests match these filters.</Empty>;
  return (
    <div className="overflow-x-auto rounded-lg border bg-card">
      <table className="w-full text-left text-sm">
        <thead className="border-b bg-muted/40">
          <tr>
            {[
              "Employee",
              "Department",
              "Role",
              "Leave type",
              "Dates",
              "Charged days",
              "Submitted",
              "Status",
              "Actions",
            ].map((h) => (
              <th key={h} className="p-3">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {items.map((r) => (
            <tr key={r.id} className="border-b">
              <td className="p-3">
                <span
                  aria-hidden
                  className="mr-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-muted font-semibold"
                >
                  {r.employeeName?.slice(0, 1)}
                </span>
                {r.employeeName}
              </td>
              <td className="p-3">
                {departments?.find(
                  (d) => d.id === (r.currentDepartmentId || r.departmentId),
                )?.name || "Unassigned"}
              </td>
              <td className="p-3">{ROLES[r.requesterRole]?.label}</td>
              <td className="p-3">{r.leaveTypeCode}</td>
              <td className="whitespace-nowrap p-3">
                {r.leaveStartDate}
                <br />
                {r.leaveEndDate}
              </td>
              <td className="p-3">{r.days}</td>
              <td className="p-3">{r.createdAt?.slice(0, 10)}</td>
              <td className="p-3">
                <Badge
                  variant={r.status === "APPROVED" ? "default" : "secondary"}
                >
                  {r.status}
                </Badge>
              </td>
              <td className="p-3">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onSelect(r.id)}
                >
                  View details
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
