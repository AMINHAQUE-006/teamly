const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const sameMonthFormat = new Intl.DateTimeFormat("en-GB", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export function formatLeaveDate(value) {
  if (!value) return "—";
  const date = new Date(`${value.slice(0, 10)}T00:00:00Z`);
  return Number.isNaN(+date) ? "—" : dateFormat.format(date);
}

export function formatLeaveRange(from, to) {
  if (!to || from === to) return formatLeaveDate(from);
  if (from?.slice(0, 7) === to.slice(0, 7)) {
    const end = new Date(`${to}T00:00:00Z`);
    return `${Number(from.slice(8))}–${end.getUTCDate()} ${sameMonthFormat.format(end)}`;
  }
  return `${formatLeaveDate(from)} – ${formatLeaveDate(to)}`;
}

export function calendarDate(value) {
  if (!value) return undefined;
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function leaveDateValue(date) {
  if (!date) return "";
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export const leaveButton = "h-10 rounded-[6px] shadow-none";
export const leaveSheet =
  "flex h-dvh w-full max-w-none flex-col gap-0 rounded-none p-0 shadow-none sm:max-w-[520px] [&>button:last-child]:grid [&>button:last-child]:size-10 [&>button:last-child]:place-items-center [&>button:last-child]:top-3 [&>button:last-child]:right-2";
