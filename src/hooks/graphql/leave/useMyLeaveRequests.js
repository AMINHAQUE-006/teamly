import { GET_MY_LEAVE_REQUESTS } from "@/lib/graphql/query";
import { graphqlFetch } from "@/services/graphqlFetchSerivce";
import { getAuthToken } from "@/utils/clientCookieManagement";
import { useQuery } from "@tanstack/react-query";

function useMyLeaveRequests(status = null) {
  return useQuery({
    queryKey: ['my-leave-requests', status],
    queryFn: async () => {
      const token = getAuthToken();
      const res = await graphqlFetch(GET_MY_LEAVE_REQUESTS, token, { status });
      return res?.getMyLeaveRequests || [];
    },
    refetchInterval: 30000,
  });
}

export {useMyLeaveRequests}