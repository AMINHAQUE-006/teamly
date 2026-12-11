import { Ban, CircleCheck, CircleX, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export const leaveStatuses = {
  PENDING: { label: "Pending", icon: Clock, variant: "warning" },
  APPROVED: { label: "Approved", icon: CircleCheck, variant: "success" },
  REJECTED: { label: "Rejected", icon: CircleX, variant: "destructive" },
  CANCELLED: { label: "Cancelled", icon: Ban, variant: "neutral" },
};

export default function PersonalLeaveStatus({ status }) {
  const { label, icon: Icon, variant } = leaveStatuses[status] ?? { label: status || "Unknown", variant: "neutral" };
  return (
    <Badge variant={variant} className="gap-1.5 whitespace-nowrap">
      {Icon && <Icon className="size-3.5" aria-hidden="true" />}
      {label}
    </Badge>
  );
}
