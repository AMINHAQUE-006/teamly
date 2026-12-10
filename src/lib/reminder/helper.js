export function todayDayMonth() {
  const now = new Date();
  return { day: now.getDate(), month: now.getMonth() + 1 };
}

export function tomorrowDayMonth() {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return { day: tomorrow.getDate(), month: tomorrow.getMonth() + 1 };
}

async function getTokensForEmployee(employeeId) {
  const records = await FCMToken.find({ employeeId }).lean();
  return records; // [{ _id, employeeId, token, ... }]
}

async function dispatchAndSave({
  employeeId,
  fcmRecord,
  topic,
  title,
  message,
  clickActionPath = null,
  metadata = "{}",
}) {
  let statusCode = "PENDING";
  let responseStr = null;

  try {
    responseStr = await sendNotification({
      token: fcmRecord.token,
      title,
      body: message,
      data: {
        notification_type: topic,
        ...(clickActionPath && { click_action: clickActionPath }),
      },
    });
    statusCode = "SENT";
  } catch (err) {
    console.error(
      `[CRON] sendNotification failed for ${employeeId}:`,
      err.message,
    );
    statusCode = "FAILED";
    responseStr = err.message;
  }

  await saveNotification({
    employeeId,
    fcmTokenId: fcmRecord._id,
    metadata,
    topic,
    title,
    message,
    statusCode,
    responseStr,
  });
}

export async function notifyEmployee({
  employeeId,
  topic,
  title,
  message,
  clickActionPath,
  metadata,
}) {
  const tokens = await getTokensForEmployee(employeeId);
  console.log("TOKENS for employeeId", employeeId, tokens);
  if (!tokens.length) return;

  await Promise.allSettled(
    tokens.map((fcmRecord) =>
      dispatchAndSave({
        employeeId,
        fcmRecord,
        topic,
        title,
        message,
        clickActionPath,
        metadata,
      }),
    ),
  );
}
