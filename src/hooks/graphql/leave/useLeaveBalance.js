import { useQuery } from "@tanstack/react-query";
import { graphqlFetch } from "@/services/graphqlFetchSerivce";
import { getAuthToken } from "@/utils/clientCookieManagement";
import { GET_LEAVE_BALANCE } from "@/lib/graphql/query";


function useLeaveBalance(year) {
  return useQuery({
    queryKey: ["leave-balance", year],

    queryFn: async () => {
      const token = getAuthToken();

      const res = await graphqlFetch(
        GET_LEAVE_BALANCE,
        token,
        { year }
      );

      const raw = res?.getLeaveBalance;

      // 🔁 Normalize for UI (casual.left, sick.left, etc.)
      const normalized = {};

      if (raw?.leaves?.length) {
        raw.leaves.forEach((leave) => {
          const key = leave.leaveTypeCode.toLowerCase();  

          normalized[key] = {
            leaveTypeCode: leave.leaveTypeCode,
            allocated: leave.allocated,
            left: leave.balance,
          };
        });
      }


      return {
        raw,        // backend response
        normalized // UI-friendly object
      };
    },
  });
}

export { useLeaveBalance };
