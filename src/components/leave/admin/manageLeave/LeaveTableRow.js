import { Save, X, Pencil, Loader2 } from "lucide-react";
import { TableCell, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { EmployeeDetailDialog } from "./EmployeeDetailDialog";

export function LeaveTableRow({
  employee,
  leaveCodes,
  isEditing,
  editValues,
  isSaving,
  financialYear,
  selectedEmployee,
  onSelect,
  onEditChange,
  onStartEdit,
  onSave,
  onCancel,
}) {
  return (
    <TableRow className="hover:bg-gray-50 border-b border-gray-100">
      {/* Employee ID */}
      <TableCell className="text-sm text-gray-600">
        {employee.employeeId}
      </TableCell>

      {/* Name → opens dialog */}
      <TableCell>
        <EmployeeDetailDialog
          employee={employee}
          financialYear={financialYear}
          selectedEmployee={selectedEmployee}
          onSelect={onSelect}
        />
      </TableCell>

      {/* Dynamic leave balance columns */}
      {leaveCodes.map((code) => {
        const leaveEntry = employee.leaves?.find(
          (l) => l.code?.toUpperCase() === code,
        );
        const codeKey = code.toLowerCase();

        return (
          <TableCell key={code} className="text-center">
            {isEditing ? (
              <Input
                type="number"
                value={editValues[codeKey] ?? 0}
                onChange={(e) =>
                  onEditChange(codeKey, parseInt(e.target.value) || 0)
                }
                className="w-16 h-8 text-center border-gray-300 mx-auto text-sm"
                min="0"
              />
            ) : (
              <span className="text-sm font-medium text-gray-900">
                {leaveEntry?.balance ?? "-"}
              </span>
            )}
          </TableCell>
        );
      })}

      {/* Total Taken */}
      <TableCell className="text-center">
        <span className="text-sm font-semibold text-gray-900">
          {employee.totalTaken}
        </span>
      </TableCell>

      {/* Actions */}
      <TableCell className="text-center">
        {isEditing ? (
          <div className="flex gap-2 justify-center">
            <Button
              size="sm"
              onClick={() => onSave(employee.employeeId)}
              disabled={isSaving}
              className="bg-gray-900 text-white hover:bg-gray-800 h-8 w-8 p-0"
            >
              {isSaving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={onCancel}
              disabled={isSaving}
              className="border-gray-300 hover:bg-gray-100 h-8 w-8 p-0"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onStartEdit(employee)}
            className="hover:bg-gray-100 h-8 w-8 p-0 text-gray-600"
          >
            <Pencil className="h-4 w-4" />
          </Button>
        )}
      </TableCell>
    </TableRow>
  );
}
