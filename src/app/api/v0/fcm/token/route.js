import { NextResponse } from "next/server";
import { validateUserToken } from "@/lib/authUtils";
import connectToDatabase from "@/lib/db";
import FCMToken from "@/models/FCMToken";
import { getEmployeeIdFromUid } from "@/utils/getEmployeeIdFromUid";

export async function POST(req) {
  try {
    const authToken =
      req.headers.get("authorization")?.split("Bearer ")[1] || null;

    // Validate user
    const user = await validateUserToken(authToken);

    if (!user || user.accessLevel < 1 || !user.tenantId) {
      return NextResponse.json(
        { error: "Unauthorized: Invalid or missing token" },
        { status: 403 }
      );
    }

    const { fcmToken } = await req.json();

    if (!fcmToken) {
      return NextResponse.json(
        { error: "Missing FCM token in request" },
        { status: 400 }
      );
    }

    await connectToDatabase(user.tenantId);

    const employeeId = getEmployeeIdFromUid(user.uid);

    const updatedToken = await FCMToken.findOneAndUpdate(
      { employeeId, fcmToken },
      {
        $set: {
          statusCode: "ACTIVE",
          updatedAt: new Date(), // explicitly update timestamp
        },
      },
      {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true,
      }
    );

    return NextResponse.json(
      {
        message: "Token registered or updated successfully",
        token: updatedToken,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("FCM token registration failed:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
