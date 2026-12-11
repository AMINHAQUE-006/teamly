"use client";
import * as React from "react";
import { Loader2, Search, Users, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";

export function PageHeader({ title, description, eyebrow, children, className }) {
  return <header className={cn("flex flex-wrap items-end justify-between gap-4", className)}><div>{eyebrow && <p className="type-eyebrow mb-3">{eyebrow}</p>}<h1 className="type-page">{title}</h1>{description && <p className="mt-2 max-w-prose text-sm text-muted-foreground">{description}</p>}</div>{children && <div className="flex flex-wrap items-center gap-2">{children}</div>}</header>;
}
export function SectionHeader({ title, description, children }) {
  return <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="type-section">{title}</h2>{description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}</div>{children}</div>;
}
export function MetricCard({ label, value, description, variant = "default", children }) {
  return <Card variant={variant}><CardHeader><CardDescription>{label}</CardDescription></CardHeader><CardContent><p className="type-metric">{value}</p>{description && <p className="mt-3 text-sm opacity-80">{description}</p>}{children}</CardContent></Card>;
}
const statuses = { PENDING: ["warning", "Pending"], APPROVED: ["success", "Approved"], REJECTED: ["destructive", "Rejected"], CANCELLED: ["neutral", "Cancelled"], AVAILABLE: ["success", "Available"], ON_LEAVE: ["info", "On leave"] };
export function StatusBadge({ status, className }) {
  const [variant, label] = statuses[status] || ["neutral", String(status || "Unknown")];
  return <Badge variant={variant} className={className}><span aria-hidden="true" className="mr-1.5 size-1.5 rounded-full bg-current" />{label}</Badge>;
}
export const LeaveStatusBadge = StatusBadge;
export function AvailabilityBadge({ available = true }) { return <StatusBadge status={available ? "AVAILABLE" : "ON_LEAVE"} />; }
export function AvailabilityProgress({ available, total, minimum = 0, label = "Team availability" }) {
  const percent = total > 0 ? Math.min(100, Math.max(0, available / total * 100)) : 0;
  return <div className="space-y-2"><div className="flex justify-between gap-3 text-sm"><span>{label}</span><span className="tabular-nums text-muted-foreground">{available} / {total}</span></div><Progress aria-label={label} value={percent} variant={available < minimum ? "warning" : "default"} /></div>;
}
export function EmployeeAvatar({ name, src, className }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((s) => s[0]).join("");
  return <Avatar className={cn("border-2 border-card", className)}><AvatarImage src={src} alt={name} /><AvatarFallback aria-label={name} className="bg-secondary text-xs font-semibold text-secondary-foreground">{initials || "?"}</AvatarFallback></Avatar>;
}
export function AvatarGroup({ employees, limit = 4 }) {
  return <div className="flex -space-x-2" role="group" aria-label="Team members">{employees.slice(0, limit).map((e) => <EmployeeAvatar key={e.id} {...e} />)}{employees.length > limit && <span className="flex size-10 items-center justify-center rounded-full border-2 border-card bg-muted text-xs">+{employees.length - limit}</span>}</div>;
}
export function EmptyState({ title = "Nothing here yet", description, children }) {
  return <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed bg-surface-subtle p-8 text-center"><Users aria-hidden="true" className="size-6 text-muted-foreground" /><h3 className="text-base">{title}</h3>{description && <p className="max-w-sm text-sm text-muted-foreground">{description}</p>}{children}</div>;
}
export function LoadingState({ label = "Loading?" }) { return <div role="status" className="flex items-center gap-3 p-4 text-sm text-muted-foreground"><Loader2 aria-hidden="true" className="size-4 animate-spin" />{label}</div>; }
export function ErrorState({ message, onRetry }) { return <Alert variant="destructive"><AlertTitle>Something needs attention</AlertTitle><AlertDescription>{message}</AlertDescription>{onRetry && <Button className="mt-4" variant="outline" onClick={onRetry}>Try again</Button>}</Alert>; }
export const SearchInput = React.forwardRef(function SearchInput({ className, "aria-label": ariaLabel = "Search", ...props }, ref) { return <div className={cn("relative", className)}><Search aria-hidden="true" className="pointer-events-none absolute left-3 top-3.5 size-4 text-muted-foreground" /><Input type="search" aria-label={ariaLabel} className="pl-10" ref={ref} {...props} /></div>; });
export function FilterBar({ children, label = "Filters" }) { return <div role="group" aria-label={label} className="flex flex-wrap items-center gap-3">{children}</div>; }
export function IconButton({ label, children, ...props }) { return <Button variant="ghost" size="icon" aria-label={label} {...props}>{children}</Button>; }
export function StaffingAlert({ title = "Staffing needs attention", children, critical = false }) {
  return <Alert className={cn(critical ? "bg-error-background text-error border-error-border" : "bg-warning-background text-warning border-warning-border")}><AlertTriangle aria-hidden="true" className="size-4" /><AlertTitle>{title}</AlertTitle><AlertDescription className="text-inherit">{children}</AlertDescription></Alert>;
}
export function ChartContainer({ title, description, children }) { return <Card><CardHeader><CardTitle>{title}</CardTitle>{description && <CardDescription>{description}</CardDescription>}</CardHeader><CardContent>{children}</CardContent></Card>; }
/** A library-independent, accessible single-series bar chart. No business calculations. */
export function CoverageChart({ data, label = "Coverage", max = 100 }) {
  if (!data.length) return <EmptyState title="No chart data" />;
  return <div role="figure" aria-label={label}><div aria-hidden="true" className="flex h-48 items-end gap-3 border-b px-2 pt-6">{data.map((d) => <div key={d.label} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"><span className="text-xs tabular-nums text-muted-foreground">{d.value}</span><div className="w-full max-w-12 rounded-t-md bg-chart-1" style={{ height: `${max > 0 ? Math.max(0, Math.min(100, d.value / max * 100)) : 0}%` }} /></div>)}</div><div aria-hidden="true" className="mt-3 flex gap-3 px-2">{data.map((d) => <span key={d.label} className="flex-1 text-center text-xs text-muted-foreground">{d.label}</span>)}</div><table className="sr-only"><caption>{label}</caption><thead><tr><th scope="col">Label</th><th scope="col">Value</th></tr></thead><tbody>{data.map((d) => <tr key={d.label}><td>{d.label}</td><td>{d.value}</td></tr>)}</tbody></table></div>;
}
