export async function register() {
  return;
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { default: tenants } = await import("@/config/tenants");
    const { registerCronJobs } = await import("@/lib/cron");
    const { default: connectToDatabase } = await import("@/lib/db");

    for (const tenantId of Object.keys(tenants)) {
      await connectToDatabase(tenantId);
      registerCronJobs(tenantId);
    }
  }
}
