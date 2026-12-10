"use client";

import React, { useState } from "react";
import {
  Calendar,
  Plus,
  AlertCircle,
  CheckCircle,
  XCircle,
  Clock,
  TrendingUp,
  History,
  Info,
  ChevronRight,
  Loader2,
} from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { graphqlFetch } from "@/services/graphqlFetchSerivce";
import { useLeaveBalance } from "@/hooks/graphql/leave/useLeaveBalance";
import { getAuthToken } from "@/utils/clientCookieManagement";
import { useToast } from "@/hooks/use-toast";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useMyLeaveRequests } from "@/hooks/graphql/leave/useMyLeaveRequests";

const APPLY_LEAVE = `
  mutation applyLeave(
    $leaveTypeCode: String!
    $fromDate: Date!
    $toDate: Date!
    $type: String!
    $reason: String
  ) {
    applyLeave(
      leaveTypeCode: $leaveTypeCode
      fromDate: $fromDate
      type: $type
      toDate: $toDate
      reason: $reason
    ) {
      _id
      status
    }
  }
`;

const CANCEL_LEAVE = `
  mutation cancelLeaveRequest($id: ID!) {
    cancelLeaveRequest(id: $id)
  }
`;

const calculateLeaveDays = (start, end) => {
  if (!start || !end) return 0;
  const s = new Date(start);
  const e = new Date(end);
  return Math.ceil((e.getTime() - s.getTime()) / 86400000) + 1;
};

