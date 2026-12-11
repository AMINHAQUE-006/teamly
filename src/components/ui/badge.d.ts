import type { ComponentType, HTMLAttributes } from "react";
export type BadgeVariant = "default" | "secondary" | "destructive" | "outline" | "neutral" | "success" | "warning" | "info";
export const Badge: ComponentType<HTMLAttributes<HTMLDivElement> & {variant?: BadgeVariant}>;
export function badgeVariants(props?: {variant?: BadgeVariant; className?: string}): string;
