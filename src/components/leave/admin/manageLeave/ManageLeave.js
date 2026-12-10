"use client";
import React, { useState, useEffect, useMemo } from "react";
import { LeaveTable } from "./LeaveTable";
import { LeaveTableControls } from "./LeaveTableControls";
import { StatsCards } from "./StatsCards";
import { useLeaveBalanceQuery } from "@/hooks/graphql/leave/useAllEmployeesLeaveBalance";
import { useLeaveStatsQuery } from "@/hooks/graphql/leave/useLeaveStatsQuery";
import { useUpdateLeaveBalance } from "@/hooks/graphql/leave/useUpdateLeaveBalance";
import {
  deriveUniqueLeaveCodes,
  exportLeaveBalanceToCSV,
} from "@/utils/leaveUtils";
import { useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import { QueryClient } from "@tanstack/react-query";
import { getAuthToken } from "@/utils/clientCookieManagement";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

const PAGE_LIMIT = 10;

export default function ManageLeave() {
  const [financialYear, setFinancialYear] = useState(new Date().getFullYear());
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [editingId, setEditingId] = useState();
  const [editValues, setEditValues] = useState({});
  const [isPickingFile, setIsPickingFile] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const fileInputRef = useRef(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const importCsvMutation = useMutation({
    mutationFn: async (file) => {
      const formData = new FormData();
      formData.append("file", file);

      const token = getAuthToken();

      const res = await fetch("/api/v1/leave/import-leave", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.error || "Import failed");
      }

      return result;
    },

    onSuccess: (data) => {
      toast({
        title: "Leaves Imported",
        description: data.message,
      });
    },
    queryKey: ["leave-balance"],

    onError: (error) => {
      console.error("Import failed:", error.message);
      toast({
        title: "Import Failed",
        description: error.message,
      });
    },
  });

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];

    // User cancelled file dialog
    if (!file) {
      setIsPickingFile(false);
      return;
    }

    e.target.value = "";

    importCsvMutation.mutate(file, {
      onSettled: () => {
        setIsPickingFile(false);
      },
    });
  };

  // Data fetching
  const {
    data: employeesData,
    isLoading: employeesLoading,
    refetch,
  } = useLeaveBalanceQuery({
    financialYear,
    debouncedSearch,
    page,
    limit: PAGE_LIMIT,
  });

  const { data: statsData, isLoading: statsLoading } =
    useLeaveStatsQuery(financialYear);

  const updateMutation = useUpdateLeaveBalance({
    onSuccess: () => {
      refetch();
      setEditingId(null);
      setEditValues({});
    },
  });

  // Derived data
  const employees = useMemo(
    () => employeesData?.getAllEmployeesLeaveBalance?.data || [],
    [employeesData],
  );

  const leaveCodes = useMemo(
    () => deriveUniqueLeaveCodes(employees),
    [employees],
  );

  const pagination = employeesData?.getAllEmployeesLeaveBalance || {
    totalCount: 0,
    totalPages: 0,
    currentPage: 1,
  };

  const stats = statsData?.getLeaveBalanceStats || {
    totalEmployees: 0,
    totalSL: 0,
    totalPL: 0,
    totalLWP: 0,
  };

  // Handlers
  const handleStartEdit = (employee) => {
    setEditingId(employee.employeeId);
    const initial = {};
    employee.leaves?.forEach((l) => {
      if (l.code) initial[l.code.toLowerCase()] = l.balance ?? 0;
    });
    setEditValues(initial);
  };

  // Handle edit change
  const handleEditChange = (code, value) => {
    setEditValues((prev) => ({ ...prev, [code]: value }));
  };

  const handleSave = (employeeId) => {
    const balances = Object.entries(editValues).map(
      ([leaveTypeCode, newBalance]) => ({
        leaveTypeCode,
        newBalance: parseInt(String(newBalance)) || 0,
      }),
    );
    updateMutation.mutate({ employeeId, year: financialYear, balances });
  };

  const handleImportClick = () => {
    setIsPickingFile(true);
    fileInputRef.current?.click();
  };

  const handleCancel = () => {
    setEditingId(null);
    setEditValues({});
  };

  const handleExport = () =>
    exportLeaveBalanceToCSV(employees, leaveCodes, financialYear);

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setPage(1);
    }, 800);
    return () => clearTimeout(t);
  }, [searchTerm]);

  return (
    <div className="w-full min-h-screen bg-gray-50 py-2">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-semibold text-gray-900 mb-1">
            Leave Balance Monitor
          </h1>
          <p className="text-sm text-gray-500">
            Review and manage employee leave balances
          </p>
        </div>

        <StatsCards stats={stats} isLoading={statsLoading} />

        <input
          ref={fileInputRef}
          type="file"
          accept=".csv"
          className="hidden"
          onChange={handleFileChange}
        />

        <LeaveTableControls
          financialYear={financialYear}
          onYearChange={setFinancialYear}
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          isSearching={searchTerm !== debouncedSearch}
          onExport={handleExport}
          onImport={handleImportClick}
          isImporting={isPickingFile || importCsvMutation.isPending}
        />

        <LeaveTable
          employees={employees}
          leaveCodes={leaveCodes}
          isLoading={employeesLoading}
          editingId={editingId}
          editValues={editValues}
          isSaving={updateMutation.isPending}
          financialYear={financialYear}
          selectedEmployee={selectedEmployee}
          pagination={pagination}
          page={page}
          limit={PAGE_LIMIT}
          onSelect={setSelectedEmployee}
          onEditChange={handleEditChange}
          onStartEdit={handleStartEdit}
          onSave={handleSave}
          onCancel={handleCancel}
          onPageChange={setPage}
        />
      </div>
    </div>
  );
}
