import { useQuery } from '@tanstack/react-query';
import { getAuthToken } from '@/utils/clientCookieManagement';
import { graphqlFetch } from '@/services/graphqlFetchSerivce';
import { GET_ALL_EMPLOYEES_LEAVE_BALANCE } from '@/lib/graphql/query';

export function useLeaveBalanceQuery({
  financialYear,
  debouncedSearch,
  page,
  limit,
}) {
  return useQuery({
    queryKey: ['employees-leave-balance', financialYear, debouncedSearch, page, limit],
    queryFn: async () => {
      const token = getAuthToken();
      return graphqlFetch(GET_ALL_EMPLOYEES_LEAVE_BALANCE, token, {
        year: financialYear,
        searchTerm: debouncedSearch || undefined,
        page,
        limit,
      });
    },
    staleTime: 0,
  });
}