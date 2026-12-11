"use client";
import { ROLES } from "@/lib/rbac.mjs";
import { EmptyState, StatusBadge } from "@/components/shared";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
function valueFor(key, value) {
  if (value === null || value === undefined || value === "") return "-";
  if (key === "role") return ROLES[value]?.label || value;
  if (key === "status") return <StatusBadge status={value} />;
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return String(value);
}
export default function ResultTable({ columns, rows, title }) {
  if (!rows?.length)
    return (
      <EmptyState
        title="No matching records"
        description="Try a different date period or a broader authorized scope."
      />
    );
  return (
    <div className="overflow-x-auto rounded-lg border">
      <Table>
        <caption className="sr-only">{title}</caption>
        <TableHeader>
          <TableRow>
            {columns.map((column) => (
              <TableHead scope="col" key={column.key}>
                {column.label}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row, index) => (
            <TableRow key={index}>
              {columns.map((column) => (
                <TableCell key={column.key}>
                  {valueFor(column.key, row[column.key])}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
