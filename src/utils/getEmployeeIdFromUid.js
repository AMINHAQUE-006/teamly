/**
 * Extracts the employee ID from a Firebase UID.
 * Assumes UID format like "prefix-employeeId" or "prefix-part1-part2"
 * @param {string} uid - The Firebase user's UID
 * @returns {string} - The extracted employee ID
 */
function getEmployeeIdFromUid(uid) {
  if (typeof uid !== "string") {
    throw new Error("UID must be a string");
  }

  const parts = uid.split("-");
  if (parts.length < 2) {
    throw new Error("UID does not contain an employee ID");
  }

  // Join all parts except the first (the prefix)
  return parts.slice(1).join("-");
}

export { getEmployeeIdFromUid };
