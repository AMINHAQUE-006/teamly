"use client";
import { useTheme } from "next-themes"
import { Toaster as Sonner } from "sonner"

const Toaster = ({
  style,
  ...props
}) => {
  const { theme = "system" } = useTheme()

  return (
    <Sonner
      theme={theme}
      className="toaster group"
      style={{
        "--normal-bg": "hsl(var(--popover))", "--normal-text": "hsl(var(--popover-foreground))", "--normal-border": "hsl(var(--border))",
        "--success-bg": "hsl(var(--success-background))", "--success-text": "hsl(var(--success))", "--success-border": "hsl(var(--success-border))",
        "--warning-bg": "hsl(var(--warning-background))", "--warning-text": "hsl(var(--warning))", "--warning-border": "hsl(var(--warning-border))",
        "--error-bg": "hsl(var(--error-background))", "--error-text": "hsl(var(--error))", "--error-border": "hsl(var(--error-border))",
        "--info-bg": "hsl(var(--info-background))", "--info-text": "hsl(var(--info))", "--info-border": "hsl(var(--info-border))",
        ...style,
      }}
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-background group-[.toaster]:text-foreground group-[.toaster]:border-border group-[.toaster]:shadow-lg",
          description: "group-[.toast]:text-muted-foreground",
          actionButton:
            "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground",
          cancelButton:
            "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground",
        },
      }}
      {...props} />
  );
}

export { Toaster }
