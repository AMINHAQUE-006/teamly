import type { ComponentPropsWithoutRef, ForwardRefExoticComponent, RefAttributes } from "react";
import type { Root } from "@radix-ui/react-progress";
export type ProgressProps = ComponentPropsWithoutRef<typeof Root> & {variant?: "default" | "success" | "warning" | "destructive" | "info"};
export const Progress: ForwardRefExoticComponent<ProgressProps & RefAttributes<HTMLDivElement>>;