const formatDate = (dateString) => {
  return new Date(dateString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const getStatusConfig = (status) => {
  const configs = {
    PENDING: {
      color: "bg-amber-500/10 text-amber-700 border-amber-200",
      icon: Clock,
      label: "Pending",
    },
    APPROVED: {
      color: "bg-emerald-500/10 text-emerald-700 border-emerald-200",
      icon: CheckCircle,
      label: "Approved",
    },
    REJECTED: {
      color: "bg-rose-500/10 text-rose-700 border-rose-200",
      icon: XCircle,
      label: "Rejected",
    },
  };
  return configs[status] || configs.PENDING;
};

const StatsCardSkeleton = () => (
  <Card>
    <CardContent className="pt-6">
      <Skeleton className="h-4 w-24 mb-2" />
      <Skeleton className="h-8 w-12 mb-1" />
      <Skeleton className="h-3 w-16" />
    </CardContent>
  </Card>
);

const LeaveBalanceCardSkeleton = () => (
  <Card>
    <CardHeader className="pb-3">
      <Skeleton className="h-6 w-32 mb-2" />
      <Skeleton className="h-4 w-24" />
    </CardHeader>
    <CardContent>
      <div className="space-y-3">
        <div className="flex items-end justify-between">
          <Skeleton className="h-10 w-16" />
          <Skeleton className="h-8 w-12" />
        </div>
        <Skeleton className="h-2 w-full rounded-full" />
        <div className="flex justify-between">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-3 w-20" />
        </div>
      </div>
    </CardContent>
  </Card>
);

const LeavePage = () => {
  const [open, setOpen] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [errors, setErrors] = useState({});
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("overview");
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [leaveToCancel, setLeaveToCancel] = useState(null);
  const [useUnpaid, setUseUnpaid] = useState(false);

  const [formData, setFormData] = useState({
    leaveTypeCode: "",
    leaveStartDate: "",
    leaveEndDate: "",
    leaveDescription: "",
  });

  const currentYear = new Date().getFullYear();

  const { data, isLoading } = useLeaveBalance(currentYear);
  const { data: leaveRequests = [], isLoading: requestsLoading } =
    useMyLeaveRequests();

  const leaveBalance = data?.normalized;
  const rawLeaves = data?.raw?.leaves || [];

  const queryClient = useQueryClient();

  const applyLeaveMutation = useMutation({
    mutationFn: (variables) => {
      const token = getAuthToken();
      return graphqlFetch(APPLY_LEAVE, token, variables);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["leave-balance", currentYear],
      });
      queryClient.invalidateQueries({ queryKey: ["my-leave-requests"] });
      setSubmitSuccess(true);
      setFormData({
        leaveTypeCode: "",
        leaveStartDate: "",
        leaveEndDate: "",
        leaveDescription: "",
      });
      toast({
        title: "Success!",
        description: "Your leave request has been submitted successfully.",
      });
      setTimeout(() => {
        setSubmitSuccess(false);
        setOpen(false);
      }, 1500);
    },
    onError: (err) => {
      setErrors({ submit: err.message || "Failed to apply leave" });
      toast({
        title: "Error",
        description: err.message || "Failed to apply leave",
        variant: "destructive",
      });
    },
  });

  const cancelLeaveMutation = useMutation({
    mutationFn: (id) => {
      const token = getAuthToken();
      return graphqlFetch(CANCEL_LEAVE, token, { id });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["leave-balance", currentYear],
      });
      queryClient.invalidateQueries({ queryKey: ["my-leave-requests"] });
      setCancelDialogOpen(false);
      setLeaveToCancel(null);
      toast({
        title: "Cancelled",
        description: "Leave request cancelled successfully.",
      });
    },
    onError: (err) => {
      setCancelDialogOpen(false);
      setLeaveToCancel(null);
      toast({
        title: "Error",
        description: err.message || "Failed to cancel leave",
        variant: "destructive",
      });
    },
  });

  const validateForm = () => {
    const e = {};

    if (!formData.leaveStartDate) e.leaveStartDate = "Start date required";
    if (!formData.leaveEndDate) e.leaveEndDate = "End date required";

    if (formData.leaveStartDate && formData.leaveEndDate) {
      const s = new Date(formData.leaveStartDate);
      const ed = new Date(formData.leaveEndDate);
      if (s > ed) e.leaveEndDate = "End date must be after start date";
    }

    if (!formData.leaveDescription || formData.leaveDescription.length < 10) {
      e.leaveDescription = "Minimum 10 characters required";
    }

    if (!formData.leaveTypeCode) {
      e.leaveTypeCode = "Leave type required";
    }

    const days = calculateLeaveDays(
      formData.leaveStartDate,
      formData.leaveEndDate,
    );

    if (!useUnpaid) {
      const selectedLeave = rawLeaves.find(
        (l) => l.leaveTypeCode === formData.leaveTypeCode,
      );

      if (selectedLeave && selectedLeave.balance < days) {
        e.leaveTypeCode = `Insufficient balance (${selectedLeave.balance} days left)`;
      }
    }

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validateForm()) {
      toast({
        title: "Validation error",
        description: "Please fix the highlighted fields before submitting.",
        variant: "destructive",
      });
      return;
    }

    applyLeaveMutation.mutate({
      leaveTypeCode: formData.leaveTypeCode,
      fromDate: formData.leaveStartDate,
      toDate: formData.leaveEndDate,
      reason: formData.leaveDescription,
      type: useUnpaid ? "UNPAID" : "PAID",
    });
  };

  const handleCancelClick = (id) => {
    setLeaveToCancel(id);
    setCancelDialogOpen(true);
  };

  const handleCancelConfirm = () => {
    if (leaveToCancel) {
      cancelLeaveMutation.mutate(leaveToCancel);
    }
  };

  const stats = {
    pending: leaveRequests.filter((r) => r.status === "PENDING").length,
    approved: leaveRequests.filter((r) => r.status === "APPROVED").length,
    rejected: leaveRequests.filter((r) => r.status === "REJECTED").length,
    totalUsed: rawLeaves.reduce((sum, l) => sum + (l.allocated - l.balance), 0),
    totalRemaining: rawLeaves.reduce((sum, l) => sum + l.balance, 0),
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 container gap-4 p-4">
        <div className="bg-white border-b pb-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div className="space-y-1">
              <Skeleton className="h-9 w-48" />
              <Skeleton className="h-5 w-64" />
            </div>
            <Skeleton className="h-10 w-40" />
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8">
            <StatsCardSkeleton />
            <StatsCardSkeleton />
            <StatsCardSkeleton />
            <StatsCardSkeleton />
          </div>
        </div>

        <div className="mt-6">
          <Skeleton className="h-10 w-full mb-6" />
          <div>
            <Skeleton className="h-7 w-32 mb-4" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <LeaveBalanceCardSkeleton />
              <LeaveBalanceCardSkeleton />
              <LeaveBalanceCardSkeleton />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 container gap-4 p-4">
      {/* Header */}
      <div className="bg-white border-b rounded-md pb-6 px-2">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="space-y-1">
            <h1 className="text-3xl font-bold text-gray-900">My Leaves</h1>
            <p className="text-gray-500">Manage your time off requests</p>
          </div>

          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="shadow-sm">
                <Plus className="w-4 h-4 mr-2" />
                Apply for Leave
              </Button>
            </DialogTrigger>

            <DialogContent className="sm:max-w-125">
              <DialogHeader>
                <DialogTitle>Apply for Leave</DialogTitle>
                <DialogDescription>
                  Request time off by filling out the form below
                </DialogDescription>
              </DialogHeader>

              {submitSuccess && (
                <Alert className="bg-green-50 border-green-200">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <AlertDescription className="text-green-800">
                    Leave request submitted successfully!
                  </AlertDescription>
                </Alert>
              )}

              {errors.submit && (
                <Alert className="bg-red-50 border-red-200">
                  <AlertCircle className="h-4 w-4 text-red-600" />
                  <AlertDescription className="text-red-800">
                    {errors.submit}
                  </AlertDescription>
                </Alert>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="leave-type">Leave Type</Label>
                  <Select
                    value={formData.leaveTypeCode}
                    onValueChange={(v) =>
                      setFormData({ ...formData, leaveTypeCode: v })
                    }
                  >
                    <SelectTrigger
                      id="leave-type"
                      className={errors.leaveTypeCode ? "border-red-500" : ""}
                      aria-invalid={!!errors.leaveTypeCode}
                      aria-describedby={
                        errors.leaveTypeCode ? "leave-type-error" : undefined
                      }
                    >
                      <SelectValue placeholder="Select leave type" />
                    </SelectTrigger>
                    <SelectContent>
                      {rawLeaves.map((l) => (
                        <SelectItem
                          key={l.leaveTypeCode}
                          value={l.leaveTypeCode}
                        >
                          <div className="flex items-center justify-between w-full">
                            <span>{l.leaveTypeCode}</span>

                            {!useUnpaid && (
                              <span className="text-xs text-gray-500 ml-3">
                                {l.balance} days available
                              </span>
                            )}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.leaveTypeCode && (
                    <p
                      id="leave-type-error"
                      className="text-red-600 text-xs mt-1"
                      role="alert"
                    >
                      {errors.leaveTypeCode}
                    </p>
                  )}

                  <div className="flex items-start gap-2 py-2 pl-2">
                    <Checkbox
                      id="unpaid"
                      checked={useUnpaid}
                      onCheckedChange={(checked) =>
                        setUseUnpaid(checked === true)
                      }
                    />

                    <div className="flex flex-col">
                      <Label
                        htmlFor="unpaid"
                        className="text-sm cursor-pointer"
                      >
                        Use Unpaid Leave
                      </Label>

                      {useUnpaid && (
                        <p className="text-xs text-amber-600 mt-1">
                          This leave will be marked as unpaid (salary deduction
                          may apply).
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="start-date">Start Date</Label>
                    <Input
                      id="start-date"
                      type="date"
                      value={formData.leaveStartDate}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          leaveStartDate: e.target.value,
                        })
                      }
                      className={errors.leaveStartDate ? "border-red-500" : ""}
                      aria-invalid={!!errors.leaveStartDate}
                      aria-describedby={
                        errors.leaveStartDate ? "start-date-error" : undefined
                      }
                    />
                    {errors.leaveStartDate && (
                      <p
                        id="start-date-error"
                        className="text-red-600 text-xs mt-1"
                        role="alert"
                      >
                        {errors.leaveStartDate}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="end-date">End Date</Label>
                    <Input
                      id="end-date"
                      type="date"
                      value={formData.leaveEndDate}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          leaveEndDate: e.target.value,
                        })
                      }
                      className={errors.leaveEndDate ? "border-red-500" : ""}
                      aria-invalid={!!errors.leaveEndDate}
                      aria-describedby={
                        errors.leaveEndDate ? "end-date-error" : undefined
                      }
                    />
                    {errors.leaveEndDate && (
                      <p
                        id="end-date-error"
                        className="text-red-600 text-xs mt-1"
                        role="alert"
                      >
                        {errors.leaveEndDate}
                      </p>
                    )}
                  </div>
                </div>

                {formData.leaveStartDate && formData.leaveEndDate && (
                  <div className="bg-gray-50 border rounded-lg p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Duration</span>
                      <span className="text-lg font-bold text-gray-900">
                        {calculateLeaveDays(
                          formData.leaveStartDate,
                          formData.leaveEndDate,
                        )}{" "}
                        days
                      </span>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="reason">Reason</Label>
                  <Textarea
                    id="reason"
                    placeholder="Please provide a reason for your leave request..."
                    value={formData.leaveDescription}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        leaveDescription: e.target.value,
                      })
                    }
                    className={errors.leaveDescription ? "border-red-500" : ""}
                    rows={4}
                    aria-invalid={!!errors.leaveDescription}
                    aria-describedby={
                      errors.leaveDescription ? "reason-error" : undefined
                    }
                  />
                  {errors.leaveDescription && (
                    <p
                      id="reason-error"
                      className="text-red-600 text-xs mt-1"
                      role="alert"
                    >
                      {errors.leaveDescription}
                    </p>
                  )}
                </div>

                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setOpen(false)}
                    disabled={applyLeaveMutation.isPending}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={applyLeaveMutation.isPending}>
                    {applyLeaveMutation.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      "Submit Request"
                    )}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Quick Stats in Header */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8">
          <Card>
            <CardContent className="pt-6">
              <div className="text-sm text-gray-600 mb-1">Total Available</div>
              <div className="text-3xl font-bold text-gray-900">
                {stats.totalRemaining}
              </div>
              <div className="text-xs text-gray-500 mt-1">days</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-sm text-gray-600 mb-1">Used</div>
              <div className="text-3xl font-bold text-gray-900">
                {stats.totalUsed}
              </div>
              <div className="text-xs text-gray-500 mt-1">days</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-sm text-gray-600 mb-1">Pending</div>
              <div className="text-3xl font-bold text-gray-900">
                {stats.pending}
              </div>
              <div className="text-xs text-gray-500 mt-1">requests</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-sm text-gray-600 mb-1">Approved</div>
              <div className="text-3xl font-bold text-gray-900">
                {stats.approved}
              </div>
              <div className="text-xs text-gray-500 mt-1">requests</div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Cancel Leave Confirmation Dialog */}
      <AlertDialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel Leave Request</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to cancel this leave request? This action
              cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={cancelLeaveMutation.isPending}>
              No, keep it
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleCancelConfirm}
              disabled={cancelLeaveMutation.isPending}
              className="bg-red-600 hover:bg-red-700 focus:ring-red-600"
            >
              {cancelLeaveMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Cancelling...
                </>
              ) : (
                "Yes, cancel request"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Main Content */}
      <div className="mt-6">
        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="space-y-6"
        >
          <TabsList>
            <TabsTrigger value="overview">
              <TrendingUp className="w-4 h-4 mr-2" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="history">
              <History className="w-4 h-4 mr-2" />
              Leave History
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            {/* Leave Balance Cards */}
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                Leave Balance
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {rawLeaves.map((leave) => {
                  const percentage = (leave.balance / leave.allocated) * 100;

                  return (
                    <Card
                      key={leave.leaveTypeCode}
                      className="hover:shadow-md transition-shadow"
                    >
                      <CardHeader className="pb-3">
                        <CardTitle className="text-lg">
                          {leave.leaveTypeCode}
                        </CardTitle>
                        <CardDescription>Annual allocation</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-3">
                          <div className="flex items-end justify-between">
                            <div>
                              <div className="text-3xl font-bold text-gray-900">
                                {leave.balance}
                              </div>
                              <div className="text-sm text-gray-500">
                                days remaining
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-xl font-semibold text-gray-600">
                                {leave.allocated}
                              </div>
                              <div className="text-xs text-gray-500">total</div>
                            </div>
                          </div>

                          <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                            <div
                              className="h-full bg-gray-900 transition-all duration-500"
                              style={{ width: `${percentage}%` }}
                              role="progressbar"
                              aria-valuenow={percentage}
                              aria-valuemin={0}
                              aria-valuemax={100}
                              aria-label={`${percentage.toFixed(0)}% of ${leave.leaveTypeCode} leave remaining`}
                            />
                          </div>

                          <div className="flex justify-between items-center">
                            <span className="text-xs text-gray-600">
                              {leave.allocated - leave.balance} used
                            </span>
                            <span className="text-xs font-medium text-gray-700">
                              {percentage.toFixed(0)}% available
                            </span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>

            {/* Recent Requests */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-gray-900">
                  Recent Requests
                </h2>
                <Button variant="ghost" onClick={() => setActiveTab("history")}>
                  View All
                  <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </div>

              <div className="space-y-3">
                {leaveRequests.slice(0, 3).map((request) => {
                  const statusConfig = getStatusConfig(request.status);
                  const StatusIcon = statusConfig.icon;
                  const days = calculateLeaveDays(
                    request.leaveStartDate,
                    request.leaveEndDate,
                  );

                  return (
                    <Card
                      key={request._id}
                      className="hover:shadow-md transition-shadow"
                    >
                      <CardContent className="p-5">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <Badge
                                variant="outline"
                                className={statusConfig.color}
                              >
                                <StatusIcon className="w-3 h-3 mr-1" />
                                {statusConfig.label}
                              </Badge>
                              <span className="font-semibold text-gray-900">
                                {request.leaveTypeCode}
                              </span>
                            </div>

                            <div className="text-sm text-gray-600 space-y-1">
                              <div className="flex items-center gap-2">
                                <Calendar className="w-4 h-4 text-gray-400" />
                                <span>
                                  {formatDate(request.leaveStartDate)} -{" "}
                                  {formatDate(request.leaveEndDate)}
                                </span>
                                <span className="text-xs bg-gray-100 px-2 py-0.5 rounded-full">
                                  {days} {days === 1 ? "day" : "days"}
                                </span>
                              </div>

                              <div className="text-xs text-gray-500 mt-2">
                                Applied on {formatDate(request.createdAt)}
                              </div>

                              {request.status === "REJECTED" &&
                                request.remarks && (
                                  <Alert className="mt-3 bg-red-50 border-red-200">
                                    <Info className="h-3 w-3 text-red-600" />
                                    <AlertDescription className="text-xs text-red-800">
                                      <span className="font-semibold">
                                        Remarks
                                      </span>{" "}
                                      {request.remarks}
                                    </AlertDescription>
                                  </Alert>
                                )}

                              {request.status === "APPROVED" &&
                                request.remarks && (
                                  <Alert className="mt-3 bg-green-50 border-green-200">
                                    <Info className="h-3 w-3 text-green-600" />
                                    <AlertDescription className="text-xs text-green-800">
                                      <span className="font-semibold">
                                        Comments:
                                      </span>{" "}
                                      {request.remarks}
                                    </AlertDescription>
                                  </Alert>
                                )}
                            </div>
                          </div>
                          {request.status === "PENDING" && (
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                      handleCancelClick(request._id)
                                    }
                                    disabled={cancelLeaveMutation.isPending}
                                    className="text-red-600 border-red-300 hover:bg-red-50"
                                  >
                                    Cancel
                                  </Button>
                                </TooltipTrigger>

                                <TooltipContent>
                                  <p>Cancel this leave request</p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}

                {leaveRequests.length === 0 && (
                  <Card className="border-dashed">
                    <CardContent className="py-12 text-center">
                      <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                      <p className="text-gray-500">No leave requests yet</p>
                      <p className="text-sm text-gray-400 mt-1">
                        Click "Apply for Leave" to get started
                      </p>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          </TabsContent>

          {/* History Tab */}
          <TabsContent value="history" className="space-y-4">
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                Complete Leave History
              </h2>

              {requestsLoading ? (
                <Card>
                  <CardContent className="py-12 text-center">
                    <Loader2 className="w-12 h-12 text-gray-400 animate-spin mx-auto mb-3" />
                    <p className="text-gray-600">Loading leave history...</p>
                  </CardContent>
                </Card>
              ) : leaveRequests.length === 0 ? (
                <Card className="border-dashed">
                  <CardContent className="py-16 text-center">
                    <History className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <p className="text-lg text-gray-600 font-medium">
                      No leave history
                    </p>
                    <p className="text-sm text-gray-400 mt-2">
                      Your leave requests will appear here
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-3">
                  {leaveRequests.map((request) => {
                    const statusConfig = getStatusConfig(request.status);
                    const StatusIcon = statusConfig.icon;
                    const days = calculateLeaveDays(
                      request.leaveStartDate,
                      request.leaveEndDate,
                    );

                    return (
                      <Card
                        key={request._id}
                        className="hover:shadow-md transition-all"
                      >
                        <CardContent className="p-6">
                          <div className="flex items-start justify-between mb-4">
                            <div className="flex items-center gap-3">
                              <Badge
                                variant="outline"
                                className={
                                  statusConfig.color + " text-sm px-3 py-1"
                                }
                              >
                                <StatusIcon className="w-4 h-4 mr-1.5" />
                                {statusConfig.label}
                              </Badge>
                              <div>
                                <h3 className="font-semibold text-lg text-gray-900">
                                  {request.leaveTypeCode}
                                </h3>
                                <p className="text-xs text-gray-500 mt-0.5">
                                  Applied on {formatDate(request.createdAt)}
                                </p>
                              </div>
                            </div>

                            {request.status === "PENDING" && (
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() =>
                                        handleCancelClick(request._id)
                                      }
                                      disabled={cancelLeaveMutation.isPending}
                                      className="text-red-600 border-red-300 hover:bg-red-50"
                                    >
                                      Cancel
                                    </Button>
                                  </TooltipTrigger>

                                  <TooltipContent>
                                    <p>Cancel this leave request</p>
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            )}
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                            <div className="space-y-2">
                              <div className="flex items-center gap-2 text-sm">
                                <Calendar className="w-4 h-4 text-gray-400" />
                                <span className="text-gray-600">Duration:</span>
                                <span className="font-semibold text-gray-900">
                                  {days} {days === 1 ? "day" : "days"}
                                </span>
                              </div>
                              <div className="text-sm text-gray-600">
                                <span className="font-medium">From:</span>{" "}
                                {formatDate(request.leaveStartDate)}
                              </div>
                              <div className="text-sm text-gray-600">
                                <span className="font-medium">To:</span>{" "}
                                {formatDate(request.leaveEndDate)}
                              </div>
                            </div>

                            <div className="space-y-2">
                              {request.status === "APPROVED" && (
                                <>
                                  <div className="text-sm text-green-700">
                                    <span className="font-medium">
                                      Approved by:
                                    </span>{" "}
                                    {request.approvedBy || "UNKNOWN"}
                                  </div>
                                  <div className="text-sm text-green-700">
                                    <span className="font-medium">
                                      Approved on:
                                    </span>{" "}
                                    {formatDate(request.approvedOn)}
                                  </div>
                                </>
                              )}
                              {request.status === "REJECTED" && (
                                <>
                                  <div className="text-sm text-red-700">
                                    <span className="font-medium">
                                      Rejected by:
                                    </span>{" "}
                                    {request.rejectedBy || "UNKNOWN"}
                                  </div>
                                  <div className="text-sm text-red-700">
                                    <span className="font-medium">
                                      Rejected on:
                                    </span>{" "}
                                    {formatDate(request.rejectedOn)}
                                  </div>
                                </>
                              )}
                            </div>
                          </div>

                          <div className="border-t pt-4">
                            <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">
                              {request.reason || "No reason provided"}
                            </p>
                          </div>

                          {request.remarks && (
                            <Alert
                              className={`mt-4 ${
                                request.status === "APPROVED"
                                  ? "bg-green-50 border-green-200"
                                  : "bg-red-50 border-red-200"
                              }`}
                            >
                              <Info
                                className={`h-4 w-4 ${
                                  request.status === "APPROVED"
                                    ? "text-green-600"
                                    : "text-red-600"
                                }`}
                              />
                              <AlertDescription
                                className={
                                  request.status === "APPROVED"
                                    ? "text-green-800"
                                    : "text-red-800"
                                }
                              >
                                <span className="font-semibold">Remarks</span>
                                <p className="mt-1">{request.remarks}</p>
                              </AlertDescription>
                            </Alert>
                          )}
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default LeavePage;
