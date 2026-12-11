"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Empty,
  Field,
  Heading,
  Panel,
  selectClass,
  State,
  useResource,
} from "./shared";
const localToday = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};
export default function Calendar() {
  const [personal, setPersonal] = useState(false);
  const [from, setFrom] = useState(localToday),
    [to, setTo] = useState(localToday),
    [departmentId, setDepartment] = useState("");
  const query = useResource("availability", { from, to, departmentId }),
    departments = useResource("departments");
  const myRequests = useResource("leave/requests", {
    mine: true,
    from,
    to,
    limit: 100,
  });
  const holidays = useResource("holidays", {
    mine: true,
    from,
    to,
    active: true,
    limit: 100,
  });
  return (
    <>
      <Heading
        title="Team calendar"
        description="Approved leave and department availability. View up to 93 days at a time."
      />
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <Field label="From date">
          <Input
            type="date"
            required
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </Field>
        <Field label="To date">
          <Input
            type="date"
            required
            min={from}
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </Field>
        <Field label="Department">
          <select
            value={departmentId}
            className={selectClass}
            onChange={(e) => setDepartment(e.target.value)}
          >
            <option value="">All departments</option>
            {departments.data
              ?.filter((d) => d.active)
              .map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
          </select>
        </Field>
      </div>
      <div className="mb-4 flex gap-2">
        <Button
          variant={personal ? "outline" : "default"}
          onClick={() => setPersonal(false)}
        >
          Team calendar
        </Button>
        <Button
          variant={personal ? "default" : "outline"}
          onClick={() => setPersonal(true)}
        >
          My calendar
        </Button>
      </div>
      {personal && (
        <div className="mb-5 space-y-4">
          <Panel title="My leave in this range">
            <State query={myRequests}>
              {myRequests.data?.items.map((r) => (
                <p key={r.id} className="py-2 text-sm">
                  {r.leaveStartDate} to {r.leaveEndDate} | {r.leaveTypeCode} |{" "}
                  {r.status}
                </p>
              ))}
              {!myRequests.data?.items.length && (
                <Empty>No personal leave in this range.</Empty>
              )}
            </State>
          </Panel>
          <Panel title="My holidays">
            <State query={holidays}>
              {holidays.data?.items.map((h) => (
                <p
                  key={h.id}
                  className="rounded-md bg-primary/10 p-2 text-sm text-primary"
                >
                  {h.date} | {h.name} |{" "}
                  {h.category === "optional"
                    ? "Optional (working day)"
                    : "Holiday"}
                </p>
              ))}
              {!holidays.data?.items.length && (
                <Empty>No applicable holidays in this range.</Empty>
              )}
            </State>
          </Panel>
        </div>
      )}
      {!personal && (
        <State query={query}>
          <div className="grid gap-4 lg:grid-cols-2">
            {query.data?.map((row) => (
              <Panel
                key={`${row.date}-${row.departmentId}`}
                title={`${row.date} | ${row.departmentName}`}
              >
                {row.nonWorkingDay && (
                  <p className="mb-2 rounded-md bg-muted p-2 text-sm">
                    Non-working day
                  </p>
                )}
                {row.holidays?.map((h) => (
                  <p
                    className="mb-2 rounded-md bg-primary/10 p-2 text-sm text-primary"
                    key={h.name}
                  >
                    {h.name} ?{" "}
                    {h.category === "optional"
                      ? "Optional (informational)"
                      : "Holiday"}
                  </p>
                ))}
                <p className="text-sm">
                  {row.available} available of {row.working} working (
                  {row.total} total) | {row.pending} pending | minimum{" "}
                  {row.minimumStaffing}
                </p>
                {row.conflict && (
                  <p className="mt-2 rounded bg-amber-50 p-2 text-sm text-amber-900">
                    Staffing conflict: below minimum availability.
                  </p>
                )}
                <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                  <div>
                    <h3 className="text-sm">Available</h3>
                    <p className="mt-2 text-muted-foreground">
                      {row.availableEmployees.map((e) => e.name).join(", ") ||
                        "None"}
                    </p>
                  </div>
                  <div>
                    <h3 className="text-sm">On leave</h3>
                    <p className="mt-2 text-muted-foreground">
                      {row.unavailableEmployees.map((e) => e.name).join(", ") ||
                        "None"}
                    </p>
                  </div>
                </div>
              </Panel>
            ))}
          </div>
          {!query.data?.length && (
            <Empty>No active departments in this selection.</Empty>
          )}
        </State>
      )}
    </>
  );
}
