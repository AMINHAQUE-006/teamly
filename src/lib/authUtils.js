import { auth } from "@/firebase/server"; // Firebase Admin SDK instance

// Function to validate the user's token and return roles
export async function validateUserToken(authToken) {
  try {
    if (!authToken) {
      throw new Error("Authorization token missing");
    }

    // Verify the ID token with Firebase Admin SDK
    const user = await auth.verifyIdToken(authToken);

    // Return user info with roles
    return user;
  } catch (error) {
    console.error("Token verification failed:", error);
    throw new Error(
      "Your session expired. Please hard reload (CTRL or ⌘ + Shift + R)."
    );
  }
}
