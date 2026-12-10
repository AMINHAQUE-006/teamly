import { generateMessages } from "@/lib/notifications/generateFCMMessages";
import { getRelevantFCMTokens } from "@/lib/notifications/getUserFCMTokens";
import { sendAndStoreNotification } from "@/lib/notifications/sendAndStoreNotification";

export async function notifyLeaveApplication({
  type,
  application,
  employeeId,
  firstName,
  accessLevel,
  reportsTo,
}) {
  const fcmTokens = await getRelevantFCMTokens(
    employeeId,
    accessLevel,
    reportsTo,
  );

  const messages = generateMessages({
    type,
    employeeId,
    firstName,
    leaveTypeCode: application?.leaveTypeCode,
    leaveStartDate: application?.leaveStartDate,
    leaveEndDate: application?.leaveEndDate,
    status: application?.status,
  });

  const commonMetadata = [
    `firstName:${firstName}`,
    `leaveTypeCode:${application?.leaveTypeCode}`,
    `leaveStartDate:${application?.leaveStartDate}`,
    `leaveEndDate:${application?.leaveEndDate}`,
    `status:${application?.status}`,
  ].join("~");

  const allNotifications = [
    ...fcmTokens.self
      .filter(() => messages.personal !== null)
      .map((tokenDoc) => ({
        tokenDoc,
        title: messages.personal.title,
        message: messages.personal.message,
      })),
    ...fcmTokens.notifiableParties
      .filter(() => messages.professional !== null)
      .map((tokenDoc) => ({
        tokenDoc,
        title: messages.professional.title,
        message: messages.professional.message,
      })),
  ];

  await Promise.all(
    allNotifications.map(({ tokenDoc, title, message }) =>
      sendAndStoreNotification({
        employeeId,
        fcmTokenDoc: tokenDoc,
        title,
        message,
        topic: "LEAVE",
        metadata: commonMetadata,
      }),
    ),
  );
}
