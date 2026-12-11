"use client";
import { Input } from "@/components/ui/input";
import { Field, selectClass } from "../shared";
export default function LeaveRequestFilters({
  filters,
  onChange,
  departments,
  types,
  admin,
}) {
  const update = (key, value) => onChange({ ...filters, [key]: value });
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <Field label="Employee search">
        <Input
          value={filters.search || ""}
          maxLength={100}
          onChange={(e) => update("search", e.target.value)}
        />
      </Field>
      <Field label="Department">
        <select
          className={selectClass}
          value={filters.departmentId || ""}
          onChange={(e) => update("departmentId", e.target.value)}
        >
          <option value="">All departments</option>
          {departments?.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Leave type">
        <select
          className={selectClass}
          value={filters.leaveTypeCode || ""}
          onChange={(e) => update("leaveTypeCode", e.target.value)}
        >
          <option value="">All types</option>
          {types?.map((t) => (
            <option key={t.code} value={t.code}>
              {t.name}
            </option>
          ))}
        </select>
      </Field>
      {[
        ["from", "From date"],
        ["to", "To date"],
      ].map(([key, label]) => (
        <Field key={key} label={label}>
          <Input
            type="date"
            value={filters[key] || ""}
            onChange={(e) => update(key, e.target.value)}
          />
        </Field>
      ))}
      {admin && (
        <Field label="Requester role">
          <select
            className={selectClass}
            value={filters.requesterRole || ""}
            onChange={(e) => update("requesterRole", e.target.value)}
          >
            <option value="">All eligible roles</option>
            <option value="employee">Employee</option>
            <option value="manager">HR / Manager</option>
          </select>
        </Field>
      )}
      <Field label="Sort by">
        <select
          className={selectClass}
          value={filters.sort || "createdAt"}
          onChange={(e) => update("sort", e.target.value)}
        >
          <option value="createdAt">Submitted date</option>
          <option value="leaveStartDate">Leave start</option>
          <option value="days">Chargeable days</option>
          <option value="employeeName">Employee name</option>
        </select>
      </Field>
      <Field label="Sort direction">
        <select
          className={selectClass}
          value={filters.direction || "desc"}
          onChange={(e) => update("direction", e.target.value)}
        >
          <option value="desc">Descending</option>
          <option value="asc">Ascending</option>
        </select>
      </Field>
    </div>
  );
}
