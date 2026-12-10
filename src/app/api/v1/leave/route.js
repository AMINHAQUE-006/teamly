import { validateUserToken } from "@/lib/authUtils";
import connectToDatabase from "@/lib/db";
import LeaveType from "@/models/leaveType";
import LeaveBalance from "@/models/leaveBalance";
import User from "@/models/User";
import { NextResponse } from "next/server";

const MIN_REQUIRED_ACCESS_LEVEL = 3;

export async function GET(req) {
  try {
    // 🔐 Admin auth
    const authHeader = req.headers.get("authorization");
    const token = authHeader?.split("Bearer ")[1];

    const admin = await validateUserToken(token);

    if (!admin || admin.accessLevel < MIN_REQUIRED_ACCESS_LEVEL) {
      return NextResponse.json(
        { error: "Unauthorized: Admin only" },
        { status: 403 },
      );
    }

    await connectToDatabase();

    const YEAR = new Date().getFullYear();

    const leaveTypes = await LeaveType.find({});
    const employees = await User.find({}, { employeeId: 1 });

    const bulkOps = [];

    for (const emp of employees) {
      const employeeId = emp.employeeId;

      const leaves = leaveTypes.map((leave) => ({
        leaveTypeCode: leave.code,
        allocated: leave.yearlyQuota,
        balance: leave.yearlyQuota,
      }));

      bulkOps.push({
        updateOne: {
          filter: { employeeId, year: YEAR },
          update: {
            $setOnInsert: {
              employeeId,
              year: YEAR,
              leaves,
            },
          },
          upsert: true,
        },
      });
    }

    if (bulkOps.length > 0) {
      await LeaveBalance.bulkWrite(bulkOps);
    }

    return NextResponse.json({
      success: true,
      message: "Leave balance initialized for all users",
    });
  } catch (error) {
    console.error("Leave allocation error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
