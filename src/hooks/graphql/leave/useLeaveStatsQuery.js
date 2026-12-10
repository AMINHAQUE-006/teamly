import { useQuery } from '@tanstack/react-query';
import { getAuthToken } from '@/utils/clientCookieManagement';
import { graphqlFetch } from '@/services/graphqlFetchSerivce';
import { GET_LEAVE_BALANCE_STATS } from '@/lib/graphql/query';



export function useLeaveStatsQuery(financialYear) {
  return useQuery({
    queryKey: ['leave-balance-stats', financialYear],
    queryFn: async () => {
      const token = getAuthToken();
      return graphqlFetch(GET_LEAVE_BALANCE_STATS, token, { year: financialYear });
    },
    staleTime: 0,
  });
}