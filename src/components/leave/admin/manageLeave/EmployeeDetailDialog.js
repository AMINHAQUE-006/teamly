import {
  Dialog, DialogContent, DialogDescription,
  DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';



export function EmployeeDetailDialog({
  employee,
  financialYear,
  selectedEmployee,
  onSelect,
}) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          className="text-sm font-medium text-gray-900 hover:text-blue-600 hover:underline text-left"
          onClick={() => onSelect(employee)}
        >
          {employee.name}
        </button>
      </DialogTrigger>

      <DialogContent className="border border-gray-200">
        <DialogHeader>
          <DialogTitle className="text-lg">Employee Details</DialogTitle>
          <DialogDescription className="text-sm">
            Complete leave information for {selectedEmployee?.name}
          </DialogDescription>
        </DialogHeader>

        {selectedEmployee && (
          <div className="space-y-4 py-4">
            {/* Basic info */}
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: 'Employee ID', value: selectedEmployee.employeeId },
                { label: 'Role',        value: selectedEmployee.role },
                { label: 'Financial Year', value: financialYear },
                { label: 'Total Taken', value: `${selectedEmployee.totalTaken} days` },
              ].map(({ label, value }) => (
                <div key={label}>
                  <Label className="text-xs text-gray-500">{label}</Label>
                  <p className="font-medium text-sm text-gray-900">{value}</p>
                </div>
              ))}
            </div>

            {/* Dynamic leave breakdown */}
            <div className="border-t border-gray-200 pt-4">
              <Label className="text-xs text-gray-500 mb-3 block">Leave Details</Label>
              <div className="space-y-3">
                {selectedEmployee.leaves?.map((leave) => (
                  <div key={leave.code} className="bg-gray-50 p-3 rounded-lg">
                    <div className="font-medium text-sm text-gray-900 mb-2">
                      {leave.code?.toUpperCase()}
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      {[
                        { label: 'Allocated', value: leave.allocated },
                        { label: 'Taken',     value: leave.taken },
                        { label: 'Balance',   value: leave.balance },
                      ].map(({ label, value }) => (
                        <div key={label}>
                          <span className="text-gray-500">{label}:</span>
                          <span className="font-semibold text-gray-900 ml-1">{value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}