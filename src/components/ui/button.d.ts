import type { ButtonHTMLAttributes, ForwardRefExoticComponent, RefAttributes } from "react";
export type ButtonVariant = "default" | "success" | "destructive" | "outline" | "secondary" | "ghost" | "link" | "soft";
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> { variant?: ButtonVariant; size?: "default" | "sm" | "lg" | "icon"; asChild?: boolean; loading?: boolean }
export const Button: ForwardRefExoticComponent<ButtonProps & RefAttributes<HTMLButtonElement>>;
export function buttonVariants(props?: {variant?: ButtonVariant; size?: ButtonProps["size"]; className?: string}): string;
