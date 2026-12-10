"use client";

import { Calendar, Search, Download, Loader2, Upload } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const FINANCIAL_YEARS = [2023, 2024, 2025, 2026];

export function LeaveTableControls({
  financialYear,
  onYearChange,
  searchTerm,
  onSearchChange,
  isSearching,
  onExport,
  onImport,
  isImporting, // ✅ coming from parent
}) {
  return (
    <div className="mb-6 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between bg-white p-4 rounded-lg border border-gray-200">
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center w-full">
        {/* Year selector */}
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-gray-500" />
          <span className="text-sm font-medium text-gray-700">
            Financial Year:
          </span>
          <Select
            value={financialYear.toString()}
            onValueChange={(val) => onYearChange(parseInt(val))}
          >
            <SelectTrigger className="w-32 h-9 border-gray-300 text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {FINANCIAL_YEARS.map((year) => (
                <SelectItem key={year} value={year.toString()}>
                  {year}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="h-6 w-px bg-gray-300 hidden sm:block" />

        {/* Search */}
        <div className="relative w-full sm:w-56">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search by name or ID..."
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-9 h-9 border-gray-300 text-sm focus-visible:ring-1 focus-visible:ring-gray-400"
          />
          {isSearching && (
            <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-gray-400" />
          )}
        </div>
      </div>

      {/* Import Button */}
      <Button
        onClick={onImport}
        disabled={isImporting}
        variant="outline"
        className="border-gray-300 text-gray-700 hover:bg-gray-100 h-9 text-sm w-full sm:w-auto disabled:opacity-60"
      >
        {isImporting ? (
          <>
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            Importing...
          </>
        ) : (
          <>
            <Upload className="h-4 w-4 mr-2" />
            Import
          </>
        )}
      </Button>

      {/* Export Button */}
      <Button
        onClick={onExport}
        variant="outline"
        className="border-gray-300 text-gray-700 hover:bg-gray-100 h-9 text-sm w-full sm:w-auto"
      >
        <Download className="h-4 w-4 mr-2" /> Export
      </Button>
    </div>
  );
}
