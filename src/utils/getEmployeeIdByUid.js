export function getEmployeeIdByUid(uid) {
  if (!uid) return "";

  return uid.split("-").slice(1).join("-");
}
