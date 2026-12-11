"use client";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api/client";
import { employeeSchema } from "@/lib/validation/schemas";
import { hasPermission, ROLES } from "@/lib/rbac.mjs";
import { useAuth } from "@/contexts/authContext";
import { PasswordInput, PasswordRequirements } from "./PasswordFields";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  PermissionOnly,
  Empty,
  Field,
  Heading,
  Pager,
  selectClass,
  State,
  useAction,
  useResource,
} from "./shared";
function EmployeeForm({ employee, departments, onClose }) {
  const action = useAction(),
    cache = useQueryClient();
  const [pending, setPending] = useState(false),
    [password, setPassword] = useState(""),
    [confirmPassword, setConfirmPassword] = useState(""),
    [errors, setErrors] = useState([]);
  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const values = {
      name: form.get("name"),
      employeeIdentifier: form.get("employeeIdentifier"),
      workCalendarId: form.get("workCalendarId") || null,
      designation: form.get("designation"),
      departmentId: form.get("departmentId") || null,
      role: form.get("role"),
      active: form.get("active") === "true",
    };
    if (!employee)
      Object.assign(values, {
        email: form.get("email"),
        password,
        confirmPassword,
      });
    if (!employee) {
      const parsed = employeeSchema.safeParse(values);
      if (!parsed.success) {
        setErrors(
          parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`),
        );
        return;
      }
    }
    setPending(true);
    setErrors([]);
    try {
      const operation = {
        path: employee ? `employees/${employee.id}` : "employees",
        method: employee ? "PATCH" : "POST",
        body: values,
      };
      if (employee) await action.mutateAsync(operation);
      else {
        await api(operation.path, operation);
        await cache.invalidateQueries();
        toast.success(
          "Employee created. They can sign in with the assigned password.",
        );
      }
      setPassword("");
      setConfirmPassword("");
      onClose();
    } catch (e) {
      setErrors([e.message]);
    } finally {
      setPending(false);
    }
  }
  const calendars = useResource("work-calendars");
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !pending) {
          setPassword("");
          setConfirmPassword("");
          onClose();
        }
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {employee ? "Employee details" : "Create employee"}
          </DialogTitle>
          <DialogDescription>
            Manage employee identity and organization access.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name">
            <Input
              name="name"
              required
              maxLength={100}
              defaultValue={employee?.name}
            />
          </Field>
          <Field label="Email">
            <Input
              name="email"
              type="email"
              required
              disabled={Boolean(employee)}
              defaultValue={employee?.email}
            />
          </Field>
          <Field label="Employee identifier">
            <Input
              name="employeeIdentifier"
              maxLength={100}
              defaultValue={employee?.employeeIdentifier}
            />
          </Field>
          <Field label="Work calendar">
            <select
              name="workCalendarId"
              className={selectClass}
              defaultValue={employee?.workCalendarId || ""}
            >
              <option value="">Organization calendar</option>
              {calendars.data
                ?.filter((c) => c.active)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </select>
          </Field>
          <Field label="Designation">
            <Input
              name="designation"
              maxLength={100}
              defaultValue={employee?.designation}
            />
          </Field>
          <Field label="Department">
            <select
              name="departmentId"
              className={selectClass}
              defaultValue={employee?.departmentId || ""}
            >
              <option value="">Unassigned</option>
              {departments
                .filter((d) => d.active)
                .map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
            </select>
          </Field>
          <Field label="Role">
            <select
              name="role"
              defaultValue={employee?.role || "employee"}
              className={selectClass}
            >
              <option value="employee">Employee</option>
              <option value="manager">HR / Manager</option>
              <option value="admin">Super Admin</option>
            </select>
          </Field>
          <Field label="Account status">
            <select
              name="active"
              defaultValue={String(employee?.active ?? true)}
              className={selectClass}
            >
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </Field>
          {!employee && (
            <>
              <Field label="Initial password">
                <PasswordInput
                  name="password"
                  required
                  autoComplete="new-password"
                  maxLength={128}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </Field>
              <Field label="Confirm password">
                <PasswordInput
                  name="confirmPassword"
                  required
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </Field>
              <div className="sm:col-span-2">
                <PasswordRequirements password={password} />
                {confirmPassword && password !== confirmPassword && (
                  <p role="alert" className="text-destructive">
                    Passwords do not match.
                  </p>
                )}
              </div>
            </>
          )}
          {errors.length > 0 && (
            <ul role="alert" className="text-sm text-destructive sm:col-span-2">
              {errors.map((error) => (
                <li key={error}>{error}</li>
              ))}
            </ul>
          )}
          <div className="flex gap-2">
            <Button disabled={pending}>Save employee</Button>
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={onClose}
            >
              Close
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
export default function Employees() {
  const { currentUser } = useAuth();
  const canEdit = hasPermission(currentUser, "employees.modify");
  const [search, setSearch] = useState(""),
    [departmentId, setDepartment] = useState(""),
    [page, setPage] = useState(1),
    [selected, setSelected] = useState(undefined);
  const query = useResource("employees", { search, departmentId, page }),
    departments = useResource("departments");
  const names = Object.fromEntries(
    (departments.data || []).map((d) => [d.id, d.name]),
  );
  return (
    <PermissionOnly permission="employees.view">
      <Heading
        title={canEdit ? "Employees" : "Employee Directory"}
        description="Manage people, department assignments and access."
      >
        {canEdit && (
          <Button onClick={() => setSelected(null)}>Create employee</Button>
        )}
      </Heading>
      <div className="space-y-5">
        {selected !== undefined && (
          <EmployeeForm
            key={selected?.id || "new"}
            employee={selected}
            departments={departments.data || []}
            onClose={() => setSelected(undefined)}
          />
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Search employees">
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Name, email or employee ID"
            />
          </Field>
          <Field label="Filter by department">
            <select
              value={departmentId}
              className={selectClass}
              onChange={(e) => {
                setDepartment(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All departments</option>
              {(departments.data || []).map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <State query={query}>
          {query.data?.items.length ? (
            <div className="overflow-x-auto rounded-lg border bg-card">
              <table className="w-full text-left text-sm">
                <thead className="border-b bg-muted/40">
                  <tr>
                    {[
                      "Employee",
                      "Department",
                      "Access",
                      "Status",
                      "Action",
                    ].map((h) => (
                      <th className="p-3" key={h}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {query.data.items.map((e) => (
                    <tr key={e.id} className="border-b">
                      <td className="p-3">
                        <strong>{e.name}</strong>
                        <p className="text-muted-foreground">{e.email}</p>
                        <p>{e.designation}</p>
                      </td>
                      <td className="p-3">
                        {names[e.departmentId] || "Unassigned"}
                      </td>
                      <td className="p-3">{ROLES[e.role]?.label}</td>
                      <td className="p-3">
                        {e.active ? "Active" : "Inactive"}
                      </td>
                      <td className="p-3">
                        {canEdit && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setSelected(e)}
                          >
                            Edit details
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty>No matching employees.</Empty>
          )}
          <Pager data={query.data} page={page} setPage={setPage} />
        </State>
      </div>
    </PermissionOnly>
  );
}
