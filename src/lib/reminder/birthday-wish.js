import cron from "node-cron";
import User from "@/models/User";
import Notification from "@/models/Notification";
import FCMToken from "@/models/FCMToken"; // assumed shape: { employeeId, token }
import { sendNotification } from "../notifications/sendNotification";
import { saveNotification } from "../notifications/saveNotification";
import { notifyEmployee, todayDayMonth, tomorrowDayMonth } from "./helper";



export async function runBirthdayJob() {
  console.log("[CRON] Birthday job started:", new Date().toISOString());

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

  console.log("All users fetched for birthday job:", allUsers);

  const tasks = [];

  for (const user of allUsers) {
    const dob = user.dateOfBirth;
    if (!dob) continue;

    const dobDate = new Date(dob);
    const dobDay = dobDate.getDate();
    const dobMonth = dobDate.getMonth() + 1;

    const fullName = [user.firstName, user.lastName].filter(Boolean).join(" ");

    if (dobDay === todayDay && dobMonth === todayMonth) {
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

    if (
      dobDay === tomorrowDay &&
      dobMonth === tomorrowMonth &&
      user.reportsTo
    ) {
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
    `[CRON] Birthday job done. Processed ${tasks.length} notification(s).`,
  );
}
