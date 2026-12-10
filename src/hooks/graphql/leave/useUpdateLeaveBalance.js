import { useMutation } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { getAuthToken } from '@/utils/clientCookieManagement';
import { graphqlFetch } from '@/services/graphqlFetchSerivce';
import { UPDATE_EMPLOYEE_LEAVE_BALANCE_BULK } from '@/lib/graphql/mutation';

export function useUpdateLeaveBalance({ onSuccess } = {}) {
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (variables) => {
      const token = getAuthToken();
      return graphqlFetch(UPDATE_EMPLOYEE_LEAVE_BALANCE_BULK, token, variables);
    },
    onSuccess: () => {
      toast({ title: 'Success', description: 'Leave balance updated successfully' });
      onSuccess?.();
    },
    onError: (error) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });
}