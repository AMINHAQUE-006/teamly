import * as React from "react"

import { cn } from "@/lib/utils"

const Input = React.forwardRef(({ className, type, ...props }, ref) => {
  return (
    (<input
      type={type}
      className={cn(
        "flex h-11 w-full rounded-md border border-input bg-surface-subtle px-3 py-1 text-base shadow-xs transition-colors file:border-0 file:bg-surface-subtle file:text-sm file:font-medium file:text-foreground aria-invalid:border-error aria-invalid:ring-error/30 placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
        className
      )}
      ref={ref}
      {...props} />)
  );
})
Input.displayName = "Input"

export { Input }
