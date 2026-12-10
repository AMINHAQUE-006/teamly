import { GET_LEAVE_REQUESTS } from "@/lib/graphql/query";
import { graphqlFetch } from "@/services/graphqlFetchSerivce";
import { getAuthToken } from "@/utils/clientCookieManagement";
import { useQuery } from "@tanstack/react-query";

function useLeaveRequests({ employeeId, leaveTypeCode, status }) {
  return useQuery({
    queryKey: ["leave-requests", employeeId, leaveTypeCode, status],
    queryFn: async () => {
      const token = getAuthToken();

      const res = await graphqlFetch(GET_LEAVE_REQUESTS, token, {
        employeeId,
        leaveTypeCode,
        status,
      });

      const raw = res?.getAllLeaveRequests || [];

      const normalized = raw.map((leave) => ({
        _id: leave._id,
        employeeId: leave.employeeId,
        employeeName: leave.author || leave.employeeId,
        department: "Unknown", // TODO: get employee department
        leaveType: leave.leaveTypeCode,
        type: leave.type,
        leaveStartDate: leave.leaveStartDate,
        leaveEndDate: leave.leaveEndDate,
        leaveDescription: leave.reason || "",
        status: leave.status,
        appliedOn: leave.createdAt,
        approvedOn: leave.approvedOn,
        approvedBy: leave.approvedBy,
        rejectedOn: leave.rejectedOn,
        rejectedBy: leave.rejectedBy,
        rejectionReason: leave.remarks,
        managerComments: leave.remarks, // Fetch from employee data if available
      }));

      return normalized;
    },
    refetchInterval: 30000, // Refetch every 30 seconds
    staleTime: 10000, // Consider data stale after 10 seconds
  });
}

export { useLeaveRequests };
