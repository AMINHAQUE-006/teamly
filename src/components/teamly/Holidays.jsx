"use client";
import { useState } from "react";
import { useAuth } from "@/contexts/authContext";
import { hasPermission } from "@/lib/rbac.mjs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
import {
  Empty,
  Field,
  Heading,
  Pager,
  Panel,
  selectClass,
  State,
  useAction,
  useResource,
} from "./shared";
function HolidayForm({ holiday, departments, calendars, onClose, onSaved }) {
  const action = useAction(),
    [scope, setScope] = useState(
      holiday?.scope || (holiday?.calendarId ? "calendar" : "organization"),
    );
  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      const result = await action.mutateAsync({
        path: holiday ? `holidays/${holiday.id}` : "holidays",
        method: holiday ? "PATCH" : "POST",
        body: {
          name: form.get("name"),
          date: form.get("date"),
          description: form.get("description"),
          category: form.get("category"),
          scope,
          departmentIds: form.getAll("departmentIds"),
          calendarId: form.get("calendarId") || null,
          active: form.get("active") === "true",
        },
      });
      onSaved(result.warning);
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
          <DialogTitle>{holiday ? "Edit holiday" : "Add Holiday"}</DialogTitle>
          <DialogDescription>
            Changes affect new leave calculations. Existing leave charges are
            preserved.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <Field label="Holiday name">
            <Input
              name="name"
              required
              maxLength={100}
              defaultValue={holiday?.name}
            />
          </Field>
          <Field label="Date">
            <Input
              type="date"
              name="date"
              required
              defaultValue={holiday?.date}
            />
          </Field>
          <Field label="Description">
            <Textarea
              name="description"
              maxLength={1000}
              defaultValue={holiday?.description}
            />
          </Field>
          <Field label="Category">
            <select
              name="category"
              className={selectClass}
              defaultValue={holiday?.category || "company"}
            >
              <option value="public">Public holiday</option>
              <option value="company">Company holiday</option>
              <option value="optional">Optional holiday (informational)</option>
            </select>
          </Field>
          <Field label="Applies to">
            <select
              className={selectClass}
              value={scope}
              onChange={(e) => setScope(e.target.value)}
            >
              <option value="organization">Entire organization</option>
              <option value="departments">Selected departments</option>
              <option value="calendar">Specific work calendar</option>
            </select>
          </Field>
          {scope === "departments" && (
            <fieldset className="space-y-2">
              <legend className="mb-2 text-sm font-medium">Departments</legend>
              {departments
                .filter((d) => d.active)
                .map((d) => (
                  <label className="flex gap-2 text-sm" key={d.id}>
                    <input
                      type="checkbox"
                      name="departmentIds"
                      value={d.id}
                      defaultChecked={holiday?.departmentIds?.includes(d.id)}
                    />
                    {d.name}
                  </label>
                ))}
            </fieldset>
          )}
          {scope === "calendar" && (
            <Field label="Work calendar">
              <select
                required
                name="calendarId"
                className={selectClass}
                defaultValue={holiday?.calendarId || ""}
              >
                <option value="">Select calendar</option>
                {calendars
                  .filter((c) => c.active)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </Field>
          )}
          <Field label="Status">
            <select
              name="active"
              className={selectClass}
              defaultValue={String(holiday?.active ?? true)}
            >
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </Field>
          <div className="flex gap-2">
            <Button disabled={action.isPending}>Save holiday</Button>
            <Button
              type="button"
              variant="outline"
              disabled={action.isPending}
              onClick={onClose}
            >
              Cancel
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
export default function Holidays() {
  const { currentUser } = useAuth(),
    manage = hasPermission(currentUser, "holidays.manage");
  const [filters, setFilters] = useState({
      year: new Date().getFullYear(),
      search: "",
      category: "",
      departmentId: "",
      active: "true",
    }),
    [page, setPage] = useState(1),
    [selected, setSelected] = useState(undefined),
    [details, setDetails] = useState(null),
    [remove, setRemove] = useState(null),
    [warning, setWarning] = useState(null);
  const query = useResource("holidays", { ...filters, page }),
    departments = useResource("departments"),
    calendars = useResource("work-calendars"),
    action = useAction(),
    dashboard = useResource("dashboard");
  const update = (key, value) => {
    setFilters({ ...filters, [key]: value });
    setPage(1);
  };
  const scopeLabel = (h) =>
    h.scope === "departments"
      ? h.departmentIds
          ?.map((id) => departments.data?.find((d) => d.id === id)?.name || id)
          .join(", ")
      : h.calendarId
        ? calendars.data?.find((c) => c.id === h.calendarId)?.name ||
          h.calendarId
        : "Organization";
  return (
    <>
      <Heading
        title="Holidays"
        description="Plan around organization holidays. Optional holidays are informational working days."
      >
        {manage && (
          <Button onClick={() => setSelected(null)}>Add Holiday</Button>
        )}
      </Heading>
      <div className="space-y-5">
        {warning && (
          <p
            role="alert"
            className="rounded-md border border-warning bg-warning/10 p-3 text-sm"
          >
            {warning}
          </p>
        )}
        <Panel title="Upcoming holidays">
          <State query={dashboard}>
            {dashboard.data?.holidays.map((h) => (
              <p className="py-1 text-sm" key={h.id}>
                {h.date} | {h.name}
              </p>
            ))}
            {!dashboard.data?.holidays.length && (
              <Empty>No upcoming holidays.</Empty>
            )}
          </State>
        </Panel>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Year">
            <Input
              type="number"
              min={2000}
              max={2200}
              value={filters.year}
              onChange={(e) => update("year", e.target.value)}
            />
          </Field>
          <Field label="Search">
            <Input
              maxLength={100}
              value={filters.search}
              onChange={(e) => update("search", e.target.value)}
            />
          </Field>
          <Field label="Category">
            <select
              className={selectClass}
              value={filters.category}
              onChange={(e) => update("category", e.target.value)}
            >
              <option value="">All categories</option>
              <option value="public">Public holiday</option>
              <option value="company">Company holiday</option>
              <option value="optional">Optional holiday</option>
            </select>
          </Field>
          {manage && (
            <Field label="Department">
              <select
                className={selectClass}
                value={filters.departmentId}
                onChange={(e) => update("departmentId", e.target.value)}
              >
                <option value="">All departments</option>
                {departments.data?.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </Field>
          )}
          <Field label="Status">
            <select
              className={selectClass}
              value={filters.active}
              onChange={(e) => update("active", e.target.value)}
            >
              <option value="">All statuses</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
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
                      "Holiday name",
                      "Date",
                      "Day",
                      "Category",
                      "Applies to",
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
                  {query.data.items.map((h) => (
                    <tr key={h.id} className="border-b">
                      <td className="p-3">{h.name}</td>
                      <td className="p-3 whitespace-nowrap">{h.date}</td>
                      <td className="p-3">
                        {new Intl.DateTimeFormat("en", {
                          weekday: "long",
                          timeZone: "UTC",
                        }).format(new Date(h.date + "T00:00:00Z"))}
                      </td>
                      <td className="p-3">
                        <Badge variant="secondary">
                          {h.category || "company"}
                        </Badge>
                      </td>
                      <td className="p-3">{scopeLabel(h)}</td>
                      <td className="p-3">
                        {h.active !== false ? "Active" : "Inactive"}
                      </td>
                      <td className="flex gap-2 p-3">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setDetails(h)}
                        >
                          Details
                        </Button>
                        {manage && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setSelected(h)}
                            >
                              Edit
                            </Button>
                            {h.active !== false && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setRemove(h)}
                              >
                                Deactivate
                              </Button>
                            )}
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty>No holidays match these filters.</Empty>
          )}
          <Pager data={query.data} page={page} setPage={setPage} />
        </State>
      </div>
      {selected !== undefined && (
        <HolidayForm
          key={selected?.id || "new"}
          holiday={selected}
          departments={departments.data || []}
          calendars={calendars.data || []}
          onClose={() => setSelected(undefined)}
          onSaved={setWarning}
        />
      )}
      <Dialog
        open={!!details}
        onOpenChange={(open) => {
          if (!open) setDetails(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{details?.name}</DialogTitle>
            <DialogDescription>
              {details?.date} | {details && scopeLabel(details)}
            </DialogDescription>
          </DialogHeader>
          <p className="whitespace-pre-wrap text-sm">
            {details?.description || "No description."}
          </p>
          <p className="text-sm">
            {details?.category || "company"} |{" "}
            {details?.active !== false ? "Active" : "Inactive"}
          </p>
        </DialogContent>
      </Dialog>
      <AlertDialog
        open={!!remove}
        onOpenChange={(open) => {
          if (!action.isPending && !open) setRemove(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deactivate {remove?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              New leave calculations will no longer exclude this holiday.
              Submitted requests and balances remain unchanged.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={action.isPending}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={action.isPending}
              onClick={async (e) => {
                e.preventDefault();
                try {
                  const result = await action.mutateAsync({
                    path: `holidays/${remove.id}`,
                    method: "DELETE",
                  });
                  setWarning(result.warning);
                  setRemove(null);
                } catch {}
              }}
            >
              Deactivate holiday
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
