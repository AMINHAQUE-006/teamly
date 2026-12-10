"use client";
import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle,
  XCircle,
  Clock,
  Search,
  Users,
  Calendar,
  Eye,
  FileText,
  AlertCircle,
  Loader2,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { graphqlFetch } from "@/services/graphqlFetchSerivce";
import { getAuthToken } from "@/utils/clientCookieManagement";
import { APPROVE_LEAVE, REJECT_LEAVE } from "@/lib/graphql/mutation";
import { useLeaveRequests } from "@/hooks/graphql/leave/useLeaveRequests";
import Link from "next/link";
import { Monitor } from "lucide-react";

const LeavePage = () => {
  const queryClient = useQueryClient();
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [actionDialog, setActionDialog] = useState({
    open: false,
    action: null,
  });
  const [rejectionReason, setRejectionReason] = useState("");
  const [approvalComments, setApprovalComments] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [activeTab, setActiveTab] = useState("pending");
  const [payTypeFilter, setPayTypeFilter] = useState("all");

  // Always fetch ALL leave requests (no status filter)
  const {
    data: allLeaveRequests = [],
    isLoading,
    error,
  } = useLeaveRequests({
    employeeId: null,
    leaveTypeCode: typeFilter === "all" ? null : typeFilter,
    status: null, // Always fetch all statuses
  });

  // Dashboard statistics (calculated from all requests)
  const stats = {
    pending: allLeaveRequests.filter(
      (r) => r.status?.toLowerCase() === "pending",
    ).length,
    approved: allLeaveRequests.filter(
      (r) => r.status?.toLowerCase() === "approved",
    ).length,
    rejected: allLeaveRequests.filter(
      (r) => r.status?.toLowerCase() === "rejected",
    ).length,
    total: allLeaveRequests.length,
  };

  // Filter by active tab for display
  const leaveRequests =
    activeTab === "all"
      ? allLeaveRequests
      : allLeaveRequests.filter((r) => r.status?.toLowerCase() === activeTab);

  // Approve mutation
  const approveMutation = useMutation({
    mutationFn: async ({ id, comments }) => {
      const token = getAuthToken();
      return graphqlFetch(APPROVE_LEAVE, token, { id, comments });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["leave-requests"]);
      setActionDialog({ open: false, action: null });
      setSelectedRequest(null);
    },
    onError: (error) => {
      alert(`Error approving leave: ${error.message}`);
    },
  });

  // Reject mutation
  const rejectMutation = useMutation({
    mutationFn: async ({ id, reason }) => {
      const token = getAuthToken();
      return graphqlFetch(REJECT_LEAVE, token, { id, reason });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["leave-requests"]);
      setActionDialog({ open: false, action: null });
      setSelectedRequest(null);
      setRejectionReason("");
    },
    onError: (error) => {
      alert(`Error rejecting leave: ${error.message}`);
    },
  });

  const calculateLeaveDays = (start, end) => {
    const startDate = new Date(start);
    const endDate = new Date(end);
    const diffTime = Math.abs(endDate - startDate);
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const formatDateTime = (dateString) => {
    return new Date(dateString).toLocaleString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const handleApprove = (request) => {
    setSelectedRequest(request);
    setApprovalComments("");
    setActionDialog({ open: true, action: "approve" });
  };

  const handleReject = (request) => {
    setSelectedRequest(request);
    setRejectionReason("");
    setActionDialog({ open: true, action: "reject" });
  };

  const confirmAction = () => {
    if (actionDialog.action === "approve") {
      approveMutation.mutate({
        id: selectedRequest._id,
        comments: approvalComments.trim() || null,
      });
      setApprovalComments("");
    } else if (actionDialog.action === "reject") {
      if (!rejectionReason.trim()) {
        return;
      }
      rejectMutation.mutate({
        id: selectedRequest._id,
        reason: rejectionReason,
      });
    }
  };

  const getStatusBadge = (status) => {
    const statusLower = status?.toLowerCase();
    const config = {
      approved: { className: "bg-green-500 text-white", icon: CheckCircle },
      pending: { className: "bg-yellow-500 text-white", icon: Clock },
      rejected: { className: "bg-red-500 text-white", icon: XCircle },
    };

    const { className, icon: Icon } = config[statusLower] || config.pending;

    return (
      <Badge className={`flex items-center ${className}`}>
        <Icon className="w-3 h-3 mr-1" />
        <span className="hidden md:inline capitalize">{status}</span>
      </Badge>
    );
  };

  // Filter requests by search term
  const filteredRequests = leaveRequests.filter((req) => {
    const matchesSearch =
      req.employeeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      req.employeeId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      req.department.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesPayType =
      payTypeFilter === "all" ||
      (req.type?.toLowerCase() ?? "") === payTypeFilter;

    return matchesSearch && matchesPayType;
  });

  const LeaveRequestCard = ({ request }) => {
    const days = calculateLeaveDays(
      request.leaveStartDate,
      request.leaveEndDate,
    );

    return (
      <div className="bg-white border rounded-lg p-4 hover:shadow-md transition-shadow">
        <div className="flex justify-between items-start mb-3">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="font-semibold text-lg">{request.employeeName}</h3>
              {getStatusBadge(request.status)}
            </div>
            <p className="text-sm text-gray-500">
              {request.employeeId} • {request.department}
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="md:after:content-['Details']"
            onClick={() => setSelectedRequest(request)}
          >
            <Eye className="w-4 h-4 mr-1" />
          </Button>
        </div>

        <div className="space-y-2 mb-3">
          <div className="flex items-center text-sm">
            <Calendar className="w-4 h-4 mr-2 text-gray-400" />
            <span className="font-medium capitalize">
              {request.leaveType} Leave
            </span>
            <span className="mx-2">•</span>
            <span>
              {days} {days === 1 ? "day" : "days"}
            </span>
          </div>
          <div className="flex items-center text-sm text-gray-600">
            <span>
              {formatDate(request.leaveStartDate)} →{" "}
              {formatDate(request.leaveEndDate)}
            </span>
          </div>
          <div className="text-sm text-gray-600">
            <span className="font-medium">Reason:</span>{" "}
            {request.leaveDescription.substring(0, 80)}
            {request.leaveDescription.length > 80 && "..."}
          </div>
        </div>

        <div className="flex items-center justify-between pt-3 border-t">
          <span className="text-xs text-gray-500">
            Applied: {formatDate(request.appliedOn)}
          </span>
          {request.status?.toLowerCase() === "pending" && (
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                className="text-red-600 border-red-300 hover:bg-red-50"
                onClick={() => handleReject(request)}
                disabled={rejectMutation.isPending}
              >
                <XCircle className="w-4 h-4 mr-1" />
                Reject
              </Button>
              <Button
                size="sm"
                className="bg-green-600 hover:bg-green-700"
                onClick={() => handleApprove(request)}
                disabled={approveMutation.isPending}
              >
                <CheckCircle className="w-4 h-4 mr-1" />
                Approve
              </Button>
            </div>
          )}
        </div>
      </div>
    );
  };

  if (error) {
    return (
      <div className="container px-4 flex flex-col mt-12 min-h-screen">
        <Alert className="bg-red-50 border-red-200">
          <AlertCircle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">
            Error loading leave requests: {error.message}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="container px-4 flex flex-col mt-12 min-h-screen">
      <div className="w-full mx-auto space-y-6">
        {/* Header */}
        <div>
          {/* Redirect Button */}
          <div className="flex flex-col md:flex-row gap-2 justify-between">
            <span>
              <h1 className="text-3xl font-bold text-gray-900">
                Leave Management Dashboard
              </h1>
              <p className="text-gray-500 mt-1">
                Review and manage team leave requests
              </p>
            </span>
            <Link href={`/admin/dashboard/manage-leave/`} prefetch={true}>
              <Button variant="outline" className="flex items-center gap-2">
                <Monitor className="w-4 h-4" />
                Leave Management
              </Button>
            </Link>
          </div>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">
                Pending Requests
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-3xl font-bold text-yellow-600">
                  {isLoading ? (
                    <Loader2 className="w-8 h-8 animate-spin" />
                  ) : (
                    stats.pending
                  )}
                </div>
                <Clock className="w-8 h-8 text-yellow-500 opacity-50" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">
                Approved
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-3xl font-bold text-green-600">
                  {isLoading ? (
                    <Loader2 className="w-8 h-8 animate-spin" />
                  ) : (
                    stats.approved
                  )}
                </div>
                <CheckCircle className="w-8 h-8 text-green-500 opacity-50" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">
                Rejected
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-3xl font-bold text-red-600">
                  {isLoading ? (
                    <Loader2 className="w-8 h-8 animate-spin" />
                  ) : (
                    stats.rejected
                  )}
                </div>
                <XCircle className="w-8 h-8 text-red-500 opacity-50" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">
                Total Requests
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-3xl font-bold text-blue-600">
                  {isLoading ? (
                    <Loader2 className="w-8 h-8 animate-spin" />
                  ) : (
                    stats.total
                  )}
                </div>
                <Users className="w-8 h-8 text-blue-500 opacity-50" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        {/* Filters */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="Search by name, employee ID, or department..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="w-full md:w-48">
                  <SelectValue placeholder="Leave Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="privileged">Privileged</SelectItem>
                  <SelectItem value="casual">Casual</SelectItem>
                  <SelectItem value="sick">Sick</SelectItem>
                  <SelectItem value="bereavement">Bereavement</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Paid / Unpaid toggle — added here */}
            <div className="flex items-center gap-2 mt-4">
              <span className="text-sm text-gray-500 font-medium">
                Pay Type:
              </span>
              <div className="flex rounded-md border border-gray-200 overflow-hidden">
                {[
                  { value: "all", label: "All" },
                  { value: "paid", label: "Paid" },
                  { value: "unpaid", label: "Unpaid" },
                ].map(({ value, label }) => (
                  <button
                    key={value}
                    onClick={() => setPayTypeFilter(value)}
                    className={`px-4 py-1.5 text-sm font-medium transition-colors border-r last:border-r-0 border-gray-200
              ${
                payTypeFilter === value
                  ? "bg-gray-900 text-white"
                  : "bg-white text-gray-600 hover:bg-gray-50"
              }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabs for different statuses */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="pending">Pending ({stats.pending})</TabsTrigger>
            <TabsTrigger value="approved">
              Approved ({stats.approved})
            </TabsTrigger>
            <TabsTrigger value="rejected">
              Rejected ({stats.rejected})
            </TabsTrigger>
            <TabsTrigger value="all">All ({stats.total})</TabsTrigger>
          </TabsList>

          <TabsContent value={activeTab} className="mt-6">
            {isLoading ? (
              <Card>
                <CardContent className="py-12">
                  <div className="text-center">
                    <Loader2 className="w-12 h-12 mx-auto mb-3 animate-spin text-blue-500" />
                    <p className="text-gray-500">Loading leave requests...</p>
                  </div>
                </CardContent>
              </Card>
            ) : filteredRequests.length === 0 ? (
              <Card>
                <CardContent className="py-12">
                  <div className="text-center text-gray-500">
                    <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>No leave requests found</p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {filteredRequests.map((request) => (
                  <LeaveRequestCard key={request._id} request={request} />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* Details Dialog */}
        <Dialog
          open={selectedRequest !== null && !actionDialog.open}
          onOpenChange={(open) => !open && setSelectedRequest(null)}
        >
          <DialogContent className="sm:max-w-150">
            <DialogHeader>
              <DialogTitle>Leave Request Details</DialogTitle>
              <DialogDescription>
                Complete information about this leave request
              </DialogDescription>
            </DialogHeader>

            {selectedRequest && (
              <div className="space-y-4">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-lg font-semibold">
                      {selectedRequest.employeeName}
                    </h3>
                    <p className="text-sm text-gray-500">
                      {selectedRequest.employeeId}
                    </p>
                    <p className="text-sm text-gray-500">
                      {selectedRequest.department} Department
                    </p>
                  </div>
                  {getStatusBadge(selectedRequest.status)}
                </div>

                <div className="border-t pt-4 space-y-3">
                  <div>
                    <span className="text-sm font-medium text-gray-600">
                      Leave Type:
                    </span>
                    <p className="text-sm mt-1 capitalize">
                      {selectedRequest.leaveType} Leave
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <span className="text-sm font-medium text-gray-600">
                        Start Date:
                      </span>
                      <p className="text-sm mt-1">
                        {formatDate(selectedRequest.leaveStartDate)}
                      </p>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-gray-600">
                        End Date:
                      </span>
                      <p className="text-sm mt-1">
                        {formatDate(selectedRequest.leaveEndDate)}
                      </p>
                    </div>
                  </div>

                  <div>
                    <span className="text-sm font-medium text-gray-600">
                      Duration:
                    </span>
                    <p className="text-sm mt-1">
                      {calculateLeaveDays(
                        selectedRequest.leaveStartDate,
                        selectedRequest.leaveEndDate,
                      )}{" "}
                      days
                    </p>
                  </div>

                  <div>
                    <span className="text-sm font-medium text-gray-600">
                      Reason:
                    </span>
                    <p className="text-sm mt-1 bg-gray-50 p-3 rounded">
                      {selectedRequest.leaveDescription}
                    </p>
                  </div>

                  <div>
                    <span className="text-sm font-medium text-gray-600">
                      Remaining Leave Balance:
                    </span>
                    <div className="flex gap-4 mt-2">
                      <div className="text-sm">
                        <span className="text-gray-500">PL:</span>{" "}
                        <span className="font-medium">
                          {selectedRequest?.remainingLeaves?.privileged}
                        </span>
                      </div>
                      <div className="text-sm">
                        <span className="text-gray-500">CL:</span>{" "}
                        <span className="font-medium">
                          {selectedRequest?.remainingLeaves?.casual}
                        </span>
                      </div>
                      <div className="text-sm">
                        <span className="text-gray-500">SL:</span>{" "}
                        <span className="font-medium">
                          {selectedRequest?.remainingLeaves?.sick}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <span className="text-sm font-medium text-gray-600">
                      Applied On:
                    </span>
                    <p className="text-sm mt-1">
                      {formatDateTime(selectedRequest.appliedOn)}
                    </p>
                  </div>

                  {selectedRequest.status?.toLowerCase() === "approved" &&
                    selectedRequest.approvedOn && (
                      <Alert className="bg-green-50 border-green-200">
                        <CheckCircle className="h-4 w-4 text-green-600" />
                        <AlertDescription className="text-green-800">
                          <div>
                            <div className="font-medium">
                              Approved on{" "}
                              {formatDateTime(selectedRequest.approvedOn)}
                              {selectedRequest.approvedBy &&
                                ` by ${selectedRequest.approvedBy}`}
                            </div>
                            {selectedRequest.managerComments && (
                              <div className="text-sm mt-1">
                                Comments: {selectedRequest.managerComments}
                              </div>
                            )}
                          </div>
                        </AlertDescription>
                      </Alert>
                    )}

                  {selectedRequest.status?.toLowerCase() === "rejected" &&
                    selectedRequest.rejectedOn && (
                      <Alert className="bg-red-50 border-red-200">
                        <XCircle className="h-4 w-4 text-red-600" />
                        <AlertDescription className="text-red-800">
                          <div>
                            <div className="font-medium mb-1">
                              Rejected on{" "}
                              {formatDateTime(selectedRequest.rejectedOn)}
                              {selectedRequest.rejectedBy &&
                                ` by ${selectedRequest.rejectedBy}`}
                            </div>
                            {selectedRequest.rejectionReason && (
                              <div className="text-sm">
                                Reason: {selectedRequest.rejectionReason}
                              </div>
                            )}
                          </div>
                        </AlertDescription>
                      </Alert>
                    )}
                </div>

                {selectedRequest.status?.toLowerCase() === "pending" && (
                  <DialogFooter className="gap-2">
                    <Button
                      variant="outline"
                      className="text-red-600 border-red-300 hover:bg-red-50"
                      onClick={() => handleReject(selectedRequest)}
                      disabled={rejectMutation.isPending}
                    >
                      <XCircle className="w-4 h-4 mr-1" />
                      Reject
                    </Button>
                    <Button
                      className="bg-green-600 hover:bg-green-700"
                      onClick={() => handleApprove(selectedRequest)}
                      disabled={approveMutation.isPending}
                    >
                      <CheckCircle className="w-4 h-4 mr-1" />
                      Approve
                    </Button>
                  </DialogFooter>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Action Confirmation Dialog */}
        <Dialog
          open={actionDialog.open}
          onOpenChange={(open) =>
            !open && setActionDialog({ open: false, action: null })
          }
        >
          <DialogContent className="sm:max-w-125">
            <DialogHeader>
              <DialogTitle>
                {actionDialog.action === "approve"
                  ? "Approve Leave Request"
                  : "Reject Leave Request"}
              </DialogTitle>
              <DialogDescription>
                {actionDialog.action === "approve"
                  ? "Are you sure you want to approve this leave request?"
                  : "Please provide a reason for rejecting this request"}
              </DialogDescription>
            </DialogHeader>

            {selectedRequest && (
              <div className="space-y-4">
                <div className="bg-gray-50 p-3 rounded space-y-2">
                  <div className="text-sm">
                    <span className="font-medium">Employee:</span>{" "}
                    {selectedRequest.employeeName}
                  </div>
                  <div className="text-sm">
                    <span className="font-medium">Leave Type:</span>{" "}
                    <span className="capitalize">
                      {selectedRequest.leaveType}
                    </span>
                  </div>
                  <div className="text-sm">
                    <span className="font-medium">Duration:</span>{" "}
                    {formatDate(selectedRequest.leaveStartDate)} -{" "}
                    {formatDate(selectedRequest.leaveEndDate)}(
                    {calculateLeaveDays(
                      selectedRequest.leaveStartDate,
                      selectedRequest.leaveEndDate,
                    )}{" "}
                    days)
                  </div>
                </div>

                {actionDialog.action === "reject" && (
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">
                      Rejection Reason *
                    </Label>
                    <Textarea
                      placeholder="Please provide a clear reason for rejection..."
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      rows={4}
                      className={
                        !rejectionReason.trim() ? "border-red-500" : ""
                      }
                    />
                    {!rejectionReason.trim() && (
                      <p className="text-sm text-red-500">
                        Rejection reason is required
                      </p>
                    )}
                  </div>
                )}

                {actionDialog.action === "approve" && (
                  <>
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">
                        Comments (Optional)
                      </Label>
                      <Textarea
                        placeholder="Add any comments for the employee..."
                        value={approvalComments}
                        onChange={(e) => setApprovalComments(e.target.value)}
                        rows={3}
                      />
                    </div>
                    <Alert className="bg-blue-50 border-blue-200">
                      <AlertCircle className="h-4 w-4 text-blue-600" />
                      <AlertDescription className="text-blue-800 text-sm">
                        The employee will be notified via email once you approve
                        this request.
                      </AlertDescription>
                    </Alert>
                  </>
                )}
              </div>
            )}

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setActionDialog({ open: false, action: null });
                  setRejectionReason("");
                  setApprovalComments("");
                }}
                disabled={approveMutation.isPending || rejectMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                className={
                  actionDialog.action === "approve"
                    ? "bg-green-600 hover:bg-green-700"
                    : "bg-red-600 hover:bg-red-700"
                }
                onClick={confirmAction}
                disabled={
                  (actionDialog.action === "reject" &&
                    !rejectionReason.trim()) ||
                  approveMutation.isPending ||
                  rejectMutation.isPending
                }
              >
                {(approveMutation.isPending || rejectMutation.isPending) && (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                )}
                {actionDialog.action === "approve"
                  ? "Approve Request"
                  : "Reject Request"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

const Label = ({ children, className = "" }) => (
  <label className={`block text-sm font-medium text-gray-700 ${className}`}>
    {children}
  </label>
);

export default LeavePage;
