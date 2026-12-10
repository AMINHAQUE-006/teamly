import { format, isSameDay } from "date-fns";
import { fromZonedTime, toZonedTime } from "date-fns-tz";

export const formatDateTime = (
  timestamp,
  formatStr = "hh:mm:ss a, dd MMM yyyy",
) => {
  if (!timestamp) return "";

  try {
    const defaultTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone; // Detect user's local timezone
    const zonedDate = toZonedTime(new Date(timestamp), defaultTimeZone); // Convert UTC to zoned time
    return format(zonedDate, formatStr); // Format date/time
  } catch (error) {
    console.error("Error formatting date/time:", error);
    return "Invalid Date";
  }
};

export const formatDateTimeToUTC = (
  timestamp,
  formatStr = "hh:mm:ss a, dd MMM yyyy",
) => {
  try {
    const defaultTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone; // Detect user's local timezone
    const zonedDate = fromZonedTime(new Date(timestamp), defaultTimeZone); // Convert UTC to zoned time
    return format(zonedDate, formatStr); // Format date/time
  } catch (error) {
    console.error("Error formatting date/time:", error);
    return "Invalid Date";
  }
};

export const convertHhMmSsToDate = (HhMmSsString) => {
  try {
    const timeParts = HhMmSsString.split(":").map(Number);

    if (timeParts.length < 2 || timeParts.some(isNaN)) {
      throw new Error("Invalid time format");
    }

    const [hours, minutes, seconds = 0] = timeParts;

    // Create a new date object and set the hours, minutes, and seconds
    const timestamp = new Date();
    timestamp.setHours(hours, minutes, seconds, 0);

    return timestamp;
  } catch (error) {
    console.error("Error formatting date/time:", error);
    return "Invalid 24 hr string";
  }
};

export const getDayNameFromIndex = (index, length) => {
  const days = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ];

  // Use optional chaining to safely access the day name
  const dayName = days[index]?.slice(0, length);

  // If dayName is undefined (index out of range), return an error message
  return dayName || "Invalid Day Index"; // Returns "Invalid Day Index" if index is invalid
};
export function parseDateTime(timestamp) {
  if (!timestamp) return null;

  if (timestamp instanceof Date) {
    return isNaN(timestamp.getTime()) ? null : timestamp;
  }

  if (
    typeof timestamp === "string" &&
    timestamp.length >= 8 &&
    !isNaN(Date.parse(timestamp))
  ) {
    return new Date(timestamp);
  }

  return null;
}

export function getDateRangeInfo(startDate, endDate) {
  const now = new Date();
  const start = new Date(startDate);
  const end = new Date(endDate);
  return {
    start,
    end,
    isInRange: now >= start && now <= end,
  };
}

export const isBothSameDay = (
  laterDate = new Date(),
  earlierDate = new Date(),
  options
) => {

  return isSameDay(laterDate, earlierDate, options);
};
