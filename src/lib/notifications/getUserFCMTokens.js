import User from "@/models/User";
import FCMToken from "@/models/FCMToken";

export async function getRelevantFCMTokens(
  currentEmployeeId,
  currentAccessLevel,
  managerEmployeeId
) {
  // 1. Find users with higher access level than the current user
  const higherAccessUsers = await User.find({
    accessLevel: { $gt: currentAccessLevel },
  }).select("employeeId -_id");

  // 2. Build the list of other relevant employee IDs
  const higherAccessEmployeeIds = higherAccessUsers.map((u) => u.employeeId);
  const notifiablePartiesIds = [managerEmployeeId, ...higherAccessEmployeeIds];

  // 3. Fetch all active FCM tokens in one query with selected fields
  const allTokens = await FCMToken.find({
    employeeId: { $in: [currentEmployeeId, ...notifiablePartiesIds] },
    statusCode: "ACTIVE",
  }).select("_id employeeId fcmToken");

  // 4. Separate tokens into groups
  const self = [];
  const notifiableParties = [];

  for (const token of allTokens) {
    if (token.employeeId === currentEmployeeId) {
      self.push(token);
    } else {
      notifiableParties.push(token);
    }
  }

  return {
    self, // For satire message
    notifiableParties, // For “User checked in” etc.
  };
}
