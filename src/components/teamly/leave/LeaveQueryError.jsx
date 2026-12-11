import { Button } from "@/components/ui/button";
import { leaveButton } from "./my-leave";

export default function LeaveQueryError({ message, query }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-error-border bg-error-background p-3 text-sm text-error">
      <p role="alert">{message} {query.error?.message}</p>
      <Button type="button" variant="outline" className={leaveButton} onClick={() => query.refetch()} loading={query.isFetching}>
        Retry
      </Button>
    </div>
  );
}
