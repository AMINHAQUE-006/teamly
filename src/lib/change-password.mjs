import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
} from "firebase/auth";
import { passwordChangeSchema } from "./password-policy.mjs";
export async function changeOwnPassword(
  user,
  values,
  sdk = { EmailAuthProvider, reauthenticateWithCredential, updatePassword },
) {
  const parsed = passwordChangeSchema.safeParse(values);
  if (!parsed.success)
    throw new Error(parsed.error.issues.map((i) => i.message).join(" "));
  if (!user?.email)
    throw Object.assign(new Error("Your session expired. Sign in again."), {
      code: "auth/user-token-expired",
    });
  if (!user.providerData.some((p) => p.providerId === "password"))
    throw Object.assign(
      new Error("Password changes are unavailable for this sign-in provider."),
      { code: "auth/operation-not-allowed" },
    );
  const credential = sdk.EmailAuthProvider.credential(
    user.email,
    values.currentPassword,
  );
  await sdk.reauthenticateWithCredential(user, credential);
  await sdk.updatePassword(user, values.newPassword);
}
export const passwordErrorMessage = (error) =>
  ({
    "auth/invalid-credential": "Current password is incorrect.",
    "auth/wrong-password": "Current password is incorrect.",
    "auth/weak-password": "The new password does not meet the password policy.",
    "auth/password-does-not-meet-requirements":
      "The new password does not meet your organization's Firebase password policy.",
    "auth/requires-recent-login": "Your session expired. Sign in again.",
    "auth/user-token-expired": "Your session expired. Sign in again.",
    "auth/invalid-user-token": "Your session expired. Sign in again.",
    "auth/user-disabled":
      "Your account is inactive. Contact your administrator.",
    "auth/network-request-failed":
      "Network error. Check your connection and try again.",
    "auth/too-many-requests": "Too many attempts. Please try again later.",
    "auth/operation-not-allowed":
      "Password changes are unavailable for this sign-in provider.",
  })[error.code] ||
  (error.code ? "Password update failed. Please try again." : error.message);
