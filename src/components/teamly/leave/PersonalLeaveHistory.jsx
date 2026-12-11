"use client";

import { useRef, useState } from "react";
import { CalendarDays, Ellipsis, Eye, Plus, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useMyLeaveRequests } from "@/hooks/rest/leave";
import LeaveQueryError from "./LeaveQueryError";
import PersonalLeaveDetails from "./PersonalLeaveDetails";
import PersonalLeaveStatus, { leaveStatuses } from "./PersonalLeaveStatus";
import { formatLeaveDate, formatLeaveRange, leaveButton } from "./my-leave";


function RequestActions({ request, onSelect, typeName }) {
  const trigger = useRef(null);
  const launching = useRef(false);
  const range = formatLeaveRange(request.leaveStartDate, request.leaveEndDate);

  function openRequest(cancelRequested) {
    launching.current = true;
    onSelect({ id: request.id, cancelRequested, origin: trigger.current });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          ref={trigger}
          variant="ghost"
          size="icon"
          className={`w-10 ${leaveButton}`}
          aria-label={`Actions for ${typeName}, ${range}`}
        >
          <Ellipsis aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        onCloseAutoFocus={(event) => {
          if (launching.current) {
            event.preventDefault();
            launching.current = false;
          }
        }}
      >
        <DropdownMenuItem onSelect={() => openRequest(false)}>
          <Eye aria-hidden="true" /> View details
        </DropdownMenuItem>
        {request.actions?.cancel && (
          <DropdownMenuItem onSelect={() => openRequest(true)}>
            <XCircle aria-hidden="true" /> Cancel request
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default function PersonalLeaveHistory({ types, onApply }) {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("all");
  const [selected, setSelected] = useState(null);
  const heading = useRef(null);
  const focusHeadingOnClose = useRef(false);
  const query = useMyLeaveRequests({ page, status: status === "all" ? "" : status });
  const names = new Map(types?.map(({ code, name }) => [code, name]));
  const { items = [], totalCount = 0, totalPages = 0 } = query.data ?? {};
  const beyondLastPage = page > 1 && page > totalPages;

  function changeStatus(value) {
    setStatus(value);
    setPage(1);
  }

  return (
    <section aria-labelledby="personal-leave-history" className="min-w-0 overflow-hidden rounded-[8px] border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
        <div>
          <h2 id="personal-leave-history" tabIndex={-1} ref={heading} className="text-lg font-semibold">Leave requests</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">Track and manage your submitted requests.</p>
        </div>
        <Select value={status} onValueChange={changeStatus}>
          <SelectTrigger aria-label="Filter requests by status" className="h-10 w-40 rounded-[6px] bg-background shadow-none">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {Object.entries(leaveStatuses).map(([value, { label }]) => (
              <SelectItem key={value} value={value}>{label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {query.isError && <div className="border-t p-4"><LeaveQueryError message="Could not load leave requests." query={query} /></div>}
      {query.isPending || items.length > 0 ? (
        <div className="overflow-x-auto border-t focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring" role="region" aria-label="Leave request history table" aria-busy={query.isPending} tabIndex={0}>
          <table className="w-full min-w-[660px] text-sm" aria-label="Your leave requests">
            <TableHeader className="bg-muted/60">
              <TableRow className="hover:bg-transparent">
                {["Leave type", "Date range", "Charged days", "Submitted on", "Status", "Actions"].map((label, index) => (
                  <TableHead
                    key={label}
                    scope="col"
                    className={`whitespace-nowrap normal-case tracking-normal ${index === 2 ? "text-right" : ""} ${index === 5 ? "w-16 text-right" : ""}`}
                  >
                    {label}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {query.isPending ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={6} className="p-0">
                    <div role="status" className="space-y-3 p-4">
                      <span className="sr-only">Loading leave requests</span>
                      {[1, 2, 3].map((row) => <Skeleton key={row} className="h-11 w-full rounded-[6px]" />)}
                    </div>
                  </TableCell>
                </TableRow>
              ) : items.map((request) => {
                const name = names.get(request.leaveTypeCode) || request.leaveTypeCode;
                return (
                  <TableRow key={request.id} className="h-15">
                    <TableCell className="py-2 font-medium">{name}</TableCell>
                    <TableCell className="py-2 whitespace-nowrap">{formatLeaveRange(request.leaveStartDate, request.leaveEndDate)}</TableCell>
                    <TableCell className="py-2 text-right tabular-nums">{request.days}</TableCell>
                    <TableCell className="py-2 whitespace-nowrap text-muted-foreground">{formatLeaveDate(request.createdAt)}</TableCell>
                    <TableCell className="py-2"><PersonalLeaveStatus status={request.status} /></TableCell>
                    <TableCell className="py-2 text-right"><RequestActions request={request} typeName={name} onSelect={setSelected} /></TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </table>
        </div>
      ) : !query.isError && (
        <div className="grid justify-items-center gap-2 border-t px-5 py-9 text-center">
          <span className="grid size-10 place-items-center rounded-[8px] bg-muted text-muted-foreground">
            <CalendarDays className="size-5" aria-hidden="true" />
          </span>
          <h3 className="mt-1 font-semibold">
            {beyondLastPage ? "No requests on this page" : status === "all" ? "No leave requests yet" : "No matching requests"}
          </h3>
          <p className="max-w-sm text-sm text-muted-foreground">
            {beyondLastPage ? "The request list has changed. Return to the first page to see the latest results." :
              status === "all" ? "Your submitted leave requests will appear here." :
                `There are no requests with the ${leaveStatuses[status].label.toLowerCase()} status.`}
          </p>
          {beyondLastPage ? (
            <Button type="button" variant="outline" className={`mt-2 ${leaveButton}`} onClick={() => setPage(1)}>First page</Button>
          ) : status === "all" ? (
            <Button type="button" className={`mt-2 ${leaveButton}`} onClick={onApply} aria-haspopup="dialog"><Plus aria-hidden="true" />Apply for leave</Button>
          ) : (
            <Button type="button" variant="outline" className={`mt-2 ${leaveButton}`} onClick={() => changeStatus("all")}>Clear filter</Button>
          )}
        </div>
      )}
      {items.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-2.5 sm:px-5">
          <p role="status" className="text-xs text-muted-foreground">
            Showing {items.length} {items.length === 1 ? "request" : "requests"}{totalPages > 1 ? ` of ${totalCount}` : ""}
          </p>
          {totalPages > 1 && (
            <nav aria-label="Leave requests pagination" className="flex flex-wrap items-center gap-2">
              <p className="text-xs text-muted-foreground">Page {page} of {totalPages}</p>
              <Button type="button" variant="outline" size="sm" className={leaveButton} disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button>
              <Button type="button" variant="outline" size="sm" className={leaveButton} disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</Button>
            </nav>
          )}
        </div>
      )}
      {selected && (
        <PersonalLeaveDetails
          key={selected.id}
          requestId={selected.id}
          cancelRequested={selected.cancelRequested}
          typeNames={names}
          onClose={() => setSelected(null)}
          onCancelled={() => {
            focusHeadingOnClose.current = true;
            setSelected(null);
            if (status !== "all") setPage(1);
          }}
          onReturnFocus={() => {
            const origin = !focusHeadingOnClose.current && selected.origin?.isConnected ? selected.origin : heading.current;
            focusHeadingOnClose.current = false;
            origin?.focus();
          }}
        />
      )}
    </section>
  );
}
