import { NextResponse } from "next/server";
import User from "@/models/User";
import connectToDatabase from "@/lib/db";
import {
  notifyEmployee,
  todayDayMonth,
  tomorrowDayMonth,
} from "@/lib/reminder/helper";
import { validateUserToken } from "@/lib/authUtils";

export async function GET(req) {
  try {
    // Extract token from request headers
    const authToken =
      req.headers.get("authorization")?.split("Bearer ")[1] || null;

    console.log("AUTH TOKEN", authToken);

    // Validate the user and retrieve accessLevel
    const user = await validateUserToken(authToken);

    // Check if the user is an admin
    if (!user || !user.accessLevel || !user.tenantId) {
      return NextResponse.json(
        {
          error:
            "Unauthorized: Only authorized users can access employee data.",
        },
        { status: 403 },
      );
    }

    await connectToDatabase(user?.tenantId);

    console.log("[API] Birthday job started:", new Date().toISOString());

    const { day: todayDay, month: todayMonth } = todayDayMonth();
    const { day: tomorrowDay, month: tomorrowMonth } = tomorrowDayMonth();

    console.log(
      "TODAY:",
      todayDay,
      todayMonth,
      "TOMORROW:",
      tomorrowDay,
      tomorrowMonth,
    );

    const allUsers = await User.find(
      {},
      {
        _id: 1,
        employeeId: 1,
        firstName: 1,
        lastName: 1,
        reportsTo: 1,
        dateOfBirth: 1,
      },
    ).lean();

    console.log(`Fetched ${allUsers.length} users.`);

    const tasks = [];
    const birthdaysToday = [];

    for (const user of allUsers) {
      if (!user.dateOfBirth) continue;

      const dob = new Date(user.dateOfBirth);

      const dobDay = dob.getDate();
      const dobMonth = dob.getMonth() + 1;

      const fullName = [user.firstName, user.lastName]
        .filter(Boolean)
        .join(" ");

      // Birthday Today
      if (dobDay === todayDay && dobMonth === todayMonth) {
        birthdaysToday.push(fullName);

        console.log(`🎂 Birthday Today -> ${fullName} (${user.employeeId})`);

        tasks.push(
          notifyEmployee({
            employeeId: user.employeeId,
            topic: "BIRTHDAY_WISH",
            title: "🎂 Happy Birthday!",
            message: `Wishing you a fantastic birthday, ${user.firstName}! Hope your day is as amazing as you are. 🎉`,
            metadata: JSON.stringify({
              employeeId: user.employeeId,
              event: "birthday_today",
            }),
          }),
        );
      }

      // Birthday Tomorrow Reminder
      if (
        dobDay === tomorrowDay &&
        dobMonth === tomorrowMonth &&
        user.reportsTo
      ) {
        console.log(
          `📢 Reminder -> ${fullName}'s birthday tomorrow. Notify ${user.reportsTo}`,
        );

        tasks.push(
          notifyEmployee({
            employeeId: user.reportsTo,
            topic: "BIRTHDAY_REMINDER_HR",
            title: "🎈 Birthday Tomorrow",
            message: `A reminder: ${fullName}'s birthday is tomorrow. Don't forget to wish them! 🎂`,
            metadata: JSON.stringify({
              birthdayEmployeeId: user.employeeId,
              managerEmployeeId: user.reportsTo,
              event: "birthday_tomorrow_reminder",
            }),
          }),
        );
      }
    }

    await Promise.allSettled(tasks);

    console.log(
      `[API] Birthday job finished. Notifications sent: ${tasks.length}`,
    );

    return NextResponse.json({
      success: true,
      birthdaysToday,
      notificationsTriggered: tasks.length,
    });
  } catch (error) {
    console.error("[API] Birthday job failed:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Birthday job failed.",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      {
        status: 500,
      },
    );
  }
}
