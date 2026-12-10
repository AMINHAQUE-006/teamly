export function deriveUniqueLeaveCodes(employees) {
  const codes = new Set();
  employees.forEach((emp) => {
    emp.leaves?.forEach((l) => {
      if (l.code) codes.add(l.code.toUpperCase());
    });
  });
  return Array.from(codes);
}

export function exportLeaveBalanceToCSV(
  employees,
  leaveCodes,
  year
) {
  const headers = [
    'Employee ID',
    'Name',
    'Role',
    ...leaveCodes.map((c) => `${c} Balance`),
    'Total Taken',
  ];

  const csvData = employees.map((emp) => {
    const balanceCols = leaveCodes.map((code) => {
      const l = emp.leaves?.find((l) => l.code?.toUpperCase() === code);
      return l?.balance ?? 0;
    });
    return [emp.employeeId, emp.name, emp.role, ...balanceCols, emp.totalTaken];
  });

  const csv = [headers, ...csvData].map((row) => row.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `leave_balance_${year}.csv`;
  a.click();
  window.URL.revokeObjectURL(url);
}