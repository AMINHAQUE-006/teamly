import { UserCheck } from "lucide-react";
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { LeaveTableRow } from "./LeaveTableRow";
import { LeaveTablePagination } from "./LeaveTablePagination";

export function LeaveTable({
  employees,
  leaveCodes,
  isLoading,
  editingId,
  editValues,
  isSaving,
  financialYear,
  selectedEmployee,
  pagination,
  page,
  limit,
  onSelect,
  onEditChange,
  onStartEdit,
  onSave,
  onCancel,
  onPageChange,
}) {
  return (
    <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-gray-50 hover:bg-gray-50 border-b border-gray-200">
            {["Employee ID", "Name"].map((col) => (
              <TableHead
                key={col}
                className="text-gray-700 font-medium text-sm h-11"
              >
                {col}
              </TableHead>
            ))}
            {leaveCodes.map((code) => (
              <TableHead
                key={code}
                className="text-gray-700 font-medium text-sm text-center"
              >
                {code} Balance
              </TableHead>
            ))}
            <TableHead className="text-gray-700 font-medium text-sm text-center">
              Total Consumed
            </TableHead>
            <TableHead className="text-gray-700 font-medium text-sm text-center">
              Actions
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {employees.map((employee) => (
            <LeaveTableRow
              key={employee.employeeId}
              employee={employee}
              leaveCodes={leaveCodes}
              isEditing={editingId === employee.employeeId}
              editValues={editValues}
              isSaving={isSaving}
              financialYear={financialYear}
              selectedEmployee={selectedEmployee}
              onSelect={onSelect}
              onEditChange={onEditChange}
              onStartEdit={onStartEdit}
              onSave={onSave}
              onCancel={onCancel}
            />
          ))}
        </TableBody>
      </Table>

      <LeaveTablePagination
        page={page}
        totalPages={pagination.totalPages}
        totalCount={pagination.totalCount}
        limit={limit}
        onPageChange={onPageChange}
      />

      {employees.length === 0 && !isLoading && (
        <div className="text-center py-12">
          <UserCheck className="h-12 w-12 mx-auto mb-4 text-gray-300" />
          <p className="text-sm text-gray-500">
            No employees found matching your criteria
          </p>
        </div>
      )}
    </div>
  );
}
