import { auth } from "@/firebase/server";
import { NextResponse } from "next/server";

export async function GET(request, { params }) {
  try {
    const authToken =
      request.headers.get("authorization")?.split("Bearer ")[1] || null;

    let user = null;

    if (auth && authToken) {
      try {
        user = await auth.verifyIdToken(authToken);
      } catch (error) {
        console.error("Token verification failed:", error);
        return new NextResponse("Unauthorized", { status: 401 });
      }
    }

    // Allow access only for authorized roles
    const valid = user?.admin || user?.hr || user?.uid === params.userId;
    if (!valid) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    // Fetch user details using Firebase Admin SDK
    try {
      const userRecord = await auth.getUser(params.userId);

      return NextResponse.json(userRecord);
    } catch (error) {
      console.error("Error fetching user data:", error);
      return new NextResponse("User not found", { status: 404 });
    }
  } catch (error) {
    console.error("Internal server error:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
