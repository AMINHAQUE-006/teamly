import { z } from "zod";
export const passwordRequirements = [
  ["At least eight characters", (value) => value.length >= 8],
  ["One uppercase letter", (value) => /[A-Z]/.test(value)],
  ["One lowercase letter", (value) => /[a-z]/.test(value)],
  ["One number", (value) => /[0-9]/.test(value)],
  ["One special character", (value) => /[^A-Za-z0-9\s]/.test(value)],
];
export const passwordSchema = passwordRequirements.reduce(
  (schema, [message, check]) => schema.refine(check, message),
  z.string().max(128),
);
export const passwordChangeSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password."),
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  })
  .refine((v) => v.newPassword !== v.currentPassword, {
    path: ["newPassword"],
    message: "Choose a password different from your current password.",
  });
