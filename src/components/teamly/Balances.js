"use client";
import { useAuth } from "@/contexts/authContext";
import { canManageBalance, hasPermission } from "@/lib/rbac.mjs";
import { LeaveTypes } from "./Settings";
import { useState } from "react";
import {
  useAllEmployeesLeaveBalance,
  useUpdateLeaveBalance,
} from "@/hooks/rest/leave";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  PermissionOnly,
  Empty,
  Field,
  Heading,
  Pager,
  Panel,
  State,
  useAction,
  useResource,
} from "./shared";
function BalanceEditor({ balance }) {
  const update = useUpdateLeaveBalance();
  return (
    <form
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        update.mutate({
          id: balance.id,
          leaves: balance.leaves.map((l) => ({
            leaveTypeCode: l.leaveTypeCode,
            allocated: Number(form.get(`${l.leaveTypeCode}_allocated`)),
            balance: Number(form.get(`${l.leaveTypeCode}_balance`)),
          })),
        });
      }}
    >
      <div className="grid gap-3">
        {balance.leaves.map((l) => (
          <div
            key={`${balance.updatedAt}-${l.leaveTypeCode}`}
            className="grid grid-cols-[1fr_100px_100px] items-end gap-3"
          >
            <strong className="pb-2 text-sm">{l.leaveTypeCode}</strong>
            <Field label="Allocated">
              <Input
                type="number"
                min={0}
                max={366}
                required
                name={`${l.leaveTypeCode}_allocated`}
                defaultValue={l.allocated}
              />
            </Field>
            <Field label="Available">
              <Input
                type="number"
                min={0}
                max={366}
                required
                name={`${l.leaveTypeCode}_balance`}
                defaultValue={l.balance}
              />
            </Field>
          </div>
        ))}
      </div>
      {update.error && (
        <p className="text-sm text-destructive" role="alert">
          {update.error.message}
        </p>
      )}
      <Button size="sm" disabled={update.isPending || !balance.leaves.length}>
        Save balance
      </Button>
      {update.isSuccess && (
        <p role="status" className="text-sm">
          Balance saved.
        </p>
      )}
    </form>
  );
}
function PersonalBalances() {
  const query = useAllEmployeesLeaveBalance(new Date().getFullYear());
  return (
    <>
      <Heading
        title="My Balances"
        description="Available paid leave and annual allocations."
      />
      <State query={query}>
        {query.data?.map((b) => (
          <Panel title={String(b.year)} key={b.id}>
            {b.leaves.map((l) => (
              <p key={l.leaveTypeCode}>
                {l.leaveTypeCode}: {l.balance} available of {l.allocated}
              </p>
            ))}
          </Panel>
        ))}
        {!query.data?.length && (
          <Empty>Balances have not been initialized.</Empty>
        )}
      </State>
    </>
  );
}
export default function Balances() {
  const { currentUser } = useAuth();
  return hasPermission(currentUser, "balances.manage") ? (
    <ManagedBalances />
  ) : (
    <PersonalBalances />
  );
}
function ManagedBalances() {
  const { currentUser } = useAuth();
  const [year, setYear] = useState(new Date().getFullYear()),
    [page, setPage] = useState(1),
    [search, setSearch] = useState("");
  const employees = useResource("employees", { page, search }),
    balances = useAllEmployeesLeaveBalance(year),
    action = useAction();
  return (
    <PermissionOnly permission="balances.manage">
      <Heading
        title="Leave balances"
        description="Allocate paid leave for each year. Reserved leave remains protected during adjustments."
      />
      <div className="mb-5 grid gap-3 sm:grid-cols-2">
        <Field label="Balance year">
          <Input
            type="number"
            min={2000}
            max={2200}
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
          />
        </Field>
        <Field label="Search employees">
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </Field>
      </div>
      <State query={employees}>
        <State query={balances}>
          <div className="grid gap-4 lg:grid-cols-2">
            {employees.data?.items
              .filter((e) => canManageBalance(currentUser, e))
              .map((e) => {
                const balance = balances.data?.find(
                  (b) => b.employeeId === e.id,
                );
                return (
                  <Panel key={e.id} title={e.name}>
                    {balance && <BalanceEditor balance={balance} />}
                    <Button
                      className="mt-3"
                      size="sm"
                      variant="outline"
                      disabled={action.isPending}
                      onClick={() =>
                        action.mutate({
                          path: "leave/balances",
                          body: { employeeId: e.id, year },
                        })
                      }
                    >
                      {balance
                        ? "Add missing leave types"
                        : "Initialize balances"}
                    </Button>
                  </Panel>
                );
              })}
          </div>
          {!employees.data?.items.length && (
            <Empty>No matching employees.</Empty>
          )}
          <Pager data={employees.data} page={page} setPage={setPage} />
        </State>
      </State>
      <div className="mt-6">
        <LeaveTypes />
      </div>
    </PermissionOnly>
  );
}
