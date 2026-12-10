// Utility function to get access level name
export const getAccessLevelName = (level) => {
  const accessLevels = {
    1: "Employee",
    2: "Manager",
    3: "HR",
    4: "Admin",
    5: "Root",
  };

  return accessLevels[level] || "Unknown"; // Default to "Unknown" if no match is found
};
