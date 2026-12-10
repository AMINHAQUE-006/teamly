import cron from "node-cron";
import { runBirthdayJob } from "./birthday-wish";

const DAILY_8AM = "0 8 * * *";
const OPTIONS = { timezone: "Asia/Kolkata" };

export function registerCronJobs() {
  cron.schedule(DAILY_8AM, async () => {
    try {
      await runBirthdayJob();
    } catch (err) {
      console.error("[CRON] Birthday job crashed:", err);
    }
  }, OPTIONS);

  console.log("[CRON] Birthday job registered.");
}
