"use client"

import * as React from "react"
import * as ProgressPrimitive from "@radix-ui/react-progress"

import { cn } from "@/lib/utils"

const Progress = React.forwardRef(({ className, value, variant = "default", ...props }, ref) => (
  <ProgressPrimitive.Root
    ref={ref}
    className={cn(
      "relative h-2 w-full overflow-hidden rounded-full bg-muted",
      className
    )}
    {...props} value={value == null ? undefined : Math.max(0, Math.min(100, value))}>
    <ProgressPrimitive.Indicator
      className={cn("h-full w-full flex-1 transition-transform", { default: "bg-chart-1", success: "bg-success", warning: "bg-warning", destructive: "bg-error", info: "bg-info" }[variant])}
      style={{ transform: `translateX(-${100 - (Math.max(0, Math.min(100, value || 0)))}%)` }} />
  </ProgressPrimitive.Root>
))
Progress.displayName = ProgressPrimitive.Root.displayName

export { Progress }
